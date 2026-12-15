// Builds the static site into ./site from ./src.
// Usage: node build.mjs
// Edit src/site.config.json (contact details, form, analytics) and src/content.json (products, team, FAQ),
// then run this script. Files in site/assets are edited directly and are not touched by the build.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const src = join(root, 'src');
const out = join(root, 'site');
const cfg = JSON.parse(readFileSync(join(src, 'site.config.json'), 'utf8'));
const content = JSON.parse(readFileSync(join(src, 'content.json'), 'utf8'));
const year = new Date().getFullYear();
const today = new Date().toLocaleDateString('en-CA');
// The site's public address: SITE_URL if set (the GitHub Pages workflow sets it), else the address Netlify
// or Vercel gives the build, else siteUrl from the config. Canonical links, share images and the sitemap use it.
const hostUrl = process.env.SITE_URL
  || (process.env.NETLIFY === 'true' && process.env.URL)
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL && 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL)
  || cfg.siteUrl;
const base = hostUrl.replace(/\/$/, '');
const basePath = new URL(base + '/').pathname; // "/" on a domain of its own, "/repo-name/" on a GitHub project page

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const jsonScript = o => JSON.stringify(o).replace(/</g, '\\u003c');
const digits = s => String(s).replace(/[^\d]/g, '');
const waLink = (text = 'Hi Jaito Labs, I would like to talk about a project.') => `https://wa.me/${digits(cfg.whatsapp)}?text=${encodeURIComponent(text)}`;
const icon = (id, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="#${esc(id)}"/></svg>`;
const arrow = '<svg class="arr" aria-hidden="true"><use href="#i-arrow"/></svg>';

// Partials: src/partials/name.html, included in pages as {{> name}}
const partials = Object.fromEntries(readdirSync(join(src, 'partials')).filter(f => f.endsWith('.html'))
  .map(f => [f.replace(/\.html$/, ''), readFileSync(join(src, 'partials', f), 'utf8').trim()]));

const sampleNote = (list, where) => cfg.showSampleNotes && list.some(x => x.sample)
  ? `<p class="sample-note">Sample entries: replace them with your own in ${where}.</p>` : '';

// Generated blocks, used in pages as {{name}}
const liveStatus = s => /^live/i.test(s || '');
const productCard = w => {
  const cat = w.category || w.type || '';
  return `<article class="work-card" data-type="${esc(cat)}">
  <div class="wc-art ${w.featured ? 'is-product' : ''}">${icon(w.icon || 'i-cube')}${w.status ? `<span class="pstatus${liveStatus(w.status) ? ' is-live' : ''}">${esc(w.status)}</span>` : ''}${w.sample ? '<span class="sample">Sample</span>' : ''}</div>
  <div class="wc-body">
    <span class="wc-type">${esc(cat)}</span>
    <h3>${esc(w.title)}</h3>
    <p>${esc(w.summary)}</p>
    ${w.built ? `<details class="wc-more"><summary>What's built</summary><p>${esc(w.built)}</p></details>` : ''}
    <ul class="tags">${(w.tags || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    ${w.link ? `<a class="wc-link" href="${esc(w.link)}">${esc(w.linkLabel || 'Visit')}${arrow}</a>` : ''}
  </div>
</article>`;
};
const products = content.products || [];
const categories = [...new Set(products.map(p => p.category || p.type).filter(Boolean))];
const featured = products.filter(p => p.featured).concat(products.filter(p => !p.featured)).slice(0, 3);

const contactItems = () => {
  const items = [[ 'i-mail', 'Email', `<a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a>` ]];
  if (cfg.phone) items.push(['i-phone', 'Phone', `<a href="tel:${esc(cfg.phone.replace(/\s/g, ''))}">${esc(cfg.phone)}</a>`]);
  if (cfg.whatsapp) items.push(['i-chat', 'WhatsApp', `<a href="${esc(waLink())}">Chat on WhatsApp</a>`]);
  const place = cfg.address || cfg.city;
  if (place) items.push(['i-pin', 'Location', `<a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(place)}">${esc(place)}</a>`]);
  if (cfg.hours) items.push(['i-clock', 'Hours', esc(cfg.hours)]);
  return items.map(([ic, label, val]) => `<li><span class="tile">${icon(ic)}</span><span><small>${label}</small>${val}</span></li>`).join('');
};

const blocks = {
  'arrow': arrow,
  'year': String(year),
  'email': esc(cfg.email),
  'product-count': String(products.length),
  'product-grid': products.map(productCard).join('\n') + sampleNote(products, 'src/content.json'),
  'product-preview': featured.map(productCard).join('\n') + sampleNote(featured, 'src/content.json'),
  'product-filters': [`<button class="chip" type="button" data-filter="all" aria-pressed="true">All <span class="n">${products.length}</span></button>`]
    .concat(categories.map(c => `<button class="chip" type="button" data-filter="${esc(c)}" aria-pressed="false">${esc(c)} <span class="n">${products.filter(p => (p.category || p.type) === c).length}</span></button>`)).join('\n    '),
  'team': content.team.map(p => `<article class="person">
  <div class="avatar">${p.photo ? `<img src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy" width="320" height="320">` : `<span>${esc(p.initials || p.name.slice(0, 2))}</span>`}${p.sample ? '<span class="sample">Sample</span>' : ''}</div>
  <h3>${esc(p.name)}</h3><p class="role">${esc(p.role)}</p><p>${esc(p.bio)}</p>
  ${p.linkedin ? `<a class="wc-link" href="${esc(p.linkedin)}">LinkedIn${arrow}</a>` : ''}
</article>`).join('\n') + sampleNote(content.team, 'src/content.json'),
  'faq': content.faq.map(f => `<details><summary>${esc(f.q)}<span class="plus" aria-hidden="true"></span></summary><div class="ans"><p>${esc(f.a)}</p></div></details>`).join('\n')
    + (cfg.showSampleNotes && content.faq.some(f => f.sample) ? '<p class="sample-note">Draft answers: confirm or edit them in src/content.json.</p>' : ''),
  'contact-items': contactItems(),
  'cta-chat': cfg.whatsapp ? `<a class="btn ghost" href="${esc(waLink())}">WhatsApp us</a>` : '',
  'wa-fallback': cfg.whatsapp ? '<a class="btn send" id="pl-wa" href="#">Send on WhatsApp</a>' : '',
  'netlify-form': cfg.form.provider === 'netlify' ? `<form name="project-brief" data-netlify="true" netlify-honeypot="bot-field" hidden>
  <input name="bot-field"><input name="need"><input name="stage"><input name="includes"><input name="timeline"><input name="budget">
  <input name="name"><input name="email"><input name="company"><input name="phone"><textarea name="details"></textarea><textarea name="brief"></textarea>
</form>` : '',
  'netlify-tester-form': cfg.form.provider === 'netlify' ? `<form name="tester-signup" data-netlify="true" netlify-honeypot="bot-field" hidden>
  <input name="bot-field"><input name="name"><input name="email"><input name="platform"><input name="phone">
</form>` : ''
};

const fill = html => html
  .replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (_, n) => { if (!(n in partials)) throw new Error('Missing partial ' + n); return partials[n]; })
  .replace(/\{\{([\w-]+)\}\}/g, (m, n) => (n in blocks ? blocks[n] : m));

const NAV = [['software.html', 'Software'], ['hardware.html', 'Hardware'], ['products.html', 'Products'], ['about.html', 'About']];

const analytics = () => {
  const a = cfg.analytics || {};
  let s = '';
  if (a.plausibleDomain) s += `<script defer data-domain="${esc(a.plausibleDomain)}" src="https://plausible.io/js/script.js"></script>\n`;
  if (a.ga4Id) s += `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(a.ga4Id)}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config',${jsonScript(a.ga4Id)});</script>\n`;
  return s;
};

const mark = '<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><rect class="b" width="32" height="32" rx="3"/><path class="j" d="M20 9v9.5a6.5 6.5 0 0 1-13 0" fill="none" stroke-width="3.6"/><rect class="v" x="17" y="4.5" width="6" height="6"/><circle class="p" cx="7" cy="18.5" r="3.4"/></svg>';

const publicConfig = {
  email: cfg.email, phone: cfg.phone, whatsapp: digits(cfg.whatsapp),
  form: { provider: cfg.form.provider, formspreeEndpoint: cfg.form.formspreeEndpoint }
};

function layout(meta, body) {
  const isHome = meta.path === 'index.html';
  const url = base + '/' + (isHome ? '' : meta.path.replace(/\.html$/, ''));
  const title = isHome ? cfg.siteName : `${meta.title} · ${cfg.siteName}`;
  const navLinks = NAV.map(([href, label]) => `<a href="${href}"${meta.path === href ? ' aria-current="page"' : ''}>${label}</a>`).join('\n    ');
  const footerContact = [
    `<li><a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a></li>`,
    cfg.phone ? `<li><a href="tel:${esc(cfg.phone.replace(/\s/g, ''))}">${esc(cfg.phone)}</a></li>` : '',
    cfg.whatsapp ? `<li><a href="${esc(waLink())}">WhatsApp</a></li>` : '',
    cfg.linkedin ? `<li><a href="${esc(cfg.linkedin)}">LinkedIn</a></li>` : '',
    cfg.github ? `<li><a href="${esc(cfg.github)}">GitHub</a></li>` : '',
    (cfg.city ? `<li class="plain">${esc(cfg.city)}</li>` : '')
  ].join('');
  const org = { '@context': 'https://schema.org', '@type': 'Organization', name: cfg.siteName, url: base + '/', logo: base + '/icon-512.png', email: cfg.email, ...(cfg.phone ? { telephone: cfg.phone.replace(/\s/g, '') } : {}),
    description: 'Jaito Labs designs and builds software and hardware tools.' };
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${meta.base ? `<base href="${esc(meta.base === '/' ? basePath : meta.base)}">\n` : ''}<title>${esc(title)}</title>
<meta name="claude:search" content="Multi-page company website for Jaito Labs, an engineering firm that builds software and hardware tools. Visitors explore software, hardware and connected-product services, rotate and explode an interactive 3D model of a handheld tool, browse a catalogue of 24 products from forecasting and AI tools to Tamil-first consumer apps, meet the team, read FAQs and plan a project with a step-by-step brief builder. Swiss poster style in white, black and signal red with moving circuit traces.">
<meta name="description" content="${esc(meta.description)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(cfg.siteName)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(base)}/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#e4002b">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="icon" href="icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=JetBrains+Mono:wght@400;600&display=swap">
<link rel="stylesheet" href="assets/styles.css">
<script>document.documentElement.classList.add('js')</script>
${analytics()}${isHome ? `<script type="application/ld+json">${jsonScript(org)}</script>\n` : ''}</head>
<body class="page-${esc(meta.nav || 'home')}">
${partials.icons}

<a class="skip" href="#main">Skip to content</a>

<header class="top">
  <a class="logo" href="index.html" aria-label="${esc(cfg.siteName)} home">
    ${mark}
    <span>${esc(cfg.siteName)}</span>
  </a>
  <button class="menu" id="menu-btn" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav id="nav" aria-label="Main">
    ${navLinks}
    <a class="btn primary" href="contact.html"${meta.path === 'contact.html' ? ' aria-current="page"' : ''}>Plan a project${arrow}</a>
  </nav>
</header>

<main id="main">
${body.trim()}
</main>

<footer>
  <p class="wordmark" aria-hidden="true">${esc(cfg.siteName)}<span>.</span></p>
  <div class="foot">
    <div>
      <a class="logo" href="index.html" aria-label="${esc(cfg.siteName)} home">${mark}<span>${esc(cfg.siteName)}</span></a>
      <p class="tag">Engineering for software and hardware tools.</p>
    </div>
    <div>
      <h3>What we build</h3>
      <ul><li><a href="software.html">Software</a></li><li><a href="hardware.html">Hardware</a></li><li><a href="products.html">Products</a></li></ul>
    </div>
    <div>
      <h3>Company</h3>
      <ul><li><a href="about.html">About</a></li><li><a href="contact.html">Plan a project</a></li><li><a href="testers.html">Test our apps</a></li><li><a href="privacy.html">Privacy</a></li></ul>
    </div>
    <div>
      <h3>Get in touch</h3>
      <ul>${footerContact}</ul>
    </div>
  </div>
  <div class="legal">
    <span>&copy; ${year} ${esc(cfg.siteName)}. All rights reserved.</span>
    <a class="top-link" href="#main">Back to top</a>
  </div>
</footer>
${cfg.whatsapp ? `<a class="fab-wa" href="${esc(waLink())}" aria-label="Chat with us on WhatsApp">${icon('i-chat')}</a>\n` : ''}<button class="to-top" id="to-top" type="button" aria-label="Back to top"><svg aria-hidden="true"><use href="#i-up"/></svg></button>
<script>window.JAITO=${jsonScript(publicConfig)}</script>
<script src="assets/main.js" defer></script>
${(meta.scripts || []).map(s => `<script src="${esc(s)}" defer></script>`).join('\n')}
</body>
</html>
`;
}

// Pages: first line of each file is <!--{json front matter}-->
const pages = readdirSync(join(src, 'pages')).filter(f => f.endsWith('.html'));
const built = [];
for (const f of pages) {
  const raw = readFileSync(join(src, 'pages', f), 'utf8');
  const m = raw.match(/^<!--(\{[\s\S]*?\})-->\s*/);
  if (!m) throw new Error(`${f}: missing front matter`);
  const meta = { path: f, ...JSON.parse(m[1]) };
  writeFileSync(join(out, f), layout(meta, fill(raw.slice(m[0].length))));
  built.push(meta);
}

const listed = built.filter(p => !p.noindex).sort((a, b) => (b.priority || 0.5) - (a.priority || 0.5));
writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${listed.map(p => `  <url><loc>${esc(base + '/' + (p.path === 'index.html' ? '' : p.path.replace(/\.html$/, '')))}</loc><lastmod>${today}</lastmod><priority>${p.priority || 0.5}</priority></url>`).join('\n')}
</urlset>
`);
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`);
writeFileSync(join(out, 'site.webmanifest'), JSON.stringify({
  name: cfg.siteName, short_name: cfg.siteName, start_url: './', scope: './', display: 'browser',
  background_color: '#ffffff', theme_color: '#e4002b',
  icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }]
}, null, 2) + '\n');

console.log(`Built ${built.length} pages into site/: ${built.map(p => p.path).join(', ')}`);
