/* Pure, offline citation engine extracted from CiteCraft Offline. No network, no DOM. */

export const PRESETS = {
  apa: `Vaswani, A., Shazeer, N., Parmar, N., Uszkoreit, J., Jones, L., Gomez, A. N., Kaiser, L., & Polosukhin, I. (2017). Attention is all you need. Advances in Neural Information Processing Systems, 30, 5998-6008. https://doi.org/10.5555/3295222.3295349`,
  harvard: `Bryman, A. and Bell, E., 2015. Business research methods. 4th ed. Oxford: Oxford University Press.`,
  ieee: `[1] Y. LeCun, Y. Bengio, and G. Hinton, "Deep learning," Nature, vol. 521, no. 7553, pp. 436-444, May 2015, doi: 10.1038/nature14539.`,
  mla: `Morrison, Toni. "Unspeakable Things Unspoken: The Afro-American Presence in American Literature." Michigan Quarterly Review, vol. 28, no. 1, 1989, pp. 1-34.`,
  chicago: `Kuhn, Thomas S. 2012. The Structure of Scientific Revolutions. 4th ed. Chicago: University of Chicago Press.`,
  vancouver: `1. World Health Organization. Global tuberculosis report 2023. Geneva: World Health Organization; 2023. 75 p.`,
  batch: `Smith, J. A., & Doe, R. B. (2022). Machine learning applications in clinical diagnostics. Journal of Medical Informatics, 45(3), 210-225. https://doi.org/10.1016/j.jmi.2022.03.004

[2] K. He, X. Zhang, S. Ren, and J. Sun, "Deep residual learning for image recognition," in Proc. IEEE Conf. Comput. Vis. Pattern Recognit. (CVPR), 2016, pp. 770-778, doi: 10.1109/CVPR.2016.90.

Foucault, M., 1977. Discipline and punish: the birth of the prison. New York: Pantheon Books.`
};

export const FORMAT_LABELS = {
  APA: 'APA (7th Edition)',
  Harvard: 'Harvard (Author-Date)',
  MLA: 'MLA (9th Edition)',
  Chicago: 'Chicago (Author-Date)',
  ChicagoNotes: 'Chicago (Notes-Bibliography)',
  IEEE: 'IEEE',
  Vancouver: 'Vancouver (ICMJE)'
};

