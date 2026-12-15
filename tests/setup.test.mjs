// Checks the project skeleton is intact. Real simulation tests arrive with the simulation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('..', import.meta.url);
const has = (p) => existsSync(fileURLToPath(new URL(p, root)));

test('project skeleton exists', () => {
  for (const p of ['index.html', 'CLAUDE.md', 'README.md', 'docs/DESIGN.md', 'js/sim', 'js/ui', 'js/data', 'css', 'assets/fonts', 'assets/icons']) {
    assert.ok(has(p), `missing: ${p}`);
  }
});
