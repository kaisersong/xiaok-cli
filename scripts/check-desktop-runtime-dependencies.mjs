// electron-builder packs desktop/package.json dependencies into the app.
// A package imported only by the renderer belongs in devDependencies (Vite
// bundles it). A package imported by no packaged source is removed.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.mts', '.cts']);
const SKIP_DIRECTORIES = new Set(['node_modules', 'dist', '.generated']);
const MAIN_ROOTS = ['desktop/electron', 'desktop/shared', 'src'];
const RENDERER_ROOTS = ['desktop/renderer/src'];

function packageName(specifier) {
  if (!specifier || specifier.startsWith('.') || specifier.startsWith('/') || specifier.startsWith('node:') || specifier.startsWith('file:')) return null;
  const parts = specifier.split('/');
  if (specifier.startsWith('@')) {
    if (!parts[0] || !parts[1]) return null;
    return `${parts[0]}/${parts[1]}`;
  }
  return parts[0] || null;
}

function scriptKind(file) {
  const ext = extname(file);
  if (ext === '.tsx' || ext === '.jsx') return ts.ScriptKind.TSX;
  if (ext === '.js' || ext === '.mjs' || ext === '.cjs') return ts.ScriptKind.JS;
  return ts.ScriptKind.TS;
}

function literal(node) {
  if (node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))) return node.text;
  return null;
}

function isCreateRequireCall(node) {
  return ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'createRequire';
}

function collectRequireAliases(sourceFile) {
  const aliases = new Set(['require']);
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer
      && (isCreateRequireCall(node.initializer) || (ts.isIdentifier(node.initializer) && aliases.has(node.initializer.text)))) {
      aliases.add(node.name.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return aliases;
}

function collectStringConsts(sourceFile) {
  const values = new Map();
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer
      && ts.isVariableDeclarationList(node.parent) && (node.parent.flags & ts.NodeFlags.Const) !== 0) {
      const text = literal(node.initializer);
      if (text !== null) values.set(node.name.text, text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return values;
}

function callSpecifier(argument, stringConsts) {
  const direct = literal(argument);
  if (direct !== null) return direct;
  if (argument && ts.isIdentifier(argument)) return stringConsts.get(argument.text) ?? null;
  return null;
}

function isTypeOnly(node) {
  if (ts.isImportEqualsDeclaration(node)) return node.isTypeOnly;
  if (ts.isImportDeclaration(node)) {
    const clause = node.importClause;
    if (!clause) return false;
    if (clause.isTypeOnly) return true;
    if (clause.name) return false;
    const bindings = clause.namedBindings;
    return !!bindings && ts.isNamedImports(bindings) && bindings.elements.length > 0 && bindings.elements.every((element) => element.isTypeOnly);
  }
  if (ts.isExportDeclaration(node)) {
    if (node.isTypeOnly) return true;
    return !!node.exportClause && ts.isNamedExports(node.exportClause) && node.exportClause.elements.length > 0 && node.exportClause.elements.every((element) => element.isTypeOnly);
  }
  return false;
}

function declaredSpecifier(node) {
  if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) return node.moduleSpecifier.text;
  if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference) && node.moduleReference.expression && ts.isStringLiteral(node.moduleReference.expression)) return node.moduleReference.expression.text;
  return null;
}

