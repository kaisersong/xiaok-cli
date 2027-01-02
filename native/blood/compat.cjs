#!/usr/bin/env node
// Fallback when lifecycle scripts are disabled or this architecture has no native CLI.
const path = require('node:path');
process.argv[1] = path.resolve(__dirname, '..', 'dist', 'index.js');
import(require('node:url').pathToFileURL(process.argv[1]).href);
