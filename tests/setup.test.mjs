// Checks the project skeleton is intact and the game title is the same everywhere.
// Real simulation tests arrive with the simulation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GAME_TITLE } from '../js/data/strings.js';

const root = new URL('..', import.meta.url);
const path = (p) => fileURLToPath(new URL(p, root));
const read = (p) => readFileSync(path(p), 'utf8');

test('project skeleton exists', () => {
  for (const p of ['index.html', 'CLAUDE.md', 'README.md', 'docs/DESIGN.md', 'docs/QUESTIONS.md', 'docs/ASSETS.md',
    'playgama-bridge.js', 'tools/bridge-version.txt', 'js/sim', 'js/ui', 'js/data/strings.js', 'css', 'assets/fonts', 'assets/audio', 'assets/art']) {
    assert.ok(existsSync(path(p)), `missing: ${p}`);
  }
});

test('the title is the same everywhere', () => {
  assert.equal(GAME_TITLE, 'Brand New Motors');
  assert.ok(read('index.html').includes(`<title>${GAME_TITLE}</title>`), 'page title');
  assert.ok(read('README.md').startsWith(`# ${GAME_TITLE}\n`), 'README heading');
  assert.ok(read('docs/DESIGN.md').includes(`Title: ${GAME_TITLE}.`), 'DESIGN title');
  assert.equal(JSON.parse(read('package.json')).name, GAME_TITLE.toLowerCase().replaceAll(' ', '-'));
});

test('the old title is gone', () => {
  for (const p of ['index.html', 'README.md', 'CLAUDE.md', 'docs/DESIGN.md', 'docs/ASSETS.md', 'package.json', 'tools/serve.mjs']) {
    assert.ok(!/garage to glory|garage-to-glory/i.test(read(p)), `old title in ${p}`);
  }
});
