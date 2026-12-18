const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const CCBD_THEMES = require('../themes.js');

const ROOT = path.resolve(__dirname, '..');

test('themes.js exposes required Minimalist Monochrome and Anime themes plus 2 additional schemes', () => {
  const ids = CCBD_THEMES.SCHEMES.map((s) => s.id);
  assert.ok(ids.includes('mono'), 'Must include Minimalist Black & White (mono)');
  assert.ok(ids.includes('anime'), 'Must include Anime style (anime)');
  assert.ok(ids.length >= 4, 'Should provide at least 4 distinct design schemes');

  CCBD_THEMES.SCHEMES.forEach((scheme) => {
    assert.ok(scheme.nameZh && scheme.nameEn);
    assert.equal(scheme.swatches.length, 4);
    assert.ok(fs.existsSync(path.join(ROOT, scheme.previewScene)), `Missing scene asset ${scheme.previewScene}`);
    assert.ok(
      fs.existsSync(path.join(ROOT, 'sprites', scheme.previewLook, 'working.webp')),
      `Missing sprite asset for ${scheme.previewLook}`
    );
  });
});

test('normalizeThemeId and normalizeDensity sanitize invalid inputs safely', () => {
  assert.equal(CCBD_THEMES.normalizeThemeId('mono'), 'mono');
  assert.equal(CCBD_THEMES.normalizeThemeId('anime'), 'anime');
  assert.equal(CCBD_THEMES.normalizeThemeId('obsidian'), 'obsidian');
  assert.equal(CCBD_THEMES.normalizeThemeId('paper'), 'paper');
  assert.equal(CCBD_THEMES.normalizeThemeId('invalid'), 'mono');
  assert.equal(CCBD_THEMES.normalizeThemeId(null), 'mono');

  assert.equal(CCBD_THEMES.normalizeDensity('compact'), 'compact');
  assert.equal(CCBD_THEMES.normalizeDensity('comfortable'), 'comfortable');
  assert.equal(CCBD_THEMES.normalizeDensity('huge'), 'comfortable');
});

test('resolveSpriteUrl resolves built-in, auto-group, and custom images cleanly', () => {
  const groups = [{ id: 'grok', skins: [{ id: 'grok' }, { id: 'grok2' }] }];
  assert.equal(
    CCBD_THEMES.resolveSpriteUrl({ look: 'chabit' }, (p) => '/' + p, groups),
    '/sprites/chabit/working.webp'
  );
  assert.equal(
    CCBD_THEMES.resolveSpriteUrl({ look: 'auto:grok' }, (p) => '/' + p, groups),
    '/sprites/grok/working.webp'
  );
  assert.equal(
    CCBD_THEMES.resolveSpriteUrl({ img: 'data:image/png;base64,abc', look: 'chabit' }, (p) => '/' + p, groups),
    'data:image/png;base64,abc'
  );
});

test('filterSiteEntries filters case-insensitively by label or key', () => {
  const rows = [
    { key: 'x', label: 'X / Twitter' },
    { key: 'github', label: 'GitHub' },
    { key: 'zhihu', label: '知乎' },
  ];
  assert.equal(CCBD_THEMES.filterSiteEntries(rows, '').length, 3);
  assert.deepEqual(CCBD_THEMES.filterSiteEntries(rows, 'git').map((r) => r.key), ['github']);
  assert.deepEqual(CCBD_THEMES.filterSiteEntries(rows, '知乎').map((r) => r.key), ['zhihu']);
});

test('shared.js mergeSettings preserves valid uiTheme and uiDensity and falls back on invalid values', () => {
  const sharedCode = fs.readFileSync(path.join(ROOT, 'shared.js'), 'utf8');
  const sandbox = { chrome: { runtime: { id: 'test' }, storage: { local: {} } }, console };
  vm.createContext(sandbox);
  vm.runInContext(sharedCode + '\nthis.XPET = XPET;', sandbox);

  const def = sandbox.XPET.defaultSettings();
  assert.equal(def.uiTheme, 'mono');
  assert.equal(def.uiDensity, 'comfortable');

  const mergedAnime = sandbox.XPET.mergeSettings({ uiTheme: 'anime', uiDensity: 'compact' });
  assert.equal(mergedAnime.uiTheme, 'anime');
  assert.equal(mergedAnime.uiDensity, 'compact');

  const mergedBad = sandbox.XPET.mergeSettings({ uiTheme: 'neon-slop', uiDensity: 'tiny' });
  assert.equal(mergedBad.uiTheme, 'mono');
  assert.equal(mergedBad.uiDensity, 'comfortable');
});

test('card.js exposes distinct palettes for all 4 UI themes and falls back safely', () => {
  const CCBD_CARD = require('../card.js');
  ['mono', 'anime', 'obsidian', 'paper'].forEach((id) => {
    const pal = CCBD_CARD.getPalette(id);
    assert.equal(pal.id, id);
    assert.equal(pal.bgStops.length, 3);
    assert.ok(pal.titleColor && pal.accentText);
  });
  assert.equal(CCBD_CARD.getPalette('anime').halftone, true);
  assert.ok(CCBD_CARD.getPalette('anime').shadowOffset > 0);
  assert.equal(CCBD_CARD.getPalette('mono').shadowOffset, 0);
  assert.equal(CCBD_CARD.getPalette('unknown').id, 'paper');
});