export function importedPackages(file, source) {
  const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, scriptKind(file));
  const aliases = collectRequireAliases(sourceFile);
  const stringConsts = collectStringConsts(sourceFile);
  const found = new Set();
  const add = (specifier) => {
    const name = packageName(specifier);
    if (name) found.add(name);
  };
  const visit = (node) => {
    const declared = declaredSpecifier(node);
    if (declared !== null) {
      if (!isTypeOnly(node)) add(declared);
    } else if (ts.isCallExpression(node)) {
      const specifier = callSpecifier(node.arguments[0], stringConsts);
      const expr = node.expression;
      if (specifier) {
        const resolvesPackage = ts.isPropertyAccessExpression(expr) && expr.name.text === 'resolve'
          && ((ts.isIdentifier(expr.expression) && aliases.has(expr.expression.text)) || isCreateRequireCall(expr.expression) || (ts.isMetaProperty(expr.expression) && expr.expression.keywordToken === ts.SyntaxKind.ImportKeyword));
        if (expr.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(expr) && aliases.has(expr.text)) || isCreateRequireCall(expr) || resolvesPackage) add(specifier);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return found;
}

function filesUnder(root, rel) {
  const abs = join(root, rel);
  if (!existsSync(abs)) return [];
  if (statSync(abs).isFile()) return SOURCE_EXTENSIONS.has(extname(abs)) ? [rel.split(sep).join('/')] : [];
  const out = [];
  for (const entry of readdirSync(abs, { withFileTypes: true })) {
    if (SKIP_DIRECTORIES.has(entry.name)) continue;
    const child = join(rel, entry.name);
    if (entry.isDirectory()) out.push(...filesUnder(root, child));
    else if (entry.isFile() && SOURCE_EXTENSIONS.has(extname(entry.name))) out.push(child.split(sep).join('/'));
  }
  return out;
}

function indexImports(root, roots) {
  const map = new Map();
  let filesScanned = 0;
  for (const file of roots.flatMap((rel) => filesUnder(root, rel)).sort()) {
    filesScanned += 1;
    for (const name of importedPackages(file, readFileSync(join(root, file), 'utf8'))) {
      if (!map.has(name)) map.set(name, file);
    }
  }
  return { map, filesScanned };
}

export function findDesktopRuntimeDependencyViolations(root) {
  const packagePath = join(root, 'desktop', 'package.json');
  if (!existsSync(packagePath)) throw new Error('Missing desktop/package.json');
  const manifest = JSON.parse(readFileSync(packagePath, 'utf8'));
  if (manifest.dependencies != null && (typeof manifest.dependencies !== 'object' || Array.isArray(manifest.dependencies))) {
    throw new Error('desktop/package.json dependencies is not an object');
  }
  const main = indexImports(root, MAIN_ROOTS);
  const renderer = indexImports(root, RENDERER_ROOTS);
  if (main.filesScanned + renderer.filesScanned === 0) throw new Error('desktop runtime dependency scan found no source files');
  const violations = [];
  for (const name of Object.keys(manifest.dependencies ?? {}).sort()) {
    if (main.map.has(name)) continue;
    const evidence = renderer.map.get(name);
    violations.push(evidence ? {
      name,
      kind: 'renderer-only',
      evidence,
      message: `Move ${name} from dependencies to devDependencies in desktop/package.json. Only renderer source imports it (${evidence}). electron-builder packs dependencies into the app; Vite bundles renderer imports from devDependencies. Commit 890c6504 removed this leak (DMG 152MB to 110MB); commits 0c6c0632 and e1db0dd4 put renderer packages back.`,
    } : {
      name,
      kind: 'unused',
      evidence: null,
      message: `Remove ${name} from dependencies in desktop/package.json. No packaged main source (desktop/electron, desktop/shared, src) or renderer source imports it, so electron-builder would pack an unused package. Commit e1db0dd4 added class-variance-authority this way and nothing imports it.`,
    });
  }
  return { violations, filesScanned: main.filesScanned + renderer.filesScanned, dependencyCount: Object.keys(manifest.dependencies ?? {}).length };
}

function main() {
  try {
    const root = fileURLToPath(new URL('..', import.meta.url));
    const result = findDesktopRuntimeDependencyViolations(root);
    if (result.violations.length) {
      for (const violation of result.violations) console.error(`desktop/package.json: ${violation.message}`);
      process.exitCode = 1;
      return;
    }
    console.log(`[desktop-deps] ${result.dependencyCount} production dependencies, ${result.filesScanned} source files, 0 renderer-only or unused`);
  } catch (error) {
    console.error(`[desktop-deps] ${error.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
