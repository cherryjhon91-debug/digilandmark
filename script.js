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
  // Position-based (not IntersectionObserver) so content can never stay hidden:
  // anything at or above the bottom of the screen is shown, on every scroll,
  // resize, anchor jump and page restore.
  const pending = new Set($$('.reveal'));
  let sweepQueued = false;
  const sweep = () => {
    sweepQueued = false;
    const limit = innerHeight * 0.94;
    pending.forEach((el) => {
      if (el.getBoundingClientRect().top < limit) { el.classList.add('in'); pending.delete(el); }
    });
  };
  const queueSweep = () => { if (!sweepQueued) { sweepQueued = true; requestAnimationFrame(sweep); } };
  ['scroll', 'resize', 'hashchange', 'load', 'pageshow', 'orientationchange'].forEach((ev) => addEventListener(ev, queueSweep, { passive: true }));
  sweep();
  setTimeout(sweep, 400);
  setTimeout(sweep, 1500);

  /* ---- counters ---- */
  const counters = new Set($$('[data-count]'));
  const runCounters = () => {
    counters.forEach((el) => {
      if (el.getBoundingClientRect().top > innerHeight * 0.95) return;
      counters.delete(el);
      const end = +el.dataset.count, suffix = el.dataset.suffix || '';
      if (reduced) { el.textContent = end + suffix; return; }
      const t0 = performance.now(), dur = 1400;
      const tick = (t) => {
        const p = Math.min((t - t0) / dur, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  };
  ['scroll', 'resize', 'load', 'pageshow'].forEach((ev) => addEventListener(ev, runCounters, { passive: true }));
  runCounters();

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

/* ============ Cinematic layer: floating designs ============ */
(() => {
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const small = () => innerWidth < 900;

  /* ---- floating shapes injected behind each section ---- */
  // [type, css position, size px, parallax speed, blur px, extra class]
  const plan = {
    '#engines': [['sphere', { top: '7%', right: '3%' }, 110, .16, 0], ['ring', { bottom: '6%', left: '-3%' }, 170, -.1, 0], ['plus', { top: '34%', left: '4%' }, 26, .3, 0]],
    '#lead-engine': [['pin', { top: '5%', right: '7%' }, 64, .22, 0], ['glass', { bottom: '26%', right: '-2%' }, 120, -.14, 1.500], ['plus', { top: '52%', left: '2%' }, 22, .28, 0]],
    '#packages': [['ring', { top: '3%', right: '5%' }, 140, .14, 0], ['sphere', { bottom: '14%', left: '1%' }, 74, -.18, 2.500, 'teal']],
    '#growth360': [['glass', { top: '8%', right: '4%' }, 96, .2, 0], ['plus', { bottom: '12%', left: '46%' }, 24, -.2, 0]],
    '#industries': [['pin', { top: '7%', right: '9%' }, 56, .24, 0], ['sphere', { top: '46%', left: '-2%' }, 96, -.12, 3]],
    '#approach': [['ring', { top: '4%', right: '-3%' }, 180, .12, 0], ['sphere', { bottom: '10%', left: '3%' }, 60, -.2, 0, 'teal']],
    '#roadmap': [['glass', { top: '10%', right: '8%' }, 84, .2, 0], ['plus', { top: '20%', left: '5%' }, 26, -.25, 0]],
    '#audit': [['sphere', { top: '8%', right: '6%' }, 90, .18, 1], ['pin', { bottom: '8%', left: '3%' }, 52, -.2, 2]],
  };
  const floaters = [];
  Object.entries(plan).forEach(([sel, shapes]) => {
    const section = $(sel);
    if (!section) return;
    shapes.forEach(([type, pos, size, speed, blur, extra], i) => {
      if (small() && i > 0) return; // one shape per section on phones
      const wrap = document.createElement('div');
      wrap.className = 'floater';
      wrap.setAttribute('aria-hidden', 'true');
      Object.assign(wrap.style, pos);
      const sh = document.createElement('i');
      sh.className = 'sh sh-' + type + (extra ? ' ' + extra : '');
      sh.style.setProperty('--s', Math.round(size * (small() ? .6 : 1)) + 'px');
      sh.style.setProperty('--blur', blur + 'px');
      sh.style.animationDelay = -(i * 2.3) + 's';
      wrap.appendChild(sh);
      section.appendChild(wrap);
      floaters.push({ wrap, section, speed });
    });
  });

  /* ---- scroll: progress bar + shape parallax ---- */
  const progress = $('#progress');
  let queued = false;
  const onScroll = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.setProperty('--sp', max > 0 ? Math.min(scrollY / max, 1) : 0);
    if (reduced) return;
    floaters.forEach(({ wrap, section, speed }) => {
      const r = section.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) return;
      const y = Math.max(-140, Math.min(140, (r.top + r.height / 2 - innerHeight / 2) * speed));
      wrap.style.translate = '0 ' + y.toFixed(1) + 'px';
    });
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  onScroll();

  /* ---- hero pointer parallax (smoothed) ---- */
  const hero = $('.hero');
  if (finePointer && !reduced && hero) {
    let tx = 0, ty = 0, x = 0, y = 0, raf = null;
    const step = () => {
      x += (tx - x) * .08; y += (ty - y) * .08;
      hero.style.setProperty('--px', x.toFixed(3));
      hero.style.setProperty('--py', y.toFixed(3));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > .002 ? requestAnimationFrame(step) : null;
    };
    addEventListener('pointermove', (e) => {
      if (scrollY > innerHeight) return;
      tx = (e.clientX / innerWidth - .5) * 2;
      ty = (e.clientY / innerHeight - .5) * 2;
      if (!raf) raf = requestAnimationFrame(step);
    }, { passive: true });
  }

  /* ---- 3D tilt on package cards and the phone ---- */
  if (finePointer && !reduced) {
    $$('.pkg, .phone').forEach((el) => {
      const max = el.classList.contains('phone') ? 7 : 5;
      el.addEventListener('pointerenter', () => el.classList.add('tilting'));
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const rx = ((e.clientY - r.top) / r.height - .5) * -2 * max;
        const ry = ((e.clientX - r.left) / r.width - .5) * 2 * max;
        el.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-6px)';
      });
      el.addEventListener('pointerleave', () => {
        el.style.transform = '';
        setTimeout(() => el.classList.remove('tilting'), 200);
      });
    });
  }

  /* ---- constellation canvas: drifting nodes that link up like a lead network ---- */
  const canvas = $('#stars');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, pts = [], mouse = null, running = false;
    const LINK = 130;
    const init = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      w = innerWidth; h = innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(small() ? 26 : 72, Math.round(w * h / 21000));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - .5) * .28, vy: (Math.random() - .5) * .28,
        r: Math.random() * 1.6 + .6, warm: Math.random() < .08,
      }));
    };
    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;
      }
      ctx.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
          if (d2 > LINK * LINK) continue;
          ctx.strokeStyle = 'rgba(127,180,255,' + ((1 - Math.sqrt(d2) / LINK) * .16).toFixed(3) + ')';
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        if (mouse) {
          const dx = a.x - mouse.x, dy = a.y - mouse.y, d = Math.hypot(dx, dy);
          if (d < 190) {
            ctx.strokeStyle = 'rgba(79,227,208,' + ((1 - d / 190) * .4).toFixed(3) + ')';
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
          }
        }
        ctx.fillStyle = a.warm ? 'rgba(255,200,107,.85)' : 'rgba(150,195,255,.6)';
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.2832); ctx.fill();
      }
      if (running) requestAnimationFrame(frame);
    };
    const start = () => { if (!running && !reduced && !document.hidden) { running = true; requestAnimationFrame(frame); } };
    let lastW = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== lastW || !small()) { lastW = innerWidth; init(); if (reduced) frame(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) running = false; else start(); });
    if (finePointer) {
      addEventListener('pointermove', (e) => { mouse = { x: e.clientX, y: e.clientY }; }, { passive: true });
      document.addEventListener('pointerleave', () => { mouse = null; });
    }
    init();
    if (reduced) frame(); else start();
  }
})();

