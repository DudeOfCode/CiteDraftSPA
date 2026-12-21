import { escapeHtml, toSentenceCase, toTitleCase } from './engine.js';
import { formatAuthorsForStyle, formatDoiUrl } from './citation.js';

export function formatCitation(rec, style, index = 0) {
  const authorsStr = formatAuthorsForStyle(rec.authors, style);
  const year = rec.year || 'n.d.';
  const rawTitle = rec.title || 'Untitled work';
  const container = rec.container || '';
  const place = rec.publisherPlace || '';
  const edition = rec.edition || '';
  const vol = rec.volume || '';
  const issue = rec.issue || '';
  const pages = rec.pages || '';
  const link = formatDoiUrl(rec.doiOrUrl, style);

  const parts = [];
  const addText = (txt) => { if (txt) parts.push({ type: 'text', value: txt }); };
  const addItalic = (txt) => { if (txt) parts.push({ type: 'italic', value: txt }); };

  const notes = [];
  let hangingIndent = true;

  if (style === 'APA') {
    notes.push('Sentence case titles', 'Ampersand (&) before last author', 'Full https://doi.org/ URL');
    const sTitle = toSentenceCase(rawTitle);
    if (authorsStr) addText(`${authorsStr} (${year}). `);
    else addText(`${sTitle} (${year}). `);

    if (rec.sourceType === 'journal' || rec.sourceType === 'conference') {
      if (authorsStr) addText(`${sTitle}. `);
      if (container) {
        addItalic(toTitleCase(container));
        if (vol) {
          addText(', ');
          addItalic(vol);
          if (issue) addText(`(${issue})`);
        }
        if (pages) addText(`, ${pages}`);
        addText('. ');
      }
    } else {
      if (authorsStr) {
        addItalic(sTitle);
        if (edition) addText(` (${edition})`);
        addText('. ');
      }
      if (container) addText(`${container}. `);
    }
    if (link) addText(link);
  } else if (style === 'Harvard') {
    notes.push("No ampersand ('and' used)", 'Single quotes for article titles', 'Sentence case titles');
    const sTitle = toSentenceCase(rawTitle);
    if (authorsStr) addText(`${authorsStr}, ${year}. `);
    else addText(`${sTitle}, ${year}. `);

    if (rec.sourceType === 'journal' || rec.sourceType === 'conference') {
      if (authorsStr) addText(`${sTitle}. `);
      if (container) {
        addItalic(toTitleCase(container));
        if (vol) {
          addText(`, ${vol}`);
          if (issue) addText(`(${issue})`);
        }
        if (pages) addText(`, pp. ${pages}`);
        addText('. ');
      }
    } else {
      if (authorsStr) {
        addItalic(sTitle);
        addText('. ');
      }
      if (edition) addText(`${edition}. `);
      if (place && container) addText(`${place}: ${container}. `);
      else if (container) addText(`${container}. `);
    }
    if (link) addText(`${link}.`);
  } else if (style === 'MLA') {
    notes.push('Title Case', 'Full first names', 'vol. / no. / pp. labels');
    const tTitle = toTitleCase(rawTitle);
    if (authorsStr) addText(`${authorsStr}. `);

    if (rec.sourceType === 'journal' || rec.sourceType === 'conference') {
      addText(`"${tTitle}." `);
      if (container) {
        addItalic(toTitleCase(container));
        if (vol) addText(`, vol. ${vol}`);
        if (issue) addText(`, no. ${issue}`);
        if (year && year !== 'n.d.') addText(`, ${year}`);
        if (pages) addText(`, pp. ${pages}`);
        addText('. ');
      }
    } else {
      addItalic(tTitle);
      addText('. ');
      if (edition) addText(`${edition}, `);
      if (container) addText(`${container}, `);
      if (year && year !== 'n.d.') addText(`${year}. `);
    }
    if (link) addText(`${link}.`);
  } else if (style === 'Chicago') {
    notes.push('Author-Date system', 'Title Case', 'Year immediately after author');
    const tTitle = toTitleCase(rawTitle);
    if (authorsStr) addText(`${authorsStr}. ${year}. `);
    else addText(`${tTitle}. ${year}. `);

    if (rec.sourceType === 'journal' || rec.sourceType === 'conference') {
      if (authorsStr) addText(`"${tTitle}." `);
      if (container) {
        addItalic(toTitleCase(container));
        if (vol) addText(` ${vol}`);
        if (issue) addText(`, no. ${issue}`);
        if (pages) addText(`: ${pages}`);
        addText('. ');
      }
    } else {
      if (authorsStr) {
        addItalic(tTitle);
        addText('. ');
      }
      if (edition) addText(`${edition}. `);
      if (place && container) addText(`${place}: ${container}. `);
      else if (container) addText(`${container}. `);
    }
    if (link) addText(`${link}.`);
  } else if (style === 'ChicagoNotes') {
    notes.push('Notes-Bibliography system', 'Year placed after publisher/issue', 'Title Case');
    const tTitle = toTitleCase(rawTitle);
    if (authorsStr) addText(`${authorsStr}. `);

    if (rec.sourceType === 'journal' || rec.sourceType === 'conference') {
      addText(`"${tTitle}." `);
      if (container) {
        addItalic(toTitleCase(container));
        if (vol) addText(` ${vol}`);
        if (issue) addText(`, no. ${issue}`);
        if (year && year !== 'n.d.') addText(` (${year})`);
        if (pages) addText(`: ${pages}`);
        addText('. ');
      }
    } else {
      addItalic(tTitle);
      addText('. ');
      if (edition) addText(`${edition}. `);
      if (place && container) addText(`${place}: ${container}, ${year}. `);
      else if (container) addText(`${container}, ${year}. `);
    }
    if (link) addText(`${link}.`);
  } else if (style === 'IEEE') {
    hangingIndent = false;
    notes.push('Bracketed numeric prefix [N]', 'Initials before surname', 'Quoted article title with comma inside');
    const sTitle = toSentenceCase(rawTitle);
    addText(`[${index + 1}] `);
    if (authorsStr) addText(`${authorsStr}, `);

    if (rec.sourceType === 'journal' || rec.sourceType === 'conference') {
      addText(`"${sTitle}," `);
      if (container) {
        addItalic(toTitleCase(container));
        if (vol) addText(`, vol. ${vol}`);
        if (issue) addText(`, no. ${issue}`);
        if (pages) addText(`, pp. ${pages}`);
        if (year && year !== 'n.d.') addText(`, ${year}`);
        addText(link ? ', ' : '.');
      }
    } else {
      addItalic(toTitleCase(rawTitle));
      if (edition) addText(`, ${edition}`);
      addText('. ');
      if (place && container) addText(`${place}: ${container}, ${year}. `);
      else if (container) addText(`${container}, ${year}. `);
    }
    if (link) addText(link);
  } else if (style === 'Vancouver') {
    hangingIndent = false;
    notes.push('Numbered list', 'No periods after initials', 'Compact Year;Vol(Issue):Pages');
    const sTitle = toSentenceCase(rawTitle);
    addText(`${index + 1}. `);
    if (authorsStr) addText(`${authorsStr}. `);
    addText(`${sTitle}. `);

    if (rec.sourceType === 'journal' || rec.sourceType === 'conference') {
      if (container) {
        addText(`${toTitleCase(container)}. ${year}`);
        if (vol) addText(`;${vol}`);
        if (issue) addText(`(${issue})`);
        if (pages) addText(`:${pages}`);
        addText('. ');
      }
    } else {
      if (edition) addText(`${edition}. `);
      if (place && container) addText(`${place}: ${container}; ${year}. `);
      else if (container) addText(`${container}; ${year}. `);
    }
    if (link) addText(link);
  }

  const html = parts.map(p => (p.type === 'italic' ? `<em>${escapeHtml(p.value)}</em>` : escapeHtml(p.value))).join('').replace(/\s+/g, ' ').trim();
  const plain = parts.map(p => p.value).join('').replace(/\s+/g, ' ').trim();
  const markdown = parts.map(p => (p.type === 'italic' ? `*${p.value}*` : p.value)).join('').replace(/\s+/g, ' ').trim();

  return { html, plain, markdown, notes, hangingIndent, parts };
}

