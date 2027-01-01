// Builds the pages in docs/ from content/*.json. Styles, script and images live in docs/assets/. No dependencies: `node build.mjs`.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = import.meta.dirname;
const read = (n) => JSON.parse(fs.readFileSync(path.join(root, n), 'utf8'));
const site = read('content/site.json');
const cases = read('content/cases.json');
const about = read('content/about.json');
const faq = read('content/faq.json');
const results = read('content/results.json');
const testimonials = read('content/testimonials.json');
const images = read('content/images.json');
const out = path.join(root, 'docs');
const year = new Date().getFullYear();

// The browser runs only this site's own files: no foreign scripts, frames, forms or requests.
const boot = "document.documentElement.classList.add('js')";
const csp = [
  "default-src 'none'",
  `script-src 'self' 'sha256-${createHash('sha256').update(boot).digest('base64')}'`,
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const plain = (s) => s.replace(/\*\*/g, '');
const each = (list, fn) => list.map(fn).join('\n');

function page({ file, title, description, body, base }) {
  const depth = file.split('/').length - 1;
  const r = base ?? '../'.repeat(depth);
  const home = r || './';
  const ctx = { r, home };
  const url = site.url.replace(/\/$/, '');
  const route = file === '404.html' ? '' : file.replace(/index\.html$/, '');
  const link = (to, label, no) => {
    const here = to === route ? ' aria-current="page"' : '';
    return `<li><a href="${to ? r + to : home}"${here}>${label}<sup>/${no}</sup></a></li>`;
  };
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#050505">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${url ? `<meta property="og:url" content="${url}/${route}">
<meta property="og:image" content="${url}/assets/img/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${url}/${route}">` : ''}
${file === '404.html' ? '<meta name="robots" content="noindex">' : ''}
<link rel="icon" href="${r}assets/img/favicon.png">
<link rel="preload" href="${r}assets/fonts/space-grotesk-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r}assets/style.css">
<script>${boot}</script>
<script src="${r}assets/main.js" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="header">
<a class="logo" href="${home}" aria-label="${esc(site.name)}, home"><img src="${r}assets/img/logo.png" width="100" height="112" alt=""></a>
<button class="btn" type="button" data-menu-open aria-haspopup="dialog">Menu</button>
</header>
<dialog class="menu" id="menu" aria-label="Menu">
<div class="menu-top"><span class="logo"><img src="${r}assets/img/logo.png" width="100" height="112" alt=""></span><button class="btn" type="button" data-menu-close>Close</button></div>
<nav aria-label="Main"><ul>
${link('', 'Home', '01')}
${link('about/', 'About', '02')}
${link('cases/', 'Cases', '03')}
${link('contact/', 'Contact', '04')}
</ul></nav>
<div class="menu-bottom">${social()}</div>
<div class="ticker" aria-hidden="true"><div>${'<span>Designing with vision + Leading with purpose +&nbsp;</span>'.repeat(4)}</div></div>
</dialog>
<main id="main" tabindex="-1">
${body(ctx)}
</main>
<footer class="footer">
<div class="wordmark" aria-hidden="true">${esc(site.wordmark)}</div>
<div class="footer-row"><span>©${year} ${esc(site.name)}</span><a href="#top" data-top>Go back to top</a></div>
</footer>
</body>
</html>
`;
  const target = path.join(out, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html.replace(/\n{2,}/g, '\n'));
}

/* ---------- parts ---------- */

function img(ctx, name, { alt = '', sizes = '100vw', eager = false, cls = '' } = {}) {
  const m = images[name];
  if (!m) throw new Error(`No image "${name}" in content/images.json`);
  const src = (w) => `${ctx.r}assets/img/${name}-${w}.webp`;
  return `<img${cls ? ` class="${cls}"` : ''} src="${src(m.sizes.at(-1))}" srcset="${m.sizes.map((w) => `${src(w)} ${w}w`).join(', ')}" sizes="${sizes}" width="${m.w}" height="${m.h}" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`;
}

const ext = (href, label) => `<a class="ext" href="${href}" target="_blank" rel="noopener noreferrer">${label}<span aria-hidden="true"> ↗</span></a>`;
function social() { return `<div class="social">${ext(site.linkedin, 'LinkedIn')}${ext(site.behance, 'Behance')}</div>`; }
const btn = (href, label) => `<a class="btn" href="${href}">${label}</a>`;
const tags = (list) => `<p class="tags">${list.map((t) => `<span>///${esc(t)}</span>`).join(' ')}</p>`;
const bleed = (ctx, name, alt = '') => `<div class="bleed">${img(ctx, name, { alt })}</div>`;

const caseCard = (ctx, c, level = 'h3') => `<a class="case-card reveal" href="${ctx.r}work-single/${c.slug}/">
<div class="cut">${img(ctx, c.images + '-title', { sizes: '(max-width: 760px) 92vw, 46vw' })}</div>
<${level}>${esc(c.title)}</${level}>${tags(c.tags)}</a>`;

const statement = (title, accent, text, side) => `<section class="statement ${side}"><div class="reveal">
<h2>${title} <span class="accent">${accent}</span></h2><p>${text}</p></div></section>`;

const logoImg = (ctx, name, label) => `<img src="${ctx.r}assets/logos/${name}.svg" alt="${label}" loading="lazy">`;
const marquee = (html, cls, label = '') => `<div class="marquee ${cls}"${label ? ` role="group" aria-label="${label}" tabindex="0"` : ''}><div class="track"><div class="set">${html}</div><div class="set" aria-hidden="true">${html}</div></div></div>`;

const logos = (ctx) => marquee([['enabl3', 'Enabl3'], ['sap', 'SAP'], ['instaffo', 'Instaffo'], ['spotify', 'Spotify'], ['trueplay', 'Trueplay'], ['porsche', 'Porsche'], ['merck', 'Merck'], ['senet', 'Senet']]
  .map(([f, l]) => `<div class="logo-cell">${f === 'sap' ? '<span class="logo-text">SAP</span>' : logoImg(ctx, f, l)}</div>`).join(''), 'logos');

const quote = (ctx) => (q) => `<figure class="quote"><div class="quote-logo">${logoImg(ctx, q.logo, '')}</div>
<blockquote>${q.text.map((p) => `<p>${esc(p)}</p>`).join('')}</blockquote>
<figcaption><b>${esc(q.name)}</b><span>///${esc(q.role)}, ${esc(q.company)}</span></figcaption></figure>`;

const faqSection = () => `<section class="wrap split"><h2 class="sticky reveal">Frequently asked questions</h2><div class="faq">
${each(faq, (f) => `<details><summary><h3>${esc(f.q)}</h3><i aria-hidden="true"></i></summary><p>${esc(f.a)}</p></details>`)}
</div></section>`;

const together = (ctx, image) => `<section class="wrap together">
<div class="together-head reveal"><h2>Let's work together</h2>${btn(ctx.r + 'contact/', 'Contact now')}</div>
<div class="together-grid"><p class="reveal">Join forces with a design leader who integrates bold strategy and thoughtful execution to transform your challenges into opportunities.</p>
<div class="cut reveal">${img(ctx, image, { sizes: '(max-width: 760px) 92vw, 40vw' })}</div>
<p class="end reveal">From brand strategy to product design and team mentorship—your vision will find its best expression here.</p></div>
<div class="together-foot reveal"><p>Combining leadership, design, and strategy, I bring a multifaceted approach to elevate your business. Whether it's driving product innovation, establishing a visual identity, or guiding teams to new heights—let's create impactful solutions together.</p>${social()}</div>
</section>`;

const services = [
  ['svc1', 'Product design', 'Web platforms and mobile/desktop applications'],
  ['svc2', 'Organization & management', 'Design departments and teams'],
  ['svc3', 'Consulting and audit', 'Strategic insights'],
  ['svc4', 'Mentorship', 'Professional growth'],
];

/* ---------- pages ---------- */

page({
  file: 'index.html',
  title: 'Oleksandr Yatsenko — Designer, Manager, Mentor, Consultant',
  description: 'Design professional with extensive experience in digital design, team leadership, and consulting. Based in Kyiv, Ukraine.',
  body: (ctx) => `<section class="hero">${img(ctx, 'hero', { eager: true, cls: 'hero-bg' })}
<p class="hero-name">${esc(site.name)}</p>
<h1><span><em>Shaping</em> Design</span> <span><em>Managing</em> Teams</span> <span><em>Driving</em> Success</span></h1>
<div class="hero-foot"><p>Based in UA, Kyiv</p><p>///Designer<wbr>///Manager<wbr>///Mentor<wbr>///Consultant</p></div></section>
<section class="wrap split"><div class="sticky reveal"><h2>About me</h2>${btn(ctx.r + 'about/', 'More details')}</div><div class="prose">
<div class="reveal"><h3>Professional focus</h3><p>I am a versatile design professional with extensive experience in digital design, team leadership, and consulting. My expertise spans managing digital projects, mentoring graphic and product designers, and providing strategic guidance to elevate design impact.</p></div>
<div class="reveal"><h3>Approach &amp; impact</h3><p>I see design as a powerful tool for driving organizational growth and fostering innovation. My work is built around combining diverse design disciplines, guiding teams, and offering strategic support to create cohesive and impactful design solutions.</p></div>
</div></section>
${logos(ctx)}
<section class="wrap"><div class="section-head reveal"><h2>My services</h2><div><p>Providing services in digital product design, design management, strategic consulting, and mentorship to help teams and businesses reach their full potential.</p>${btn(ctx.r + 'about/#capabilities', 'Explore more')}</div></div>
<ol class="services">${each(services, ([i, t, d], n) => `<li class="reveal"><span class="accent">//${n + 1}</span><div><h3>${esc(t)}</h3><p>${d}</p></div><div class="cut">${img(ctx, i, { sizes: '(max-width: 760px) 92vw, 30vw' })}</div></li>`)}</ol></section>
<section class="wrap"><div class="section-head reveal"><h2>Featured cases</h2><div><p>Four product companies where I led design.</p>${btn(ctx.r + 'cases/', 'View all')}</div></div>
<div class="cases">${each(cases, (c) => caseCard(ctx, c))}</div></section>
${statement('Transforming vision into digital', '.reality', 'Combining strategic insight and design mastery to drive business impact across digital experiences.', 'right')}
${bleed(ctx, 'vision')}
<section class="wrap split results"><div class="sticky"><h2 class="sr">Results</h2><div class="cut">${img(ctx, 'results', { alt: 'Stylised portrait of Oleksandr Yatsenko', sizes: '(max-width: 900px) 92vw, 42vw' })}</div><pre class="scramble" aria-hidden="true">${('01/+'.repeat(9) + '\n').repeat(3)}</pre></div>
<dl>${each(results, (x) => `<div class="reveal"><dt><strong>${esc(x.value)}</strong><span>${esc(x.title)}</span></dt><dd>${rich(x.text)}</dd></div>`)}</dl></section>
<section class="quotes"><h2 class="wrap reveal">Trusted by international brands</h2>
${marquee(testimonials.filter((q) => q.row === 1).map(quote(ctx)).join(''), 'quotes-row', 'Testimonials, part one')}
${marquee(testimonials.filter((q) => q.row === 2).map(quote(ctx)).join(''), 'quotes-row back', 'Testimonials, part two')}</section>
${bleed(ctx, 'team')}
${faqSection()}
${together(ctx, 'together')}`,
});

const stack = [['Adobe Creative Apps', 'Designing tool', 95, 1], ['Figma', 'Designing tool', 100], ['Hotjar', 'User behavior analytics', 95], ['Google Analytics', 'Web analytics platform', 95, 1], ['Miro', 'Collaboration tool', 95, 1], ['Jira', 'Project management tool', 95]];
const capabilities = [['svc1', 'Product design', 'Web platforms & mobile/desktop apps'], ['svc2', 'Organization and management', 'Design departments & teams'], ['svc3', 'Outsource consulting and audit', 'Strategic insights'], ['svc4', 'Outsource mentorship for product designers', 'Professional growth']];

page({
  file: 'about/index.html',
  title: 'About — Oleksandr Yatsenko',
  description: 'Crafting impactful design journeys: career, experience, stack and services of Oleksandr Yatsenko, design leader, mentor and consultant.',
  body: (ctx) => `<section class="wrap page-head center"><h1>About me</h1><p>Crafting impactful design journeys</p>${btn('#experience', 'See my experience')}</section>
<div class="wrap tight"><div class="cut wide">${img(ctx, 'together', { eager: true })}</div>
<dl class="stats">${each([['10+', 'Years of experience'], ['100+', 'Completed projects'], ['50M+', 'Users impacted'], ['95%', 'Client satisfaction rate']], ([v, l]) => `<div class="reveal"><dt>${l}</dt><dd>${v}</dd></div>`)}</dl></div>
<section class="wrap intro" id="career">${each(about.intro, (x) => `<div class="split reveal"><h2>${esc(x.title)}</h2><p>${esc(x.text)}</p></div>`)}</section>
<div class="wrap tight triptych"><div class="cut">${img(ctx, 'circuits', { sizes: '33vw' })}</div><div class="cut">${img(ctx, 'hero', { alt: 'Stylised portrait of Oleksandr Yatsenko', sizes: '(max-width: 760px) 92vw, 33vw' })}</div><div class="cut">${img(ctx, 'circuits', { sizes: '33vw' })}</div></div>
<section class="wrap split" id="experience"><h2 class="sticky reveal">Experience</h2><ol class="rows">
${each(about.experience, (x) => `<li class="reveal"><div class="row-head"><h3>${esc(x.company)}</h3><span>${esc(x.years)}</span></div><p class="accent">${esc(x.role)}</p><p>${esc(x.text)}</p></li>`)}</ol></section>
<section class="wrap"><h2 class="reveal">All my stack</h2><ul class="stack">${each(stack, ([n, d, p, hot]) => `<li class="reveal${hot ? ' hot' : ''}"><strong>${p}%</strong><div><h3>${n}</h3><p>${d}</p></div><i${p === 100 ? ' class="full"' : ''} aria-hidden="true"></i></li>`)}</ul></section>
${statement('Agile design', '.management', 'Adapting quickly to market changes while maintaining high design standards and quality.', 'right')}
${bleed(ctx, 'agile')}
<section class="wrap" id="capabilities"><div class="section-head reveal"><h2>Capabilities</h2><div><p>Mastery in crafting, user centric design solutions</p></div></div>
<div class="caps">${each(capabilities, ([i, t, d], n) => `<a class="reveal" href="#service-${n + 1}"><div class="cut">${img(ctx, i, { sizes: '(max-width: 760px) 92vw, 23vw' })}</div><h3>${esc(t)}</h3><p>${esc(d)}</p></a>`)}</div></section>
${each(about.services, (s, n) => `<section class="wrap split" id="service-${n + 1}"><div class="sticky reveal"><h2 class="smaller">${esc(s.title)}</h2><div class="cut thumb">${img(ctx, s.image, { sizes: '(max-width: 900px) 92vw, 26vw' })}</div></div><ul class="rows">
${each(s.items, (x) => `<li class="reveal"><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></li>`)}</ul></section>`)}
${statement('Results-driven', 'approach.', 'Focused on measurable outcomes that align with business goals and user needs.', 'left')}
${bleed(ctx, 'driven')}
${faqSection()}
${together(ctx, 'together2')}`,
});

page({
  file: 'cases/index.html',
  title: 'Selected cases — Oleksandr Yatsenko',
  description: 'A showcase of impactful design solutions, strategic innovations and leadership: Trueplay, Enabl3, Senet, Instaffo.',
  body: (ctx) => `<section class="wrap page-head"><p class="accent">(2014 - 2024)</p><h1>Selected cases</h1><p>A showcase of impactful design solutions, strategic innovations and leadership. Each project highlights my role in driving creative vision and delivering measurable results.</p></section>
<section class="wrap tight cases">${each(cases, (c) => caseCard(ctx, c, 'h2'))}</section>`,
});

page({
  file: 'contact/index.html',
  title: 'Contact — Oleksandr Yatsenko',
  description: 'Hiring for a design role? Contact Oleksandr Yatsenko by email or on LinkedIn.',
  body: (ctx) => `<section class="wrap contact"><div><h1>Ring a bell!</h1><p>Hiring for a design role? Email me or message me on LinkedIn.</p>
<dl><div><dt>Email me</dt><dd><a href="mailto:${site.email}">${site.email}</a></dd></div><div><dt>Follow me</dt><dd>${social()}</dd></div><div><dt>Current location</dt><dd>Kyiv, Ukraine</dd></div></dl></div>
<div class="cut">${img(ctx, 'svc3', { eager: true, sizes: '(max-width: 900px) 92vw, 46vw' })}</div></section>`,
});

const points = (groups) => {
  const titled = groups.filter((g) => g.title);
  const numbered = titled.length > 1;
  return each(groups, (g) => `<div class="group">${g.title ? `<h3>${numbered ? `${titled.indexOf(g) + 1}. ` : ''}${esc(g.title)}:</h3>` : ''}<ul>${each(g.items, (i) => `<li>${rich(i)}</li>`)}</ul></div>`);
};

cases.forEach((c, n) => page({
  file: `work-single/${c.slug}/index.html`,
  title: `${c.title} — case by Oleksandr Yatsenko`,
  description: plain(c.description).slice(0, 155).replace(/\s\S*$/, '…'),
  body: (ctx) => {
    const shot = (i) => `<div class="shot reveal">${img(ctx, `${c.images}-${i}`, { alt: `${c.title} project visuals` })}</div>`;
    const part = (title, groups) => `<section class="wrap split"><h2 class="sticky reveal">${title}</h2><div class="points">${points(groups)}</div></section>`;
    return `<section class="wrap case-head"><div><h1>${esc(c.title)}</h1>${tags(c.tags)}<p>${rich(c.description)}</p></div>
<dl><div><dt>Role</dt><dd>${esc(c.role)}</dd></div><div><dt>${c.year.includes('–') ? 'Years' : 'Year'}</dt><dd>${c.year}</dd></div><div><dt>Domain</dt><dd>${esc(c.domain)}</dd></div><div><dt>Web page</dt><dd>${ext(c.url, 'View now')}</dd></div></dl></section>
<section class="wrap tight"><h2 class="sr">In short</h2><dl class="brief">${each([['Problem', [c.brief.problem]], ['What I did', [c.brief.did]], ['Results', c.brief.result]], ([t, d]) => `<div><dt>${t}</dt>${d.map((x) => `<dd>${rich(x)}</dd>`).join('')}</div>`)}</dl></section>
${shot(1)}
${part('Challenges', c.challenges)}
${shot(c.images === 'tp' ? 2 : 3)}
${part('Solutions', c.solutions)}
${shot(4)}
${part('Results', c.results)}
${marquee('<span>See also <b>More works</b></span>'.repeat(4), 'see-also')}
<section class="wrap tight cases">${each([1, 2].map((k) => cases[(n + k) % cases.length]), (x) => caseCard(ctx, x, 'h2'))}</section>`;
  },
}));

page({
  file: '404.html',
  base: site.basePath,
  title: 'Page not found — Oleksandr Yatsenko',
  description: 'The page you are looking for does not exist.',
  body: (ctx) => `<section class="wrap lost">${img(ctx, 'vision', { eager: true, cls: 'hero-bg' })}<h1>404</h1><h2>Oops, something went wrong.</h2><p>The page you are looking for does not exist or another error occurred.</p>${btn(ctx.home, 'Back to home')}${social()}</section>`,
});

/* ---------- static files ---------- */

fs.writeFileSync(path.join(out, '.nojekyll'), '\n');
if (site.url) {
  const base = site.url.replace(/\/$/, '');
  const routes = ['', 'about/', 'cases/', 'contact/', ...cases.map((c) => `work-single/${c.slug}/`)];
  fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map((r) => `<url><loc>${base}/${r}</loc></url>`).join('')}</urlset>\n`);
}
console.log(`Built ${cases.length + 5} pages into docs/`);
