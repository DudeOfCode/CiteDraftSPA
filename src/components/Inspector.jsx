import React from 'react';
import { authorsToEditableString } from '../engine.js';

const FIELDS = [
  ['year', 'Year'],
  ['authors', 'Authors (Family, Given; Family, Given)'],
  ['title', 'Title'],
  ['container', 'Journal / publisher / conference'],
  ['publisherPlace', 'Publisher place'],
  ['edition', 'Edition'],
  ['volume', 'Volume'],
  ['issue', 'Issue'],
  ['pages', 'Pages'],
  ['doiOrUrl', 'DOI or URL'],
];

const WIDE = new Set(['title', 'container', 'authors', 'doiOrUrl']);

export default function Inspector({ open, onToggle, references, active, activeIndex, onSelectReference, onFieldChange, onReparse }) {
  return (
    <div className="inspector">
      <button type="button" className="inspector-toggle" aria-expanded={open} onClick={onToggle}>
        Field inspector
        <span aria-hidden="true">{open ? '\u2212' : '+'}</span>
      </button>

      {open ? (
        <div className="inspector-body">
          {active ? (
            <>
              <div className="field">
                <label htmlFor="active-reference">Editing reference</label>
                <select id="active-reference" value={activeIndex} onChange={(event) => onSelectReference(event.target.value)}>
                  {references.map((rec, index) => (
                    <option key={rec.id} value={index}>
                      #{index + 1} — {rec.title || rec.raw.slice(0, 60)}
                    </option>
                  ))}
                </select>
              </div>
              <button type="button" className="button subtle small" onClick={onReparse}>
                Reparse / discard manual edits
              </button>
              <div className="field">
                <label htmlFor="source-type">Source type</label>
                <select id="source-type" value={active.sourceType} onChange={(event) => onFieldChange('sourceType', event.target.value)}>
                  <option value="journal">Journal article</option>
                  <option value="book">Book / monograph</option>
                  <option value="conference">Conference paper</option>
                  <option value="website">Website / report</option>
                </select>
              </div>
              <div className="field-grid">
                {FIELDS.map(([key, label]) => (
                  <div className={WIDE.has(key) ? 'field wide' : 'field'} key={key}>
                    <label htmlFor={`field-${key}`}>{label}</label>
                    <input
                      id={`field-${key}`}
                      value={key === 'authors' ? authorsToEditableString(active.authors) : active[key] || ''}
                      onChange={(event) => onFieldChange(key, event.target.value)}
                    />
                  </div>
                ))}
              </div>
              <p className="hint">Edits apply to every output format immediately and are saved in this browser.</p>
            </>
          ) : (
            <p className="empty-hint">No references loaded yet.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