export function generateBibTeX(rec, index) {
  const entryType = rec.sourceType === 'journal' ? 'article' : rec.sourceType === 'conference' ? 'inproceedings' : rec.sourceType === 'website' ? 'misc' : 'book';
  const firstAuthorFamily = rec.authors && rec.authors.length > 0 ? rec.authors[0].family.replace(/[^A-Za-z0-9]/g, '') : 'Ref';
  const citeKey = `${firstAuthorFamily}${rec.year || 'nd'}_${index + 1}`;
  const bibAuthors = (rec.authors || []).map(a => (a.isCorporate || !a.given ? `{${a.family}}` : `${a.family}, ${a.given}`)).join(' and ');

  const lines = [`@${entryType}{${citeKey},`];
  if (bibAuthors) lines.push(`  author = {${bibAuthors}},`);
  if (rec.title) lines.push(`  title = {${rec.title}},`);
  if (rec.container) {
    const fieldKey = entryType === 'article' ? 'journal' : entryType === 'inproceedings' ? 'booktitle' : 'publisher';
    lines.push(`  ${fieldKey} = {${rec.container}},`);
  }
  if (rec.publisherPlace && entryType === 'book') lines.push(`  address = {${rec.publisherPlace}},`);
  if (rec.edition) lines.push(`  edition = {${rec.edition}},`);
  if (rec.year) lines.push(`  year = {${rec.year}},`);
  if (rec.volume) lines.push(`  volume = {${rec.volume}},`);
  if (rec.issue) lines.push(`  number = {${rec.issue}},`);
  if (rec.pages) lines.push(`  pages = {${rec.pages.replace(/-/g, '--')}},`);
  if (rec.doiOrUrl) {
    if (/^10\./.test(rec.doiOrUrl)) lines.push(`  doi = {${rec.doiOrUrl}},`);
    else lines.push(`  url = {${rec.doiOrUrl}},`);
  }
  lines.push('}');
  return lines.join('\n');
}

export function splitInputIntoEntries(rawInput) {
  const trimmed = rawInput.trim();
  if (!trimmed) return [];
  if (/\n\s*\n/.test(trimmed)) {
    return trimmed.split(/\n\s*\n/).map(block => block.replace(/\n+/g, ' ').trim()).filter(Boolean);
  }
  const lines = trimmed.split(/\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length > 1) return lines;
  return [trimmed.replace(/\n+/g, ' ')];
}
