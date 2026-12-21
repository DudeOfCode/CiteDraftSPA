import React from 'react';

export default function Header({ theme, onToggleTheme }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">Cc</span>
          <span className="brand-text">
            <strong>CiteCraft</strong>
            <span className="brand-sub">Offline reference converter</span>
          </span>
          <span className="offline-pill">Offline</span>
        </div>
        <button type="button" className="ghost-button" onClick={onToggleTheme} aria-label="Toggle colour theme">
          <span aria-hidden="true">{theme === 'dark' ? '\u2600' : '\u263E'}</span>
          {theme === 'dark' ? 'Light' : 'Dark'}
        </button>
      </div>
    </header>
  );
}
