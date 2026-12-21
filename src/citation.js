import { cleanPunctuation, detectCitationStyle, escapeHtml, getInitials, parseAuthorsBlock, toSentenceCase, toTitleCase } from './engine.js';

export function parseSingleReference(rawText, overrideStyle = 'auto') {
  const raw = rawText.trim();
  const detection = detectCitationStyle(raw);
  const activeStyle = overrideStyle !== 'auto' ? overrideStyle : detection.detectedStyle;

  const record = {
    id: 'ref_' + Math.random().toString(36).slice(2, 9),
    raw,
    detectedStyle: detection.detectedStyle,
    confidence: detection.confidence,
    sourceType: 'journal',
    authors: [],
    year: '',
    title: '',
    container: '',
    publisherPlace: '',
    edition: '',
    volume: '',
    issue: '',
    pages: '',
    doiOrUrl: ''
  };

  let working = raw;
  working = working.replace(/^\[\d+\]\s*/, '').replace(/^\d+\.\s+(?=[A-Z])/, '').trim();

  const doiMatch = working.match(/(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)/i);
  if (doiMatch) {
    record.doiOrUrl = doiMatch[1].replace(/[.,;]+$/, '');
    working = working.replace(doiMatch[0], '').trim();
  } else {
    const urlMatch = working.match(/(?:Available at:\s*)?(https?:\/\/[^\s<>()]+[^\s.,;<>()])/i);
    if (urlMatch) {
      record.doiOrUrl = urlMatch[1];
      working = working.replace(urlMatch[0], '').trim();
    }
  }

  working = working.replace(/\[?Accessed\s+[^\].]+\]?\.?/gi, '').trim();

  const edMatch = working.match(/\b(\d+(?:st|nd|rd|th)\s+ed(?:n|ition)?\.?)/i);
  if (edMatch) {
    record.edition = edMatch[1].replace(/\.$/, '');
    working = working.replace(edMatch[0], ' ').replace(/\s{2,}/g, ' ').trim();
  }

  const vancVolMatch = working.match(/;\s*(\d+)(?:\(([^)]+)\))?\s*:\s*([0-9e\u2013-]+)/);
  const apaVolMatch = working.match(/\b(\d+)\s*\(([^)]+)\)\s*[,:]\s*(?:pp?\.\s*)?([0-9e\u2013-]+)/);
  const labeledVolMatch = working.match(/\bvol\.\s*(\d+)(?:,\s*no\.\s*([^,]+))?(?:,\s*pp?\.\s*([0-9e\u2013-]+))?/i);
  const chicagoVolMatch = working.match(/\b(\d+),\s*no\.\s*([^\s(]+)\s*\((\d{4})\):\s*([0-9e\u2013-]+)/i);
  const volPagesOnlyMatch = working.match(/,\s*(\d{1,4})\s*,\s*([0-9]{1,6}[-\u2013][0-9]{1,6})\b/);
  const pagesOnlyMatch = working.match(/\bpp?\.\s*([0-9e\u2013-]+)\b/i);

  if (chicagoVolMatch) {
    record.volume = chicagoVolMatch[1];
    record.issue = chicagoVolMatch[2];
    record.year = chicagoVolMatch[3];
    record.pages = chicagoVolMatch[4].replace(/\u2013/g, '-');
    working = working.replace(chicagoVolMatch[0], '').trim();
  } else if (vancVolMatch) {
    record.volume = vancVolMatch[1];
    record.issue = vancVolMatch[2] || '';
    record.pages = vancVolMatch[3].replace(/\u2013/g, '-');
    working = working.replace(vancVolMatch[0], '').trim();
  } else if (apaVolMatch) {
    record.volume = apaVolMatch[1];
    record.issue = apaVolMatch[2];
    record.pages = apaVolMatch[3].replace(/\u2013/g, '-');
    working = working.replace(apaVolMatch[0], '').trim();
  } else if (labeledVolMatch) {
    record.volume = labeledVolMatch[1];
    record.issue = labeledVolMatch[2] || '';
    record.pages = labeledVolMatch[3] ? labeledVolMatch[3].replace(/\u2013/g, '-') : '';
    working = working.replace(labeledVolMatch[0], '').trim();
  } else if (volPagesOnlyMatch) {
    record.volume = volPagesOnlyMatch[1];
    record.pages = volPagesOnlyMatch[2].replace(/\u2013/g, '-');
    working = working.replace(volPagesOnlyMatch[0], '').trim();
  } else if (pagesOnlyMatch) {
    record.pages = pagesOnlyMatch[1].replace(/\u2013/g, '-');
    working = working.replace(pagesOnlyMatch[0], '').trim();
  }

  if (!record.year) {
    const parenYear = working.match(/\((?:[A-Za-z]+\.?\s+)?(\d{4}[a-z]?|n\.d\.)\)/i);
    const standaloneYear = working.match(/(?:^|[.,;\s])(\d{4}[a-z]?)(?:[.,;\s]|$)/);
    if (parenYear) {
      record.year = parenYear[1];
      const yearIdx = working.indexOf(parenYear[0]);
      const beforeYear = working.slice(0, yearIdx).trim();
      const afterYear = working.slice(yearIdx + parenYear[0].length).replace(/^[.,:\s]+/, '').trim();
      if (beforeYear.length > 1 && afterYear.length > 2) {
        record.authors = parseAuthorsBlock(beforeYear, activeStyle);
        working = afterYear;
      } else {
        working = working.replace(parenYear[0], ' ').trim();
      }
    } else if (standaloneYear) {
      record.year = standaloneYear[1];
      const yearIdx = working.indexOf(standaloneYear[0]);
      const beforeYear = working.slice(0, yearIdx).trim();
      const afterYear = working.slice(yearIdx + standaloneYear[0].length).replace(/^[.,:\s]+/, '').trim();
      if (beforeYear.length > 1 && afterYear.length > 2 && !beforeYear.includes('"')) {
        record.authors = parseAuthorsBlock(beforeYear, activeStyle);
        working = afterYear;
      } else {
        working = working.replace(standaloneYear[0], ' ').trim();
      }
    }
  }

  if (record.authors.length === 0) {
    const quoteMatch = working.match(/^(.*?)[.,]\s*["\u201c]([^"\u201d]+)["\u201d][.,]?\s*(.*)$/);
    if (quoteMatch) {
      record.authors = parseAuthorsBlock(quoteMatch[1], activeStyle);
      record.title = cleanPunctuation(quoteMatch[2]);
      working = quoteMatch[3].trim();
    } else {
      const sentences = working.split(/\.\s+/).map(s => s.trim()).filter(Boolean);
      if (sentences.length >= 2) {
        record.authors = parseAuthorsBlock(sentences[0], activeStyle);
        working = sentences.slice(1).join('. ');
      }
    }
  }

  if (!record.title) {
    const quotedTitle = working.match(/^["\u201c]([^"\u201d]+)["\u201d][.,]?\s*(.*)$/);
    if (quotedTitle) {
      record.title = cleanPunctuation(quotedTitle[1]);
      working = quotedTitle[2].trim();
    } else {
      const parts = working.split(/\.\s+/).map(s => cleanPunctuation(s)).filter(Boolean);
      if (parts.length >= 2) {
        record.title = parts[0];
        working = parts.slice(1).join('. ');
      } else if (parts.length === 1) {
        record.title = parts[0];
        working = '';
      }
    }
  }

  working = working.replace(/^(?:in\s+)?(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?,?\s*/i, '');
  working = working.replace(/,\s*(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*$/i, '');
  working = cleanPunctuation(working);

  const placePubMatch = working.match(/^([A-Z][A-Za-z\s,.-]{1,35}):\s*([^.;]+)$/);
  if (placePubMatch) {
    record.publisherPlace = cleanPunctuation(placePubMatch[1]);
    record.container = cleanPunctuation(placePubMatch[2]);
  } else if (working) {
    record.container = working.replace(/^in\s+/i, '').trim();
  }

  if (/proc\.|conference|symposium|workshop|proceedings/i.test(record.container)) {
    record.sourceType = 'conference';
  } else if (record.volume || record.issue) {
    record.sourceType = 'journal';
  } else if (record.doiOrUrl && /^https?:\/\//i.test(record.doiOrUrl) && !record.publisherPlace) {
    record.sourceType = 'website';
  } else {
    record.sourceType = 'book';
  }

  return record;
}

export function formatDoiUrl(doiOrUrl, style) {
  if (!doiOrUrl) return '';
  const isDoi = /^10\.\d{4,9}\//.test(doiOrUrl);
  if (style === 'IEEE') return isDoi ? `doi: ${doiOrUrl}.` : `[Online]. Available: ${doiOrUrl}`;
  if (style === 'Harvard') return isDoi ? `Available at: https://doi.org/${doiOrUrl}` : `Available at: ${doiOrUrl}`;
  if (style === 'Vancouver') return isDoi ? `doi:${doiOrUrl}` : `Available from: ${doiOrUrl}`;
  return isDoi ? `https://doi.org/${doiOrUrl}` : doiOrUrl;
}

export function formatAuthorsForStyle(authors, style) {
  if (!authors || authors.length === 0) return '';

  const formatOne = (a, idx) => {
    if (a.isCorporate || !a.given) return a.family;
    switch (style) {
      case 'APA': return `${a.family}, ${getInitials(a.given, true, true)}`;
      case 'Harvard': return `${a.family}, ${getInitials(a.given, true, false)}`;
      case 'MLA': return idx === 0 ? `${a.family}, ${a.given}` : `${a.given} ${a.family}`;
      case 'Chicago':
      case 'ChicagoNotes': return idx === 0 ? `${a.family}, ${a.given}` : `${a.given} ${a.family}`;
      case 'IEEE': return `${getInitials(a.given, true, true)} ${a.family}`;
      case 'Vancouver': return `${a.family} ${getInitials(a.given, false, false)}`;
      default: return `${a.family}, ${a.given}`;
    }
  };

  if (style === 'APA') {
    if (authors.length === 1) return formatOne(authors[0], 0);
    if (authors.length <= 20) {
      const list = authors.map((a, i) => formatOne(a, i));
      return `${list.slice(0, -1).join(', ')}, & ${list[list.length - 1]}`;
    }
    const first19 = authors.slice(0, 19).map((a, i) => formatOne(a, i));
    return `${first19.join(', ')}, . . . ${formatOne(authors[authors.length - 1], authors.length - 1)}`;
  }

  if (style === 'Harvard') {
    if (authors.length === 1) return formatOne(authors[0], 0);
    if (authors.length <= 3) {
      const list = authors.map((a, i) => formatOne(a, i));
      return `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
    }
    return `${formatOne(authors[0], 0)} et al.`;
  }

  if (style === 'MLA') {
    if (authors.length === 1) return formatOne(authors[0], 0);
    if (authors.length === 2) return `${formatOne(authors[0], 0)}, and ${formatOne(authors[1], 1)}`;
    return `${formatOne(authors[0], 0)}, et al.`;
  }

  if (style === 'Chicago' || style === 'ChicagoNotes') {
    if (authors.length === 1) return formatOne(authors[0], 0);
    if (authors.length <= 3) {
      const list = authors.map((a, i) => formatOne(a, i));
      return `${list.slice(0, -1).join(', ')}, and ${list[list.length - 1]}`;
    }
    return `${formatOne(authors[0], 0)} et al.`;
  }

  if (style === 'IEEE') {
    if (authors.length === 1) return formatOne(authors[0], 0);
    if (authors.length <= 6) {
      const list = authors.map((a, i) => formatOne(a, i));
      return `${list.slice(0, -1).join(', ')}, and ${list[list.length - 1]}`;
    }
    return `${formatOne(authors[0], 0)} et al.`;
  }

  if (style === 'Vancouver') {
    if (authors.length <= 6) return authors.map((a, i) => formatOne(a, i)).join(', ');
    return `${authors.slice(0, 6).map((a, i) => formatOne(a, i)).join(', ')}, et al`;
  }

  return authors.map((a, i) => formatOne(a, i)).join(', ');
}
