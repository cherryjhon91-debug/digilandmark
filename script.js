/* ============ Digilandmark — interactions ============ */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  $('#year').textContent = new Date().getFullYear();

  /* ---- nav ---- */
  const nav = $('#nav'), toggle = $('#navToggle'), links = $('#navLinks');
  const onScrollNav = () => nav.classList.toggle('scrolled', scrollY > 20);
  onScrollNav();
  addEventListener('scroll', onScrollNav, { passive: true });
  const setMenu = (open) => {
    links.classList.toggle('open', open);
    nav.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  toggle.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  links.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', (e) => { if (!nav.contains(e.target)) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ---- scroll reveal (staggered among siblings) ---- */
  $$('.reveal').forEach((el) => {
    const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
    el.style.setProperty('--d', Math.min(sibs.indexOf(el) * 0.08, 0.5) + 's');
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  /* ---- counters ---- */
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      const el = e.target, end = +el.dataset.count, suffix = el.dataset.suffix || '';
      if (reduced) { el.textContent = end + suffix; return; }
      const t0 = performance.now(), dur = 1400;
      const tick = (t) => {
        const p = Math.min((t - t0) / dur, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => countIO.observe(el));

  /* ---- hero SVG: pause SMIL when reduced motion ---- */
  const flow = $('#flow');
  if (reduced && flow && flow.pauseAnimations) flow.pauseAnimations();

  /* ---- engine tabs (auto-rotate until the user interacts) ---- */
  const tabs = $$('.etab'), panels = $$('.epanel');
  let auto = null;
  const showEngine = (key) => {
    tabs.forEach((t) => {
      const on = t.dataset.e === key;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on);
    });
    panels.forEach((p) => p.classList.toggle('active', p.dataset.e === key));
  };
  const stopAuto = () => { clearInterval(auto); auto = null; };
  tabs.forEach((t) => t.addEventListener('click', () => { stopAuto(); showEngine(t.dataset.e); }));
  const enginesEl = $('.engines');
  enginesEl.addEventListener('pointerenter', stopAuto);
  enginesEl.addEventListener('focusin', stopAuto);
  enginesEl.addEventListener('touchstart', stopAuto, { passive: true });
  // Auto-rotate only on wide, mouse-driven screens: on phones the stacked panels
  // differ in height, so switching them would make the page jump while scrolling.
  const wideMouse = matchMedia('(min-width: 1081px) and (hover: hover)').matches;
  if (!reduced && wideMouse) {
    new IntersectionObserver(([e], obs) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      auto = setInterval(() => {
        const i = tabs.findIndex((t) => t.classList.contains('active'));
        showEngine(tabs[(i + 1) % tabs.length].dataset.e);
      }, 6000);
    }, { threshold: 0.4 }).observe(enginesEl);
  }

  /* ---- cursor glow on cards ---- */
  $$('.glow').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', e.clientX - r.left + 'px');
      card.style.setProperty('--my', e.clientY - r.top + 'px');
    });
  });

  /* ---- Lead Engine timeline: scroll-driven progress ---- */
  const timeline = $('#timeline'), steps = $$('#timeline li');
  let ticking = false;
  const updateTimeline = () => {
    ticking = false;
    const r = timeline.getBoundingClientRect(), mark = innerHeight * 0.62;
    const p = Math.max(0, Math.min(1, (mark - r.top) / r.height));
    timeline.style.setProperty('--p', reduced ? 1 : p);
    steps.forEach((li) => li.classList.toggle('on', reduced || li.getBoundingClientRect().top < mark));
  };
  const queueTimeline = () => { if (!ticking) { ticking = true; requestAnimationFrame(updateTimeline); } };
  addEventListener('scroll', queueTimeline, { passive: true });
  addEventListener('resize', queueTimeline);
  updateTimeline();

  /* ---- WhatsApp chat demo (illustrative) ---- */
  const chat = $('#chat');
  const script = [
    ['user', 'Hi, I need a modular kitchen for my 3BHK in Kokapet.'],
    ['bot', 'Happy to help! Is this for a new flat or a renovation?'],
    ['user', 'New flat. Handover is next month.'],
    ['bot', 'Great. What budget range are you planning for the kitchen?'],
    ['user', 'Around ₹3–4 lakh.'],
    ['bot', 'Noted. Would you like a free site visit this Saturday at 11 AM?'],
    ['user', 'Yes, that works.'],
    ['sys', '✓ Lead created in CRM · Qualified'],
    ['sys', '✓ Assigned to sales owner · Site visit booked'],
  ];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const addMsg = (type, text) => {
    const m = document.createElement('div');
    m.className = 'msg ' + type;
    if (type === 'typing') m.innerHTML = '<i></i><i></i><i></i>'; else m.textContent = text;
    chat.appendChild(m);
    while (chat.children.length > 9) chat.firstChild.remove();
    return m;
  };
  let chatRunning = false, chatVisible = false;
  const runChat = async () => {
    if (chatRunning) return;
    chatRunning = true;
    while (chatVisible) {
      chat.innerHTML = '';
      for (const [type, text] of script) {
        if (type === 'bot') { const t = addMsg('typing'); await wait(1100); t.remove(); }
        else await wait(type === 'sys' ? 700 : 1200);
        addMsg(type, text);
      }
      await wait(4500);
    }
    chatRunning = false;
  };
  if (reduced) {
    script.forEach(([type, text]) => addMsg(type, text));
  } else {
    new IntersectionObserver(([e]) => {
      chatVisible = e.isIntersecting;
      if (chatVisible) runChat();
    }, { threshold: 0.3 }).observe($('#phone'));
  }

  /* ---- Growth 360: list ↔ orbit highlight ---- */
  const nodes = $$('.onode'), fnItems = $$('#fnList li');
  const hi = (i) => nodes.forEach((n, k) => n.classList.toggle('hi', k === i));
  fnItems.forEach((li) => {
    li.addEventListener('pointerenter', () => { orbitPaused = true; hi(+li.dataset.i); });
    li.addEventListener('pointerleave', () => { orbitPaused = false; });
  });
  let orbitPaused = false, orbitIdx = 0;
  if (!reduced) setInterval(() => { if (!orbitPaused) { hi(orbitIdx); orbitIdx = (orbitIdx + 1) % nodes.length; } }, 1800);

  /* ---- audit form ----
     TODO(backend): replace the localStorage stub below with a POST to the real
     endpoint (CRM / email / WhatsApp notification). Nothing is sent anywhere yet. */
  const form = $('#auditForm'), msg = $('#formMsg');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let firstBad = null;
    $$('input, select, textarea', form).forEach((f) => {
      const bad = !f.checkValidity();
      f.classList.toggle('bad', bad && f.type !== 'checkbox');
      if (bad && !firstBad) firstBad = f;
    });
    if (firstBad) {
      msg.className = 'form-msg err';
      msg.textContent = firstBad.type === 'checkbox'
        ? 'Please tick the consent box so we can contact you.'
        : 'Please complete the highlighted fields.';
      firstBad.focus();
      return;
    }
    const data = Object.fromEntries(new FormData(form));
    data.submittedAt = new Date().toISOString();
    try {
      const saved = JSON.parse(localStorage.getItem('dl_audit_requests') || '[]');
      saved.push(data);
      localStorage.setItem('dl_audit_requests', JSON.stringify(saved));
    } catch (_) { /* storage unavailable — ignore in demo mode */ }
    msg.className = 'form-msg ok';
    msg.textContent = `Thank you, ${data.name.trim().split(' ')[0]}. Your audit request has been noted — we'll be in touch shortly.`;
    form.reset();
  });
  form.addEventListener('input', (e) => e.target.classList.remove('bad'));
})();
