import React from 'react';
import { FORMAT_LABELS } from '../engine.js';
import CitationRow from './CitationRow.jsx';

export default function OutputPanel(props) {
  const {
    references, styles, viewMode, onViewMode, targetFormat, onTargetFormat,
    copyMode, onCopyMode, sourceStyle, onCopy, onCopyAll, onExportTxt, onExportBib, onInspect,
  } = props;

  const hasReferences = references.length > 0;

  return (
    <section className="card output-card" aria-labelledby="output-heading">
      <div className="card-head">
        <h2 id="output-heading">
          <span className="step">02</span> Converted references
        </h2>
        <span className="micro">7 formats</span>
      </div>

      <div className="segmented" role="tablist" aria-label="Conversion view">
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'single'}
          className={viewMode === 'single' ? 'selected' : ''}
          onClick={() => onViewMode('single')}
        >
          Single style
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'all'}
          className={viewMode === 'all' ? 'selected' : ''}
          onClick={() => onViewMode('all')}
        >
          All styles at once
        </button>
      </div>

      <div className="controls-grid">
        <div className="field">
          <label htmlFor="target-format">Target format</label>
          <select
            id="target-format"
            value={targetFormat}
            disabled={viewMode === 'all'}
            onChange={(event) => onTargetFormat(event.target.value)}
          >
            {Object.entries(FORMAT_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="copy-mode">Copy / TXT representation</label>
          <select id="copy-mode" value={copyMode} onChange={(event) => onCopyMode(event.target.value)}>
            <option value="plain">Plain text</option>
            <option value="markdown">Markdown (italic markers)</option>
            <option value="html">HTML markup (escaped text)</option>
          </select>
        </div>
      </div>

      <div className="button-row export-row">
        <button type="button" className="button subtle" disabled={!hasReferences} onClick={onCopyAll}>
          Copy all
        </button>
        <button type="button" className="button subtle" disabled={!hasReferences} onClick={onExportTxt}>
          Export .txt
        </button>
        <button type="button" className="button subtle" disabled={!hasReferences} onClick={onExportBib}>
          Export .bib
        </button>
      </div>

      {!hasReferences ? (
        <div className="empty-state">
          <span className="quote-mark" aria-hidden="true">“</span>
          <h3>Your bibliography starts here</h3>
          <p>Paste a reference on the left, or load one of the samples, to see seven citation formats at once.</p>
        </div>
      ) : (
        <ol className="reference-list">
          {references.map((rec, index) => (
            <li className="reference" key={rec.id}>
              <div className="reference-head">
                <strong>Reference #{index + 1}</strong>
                <span className={`badge badge-${sourceStyle === 'auto' ? rec.detectedStyle : sourceStyle}`}>
                  {sourceStyle === 'auto' ? rec.detectedStyle : sourceStyle}
                </span>
                <button type="button" className="link-button" onClick={() => onInspect(index)}>
                  Edit fields
                </button>
              </div>
              {styles.map((style) => (
                <CitationRow key={style} rec={rec} style={style} index={index} copyMode={copyMode} onCopy={onCopy} />
              ))}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
