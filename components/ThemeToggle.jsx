'use client';
import React from 'react';

const SUN = 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4';
const MOON = 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z';

// El tema vive en <html data-theme>. El script del <head> lo fija antes de pintar (sin parpadeo):
// usa la preferencia guardada o, si no hay, la del sistema.
export function useTheme() {
  const [theme, setTheme] = React.useState('light');
  React.useEffect(() => { setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'); }, []);
  const toggle = React.useCallback(() => {
    const n = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = n;
    try { localStorage.setItem('ic360-theme', n); } catch {}
    setTheme(n);
  }, []);
  return [theme, toggle];
}

export default function ThemeToggle({ className = 'btn btn-secondary btn-icon', style }) {
  const [theme, toggle] = useTheme();
  const label = theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  return (
    <button type="button" className={className} style={style} onClick={toggle} title={label} aria-label={label}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d={theme === 'dark' ? SUN : MOON} /></svg>
    </button>
  );
}
