'use client';
import React from 'react';
import { Moon, Sun } from 'lucide-react';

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
      {theme === 'dark' ? <Sun size={20} strokeWidth={1.5} aria-hidden="true" /> : <Moon size={20} strokeWidth={1.5} aria-hidden="true" />}
    </button>
  );
}
