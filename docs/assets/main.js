const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Menu
const menu = document.getElementById('menu');
document.querySelector('[data-menu-open]').addEventListener('click', () => {
  menu.showModal();
  document.documentElement.classList.add('locked');
});
document.querySelector('[data-menu-close]').addEventListener('click', () => menu.close());
menu.addEventListener('close', () => document.documentElement.classList.remove('locked'));
menu.addEventListener('click', (e) => { if (e.target.closest('nav a[aria-current]')) { e.preventDefault(); menu.close(); scrollTo({ top: 0 }); } });

// Header hides on the way down, returns on the way up
const header = document.querySelector('.header');
let last = scrollY;
addEventListener('scroll', () => {
  if (Math.abs(scrollY - last) < 6) return;
  header.classList.toggle('away', scrollY > last && scrollY > 120);
  last = scrollY;
}, { passive: true });
header.addEventListener('focusin', () => header.classList.remove('away'));

document.querySelector('[data-top]').addEventListener('click', (e) => {
  e.preventDefault();
  scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
});

// Blocks fade in once
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('in'); seen.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.reveal').forEach((el) => {
  // What is on screen at load is shown at once
  if (el.getBoundingClientRect().top < innerHeight) el.classList.remove('reveal');
  else seen.observe(el);
});

// Decorative code under the portrait
const code = document.querySelector('.scramble');
if (code && !reduced.matches) {
  const chars = '01/+·#<>';
  let timer;
  new IntersectionObserver(([e]) => {
    clearInterval(timer);
    if (e.isIntersecting) timer = setInterval(() => {
      code.textContent = code.textContent.replace(/[^\n]/g, (c) => (Math.random() < 0.15 ? chars[Math.floor(Math.random() * chars.length)] : c));
    }, 120);
  }).observe(code);
}

// "View" pill follows the mouse over case covers
if (matchMedia('(hover: hover) and (pointer: fine)').matches && document.querySelector('.case-card')) {
  const pill = Object.assign(document.createElement('div'), { className: 'pill', textContent: 'View' });
  pill.setAttribute('aria-hidden', 'true');
  document.body.append(pill);
  const follow = (e) => {
    pill.classList.toggle('on', !!e.target.closest?.('.case-card .cut'));
    pill.style.translate = `${e.clientX}px ${e.clientY}px`;
  };
  addEventListener('pointermove', follow, { passive: true });
  addEventListener('scroll', () => pill.classList.remove('on'), { passive: true });
}
