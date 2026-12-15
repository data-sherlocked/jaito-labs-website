// Tester sign-up on testers.html: collects the email a tester uses on Google Play or TestFlight.
// Sending follows "form.provider" in src/site.config.json, like the project planner.
// If sending fails, the visitor can copy their details or open their email app instead.
{
  const C = window.JAITO || {};
  const form = document.getElementById('tester');
  if (form) {
    const $ = id => document.getElementById(id);
    const status = $('ts-status'), send = $('ts-send'), fallback = $('ts-fallback');
    const copyBtn = $('ts-copy'), mailBtn = $('ts-mail'), done = $('ts-done'), group = $('ts-platform');
    const FIELDS = [['name', 'Name'], ['email', 'Email'], ['platform', 'Phone'], ['phone', 'WhatsApp']];
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const field = n => form.elements.namedItem(n);
    const emailOk = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
    let summary = '';

    const data = () => {
      const fd = new FormData(form);
      return Object.fromEntries(FIELDS.map(([k]) => [k, String(fd.get(k) || '').trim()]));
    };
    const describe = d => FIELDS.filter(([k]) => d[k]).map(([k, label]) => `${label}: ${d[k]}`).join('\n');

    // Marks what is missing and returns the first field to fix, or null when all is well
    const check = d => {
      const bad = [];
      const mark = (el, wrong) => { el.setAttribute('aria-invalid', String(wrong)); if (wrong) bad.push(el); };
      mark(field('name'), !d.name);
      mark(field('email'), !emailOk(d.email));
      mark(group, !d.platform);
      if (!bad.length) return null;
      status.textContent = !d.name ? 'Please enter your name.'
        : !emailOk(d.email) ? 'Please enter a valid email address.'
        : 'Please choose your phone: Android, iPhone or both.';
      return bad[0] === group ? form.querySelector('input[name=platform]') : bad[0];
    };
    form.addEventListener('input', e => {
      const el = e.target.name === 'platform' ? group : e.target;
      if (el.getAttribute('aria-invalid') === 'true') el.setAttribute('aria-invalid', 'false');
    });

    const success = d => {
      form.classList.add('sent');
      done.hidden = false;
      const how = /android/i.test(d.platform)
        ? 'On Android, join with the Google account for that email, or the Play Store will not show you the app.'
        : 'Open the TestFlight invite on your iPhone when it arrives.';
      done.innerHTML = `<span class="big-check"></span><h2>Thanks, ${esc(d.name)}. You are on the list.</h2>
        <p>We will email ${esc(d.email)} when the next test is ready. ${esc(how)}</p>
        <a class="btn" href="products.html">See what we are building</a>`;
      done.focus();
    };
    const offerFallback = msg => {
      status.textContent = msg;
      mailBtn.href = `mailto:${C.email}?subject=${encodeURIComponent('Tester sign-up: ' + data().name)}&body=${encodeURIComponent(summary)}`;
      if (C.whatsapp && !$('ts-wa')) {
        const wa = document.createElement('a');
        wa.className = 'btn send';
        wa.id = 'ts-wa';
        wa.target = '_blank';
        wa.rel = 'noopener';
        wa.textContent = 'Send on WhatsApp';
        fallback.prepend(wa);
      }
      if ($('ts-wa')) $('ts-wa').href = `https://wa.me/${C.whatsapp}?text=${encodeURIComponent('I would like to test your apps.\n' + summary)}`;
      fallback.hidden = false;
    };

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const d = data();
      const first = check(d);
      if (first) { first.focus(); return; }
      if (field('bot-field') && field('bot-field').value) return;
      summary = describe(d);
      const provider = (C.form && C.form.provider) || 'mailto';
      send.disabled = true;
      status.textContent = 'Signing you up…';
      try {
        let res = null;
        if (provider === 'netlify') {
          res = await fetch('/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ 'form-name': 'tester-signup', ...d }).toString()
          });
        } else if (provider === 'formspree' && C.form.formspreeEndpoint) {
          res = await fetch(C.form.formspreeEndpoint, {
            method: 'POST',
            headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...d, _subject: 'Tester sign-up: ' + d.name, _replyto: d.email })
          });
        }
        // Netlify only stores the form when the site is actually hosted on Netlify: check its headers
        const confirmed = res && res.ok && (provider !== 'netlify' || res.headers.get('x-nf-request-id') || /netlify/i.test(res.headers.get('server') || ''));
        if (confirmed) { status.textContent = ''; success(d); return; }
        if (res) throw new Error('HTTP ' + res.status);
        offerFallback(`Your email app should open with your details ready to send to ${C.email}. If it does not, copy them and email them to us.`);
        try { window.location.href = mailBtn.href; } catch (err) { /* blocked */ }
      } catch (err) {
        offerFallback(C.whatsapp
          ? 'Your details could not be sent from this page. Send them to us on WhatsApp, or copy them or email them instead.'
          : `Your details could not be sent from this page. Copy them or open your email app, and send them to ${C.email}.`);
      } finally {
        send.disabled = false;
      }
    });

    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(summary);
        copyBtn.textContent = 'Copied';
      } catch (err) {
        copyBtn.textContent = 'Copy blocked here';
      }
      setTimeout(() => { copyBtn.textContent = 'Copy my details'; }, 2000);
    });
  }
}
