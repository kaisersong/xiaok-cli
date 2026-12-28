import type { ToolDefinition } from '../../types.js';
import type { CapabilityRecord } from '../../platform/runtime/capability-registry.js';

export interface ToolSearchEntry {
  canonicalId: string;
  definition: ToolDefinition;
}

const LEGACY_TOOL_ALIASES: Record<string, string> = {
  bash: 'bash',
  edit: 'edit',
  glob: 'glob',
  grep: 'grep',
  read: 'read',
  write: 'write',
  webfetch: 'web_fetch',
  'web-fetch': 'web_fetch',
  web_fetch: 'web_fetch',
  websearch: 'web_search',
  'web-search': 'web_search',
  web_search: 'web_search',
  toolsearch: 'tool_search',
  'tool-search': 'tool_search',
  tool_search: 'tool_search',
  installskill: 'install_skill',
  'install-skill': 'install_skill',
  install_skill: 'install_skill',
  uninstallskill: 'uninstall_skill',
  'uninstall-skill': 'uninstall_skill',
  uninstall_skill: 'uninstall_skill',
};

export function getCanonicalToolId(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) {
    return '';
  }

  const normalized = trimmed.toLowerCase();
  return LEGACY_TOOL_ALIASES[normalized] ?? normalized;
}

export function buildToolSearchEntry(definition: ToolDefinition): ToolSearchEntry {
  return {
    canonicalId: getCanonicalToolId(definition.name),
    definition,
  };
}

export function buildCapabilityToolDefinition(record: CapabilityRecord): ToolDefinition {
  return {
    name: record.name,
    description: record.description,
    inputSchema: record.inputSchema ?? { type: 'object', properties: {} },
  };
}

export function dedupeToolSearchEntries(entries: ToolSearchEntry[]): ToolDefinition[] {return dedupeToolSearchCandidates(entries).map(entry=>entry.definition);}
export function selectToolEntries(entries: ToolSearchEntry[], names: string[]): ToolDefinition[] {return selectToolSearchCandidates(entries,names).map(entry=>entry.definition);}

/** Preserve the whole selected registration, including host-only sidecars. */
export function dedupeToolSearchCandidates<T extends ToolSearchEntry>(entries:T[]):T[]{
 const merged=new Map<string,T>();for(const entry of entries)if(!merged.has(entry.canonicalId))merged.set(entry.canonicalId,entry);return [...merged.values()];
}
export function selectToolSearchCandidates<T extends ToolSearchEntry>(entries: T[], names: string[]): T[] {
  const lookup = new Map(entries.map(entry => [entry.canonicalId, entry] as const));
  // Discovery only. Retain the fully qualified tool identity, schema and sidecars.
  // Never guess a server or register a short spelling as an executable alias.
  const unique = new Map<string, T | null>();
  for (const [id, entry] of lookup) {
    const suffix = /^mcp__([a-z0-9_.-]+?)__([a-z0-9_.-]+)$/.exec(id)?.[2];
    if (suffix && !suffix.includes('__')) unique.set(suffix, unique.has(suffix) ? null : entry);
  }
  return names.flatMap(name => {
    const id = getCanonicalToolId(name);
    const match = lookup.get(id) ?? (id === name.trim().toLowerCase() ? unique.get(id) : undefined);
    return match ? [match] : [];
  });
}
