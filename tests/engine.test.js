import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, FORMAT_LABELS, authorsToEditableString, editableStringToAuthors } from '../src/engine.js';
import { parseSingleReference } from '../src/citation.js';
import { formatCitation, generateBibTeX, splitInputIntoEntries } from '../src/formatters.js';

const EXPECTED = { apa: 'APA', harvard: 'Harvard', ieee: 'IEEE', mla: 'MLA', chicago: 'Chicago', vancouver: 'Vancouver' };

for (const key of Object.keys(EXPECTED)) {
  test('detect and format ' + key, () => {
    const r = parseSingleReference(PRESETS[key]);
    assert.equal(r.detectedStyle, EXPECTED[key]);
    assert.ok(r.authors.length, 'authors');
    assert.ok(r.title, 'title');
    assert.ok(r.year, 'year');
    for (const style of Object.keys(FORMAT_LABELS)) {
      const f = formatCitation(r, style, 2);
      assert.ok(f.plain.length > 20);
      assert.equal(f.parts.map((p) => p.value).join('').replace(/\s+/g, ' ').trim(), f.plain);
      assert.ok(f.notes.length);
    }
  });
}

test('mixed batch splits into three records', () => assert.equal(splitInputIntoEntries(PRESETS.batch).length, 3));
test('empty and line inputs', () => {
  assert.deepEqual(splitInputIntoEntries(''), []);
  assert.equal(splitInputIntoEntries('first\nsecond').length, 2);
  assert.equal(splitInputIntoEntries('wrapped\nentry\n\nnext').length, 2);
});
test('APA metadata extraction', () => {
  const r = parseSingleReference(PRESETS.apa);
  assert.equal(r.authors.length, 8);
  assert.equal(r.year, '2017');
  assert.equal(r.volume, '30');
  assert.equal(r.pages, '5998-6008');
  assert.equal(r.doiOrUrl, '10.5555/3295222.3295349');
});
test('field edits flow into every output', () => {
  const r = parseSingleReference(PRESETS.apa);
  r.title = 'Offline Citation Test';
  r.year = '2026';
  for (const style of Object.keys(FORMAT_LABELS)) {
    const f = formatCitation(r, style);
    assert.match(f.plain, /2026/);
    assert.match(f.plain, /offline citation test/i);
  }
});
test('numeric styles use the supplied position', () => {
  const r = parseSingleReference(PRESETS.apa);
  assert.match(formatCitation(r, 'IEEE', 2).plain, /^\[3\]/);
  assert.match(formatCitation(r, 'Vancouver', 2).plain, /^3\./);
});
test('HTML payload escapes supplied markup', () => {
  const r = parseSingleReference(PRESETS.apa);
  r.title = '<img src=x onerror=alert(1)>';
  const f = formatCitation(r, 'APA');
  assert.ok(!f.html.includes('<img'));
  assert.ok(f.html.includes('&lt;'));
});
test('author editing round trips', () => {
  const text = 'Smith, Jane; Doe, John';
  assert.equal(authorsToEditableString(editableStringToAuthors(text)), text);
});
test('BibTeX entry types', () => {
  const r = parseSingleReference(PRESETS.apa);
  for (const [source, type] of Object.entries({ journal: 'article', conference: 'inproceedings', website: 'misc', book: 'book' })) {
    r.sourceType = source;
    const bib = generateBibTeX(r, 0);
    assert.ok(bib.startsWith('@' + type + '{'), source);
    assert.match(bib, /pages = \{5998--6008\}/);
    assert.match(bib, /doi =/);
  }
});
