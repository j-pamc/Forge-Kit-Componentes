#!/usr/bin/env node
import { main } from './cli';

const code = await main(process.argv.slice(2), {
  cwd: process.cwd(),
  log: (line) => console.log(line),
  error: (line) => console.error(line)
});
process.exitCode = code;
