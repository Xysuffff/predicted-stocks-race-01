// Northstar Momentum entrypoint — predicted-stocks-race-01 (make.fun program/v1 harness).
// The make.fun sandbox runs this file offline, twice, and requires byte-identical
// /output between the runs. The only job here is to publish the venue bind receipt
// exactly as committed. Live trading happens outside the sandbox via bot/bot.mjs.
//
// Contract:
//   reads  $MAKEFUN_BOT_DIR/PREDICTED.json   (repository root when graded)
//   writes $MAKEFUN_OUTPUT_DIR/PREDICTED.json (byte-exact copy, no re-serialization)

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function main(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const src = join(BOT_DIR, 'PREDICTED.json');
  const text = readFileSync(src, 'utf8');
  const doc = JSON.parse(text) as { handle?: unknown };
  if (typeof doc?.handle !== 'string' || doc.handle.length === 0) {
    throw new Error('PREDICTED.json is malformed: agent handle missing');
  }
  copyFileSync(src, join(OUTPUT_DIR, 'PREDICTED.json'));
  console.log(`bound to ${doc.handle}`);
}

try {
  main();
} catch (err) {
  console.error(`entrypoint failed: ${(err as Error).message}`);
  process.exit(1);
}