/* ============ Compact phone layout ============ */
(() => {
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const phone = matchMedia('(max-width: 700px)');

  /* ---- tap-to-open rows (steps, modules, Growth 360 functions) ---- */
  const groups = [
    ['#timeline li', 'h4', true],   // [rows, heading inside row, only one open at a time]
    ['.mod', 'b', true],
    ['#fnList li', 'b', true],
    ['.pkg', 'h3', true],
  ];
  groups.forEach(([rowSel, headSel, single]) => {
    const rows = $$(rowSel);
    rows.forEach((row) => {
      const head = $(headSel, row);
      if (!head) return;
      row.classList.add('tap');
      head.classList.add('tap-head');
      const toggle = (e) => {
        if (!phone.matches || (e && e.target.closest('a'))) return;
        const open = !row.classList.contains('open');
        if (single) rows.forEach((r) => { r.classList.remove('open'); const h = $(headSel, r); if (h) h.setAttribute('aria-expanded', 'false'); });
        row.classList.toggle('open', open);
        head.setAttribute('aria-expanded', open);
      };
      row.addEventListener('click', toggle);
      head.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    });
    const sync = () => rows.forEach((row) => {
      const head = $(headSel, row);
      if (!head) return;
      if (phone.matches) {
        head.setAttribute('role', 'button'); head.setAttribute('tabindex', '0');
        head.setAttribute('aria-expanded', row.classList.contains('open'));
      } else {
        ['role', 'tabindex', 'aria-expanded'].forEach((a) => head.removeAttribute(a));
      }
    });
    sync();
    phone.addEventListener ? phone.addEventListener('change', sync) : phone.addListener(sync);
  });
  const firstStep = $('#timeline li');
  if (firstStep) firstStep.classList.add('open');
  const flagship = $('.pkg-hot');
  if (flagship) flagship.classList.add('open');

  /* ---- quick bar: appears after the hero, hides at the audit form and footer ---- */
  const bar = $('#mbar'), audit = $('#audit');
  if (bar && audit) {
    let q = false;
    const update = () => {
      q = false;
      const pastHero = scrollY > innerHeight * 0.7;
      const atAudit = audit.getBoundingClientRect().top < innerHeight * 0.75;
      bar.classList.toggle('show', pastHero && !atAudit);
    };
    addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', update);
    update();
  }
})();
