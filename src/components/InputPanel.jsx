import React from 'react';
import { FORMAT_LABELS, PRESETS, authorsToEditableString } from '../engine.js';
import Inspector from './Inspector.jsx';

const SOURCE_OPTIONS = ['auto', ...Object.keys(FORMAT_LABELS).filter((key) => key !== 'ChicagoNotes')];

const TYPE_LABELS = {
  journal: 'Journal article',
  book: 'Book / monograph',
  conference: 'Conference paper',
  website: 'Website / report',
};

function chipsFor(rec) {
  if (!rec) return [];
  return [
    ['Authors', authorsToEditableString(rec.authors)],
    ['Year', rec.year],
    ['Title', rec.title],
    ['Source', rec.container],
    ['Vol / issue', rec.volume + (rec.issue ? `(${rec.issue})` : '')],
    ['Pages', rec.pages],
    ['DOI / URL', rec.doiOrUrl],
  ].filter(([, value]) => value);
}

export default function InputPanel(props) {
  const {
    input, onInput, sourceStyle, onSourceStyle, onPreset, onClear, onConvert,
    references, active, activeIndex, inspectorOpen, onToggleInspector,
    onSelectReference, onFieldChange, onReparse,
  } = props;

  const chips = chipsFor(active);

  return (
    <section className="card input-card" aria-labelledby="input-heading">
      <div className="card-head">
        <h2 id="input-heading">
          <span className="step">01</span> Reference input
        </h2>
        <span className="micro">Runs on this device</span>
      </div>

      <div className="field">
        <label htmlFor="source-style">Source style</label>
        <select id="source-style" value={sourceStyle} onChange={(event) => onSourceStyle(event.target.value)}>
          {SOURCE_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option === 'auto' ? 'Detect automatically' : option}
            </option>
          ))}
        </select>
      </div>

      <div className="presets" role="group" aria-label="Sample references">
        <span className="micro">Try a sample</span>
        <div className="preset-row">
          {Object.keys(PRESETS).map((key) => (
            <button key={key} type="button" className="chip-button" onClick={() => onPreset(key)}>
              {key === 'batch' ? 'Mixed batch' : key.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="citation-input">Paste one reference or a whole bibliography</label>
        <textarea
          id="citation-input"
          value={input}
          onChange={(event) => onInput(event.target.value)}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') onConvert();
          }}
          rows={9}
          placeholder="Paste an APA, Harvard, MLA, Chicago, IEEE or Vancouver entry…"
          spellCheck="false"
        />
        <p className="hint">
          Separate entries with a blank line. Without blank lines, each line is treated as its own reference.
          Press Ctrl / Cmd + Enter to convert.
        </p>
      </div>

      <div className="button-row">
        <button type="button" className="button subtle" onClick={onClear}>
          Clear
        </button>
        <button type="button" className="button primary" onClick={onConvert}>
          Identify and convert
        </button>
      </div>

      {active ? (
        <>
          <div className="detection" aria-live="polite">
            <span className={`badge badge-${sourceStyle === 'auto' ? active.detectedStyle : sourceStyle}`}>
              {sourceStyle === 'auto' ? `Detected: ${active.detectedStyle} · ${active.confidence}%` : `Manual: ${sourceStyle}`}
            </span>
            <span className="type-pill">{TYPE_LABELS[active.sourceType] || 'Reference'}</span>
            <span className="micro">{references.length} reference{references.length === 1 ? '' : 's'} parsed</span>
          </div>
          <div className="chips">
            {chips.map(([label, value]) => (
              <span className="chip" key={label}>
                <b>{label}</b>
                {value}
              </span>
            ))}
          </div>
        </>
      ) : (
        <p className="empty-hint">Paste a reference or load a sample to see the detected fields.</p>
      )}

      <Inspector
        open={inspectorOpen}
        onToggle={onToggleInspector}
        references={references}
        active={active}
        activeIndex={activeIndex}
        onSelectReference={onSelectReference}
        onFieldChange={onFieldChange}
        onReparse={onReparse}
      />
    </section>
  );
}
