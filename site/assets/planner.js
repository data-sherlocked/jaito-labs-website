// Project planner: a step-by-step brief builder on contact.html.
// Sending is set in src/site.config.json ("form.provider"): netlify, formspree or mailto.
// If sending fails, the visitor can copy the brief or open their email app instead.
{
  const C = window.JAITO || {};
  const form = document.getElementById('planner');
  if (form) {
    const $ = id => document.getElementById(id);
    const steps = [...form.querySelectorAll('.pl-step')];
    const count = $('pl-count'), fill = $('pl-fill'), back = $('pl-back'), next = $('pl-next'), send = $('pl-send');
    const status = $('pl-status'), review = $('pl-review'), fallback = $('pl-fallback'), copyBtn = $('pl-copy'), mailBtn = $('pl-mail');
    const done = $('pl-done'), reset = $('pl-reset');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const KEY = 'jaito-planner-v1';
    const FIELDS = [
      ['need', 'Need', 0], ['stage', 'Stage', 1], ['includes', 'Includes', 2], ['timeline', 'Timeline', 3], ['budget', 'Budget', 3],
      ['name', 'Name', 4], ['email', 'Email', 4], ['company', 'Company', 4], ['phone', 'Phone', 4], ['details', 'Details', 4]
    ];
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const field = n => form.elements.namedItem(n);
    let cur = 0;
    let brief = '';

    const data = () => {
      const fd = new FormData(form);
      const o = {};
      for (const [k] of FIELDS) o[k] = k === 'includes' ? fd.getAll(k).join(', ') : String(fd.get(k) || '').trim();
      return o;
    };
    const buildBrief = d => {
      const lines = FIELDS.filter(([k]) => k !== 'details' && d[k]).map(([k, label]) => `${label}: ${d[k]}`);
      return lines.join('\n') + '\n\n' + d.details;
    };

    // Draft is kept in this browser only until the brief is sent
    const save = () => {
      try {
        const d = data();
        d.includes = new FormData(form).getAll('includes');
        d.step = cur;
        localStorage.setItem(KEY, JSON.stringify(d));
      } catch (e) { /* storage unavailable */ }
    };
    const clearDraft = () => { try { localStorage.removeItem(KEY); } catch (e) { /* storage unavailable */ } };
    const restore = () => {
      let s = null;
      try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
      if (!s || typeof s !== 'object') return 0;
      let any = false;
      for (const [k] of FIELDS) {
        const v = s[k];
        if (v == null || v === '' || (Array.isArray(v) && !v.length)) continue;
        any = true;
        if (k === 'includes') {
          const list = Array.isArray(v) ? v : String(v).split(', ');
          form.querySelectorAll('input[name=includes]').forEach(i => { i.checked = list.includes(i.value); });
        } else if (field(k)) {
          field(k).value = String(v);
        }
      }
      if (!any) return 0;
      reset.hidden = false;
      return Math.min(Number(s.step) || 0, steps.length - 2);
    };

    const fail = (msg, el) => {
      status.textContent = msg;
      if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); }
      return false;
    };
    const validate = i => {
      status.textContent = '';
      if (i === 0 && !data().need) return fail('Choose one option to continue.', form.querySelector('input[name=need]'));
      if (i === 1 && !data().stage) return fail('Choose one option to continue.', form.querySelector('input[name=stage]'));
      if (i === 3 && !data().timeline) return fail('Choose a timeline to continue.', form.querySelector('input[name=timeline]'));
      if (i === 4) {
        for (const n of ['name', 'email', 'details']) {
          const el = field(n);
          if (!el.value.trim()) return fail(`Please fill in ${n === 'details' ? 'the project details' : 'your ' + n}.`, el);
          if (n === 'email' && !el.checkValidity()) return fail('Please check your email address.', el);
        }
      }
      return true;
    };

    const renderReview = () => {
      const d = data();
      review.innerHTML = FIELDS.filter(([k]) => d[k]).map(([k, label, step]) =>
        `<dt>${label}</dt><dd><span>${esc(d[k])}</span><button type="button" data-edit="${step}" aria-label="Edit ${label.toLowerCase()}">Edit</button></dd>`).join('');
    };

    const show = (i, focus = true) => {
      const dir = i < cur ? 'backward' : 'forward';
      cur = i;
      steps.forEach((s, n) => {
        s.classList.toggle('on', n === i);
        s.classList.toggle('backward', n === i && dir === 'backward');
      });
      count.textContent = `Step ${i + 1} of ${steps.length}`;
      fill.style.width = `${((i + 1) / steps.length) * 100}%`;
      form.classList.toggle('first', i === 0);
      form.classList.toggle('last', i === steps.length - 1);
      if (i === steps.length - 1) renderReview();
      status.textContent = '';
      fallback.hidden = true;
      if (focus) {
        const top = form.getBoundingClientRect().top;
        if (top < 70) window.scrollTo({ top: window.scrollY + top - 90, behavior: still ? 'auto' : 'smooth' });
        const legend = steps[i].querySelector('legend');
        legend.tabIndex = -1;
        legend.focus({ preventScroll: true });
      }
      save();
    };

    const goNext = () => { if (validate(cur) && cur < steps.length - 1) show(cur + 1); };
    next.addEventListener('click', goNext);
    back.addEventListener('click', () => { if (cur > 0) show(cur - 1); });
    review.addEventListener('click', e => {
      const b = e.target.closest('[data-edit]');
      if (b) show(Number(b.dataset.edit));
    });

    // Single-choice steps move on by themselves
    form.addEventListener('change', e => {
      const t = e.target;
      t.removeAttribute('aria-invalid');
      save();
      if (t.type === 'radio' && (t.name === 'need' || t.name === 'stage')) setTimeout(() => { if (steps[cur].contains(t)) goNext(); }, still ? 0 : 260);
    });
    form.addEventListener('input', e => { e.target.removeAttribute('aria-invalid'); save(); });
    form.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON' && cur < steps.length - 1) {
        e.preventDefault();
        goNext();
      }
    });

    reset.addEventListener('click', () => {
      form.reset();
      clearDraft();
      reset.hidden = true;
      show(0);
    });

    const success = d => {
      clearDraft();
      form.classList.add('sent');
      done.hidden = false;
      done.innerHTML = `<span class="big-check"></span><h2>Thanks, ${esc(d.name)}. Your brief has been sent.</h2>
        <p>We will reply to ${esc(d.email)}. If anything changes in the meantime, ${C.whatsapp ? `message us on <a href="https://wa.me/${esc(C.whatsapp)}">WhatsApp</a> or ` : ''}email <a href="mailto:${esc(C.email)}">${esc(C.email)}</a>.</p>
        <a class="btn" href="index.html">Back to the home page</a>`;
      done.focus();
    };
    const offerFallback = msg => {
      status.textContent = msg;
      mailBtn.href = `mailto:${C.email}?subject=${encodeURIComponent('Project brief: ' + (data().need || 'New project'))}&body=${encodeURIComponent(brief)}`;
      const wa = $('pl-wa');
      if (wa && C.whatsapp) { wa.href = `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(brief)}`; wa.target = '_blank'; wa.rel = 'noopener'; }
      fallback.hidden = false;
    };

    form.addEventListener('submit', async e => {
      e.preventDefault();
      for (let i = 0; i < steps.length - 1; i++) {
        if (!validate(i)) { const msg = status.textContent; show(i); status.textContent = msg; return; }
      }
      const d = data();
      brief = buildBrief(d);
      if (field('bot-field') && field('bot-field').value) return;
      const provider = (C.form && C.form.provider) || 'mailto';
      send.disabled = true;
      status.textContent = 'Sending your brief…';
      try {
        let res = null;
        if (provider === 'netlify') {
          res = await fetch('/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ 'form-name': 'project-brief', ...d, brief }).toString()
          });
        } else if (provider === 'formspree' && C.form.formspreeEndpoint) {
          res = await fetch(C.form.formspreeEndpoint, {
            method: 'POST',
            headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...d, _subject: 'Project brief: ' + d.need, _replyto: d.email })
          });
        }
        // Netlify only stores the form when the site is actually hosted on Netlify: check its headers
        const confirmed = res && res.ok && (provider !== 'netlify' || res.headers.get('x-nf-request-id') || /netlify/i.test(res.headers.get('server') || ''));
        if (confirmed) { success(d); return; }
        if (res) throw new Error('HTTP ' + res.status);
        offerFallback(`Your email app should open with the brief ready to send to ${C.email}. If it does not, copy the brief and email it to us.`);
        try { window.location.href = mailBtn.href; } catch (err) { /* blocked */ }
      } catch (err) {
        offerFallback(C.whatsapp
          ? 'The brief could not be sent from this page. Send it to us on WhatsApp, or copy it or email it instead.'
          : `The brief could not be sent from this page. Copy it or open your email app, and send it to ${C.email}.`);
      } finally {
        send.disabled = false;
      }
    });

    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(brief);
        copyBtn.textContent = 'Copied';
      } catch (err) {
        copyBtn.textContent = 'Copy blocked here';
      }
      setTimeout(() => { copyBtn.textContent = 'Copy brief'; }, 2000);
    });

    show(restore(), false);
    if (!reset.hidden) status.textContent = 'Your unsent answers were restored.';
  }
}
