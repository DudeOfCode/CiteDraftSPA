import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FORMAT_LABELS, authorsToEditableString, editableStringToAuthors, PRESETS } from './engine.js';
import { parseSingleReference } from './citation.js';
import { formatCitation, generateBibTeX, splitInputIntoEntries } from './formatters.js';
import { loadSession, saveSession } from './services/storage.js';
import { copyText } from './services/clipboard.js';
import { downloadCsvOrText } from './services/download.js';
import Header from './components/Header.jsx';
import InputPanel from './components/InputPanel.jsx';
import OutputPanel from './components/OutputPanel.jsx';
import Toast from './components/Toast.jsx';

const DEFAULTS = {
  input: '',
  references: [],
  activeIndex: 0,
  sourceStyle: 'auto',
  targetFormat: 'APA',
  viewMode: 'single',
  copyMode: 'plain',
  theme: 'light',
  inspectorOpen: false,
};

export default function App() {
  const [state, setState] = useState(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState('');
  const typed = useRef(false);

  const patch = useCallback((next) => setState((prev) => ({ ...prev, ...next })), []);

  useEffect(() => {
    const saved = loadSession();
    if (saved && Array.isArray(saved.references)) {
      setState({ ...DEFAULTS, ...saved });
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    const timer = window.setTimeout(() => saveSession(state), 250);
    return () => window.clearTimeout(timer);
  }, [state, ready]);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  const convert = useCallback((text, sourceStyle) => {
    const entries = splitInputIntoEntries(text);
    const references = entries.map((entry) => parseSingleReference(entry, sourceStyle));
    setState((prev) => ({
      ...prev,
      input: text,
      sourceStyle,
      references,
      activeIndex: prev.activeIndex < references.length ? prev.activeIndex : 0,
    }));
  }, []);

  useEffect(() => {
    if (!typed.current) return undefined;
    const timer = window.setTimeout(() => {
      typed.current = false;
      convert(state.input, state.sourceStyle);
    }, 260);
    return () => window.clearTimeout(timer);
  }, [state.input, state.sourceStyle, convert]);

  const active = state.references[state.activeIndex] || null;
  const styles = useMemo(
    () => (state.viewMode === 'all' ? Object.keys(FORMAT_LABELS) : [state.targetFormat]),
    [state.viewMode, state.targetFormat],
  );

  const payloadFor = (formatted) => {
    if (state.copyMode === 'markdown') return formatted.markdown;
    if (state.copyMode === 'html') return formatted.html;
    return formatted.plain;
  };

  const notify = (message) => setToast(message);

  const copyOne = async (formatted) => {
    const ok = await copyText(payloadFor(formatted));
    notify(ok ? `Copied ${state.copyMode === 'html' ? 'HTML markup' : state.copyMode}.` : 'Copy was blocked. Select the citation text and copy it manually.');
  };

  const allPlain = () =>
    state.references
      .map((rec, index) =>
        styles
          .map((style) => (state.viewMode === 'all' ? `${FORMAT_LABELS[style]}\n` : '') + payloadFor(formatCitation(rec, style, index)))
          .join('\n\n'),
      )
      .join('\n\n');

  const copyAll = async () => {
    const ok = await copyText(allPlain());
    notify(ok ? 'All conversions copied.' : 'Copy was blocked by the browser.');
  };

  const exportTxt = () => {
    downloadCsvOrText('CiteCraft-References.txt', allPlain());
    notify('TXT file exported.');
  };

  const exportBib = () => {
    downloadCsvOrText('CiteCraft-References.bib', state.references.map(generateBibTeX).join('\n\n'));
    notify('BibTeX file exported.');
  };

  const updateActive = (field, value) => {
    setState((prev) => ({
      ...prev,
      references: prev.references.map((rec, index) =>
        index === prev.activeIndex
          ? { ...rec, [field]: field === 'authors' ? editableStringToAuthors(value) : value }
          : rec,
      ),
    }));
  };

  const reparse = () => {
    setState((prev) => ({
      ...prev,
      references: prev.references.map((rec, index) =>
        index === prev.activeIndex ? parseSingleReference(rec.raw, prev.sourceStyle) : rec,
      ),
    }));
    notify('Fields reset to the automatic parse.');
  };

  const clearAll = () => {
    patch({ input: '', references: [], activeIndex: 0 });
    notify('Workspace cleared.');
  };

  return (
    <div className="app-shell">
      <Header theme={state.theme} onToggleTheme={() => patch({ theme: state.theme === 'dark' ? 'light' : 'dark' })} />
      <main className="workspace">
        <section className="intro" aria-labelledby="intro-title">
          <p className="eyebrow">Your offline reference desk</p>
          <h1 id="intro-title">
            Clear citations.
            <br />
            Confident writing.
          </h1>
          <p className="lede">
            Identify, inspect and convert academic references without sending a single word off this device.
          </p>
          <p className="notice">
            No account, server or DOI lookup. Parsing is heuristic: check the extracted fields and your
            institution&rsquo;s style guidance before you submit.
          </p>
        </section>

        <div className="columns">
          <InputPanel
            input={state.input}
            onInput={(value) => {
              typed.current = true;
              patch({ input: value });
            }}
            sourceStyle={state.sourceStyle}
            onSourceStyle={(value) => convert(state.input, value)}
            onPreset={(key) => convert(PRESETS[key], 'auto')}
            onClear={clearAll}
            onConvert={() => convert(state.input, state.sourceStyle)}
            references={state.references}
            active={active}
            activeIndex={state.activeIndex}
            inspectorOpen={state.inspectorOpen}
            onToggleInspector={() => patch({ inspectorOpen: !state.inspectorOpen })}
            onSelectReference={(index) => patch({ activeIndex: Number(index) })}
            onFieldChange={updateActive}
            onReparse={reparse}
          />
          <OutputPanel
            references={state.references}
            styles={styles}
            viewMode={state.viewMode}
            onViewMode={(mode) => patch({ viewMode: mode })}
            targetFormat={state.targetFormat}
            onTargetFormat={(value) => patch({ targetFormat: value })}
            copyMode={state.copyMode}
            onCopyMode={(value) => patch({ copyMode: value })}
            sourceStyle={state.sourceStyle}
            onCopy={copyOne}
            onCopyAll={copyAll}
            onExportTxt={exportTxt}
            onExportBib={exportBib}
            onInspect={(index) => patch({ activeIndex: index, inspectorOpen: true })}
          />
        </div>

        <footer className="site-foot">
          <span>Offline by design</span>
          <span>Your bibliography stays in this browser</span>
          <span>Built with React</span>
        </footer>
      </main>
      <Toast message={toast} onDismiss={() => setToast('')} />
    </div>
  );
}