export function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function cleanPunctuation(str) {
  if (!str) return '';
  return str.replace(/^[\s.,:;()[\]"'\u201c\u201d]+|[\s.,:;()[\]"'\u201c\u201d]+$/g, '').trim();
}

export function toSentenceCase(str) {
  if (!str) return '';
  const trimmed = str.trim();
  return trimmed
    .split(/(\s+)/)
    .map((token, idx, arr) => {
      if (/^\s+$/.test(token)) return token;
      if (/^[A-Z0-9-]{2,}$/.test(token.replace(/[^A-Za-z0-9-]/g, ''))) return token;
      const prevNonSpace = idx >= 2 ? arr[idx - 2] : '';
      const isFirstWord = idx === 0;
      const afterColon = prevNonSpace && /[:?!]$/.test(prevNonSpace);
      if (isFirstWord || afterColon) return token.charAt(0).toUpperCase() + token.slice(1).toLowerCase();
      return token.toLowerCase();
    })
    .join('');
}

export function toTitleCase(str) {
  if (!str) return '';
  const minorWords = new Set(['a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor', 'on', 'at', 'to', 'from', 'by', 'in', 'of', 'with', 'as', 'via', 'into', 'over']);
  const words = str.trim().split(/\s+/);
  return words
    .map((word, idx) => {
      const clean = word.replace(/[^A-Za-z0-9]/g, '');
      if (/^[A-Z0-9]{2,}$/.test(clean)) return word;
      const lower = word.toLowerCase();
      const afterColon = idx > 0 && /[:?!]$/.test(words[idx - 1]);
      if (idx === 0 || idx === words.length - 1 || afterColon || !minorWords.has(lower)) {
        return lower.charAt(0).toUpperCase() + lower.slice(1);
      }
      return lower;
    })
    .join(' ');
}

export function parseSingleAuthor(raw) {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;

  const corpKeywords = /(Organization|University|Institute|Association|Department|Ministry|Committee|Agency|WHO|IEEE|UNESCO|World Bank|Commission)/i;
  if (corpKeywords.test(cleaned) && !cleaned.includes(',')) {
    return { family: cleaned, given: '', isCorporate: true };
  }

  if (cleaned.includes(',')) {
    const parts = cleaned.split(',');
    const family = parts[0].trim();
    const given = parts.slice(1).join(' ').trim();
    return { family, given, isCorporate: false };
  }

  const tokens = cleaned.split(' ');
  if (tokens.length === 1) return { family: tokens[0], given: '', isCorporate: false };

  const lastTok = tokens[tokens.length - 1];
  if (/^[A-Z]{1,4}$/.test(lastTok) && tokens.length === 2 && /^[A-Z][a-z]/.test(tokens[0])) {
    return { family: tokens[0], given: lastTok.split('').join('. ') + '.', isCorporate: false };
  }

  const family = tokens[tokens.length - 1];
  const given = tokens.slice(0, -1).join(' ');
  return { family, given, isCorporate: false };
}

export function parseAuthorsBlock(authorStr, detectedStyle) {
  if (!authorStr) return [];
  let str = authorStr.replace(/\bet\s+al\.?/gi, '').trim();
  str = str.replace(/,\s*$/, '').trim();
  if (!str) return [];

  if (str.includes(';')) {
    return str.split(';').map(s => parseSingleAuthor(s.replace(/^\s*(and|&)\s+/i, ''))).filter(Boolean);
  }

  if (detectedStyle === 'IEEE' || /^[A-Z]\.\s*[A-Za-z-]+,/.test(str)) {
    const parts = str.replace(/,?\s+(and|&)\s+/gi, ', ').split(',').map(s => s.trim()).filter(Boolean);
    return parts.map(parseSingleAuthor).filter(Boolean);
  }

  if (detectedStyle === 'Vancouver' || /^[A-Z][a-zA-Z'-]+\s+[A-Z]{1,3}(?:,|$)/.test(str)) {
    const parts = str.split(',').map(s => s.trim()).filter(Boolean);
    return parts.map(parseSingleAuthor).filter(Boolean);
  }

  const normalized = str.replace(/\s*&\s*/g, ', ').replace(/\s+and\s+/gi, ', ');
  const tokens = normalized.split(',').map(t => t.trim()).filter(Boolean);

  if (tokens.length === 1) {
    const single = parseSingleAuthor(tokens[0]);
    return single ? [single] : [];
  }

  const authors = [];
  let i = 0;
  while (i < tokens.length) {
    const current = tokens[i];
    const next = tokens[i + 1];

    if (next && !current.includes(' ') && (/^([A-Z]\.?\s*)+$/.test(next) || /^[A-Z][a-z]+(\s+[A-Z]\.?)?$/.test(next))) {
      authors.push({ family: current, given: next, isCorporate: false });
      i += 2;
    } else if (next && current.split(' ').length <= 2 && /^([A-Z]\.?\s*)+$/.test(next)) {
      authors.push({ family: current, given: next, isCorporate: false });
      i += 2;
    } else {
      const parsed = parseSingleAuthor(current);
      if (parsed) authors.push(parsed);
      i += 1;
    }
  }

  return authors;
}

export function authorsToEditableString(authors) {
  return authors.map(a => (a.isCorporate || !a.given ? a.family : `${a.family}, ${a.given}`)).join('; ');
}

export function editableStringToAuthors(str) {
  if (!str || !str.trim()) return [];
  return str.split(';').map(s => parseSingleAuthor(s)).filter(Boolean);
}

export function getInitials(given, withPeriods = true, withSpaces = true) {
  if (!given) return '';
  const parts = given.replace(/\./g, ' ').trim().split(/\s+/).filter(Boolean);
  const initials = parts.map(p => p.charAt(0).toUpperCase() + (withPeriods ? '.' : ''));
  return initials.join(withSpaces ? ' ' : '');
}

export function detectCitationStyle(raw) {
  const text = raw.trim();
  const scores = { APA: 0, Harvard: 0, MLA: 0, Chicago: 0, IEEE: 0, Vancouver: 0 };

  if (/^\[\d+\]/.test(text)) scores.IEEE += 6;
  if (/\bvol\.\s*\d+/i.test(text) && /\bpp?\.\s*\d+/i.test(text)) { scores.IEEE += 3; scores.MLA += 2; }
  if (/,\s*"[^"]+",\s*/.test(text)) scores.IEEE += 3;
  if (/\bdoi:\s*10\./i.test(text)) scores.IEEE += 2;

  if (/^\d+\.\s+[A-Z]/.test(text)) scores.Vancouver += 5;
  if (/\b\d{4}\s*;\s*\d+(\(\d+\))?\s*:\s*\d+/.test(text)) scores.Vancouver += 6;
  if (/\b[A-Z][a-z]+\s+[A-Z]{1,3}(?:,|\.)/.test(text)) scores.Vancouver += 3;

  if (/\(\d{4}[a-z]?\)\./.test(text)) scores.APA += 6;
  if (/,\s*&\s+[A-Z]/.test(text)) scores.APA += 3;
  if (/https:\/\/doi\.org\//i.test(text)) scores.APA += 2;
  if (/\b\d+\(\d+\),\s*\d+[-\u2013]\d+/.test(text)) scores.APA += 3;

  if (/,\s*\d{4}[a-z]?\.\s+/.test(text)) scores.Harvard += 5;
  if (/\(\d{4}[a-z]?\)\s+['"A-Z]/.test(text)) scores.Harvard += 4;
  if (/\bAvailable at:\s*http/i.test(text)) scores.Harvard += 5;

  if (/\.\s+"[^"]+\."\s+/.test(text)) scores.MLA += 5;
  if (/,\s*vol\.\s*\d+,\s*no\.\s*\d+,\s*\d{4},\s*pp\./i.test(text)) scores.MLA += 5;

  if (/\.\s+\d{4}\.\s+/.test(text)) scores.Chicago += 5;
  if (/\d+,\s*no\.\s*\d+\s*\(\d{4}\):\s*\d+/.test(text)) scores.Chicago += 6;

  let bestStyle = 'APA';
  let maxScore = -1;
  for (const [style, score] of Object.entries(scores)) {
    if (score > maxScore) { maxScore = score; bestStyle = style; }
  }

  return { detectedStyle: maxScore > 0 ? bestStyle : 'APA', confidence: Math.min(99, Math.max(45, 50 + maxScore * 6)), scores };
}
