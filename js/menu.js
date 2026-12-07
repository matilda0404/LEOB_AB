/*
 * Hamburgarmenyn (mobil < 700 px): öppna/stäng, stäng vid länkklick,
 * klick utanför, Escape och när fönstret blir bredare.
 */
import { isMobile } from './config.js';
import { $, $$ } from './util.js';

export function initMenu() {
  const nav = $('header.top nav');
  const burger = nav && nav.querySelector('.burger');
  if (!burger) return;

  const setOpen = (open) => {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
  };

  burger.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(!nav.classList.contains('open'));
  });
  $$('header.top nav .links a').forEach((link) =>
    link.addEventListener('click', () => setOpen(false)),
  );
  document.addEventListener('click', (e) => {
    if (!nav.contains(e.target)) setOpen(false);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setOpen(false);
  });
  addEventListener('resize', () => {
    if (!isMobile()) setOpen(false);
  });
}
