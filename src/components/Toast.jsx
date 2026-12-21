import React, { useEffect } from 'react';

export default function Toast({ message, onDismiss }) {
  useEffect(() => {
    if (!message) return undefined;
    const timer = window.setTimeout(onDismiss, 3200);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);

  return (
    <div className={message ? 'toast visible' : 'toast'} role="status" aria-live="polite">
      {message}
    </div>
  );
}
