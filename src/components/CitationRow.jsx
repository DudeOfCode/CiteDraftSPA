import React from 'react';
import { FORMAT_LABELS } from '../engine.js';
import { formatCitation } from '../formatters.js';

export default function CitationRow({ rec, style, index, copyMode, onCopy }) {
  const formatted = formatCitation(rec, style, index);
  const payload = copyMode === 'markdown' ? formatted.markdown : copyMode === 'html' ? formatted.html : formatted.plain;

  return (
    <div className="format-row">
      <div className="format-head">
        <span className="format-name">{FORMAT_LABELS[style]}</span>
        <button type="button" className="copy-button" onClick={() => onCopy(formatted)} aria-label={`Copy ${FORMAT_LABELS[style]} output`}>
          Copy
        </button>
      </div>
      <p className={formatted.hangingIndent ? 'citation hanging' : 'citation'}>
        {formatted.parts.map((part, partIndex) =>
          part.type === 'italic' ? <em key={partIndex}>{part.value}</em> : <React.Fragment key={partIndex}>{part.value}</React.Fragment>,
        )}
      </p>
      <div className="rules">
        <span className="micro">Rules applied</span>
        {formatted.notes.map((note) => (
          <span className="rule" key={note}>
            {note}
          </span>
        ))}
        <span className="payload-note">Copies as {copyMode === 'html' ? 'HTML markup' : copyMode} · {payload.length} chars</span>
      </div>
    </div>
  );
}
