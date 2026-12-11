'use client';
import { useEffect } from 'react';

// Revela tarjetas, pasos y cifras al entrar en pantalla, con retraso escalonado. Sin JS el contenido queda visible.
export default function Reveal() {
  useEffect(() => {
    const root = document.querySelector('.lp');
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const els = [...root.querySelectorAll('.lp-card, .lp-steps li, .lp-stats-grid > div')];
    root.classList.add('lp-js');
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const sibs = [...e.target.parentElement.children];
      e.target.style.transitionDelay = `${Math.min(sibs.indexOf(e.target), 5) * 80}ms`;
      e.target.classList.add('in'); io.unobserve(e.target);
      setTimeout(() => { e.target.style.transitionDelay = ''; }, 1200);
    }), { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    els.forEach((el) => io.observe(el));
    return () => { io.disconnect(); root.classList.remove('lp-js'); };
  }, []);
  return null;
}
