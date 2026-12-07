/*
 * Hamburgarmenyn (mobil < 700 px): öppna/stäng, stäng vid länkklick,
 * klick utanför, Escape och när fönstret blir bredare.
 */
export function initMenu() {
  const nav = document.querySelector('header.top nav');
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
  nav
    .querySelectorAll('.links a')
    .forEach((link) => link.addEventListener('click', () => setOpen(false)));
  document.addEventListener('click', (e) => {
    if (!nav.contains(e.target)) setOpen(false);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setOpen(false);
  });
  addEventListener('resize', () => {
    if (innerWidth >= 700) setOpen(false);
  });
}
