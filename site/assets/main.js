{
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } }
  };

  // First visit in a session: a short logo intro on the home page
  if (!still && document.body.classList.contains('page-home') && !store.get('jaito-intro')) {
    store.set('jaito-intro', '1');
    const intro = document.createElement('div');
    intro.className = 'intro';
    intro.setAttribute('aria-hidden', 'true');
    intro.innerHTML = '<div><svg viewBox="0 0 32 32"><path class="ij" pathLength="100" d="M20 9v9.5a6.5 6.5 0 0 1-13 0"/><rect class="iv" x="17" y="4.5" width="6" height="6"/><circle class="ip" cx="7" cy="18.5" r="3.4"/></svg><p>Jaito Labs</p></div>';
    document.body.appendChild(intro);
    setTimeout(() => intro.remove(), 2300);
  }

  // Header shrinks once the page scrolls; back-to-top button appears further down
  const header = document.querySelector('.top');
  const toTop = document.getElementById('to-top');
  const onScroll = () => {
    header.classList.toggle('scrolled', window.scrollY > 10);
    if (toTop) toTop.classList.toggle('show', window.scrollY > 900);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    document.querySelector('.logo')?.focus({ preventScroll: true });
  });

  // Mobile menu
  const menuBtn = document.getElementById('menu-btn');
  const nav = document.getElementById('nav');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Close' : 'Menu';
  };
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  // Decorative entrance animations: sections get .in when they come into view
  const bands = document.querySelectorAll('.band');
  if (hasIO) {
    const revealObserver = new IntersectionObserver(entries => {
      for (const en of entries) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          revealObserver.unobserve(en.target);
        }
      }
    }, { threshold: 0.12 });
    bands.forEach(b => revealObserver.observe(b));
  } else {
    bands.forEach(b => b.classList.add('in'));
  }

  // Circuit-trace backgrounds with travelling signals
  const TRACES = [
    'M0 120H180L240 180H420', 'M0 680H140L200 620H360L400 580', 'M800 80H620L560 140V260',
    'M800 520H660L600 580V800', 'M60 0V40L100 80H260', 'M800 360H720L680 400H560',
    'M260 800V720L320 660H480', 'M440 0V40L500 100H700', 'M0 400H80L120 440V520'
  ];
  const VIAS = [[420, 180], [400, 580], [560, 260], [260, 80], [560, 400], [480, 660], [700, 100], [120, 520]];
  const traceSVG = '<svg viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    TRACES.map((d, i) => `<path class="t" d="${d}"/><path class="sig" pathLength="100" d="${d}" style="animation-duration:${(2.6 + (i % 4) * 0.7).toFixed(1)}s;animation-delay:-${(i * 0.9).toFixed(1)}s"/>`).join('') +
    VIAS.map(([x, y]) => `<circle class="via" cx="${x}" cy="${y}" r="7"/>`).join('') +
    '</svg>';
  document.querySelectorAll('[data-traces]').forEach(el => { el.innerHTML = traceSVG; });

  // Hero parallax: layers of the drawing follow the pointer
  const art = document.getElementById('hero-art');
  if (art && !still && window.matchMedia('(pointer: fine)').matches) {
    art.addEventListener('pointermove', e => {
      const r = art.getBoundingClientRect();
      art.style.setProperty('--mx', (((e.clientX - r.left) / r.width) - 0.5) * 2);
      art.style.setProperty('--my', (((e.clientY - r.top) / r.height) - 0.5) * 2);
    });
    art.addEventListener('pointerleave', () => {
      art.style.setProperty('--mx', 0);
      art.style.setProperty('--my', 0);
    });
  }

  // Live readings: the phone in the hero and the card on the code editor
  const vals = [3.30, 3.31, 3.29, 3.32, 3.31, 3.33, 3.30, 3.31, 3.32, 3.30, 3.31, 3.29, 3.31, 3.31];
  const heroLine = document.getElementById('chart-line');
  const heroText = document.getElementById('reading');
  const miniLine = document.getElementById('mini-line');
  const miniText = document.getElementById('mini-v');
  const pts = (x0, w, y0, k) => vals.map((v, i) => `${(x0 + i * w / (vals.length - 1)).toFixed(1)},${(y0 - (v - 3.25) * k).toFixed(1)}`).join(' ');
  if (!still && (heroLine || miniLine)) {
    setInterval(() => {
      const last = vals[vals.length - 1];
      vals.push(Math.min(3.35, Math.max(3.27, last + (Math.random() - 0.5) * 0.03)));
      vals.shift();
      const label = vals[vals.length - 1].toFixed(2) + ' V';
      if (heroLine) heroLine.setAttribute('points', pts(456, 108, 400, 500));
      if (miniLine) miniLine.setAttribute('points', pts(0, 120, 36, 300));
      if (heroText) heroText.textContent = label;
      if (miniText) miniText.textContent = label;
    }, 1200);
  }

  // Code editor types itself out while it is on screen
  const CODE = [
    [['c', '// read the tool, send to the app']],
    [['k', 'const '], ['', 'v '], ['o', '= '], ['k', 'await '], ['', 'meter.'], ['f', 'read'], ['', '('], ['s', "'volts'"], ['', ');']],
    [['k', 'await '], ['', 'api.'], ['f', 'post'], ['', '('], ['s', "'/readings'"], ['', ', { v });']],
    [['', 'chart.'], ['f', 'push'], ['', '(v);']],
    [['k', 'if '], ['', '(v '], ['o', '> '], ['', 'limit) '], ['f', 'alert'], ['', '('], ['s', "'Over limit'"], ['', ');']]
  ];
  const total = CODE.flat().reduce((n, [, t]) => n + t.length, 0);
  const renderCode = n => {
    let left = n;
    let caretShown = false;
    return CODE.map((line, li) => {
      let html = '';
      for (const [cls, t] of line) {
        if (left <= 0) break;
        const part = t.slice(0, left);
        left -= part.length;
        html += cls ? `<span class="${cls}">${esc(part)}</span>` : esc(part);
      }
      let caret = '';
      if (!caretShown && (left <= 0 || li === CODE.length - 1)) {
        caret = '<span class="caret"></span>';
        caretShown = true;
      }
      return `<span class="ln">${html}${caret}</span>`;
    }).join('');
  };
  const pre = document.getElementById('code');
  if (pre && hasIO && !still) {
    let typed = total, hold = 0, onScreen = false;
    const codeObserver = new IntersectionObserver(entries => {
      onScreen = entries[0].isIntersecting;
      if (onScreen && typed >= total && hold === 0) typed = 0;
    }, { threshold: 0.4 });
    codeObserver.observe(pre);
    setInterval(() => {
      if (!onScreen) return;
      if (typed >= total) {
        hold += 1;
        if (hold > 70) { typed = 0; hold = 0; } else return;
      } else {
        typed += 1;
      }
      pre.innerHTML = renderCode(typed);
    }, 40);
  }

  // Work page filters
  const filters = document.querySelectorAll('[data-filter]');
  const cards = document.querySelectorAll('#work-grid .work-card');
  filters.forEach(btn => btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    filters.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    cards.forEach(c => {
      const show = f === 'all' || c.dataset.type === f;
      c.hidden = !show;
      c.classList.remove('show');
      if (show && !still) { void c.offsetWidth; c.classList.add('show'); }
    });
  }));
}
