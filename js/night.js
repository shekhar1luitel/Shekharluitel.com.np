/* shekharluitel.com.np — night shift
   hand-written, no frameworks. */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const body = document.body;
  const rand = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------------- loader + split text ---------------- */
  $$('.split').forEach((el) => {
    const txt = el.textContent.trim();
    el.textContent = '';
    [...txt].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      s.style.transitionDelay = `${0.05 * i + (el.classList.contains('split--italic') ? 0.25 : 0)}s`;
      el.appendChild(s);
    });
  });

  const started = performance.now();
  const reveal = () => {
    const wait = reduced ? 0 : Math.max(0, 1400 - (performance.now() - started));
    setTimeout(() => {
      body.classList.remove('is-loading');
      setTimeout(() => body.classList.add('is-ready'), reduced ? 0 : 250);
    }, wait);
  };
  if (document.readyState === 'complete') reveal();
  else addEventListener('load', reveal);
  setTimeout(reveal, 3500); // never hold the page hostage

  /* ---------------- nepal clock ---------------- */
  const npTime = () => new Date(Date.now() + (5 * 60 + 45) * 60000 + new Date().getTimezoneOffset() * 60000);
  const statusFor = (h) => {
    if (h < 6) return "it's the middle of the night in Nepal — either asleep or chasing a bug.";
    if (h < 10) return "it's morning in Nepal — chiya first, then pull requests.";
    if (h < 18) return "it's working hours in Nepal — I'll likely reply today.";
    if (h < 22) return "it's evening in Nepal — winding down, still reading email.";
    return "it's late in Nepal — I'm probably still coding.";
  };
  const tick = () => {
    const t = npTime();
    const hh = t.getHours(), mm = String(t.getMinutes()).padStart(2, '0');
    const label = `${((hh + 11) % 12) + 1}:${mm} ${hh < 12 ? 'AM' : 'PM'} NPT`;
    const c = $('#hero-clock'); if (c) c.textContent = label;
    const s = $('#contact-status'); if (s) s.textContent = statusFor(hh);
  };
  tick(); setInterval(tick, 20000);

  /* ---------------- cursor ---------------- */
  if (finePointer && !reduced) {
    const dot = $('.cursor-dot'), ring = $('.cursor-ring');
    let x = -100, y = -100, rx = -100, ry = -100;
    body.classList.add('has-cursor');
    addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; }, { passive: true });
    const loop = () => {
      rx = lerp(rx, x, 0.18); ry = lerp(ry, y, 0.18);
      dot.style.transform = `translate(${x}px,${y}px)`;
      ring.style.transform = `translate(${rx}px,${ry}px)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener('pointerover', (e) => {
      ring.classList.toggle('is-hover', !!e.target.closest('a, button, input'));
    });
    document.addEventListener('mouseleave', () => { x = y = -100; });
  }

  /* ---------------- nav ---------------- */
  const nav = $('.nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const burger = $('#nav-burger');
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', open);
    body.style.overflow = open ? 'hidden' : '';
  });
  $$('.nav-links a').forEach((a) => a.addEventListener('click', () => {
    nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); body.style.overflow = '';
  }));
  const navMap = new Map($$('.nav-links a').map((a) => [a.getAttribute('href').slice(1), a]));
  const navIO = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    navMap.forEach((a) => a.classList.remove('is-active'));
    navMap.get(en.target.id)?.classList.add('is-active');
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section[id]').forEach((s) => navIO.observe(s));

  /* ---------------- reveal ---------------- */
  const revealIO = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in');
    revealIO.unobserve(en.target);
  }), { threshold: 0.12 });
  $$('[data-reveal]').forEach((el, i) => {
    el.style.transitionDelay = `${(i % 3) * 0.08}s`;
    revealIO.observe(el);
  });

  /* ---------------- work hover preview ---------------- */
  const preview = $('#work-preview');
  if (preview && finePointer) {
    const glyph = preview.firstElementChild;
    let px = 0, py = 0, tx = 0, ty = 0, cx = -1, cy = -1, on = false, cur = null;
    const setRow = (row) => {
      if (row === cur) return;
      cur?.classList.remove('is-hover');
      cur = row;
      if (!row) { preview.classList.remove('is-on'); on = false; return; }
      row.classList.add('is-hover');
      const h = +row.dataset.hue;
      preview.style.background =
        `radial-gradient(circle at 30% 25%, hsl(${h} 90% 75%), transparent 60%),` +
        `radial-gradient(circle at 80% 90%, hsl(${(h + 40) % 360} 70% 45%), transparent 55%),` +
        `linear-gradient(135deg, hsl(${h} 45% 22%), hsl(${(h + 200) % 360} 40% 12%))`;
      glyph.textContent = row.dataset.glyph;
      preview.classList.add('is-on'); on = true;
    };
    // hit-test on move AND scroll: mouseenter/leave go stale when the page scrolls under a still mouse
    const hit = () => setRow(cx < 0 ? null : document.elementFromPoint(cx, cy)?.closest('.work-row') || null);
    addEventListener('scroll', hit, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { cx = cy = -1; hit(); });
    addEventListener('pointermove', (e) => { cx = e.clientX; cy = e.clientY; tx = cx + 170; ty = cy; hit(); }, { passive: true });
    const follow = () => {
      if (on || preview.classList.contains('is-on')) {
        px = lerp(px, tx, 0.12); py = lerp(py, ty, 0.12);
        preview.style.left = `${px}px`; preview.style.top = `${py}px`;
      } else { px = tx; py = ty; }
      requestAnimationFrame(follow);
    };
    follow();
  }

  /* ---------------- shared canvas helpers ---------------- */
  const fitCanvas = (cv) => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = cv.clientWidth, h = cv.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  };
  const visibleWatch = (el, cb) => new IntersectionObserver(([en]) => cb(en.isIntersecting)).observe(el);

  window.__sky = (() => {
    const q = new URLSearchParams(location.search).get('sky');
    if (q) return q === 'live' ? null : q;
    try { return localStorage.getItem('sky-mode'); } catch (e) { return null; }
  })();

  // switch the whole site's mode with a circular reveal from the click point
  const switchMode = (v, ev) => {
    const val = !v || v === 'live' ? null : v;
    try { val ? localStorage.setItem('sky-mode', val) : localStorage.removeItem('sky-mode'); } catch (e) {}
    window.__sky = val;
    if (new URLSearchParams(location.search).has('sky')) {
      const u = new URL(location.href); u.searchParams.delete('sky'); history.replaceState(null, '', u);
    }
    const root = document.documentElement;
    root.style.setProperty('--vx', ev && ev.clientX != null ? `${ev.clientX}px` : '50%');
    root.style.setProperty('--vy', ev && ev.clientY != null ? `${ev.clientY}px` : '0px');
    const go = () => {
      window.__modeApply?.();
      window.__skyRefresh?.(true);
      window.__skyDraw?.();
      setTimeout(() => window.__modeFx?.(), 350);
      $$('.cheatbar [data-mode]').forEach((b) => b.classList.toggle('is-on', b.dataset.mode === (val || 'live')));
    };
    if (document.startViewTransition && !reduced) document.startViewTransition(go);
    else { root.classList.add('mode-anim'); go(); setTimeout(() => root.classList.remove('mode-anim'), 1000); }
  };
  window.__switchMode = switchMode;

  /* ---------------- HERO: himalayan sky (live, Nepal time) ---------------- */
  (function hero() {
    const cv = $('#sky'); if (!cv) return;
    let ctx, W, H, stars = [], ridges = [], lights = [], shooters = [], drawn = [], current = null;
    let mx = 0, my = 0, smx = 0, smy = 0, hoverX = -999, hoverY = -999, running = true, t = 0;

    // midpoint displacement ridge, values in 0..1
    const ridge = (n, rough, seedAmp) => {
      const size = 2 ** n + 1, a = new Array(size).fill(0);
      a[0] = Math.random(); a[size - 1] = Math.random();
      let step = size - 1, amp = seedAmp;
      while (step > 1) {
        const half = step / 2;
        for (let i = half; i < size; i += step) a[i] = (a[i - half] + a[i + half]) / 2 + rand(-amp, amp);
        step = half; amp *= rough;
      }
      const min = Math.min(...a), max = Math.max(...a);
      return a.map((v) => (v - min) / (max - min || 1));
    };

    const build = () => {
      ({ ctx, w: W, h: H } = fitCanvas(cv));
      const count = Math.round((W * H) / 3800);
      stars = Array.from({ length: count }, () => ({
        x: Math.random(), y: Math.pow(Math.random(), 1.4) * 0.8,
        r: Math.random() < 0.08 ? rand(1.2, 1.9) : rand(0.3, 1.1),
        z: rand(0.2, 1), ph: rand(0, Math.PI * 2), sp: rand(0.6, 2.2),
        warm: Math.random() < 0.15,
      }));
      // far → near: snowy Himalaya, hills, hills, city ridge
      ridges = [
        { pts: ridge(8, 0.55, 0.9), base: 0.62, amp: 0.30, z: 0.15, top: '#4a5470', bot: '#141b2b', dtop: '#b4c6d8', dbot: '#8399b0', snow: true },
        { pts: ridge(7, 0.5, 0.7), base: 0.72, amp: 0.16, z: 0.35, top: '#1c2436', bot: '#111725', dtop: '#7f93aa', dbot: '#647a93' },
        { pts: ridge(7, 0.5, 0.6), base: 0.80, amp: 0.12, z: 0.6, top: '#121927', bot: '#0d121d', dtop: '#5a6d82', dbot: '#495b6f' },
        { pts: ridge(6, 0.45, 0.5), base: 0.88, amp: 0.08, z: 1, top: '#0b1019', bot: '#0a0e16', dtop: '#3a4858', dbot: '#2c3844' },
      ];
      ridgeCols = null; makeClouds();
      const front = ridges[3];
      lights = Array.from({ length: Math.round(W / 9) }, () => {
        const x = Math.random();
        return { x, dy: rand(6, H * 0.14), r: rand(0.6, 1.6), ph: rand(0, 6.28), hue: Math.random() < 0.8 ? 32 : 200, ridge: front };
      });
    };

    const ridgeY = (rg, x) => {
      const n = rg.pts.length - 1, f = Math.max(0, Math.min(1, x)) * n, i = Math.floor(f), k = f - i;
      const v = rg.pts[i] * (1 - k) + (rg.pts[Math.min(n, i + 1)] || 0) * k;
      return H * (rg.base - v * rg.amp);
    };

    const starPos = (s) => [s.x * W + smx * s.z * 26, s.y * H + smy * s.z * 14];

    const nearestStar = (x, y, maxD) => {
      let best = null, bd = maxD * maxD;
      for (const s of stars) {
        const [sx, sy] = starPos(s), d = (sx - x) ** 2 + (sy - y) ** 2;
        if (d < bd) { bd = d; best = s; }
      }
      return best;
    };

    // ---- live sky: follows the real time in Nepal ----
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
    const NIGHT = ['#05070d', '#0e1424', '#1e1e2c', '#2a2230'];
    // [hour, sky stops top→bottom, star alpha, daylight]
    const KEYS = [
      [0, NIGHT, 1, 0], [4.8, NIGHT, 1, 0],
      [5.8, ['#141a33', '#2c3157', '#7a5470', '#e5946b'], 0.45, 0.25],
      [7, ['#4f7fb3', '#8ab6d9', '#d6e4ec', '#f4e2c8'], 0, 0.85],
      [9, ['#2f6fb0', '#6fa8dc', '#b9d8ee', '#e8f1f6'], 0, 1],
      [16, ['#3a73ad', '#79acd6', '#c6dcea', '#f1ead9'], 0, 1],
      [17.6, ['#3b5f95', '#8b8fb5', '#e8a77f', '#ffbf7a'], 0, 0.7],
      [18.6, ['#1d2147', '#4d3e6b', '#c7685a', '#f39a5c'], 0.3, 0.35],
      [19.6, ['#0a0f22', '#171c38', '#3a2c48', '#5a3a45'], 0.8, 0.05],
      [21, NIGHT, 1, 0], [24, NIGHT, 1, 0],
    ];
    const PRESET = { night: 23, dawn: 6.2, day: 12, sunset: 18.3, dusk: 18.3 };
    const phaseName = (h) => h < 5 ? 'night' : h < 6.8 ? 'dawn' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 19.2 ? 'sunset' : h < 21 ? 'evening' : 'night';
    const skyAt = (h) => {
      let i = 0; while (KEYS[i + 1][0] < h) i++;
      const [h0, s0, a0, d0] = KEYS[i], [h1, s1, a1, d1] = KEYS[i + 1], k = (h - h0) / (h1 - h0 || 1);
      return { h, stops: s0.map((c, j) => mix(c, s1[j], k)), starA: lerp(a0, a1, k), day: lerp(d0, d1, k) };
    };
    let sky = skyAt(23), skyTarget = sky;
    let orb = null, orbTaps = [];
    // soft clouds: pre-rendered puffs, three tints (day / sunset / night), drifting slowly
    let clouds = [], birds = [];
    const flock = (n = 7) => {
      const y0 = rand(0.12, 0.3) * H, x0 = -40, sp = rand(55, 80);
      for (let i = 0; i < n; i++) birds.push({ x: x0 - i * rand(14, 26), y: y0 + Math.abs(i - n / 2) * rand(6, 10) + rand(-4, 4), vx: sp * rand(0.9, 1.1), vy: rand(-4, 4), ph: rand(0, 6.28), s: rand(5, 8) });
    };
    let nextFlock = performance.now() + 4000;
    const CP = 0.6; // padding (× cloud height) so soft edges never get clipped
    const puffSprite = (w, h, puffs, rgb) => {
      const pad = Math.ceil(h * CP), c = document.createElement('canvas'); c.width = w + pad * 2; c.height = h + pad * 2;
      const x = c.getContext('2d'); x.translate(pad, pad);
      for (const p of puffs) {
        const g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, `rgba(${rgb},${p.a})`); g.addColorStop(0.55, `rgba(${rgb},${p.a * 0.55})`); g.addColorStop(1, `rgba(${rgb},0)`);
        x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill();
      }
      return c;
    };
    const makeClouds = () => {
      const n = W < 700 ? 4 : 7;
      clouds = Array.from({ length: n }, (_, i) => {
        const z = rand(0.35, 1), w = Math.round(rand(260, 520) * z * (W < 700 ? 0.8 : 1)), h = Math.round(w * rand(0.32, 0.42));
        const puffs = Array.from({ length: Math.round(rand(9, 15)) }, () => {
          const px = rand(0.18, 0.82) * w, bulge = 1 - Math.abs(px / w - 0.5) * 1.6;
          return { x: px, y: h * rand(0.5, 0.72) - bulge * h * rand(0.05, 0.25), r: h * rand(0.22, 0.42) * (0.6 + bulge * 0.6), a: rand(0.35, 0.6) };
        });
        return {
          x: rand(-0.2, 1.1) * W, y: rand(0.06, 0.4) * H, z, w, h, sp: rand(5, 14) * z,
          day: puffSprite(w, h, puffs, '255,255,255'), warm: puffSprite(w, h, puffs, '255,196,160'), dark: puffSprite(w, h, puffs, '58,68,98'),
        };
      }).sort((a, b) => a.z - b.z);
    };
    const readSky = (snap) => {
      const ov = window.__sky;
      const n = npTime(), h = PRESET[ov] ?? n.getHours() + n.getMinutes() / 60;
      skyTarget = skyAt(h);
      body.classList.toggle('sky-day', skyTarget.day > 0.5);
      const lab = $('#sky-phase');
      if (lab) lab.textContent = ov && PRESET[ov] ? `${ov === "day" ? "morning" : ov} mode · your choice` : `live sky · ${phaseName(h)} in Nepal`;
      const note = $('.hero-note');
      if (note) {
        const ph = phaseName(h);
        note.textContent = ph === 'dawn' ? 'up before the deploys ☼'
          : ph === 'morning' || ph === 'afternoon' ? 'builds backends, one chiya at a time ☀'
          : ph === 'sunset' ? 'shipping before the sun goes down ◐'
          : 'builds backends while the city sleeps ☾';
      }
      const hint = $('#hero-hint-text');
      if (hint) hint.textContent = skyTarget.starA > 0.4 ? 'drag across the sky to draw a constellation' : 'the stars come out after 7 PM Nepal time';
      if (snap === true) { sky = skyTarget; ridgeCols = null; }
    };
    window.__skyRefresh = readSky;
    readSky(); sky = skyTarget; setInterval(() => { readSky(); window.__modeApply?.(); }, 60000);
    let ridgeCols = null;
    const colorRidges = () => { ridgeCols = ridges.map((r) => [mix(r.top, r.dtop, sky.day), mix(r.bot, r.dbot, sky.day)]); };

    const frame = (once) => {
      if (!running && once !== true) return;
      t += 1 / 60;
      smx = lerp(smx, mx, 0.05); smy = lerp(smy, my, 0.05);
      // ease toward the target sky (smooth when switching presets)
      if (sky !== skyTarget) {
        const k = 0.04;
        sky = { h: skyTarget.h, starA: lerp(sky.starA, skyTarget.starA, k), day: lerp(sky.day, skyTarget.day, k),
                stops: sky.stops.map((c, i) => { const A = c.match(/\d+/g).map(Number), B = skyTarget.stops[i].match(/\d+/g).map(Number); return `rgb(${A.map((v, j) => Math.round(v + (B[j] - v) * k + Math.sign(B[j] - v) * 0.5)).join(',')})`; }) };
        if (Math.abs(sky.day - skyTarget.day) < 0.004 && Math.abs(sky.starA - skyTarget.starA) < 0.004) sky = skyTarget;
        ridgeCols = null;
      }
      if (!ridgeCols) colorRidges();
      const D = sky.day, SA = sky.starA;

      // sky
      const g = ctx.createLinearGradient(0, 0, 0, H);
      sky.stops.forEach((c, i) => g.addColorStop([0, 0.55, 0.85, 1][i], c));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // sun — arcs from east (left) to west (right) across the day
      if (D > 0.02) {
        const p = Math.max(0, Math.min(1, (sky.h - 5.8) / 13.2)), lift = Math.sin(Math.PI * p);
        const sx = W * (0.12 + 0.76 * p) + smx * 6, sy = H * (0.62 - (W < 700 ? 0.4 : 0.48) * lift) + smy * 4, sr = Math.max(22, Math.min(W, H) * 0.04);
        const warm = 1 - Math.min(1, lift * 1.6);
        ctx.globalAlpha = Math.min(1, D * 1.4);
        const sg = ctx.createRadialGradient(sx, sy, sr * 0.6, sx, sy, sr * 9);
        sg.addColorStop(0, warm > 0.4 ? 'rgba(255,170,100,.55)' : 'rgba(255,245,220,.6)'); sg.addColorStop(1, 'rgba(255,230,200,0)');
        ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = mix('#fff8e8', '#ffab66', warm); ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 7); ctx.fill();
        if (D > 0.5) orb = { x: sx, y: sy, r: sr };
        ctx.globalAlpha = 1;
      }

      // moon
      if (SA > 0.02) {
        ctx.globalAlpha = Math.min(1, SA * 1.2);
        const mxp = W * 0.8 + smx * 8, myp = H * 0.22 + smy * 5, mr = Math.max(26, Math.min(W, H) * 0.045);
        const glow = ctx.createRadialGradient(mxp, myp, mr * 0.5, mxp, myp, mr * 7);
        glow.addColorStop(0, 'rgba(255,217,179,.28)'); glow.addColorStop(1, 'rgba(255,217,179,0)');
        ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#ffe9d2'; ctx.beginPath(); ctx.arc(mxp, myp, mr, 0, 7); ctx.fill();
        if (D <= 0.5) orb = { x: mxp, y: myp, r: mr };
        ctx.fillStyle = 'rgba(10,14,22,.14)';
        ctx.beginPath(); ctx.arc(mxp - mr * .3, myp - mr * .2, mr * .22, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(mxp + mr * .35, myp + mr * .3, mr * .14, 0, 7); ctx.fill();
        ctx.globalAlpha = 1;
      }

      // stars
      if (SA > 0.02) {
        for (const s of stars) {
          const [x, y] = starPos(s);
          let a = 0.45 + 0.55 * Math.sin(t * s.sp + s.ph) * 0.5 + 0.25;
          const hd = Math.hypot(x - hoverX, y - hoverY);
          if (hd < 140) a = Math.min(1, a + (1 - hd / 140) * 0.8);
          a *= SA;
          ctx.fillStyle = s.warm ? `rgba(255,217,179,${a})` : `rgba(244,241,234,${a})`;
          ctx.beginPath(); ctx.arc(x, y, s.r * (hd < 140 ? 1 + (1 - hd / 140) * 0.8 : 1), 0, 7); ctx.fill();
        }
      }

      // hover web (night only)
      if (hoverX > -900 && !current && SA > 0.3) {
        ctx.lineWidth = 0.6;
        for (const s of stars) {
          const [x, y] = starPos(s), d = Math.hypot(x - hoverX, y - hoverY);
          if (d < 120) {
            ctx.strokeStyle = `rgba(255,217,179,${(1 - d / 120) * 0.35 * SA})`;
            ctx.beginPath(); ctx.moveTo(hoverX, hoverY); ctx.lineTo(x, y); ctx.stroke();
          }
        }
      }

      // user constellations (white in daylight so they read on blue)
      const ink = D > 0.5 ? '255,255,255' : '255,217,179';
      const drawPath = (c, alpha) => {
        if (c.pts.length < 1) return;
        ctx.strokeStyle = `rgba(${ink},${alpha * 0.8})`; ctx.lineWidth = 1.1;
        ctx.beginPath();
        c.pts.forEach((s, i) => { const [x, y] = starPos(s); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.stroke();
        c.pts.forEach((s) => {
          const [x, y] = starPos(s);
          ctx.fillStyle = `rgba(255,240,225,${alpha})`;
          ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill();
          ctx.strokeStyle = `rgba(${ink},${alpha * 0.4})`;
          ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.stroke();
        });
        if (c.name && c.pts.length > 2) {
          const [x, y] = starPos(c.pts[c.pts.length - 1]);
          ctx.fillStyle = `rgba(${ink},${alpha})`;
          ctx.font = '20px Mansalva, cursive';
          ctx.fillText(c.name, x + 12, y - 10);
        }
      };
      drawn = drawn.filter((c) => (c.life -= 1 / 60 / 9) > 0);
      drawn.forEach((c) => drawPath(c, Math.min(1, c.life * 2)));
      if (current) drawPath(current, 1);

      // shooting stars (dark sky only)
      if (window.__meteors > 0) {
        const burst = Math.min(window.__meteors, 3); window.__meteors -= burst;
        for (let b = 0; b < burst; b++) if (Math.random() < 0.5) shooters.push({ x: rand(0.2, 1.1) * W, y: rand(-0.05, 0.35) * H, vx: rand(-12, -6), vy: rand(3, 6), life: 1 });
      }
      if (!reduced && SA > 0.6 && Math.random() < 0.004) {
        shooters.push({ x: rand(0.1, 0.9) * W, y: rand(0.02, 0.3) * H, vx: rand(-9, -5), vy: rand(2.5, 4.5), life: 1 });
      }
      shooters = shooters.filter((s) => (s.life -= 0.02) > 0);
      for (const s of shooters) {
        s.x += s.vx; s.y += s.vy;
        const tg = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 12, s.y - s.vy * 12);
        tg.addColorStop(0, `rgba(255,240,225,${s.life})`); tg.addColorStop(1, 'rgba(255,240,225,0)');
        ctx.strokeStyle = tg; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 12, s.y - s.vy * 12); ctx.stroke();
      }

      // clouds drift west → east; tint follows the light
      const warmK = sky.h > 15 || sky.h < 9 ? Math.max(0, 1 - Math.abs(D - 0.5) * 2.4) : 0;
      for (const c of clouds) {
        if (!reduced) c.x += c.sp / 60;
        if (c.x > W + 40) { c.x = -c.w - 40; c.y = rand(0.06, 0.4) * H; }
        const pad = Math.ceil(c.h * CP), cx = c.x + smx * c.z * 18 - pad, cy = c.y + smy * c.z * 8 - pad;
        if (D > 0.02) { ctx.globalAlpha = Math.min(1, D * 1.1) * (0.55 + 0.4 * c.z); ctx.drawImage(c.day, cx, cy); }
        if (warmK > 0.02) { ctx.globalAlpha = warmK * 0.85; ctx.drawImage(c.warm, cx, cy); }
        if (D < 0.6) { ctx.globalAlpha = (1 - D) * 0.5 * c.z; ctx.drawImage(c.dark, cx, cy); }
      }
      ctx.globalAlpha = 1;

      // birds: little flapping V's, only when there's light
      if (D > 0.15 && !reduced && performance.now() > nextFlock) { flock(Math.round(rand(4, 9))); nextFlock = performance.now() + rand(14000, 26000); }
      if (birds.length) {
        ctx.strokeStyle = `rgba(30,36,46,${0.35 + 0.35 * Math.min(1, D * 1.5)})`; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
        birds = birds.filter((b) => b.x < W + 60);
        for (const b of birds) {
          b.x += b.vx / 60; b.y += Math.sin(t * 0.8 + b.ph) * 0.15 + b.vy / 600; b.ph += 0.22;
          const f = Math.sin(b.ph) * b.s * 0.7;
          ctx.beginPath();
          ctx.moveTo(b.x - b.s, b.y - f); ctx.quadraticCurveTo(b.x - b.s * 0.4, b.y - f * 0.2, b.x, b.y);
          ctx.quadraticCurveTo(b.x + b.s * 0.4, b.y - f * 0.2, b.x + b.s, b.y - f);
          ctx.stroke();
        }
      }

      // mountains
      ridges.forEach((rg, ri) => {
        const off = smx * rg.z * 40, n = 160;
        let minY = H;
        ctx.beginPath(); ctx.moveTo(-60, H);
        for (let i = 0; i <= n; i++) {
          const fx = i / n, x = -60 + fx * (W + 120) + off, y = ridgeY(rg, fx) + smy * rg.z * 10;
          minY = Math.min(minY, y); ctx.lineTo(x, y);
        }
        ctx.lineTo(W + 60, H); ctx.closePath();
        const mg = ctx.createLinearGradient(0, minY, 0, H * rg.base + 20);
        mg.addColorStop(0, ridgeCols[ri][0]); mg.addColorStop(1, ridgeCols[ri][1]);
        ctx.fillStyle = mg; ctx.fill();
        if (rg.snow) {
          // snow on the highest peaks: moonlit at night, bright by day
          ctx.save(); ctx.clip();
          const sg = ctx.createLinearGradient(0, minY, 0, minY + H * 0.09);
          sg.addColorStop(0, `rgba(250,250,252,${0.55 + 0.4 * D})`); sg.addColorStop(1, 'rgba(244,241,234,0)');
          ctx.fillStyle = sg; ctx.fillRect(0, minY, W, H * 0.09);
          ctx.restore();
        }
      });

      // haze: warm city glow at night, valley fog by day (keeps hero text readable)
      const hz = ctx.createLinearGradient(0, H * 0.7, 0, H);
      hz.addColorStop(0, 'rgba(255,155,94,0)'); hz.addColorStop(1, `rgba(255,155,94,${0.07 * (1 - D)})`);
      ctx.fillStyle = hz; ctx.fillRect(0, H * 0.7, W, H * 0.3);
      if (D > 0.02) {
        ctx.save();
        ctx.translate(W * 0.22, H * 0.78); ctx.scale(1, 0.55);
        const R = Math.max(W, H) * 0.75;
        const fog = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
        fog.addColorStop(0, `rgba(240,243,246,${0.82 * D})`); fog.addColorStop(0.5, `rgba(236,240,244,${0.5 * D})`); fog.addColorStop(1, 'rgba(236,240,244,0)');
        ctx.fillStyle = fog; ctx.fillRect(-R, -R, 2 * R, 2 * R);
        ctx.restore();
      }

      // city lights on the nearest ridge (fade out in daylight)
      const LA = Math.max(0, 1 - D * 1.6);
      if (LA > 0.02) {
        for (const l of lights) {
          const off = smx * l.ridge.z * 40;
          const x = -60 + l.x * (W + 120) + off, y = ridgeY(l.ridge, l.x) + smy * 10 + l.dy;
          const a = LA * (0.55 + 0.45 * Math.sin(t * 1.3 + l.ph) * (Math.sin(t * 0.37 + l.ph * 3) > 0.92 ? 0 : 1));
          ctx.fillStyle = l.hue === 32 ? `rgba(255,196,140,${a})` : `rgba(190,220,255,${a * 0.8})`;
          ctx.fillRect(x, y, l.r, l.r);
        }
      }

      if (once !== true) requestAnimationFrame(frame);
    };
    window.__skyDraw = () => frame(true);
    // each mode shows off its own animation when you switch to it
    window.__modeFx = () => {
      const ph = phaseName(skyTarget.h);
      if (ph === 'night' || ph === 'evening') { window.__meteors = (window.__meteors || 0) + 14; }
      else { flock(9); setTimeout(() => flock(6), 1400); }
      if (ph === 'sunset' || ph === 'dawn') { window.__meteors = (window.__meteors || 0) + 3; }
    };

    const names = ['the night coder', 'mysql major', 'laravel minor', 'the deploy', 'friday migration', 'little chiya', 'the 500 error', 'orion-ish'];
    const local = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const heroEl = $('#hero');
    heroEl.addEventListener('pointermove', (e) => {
      const [x, y] = local(e);
      mx = (x / W - 0.5) * 2; my = (y / H - 0.5) * 2;
      if (e.pointerType === 'mouse') { hoverX = x; hoverY = y; }
      if (current) {
        const s = nearestStar(x, y, 46);
        if (s && s !== current.pts[current.pts.length - 1] && current.pts.length < 14) current.pts.push(s);
      }
    });
    heroEl.addEventListener('pointerleave', () => { hoverX = hoverY = -999; });
    heroEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a, button')) return;
      const [x, y] = local(e);
      if (orb && Math.hypot(x - orb.x, y - orb.y) < orb.r * 1.8) {
        const now = performance.now();
        orbTaps = orbTaps.filter((t0) => now - t0 < 3000).concat(now);
        if (orbTaps.length >= 5) { orbTaps = []; window.__cheat?.(); }
        else if (orbTaps.length >= 3) window.__toast?.(`${5 - orbTaps.length} more…`);
        return;
      }
      current = { pts: [], life: 1 };
      const s = nearestStar(x, y, 46); if (s) current.pts.push(s);
    });
    const finish = () => {
      if (!current) return;
      if (current.pts.length > 1) {
        current.name = names[drawn.length % names.length];
        drawn.push(current);
      }
      current = null;
    };
    addEventListener('pointerup', finish);
    addEventListener('pointercancel', finish);

    build();
    let rT; new ResizeObserver(() => { clearTimeout(rT); rT = setTimeout(build, 120); }).observe(cv);
    visibleWatch(heroEl, (v) => { const was = running; running = v; if (v && !was) frame(); });
    frame();
  })();

  /* ---------------- STACK: constellation map ---------------- */
  (function constellations() {
    const cv = $('#constellations'); if (!cv) return;
    const card = $('#star-card');
    const groups = [
      { name: 'Backend', x: 0.2, y: 0.3, stars: [
        { n: 'PHP 8+', w: 3, dx: 0, dy: 0, d: 'Typed properties, attributes, enums — the language I think in.' },
        { n: 'Laravel', w: 3, dx: 70, dy: -50, d: 'Eloquent, queues, events, middleware, service providers, REST controllers.' },
        { n: 'Symfony', w: 2.5, dx: 140, dy: -10, d: 'DI, Doctrine, service-oriented ERP modules for Inventory Symphony.' },
        { n: 'CodeIgniter', w: 2.5, dx: 90, dy: 60, d: 'Where Veda’s core APIs started: HMVC, custom libs, performance tuning.' },
        { n: 'Queues & jobs', w: 1.5, dx: -40, dy: 80, d: 'Push-notification queues and background processing that never drops a message.' },
      ] },
      { name: 'Frontend', x: 0.76, y: 0.24, stars: [
        { n: 'React', w: 2.5, dx: 0, dy: 0, d: 'Hooks, context, clean state flow — portals and dashboards for Veda & Inventory.' },
        { n: 'JavaScript', w: 2, dx: -80, dy: 40, d: 'ES6+, async/await, fetch, modular code. (This whole site is vanilla JS.)' },
        { n: 'Vue', w: 1.5, dx: 70, dy: 50, d: 'Single-file components and reactive dashboards.' },
        { n: 'Tailwind', w: 1.2, dx: 10, dy: 100, d: 'Used for Aabhyas’ calm, mobile-first UI.' },
      ] },
      { name: 'Data', x: 0.47, y: 0.47, stars: [
        { n: 'MySQL', w: 3, dx: 0, dy: 0, d: 'Schema design, normalization, composite indexes, ACID transactions.' },
        { n: 'EXPLAIN', w: 2, dx: 80, dy: 30, d: 'Slow-query logs and query plans — turning 9-second reports into 200ms.' },
        { n: 'Redis', w: 1.6, dx: -60, dy: 55, d: 'Caching hot reads behind high-traffic mobile endpoints.' },
        { n: 'N+1 hunting', w: 1.3, dx: 30, dy: 90, d: 'Eager loading and batching; my favourite kind of bug to kill.' },
      ] },
      { name: 'Architecture', x: 0.58, y: 0.8, stars: [
        { n: 'REST APIs', w: 3, dx: 0, dy: 0, d: '100+ endpoints shipped: versioned, paginated, token-authed, predictable.' },
        { n: 'Multi-tenant', w: 2.5, dx: 90, dy: -40, d: 'Tenant isolation across hundreds of schools sharing one platform.' },
        { n: 'RBAC & auth', w: 2, dx: 170, dy: 10, d: 'Role-based permissions, CSRF, injection-proof input handling.' },
        { n: 'ERP logic', w: 1.6, dx: -80, dy: -30, d: 'Stock allocation, requisitions, approvals and audit trails.' },
      ] },
      { name: 'Tooling', x: 0.87, y: 0.62, stars: [
        { n: 'Git', w: 2.5, dx: 0, dy: 0, d: 'Feature branches, reviews, rebases — and a git huddle alias for standups.' },
        { n: 'Docker', w: 2, dx: -50, dy: 60, d: 'The sane way to run legacy PHP versions on rolling-release Arch.' },
        { n: 'Arch / Omarchy', w: 2, dx: 30, dy: 120, d: 'Daily driver. Fast, focused, occasionally humbling.' },
        { n: 'Jira & Bitbucket', w: 1.5, dx: -110, dy: 10, d: 'Sprint flow, PR workflows; regular at Atlassian Community Nepal.' },
        { n: 'Postman', w: 1.2, dx: 60, dy: -60, d: 'Collections and environments for every API I ship.' },
      ] },
    ];
    let ctx, W, H, scale, all = [], dust = [], active = null, hx = -999, hy = -999, t = 0, ignite = 0, running = false;

    const layout = () => {
      ({ ctx, w: W, h: H } = fitCanvas(cv));
      const narrow = W < 700;
      scale = narrow ? Math.min(1, W / 360) * 0.78 : Math.min(W / 1100, H / 650);
      all = [];
      groups.forEach((g, gi) => {
        // mobile: one cluster per row, top to bottom
        const gx = narrow ? W * (gi === 1 ? 0.4 : 0.28) : g.x * W;
        const gy = narrow ? H * (0.09 + gi * 0.19) : g.y * H;
        g.px = gx; g.py = gy;
        g.stars.forEach((s, i) => {
          s.x = gx + s.dx * scale; s.y = gy + s.dy * scale; s.g = g; s.order = gi * 6 + i;
          s.ph = s.ph ?? rand(0, 6.28);
          all.push(s);
        });
      });
      dust = Array.from({ length: Math.round((W * H) / 2600) }, () => ({ x: rand(0, W), y: rand(0, H), r: rand(0.2, 0.9), ph: rand(0, 6.28) }));
    };

    const frame = () => {
      if (!running) return;
      t += 1 / 60; ignite = Math.min(all.length + 4, ignite + (reduced ? 99 : 0.3));
      ctx.clearRect(0, 0, W, H);
      for (const d of dust) {
        ctx.fillStyle = `rgba(244,241,234,${0.15 + 0.15 * Math.sin(t + d.ph)})`;
        ctx.fillRect(d.x, d.y, d.r, d.r);
      }

      // hover detection
      let near = null, nd = 32 * 32;
      for (const s of all) { const d = (s.x - hx) ** 2 + (s.y - hy) ** 2; if (d < nd) { nd = d; near = s; } }
      if (near !== active) {
        active = near || active; // keep last selection when leaving
        if (near) {
          card.querySelector('.star-card-group').textContent = near.g.name;
          card.querySelector('.star-card-name').textContent = near.n;
          card.querySelector('.star-card-desc').textContent = near.d;
        }
      }

      for (const g of groups) {
        const lit = g.stars.filter((s) => s.order < ignite);
        const isG = active && active.g === g;
        ctx.strokeStyle = isG ? 'rgba(255,217,179,.65)' : 'rgba(244,241,234,.18)';
        ctx.lineWidth = isG ? 1.2 : 0.8;
        ctx.beginPath();
        lit.forEach((s, i) => (i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y)));
        if (lit.length === g.stars.length && g.stars.length > 3) ctx.lineTo(g.stars[1].x, g.stars[1].y);
        ctx.stroke();

        if (lit.length) {
          ctx.font = `italic ${Math.round(26 * Math.max(scale, 0.75))}px "Cormorant Garamond", serif`;
          ctx.fillStyle = isG ? '#ffd9b3' : 'rgba(244,241,234,.5)';
          const top = Math.min(...g.stars.map((st) => st.y));
          ctx.fillText(g.name, g.px - 24 * scale, top - 22);
        }
        for (const s of lit) {
          const on = s === active, r = (1.4 + s.w) * (on ? 1.6 : 1);
          const tw = 0.75 + 0.25 * Math.sin(t * 1.8 + s.ph);
          const gl = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 6);
          gl.addColorStop(0, `rgba(255,217,179,${(on ? 0.5 : 0.22) * tw})`); gl.addColorStop(1, 'rgba(255,217,179,0)');
          ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(s.x, s.y, r * 6, 0, 7); ctx.fill();
          ctx.fillStyle = on ? '#fff3e6' : `rgba(244,241,234,${0.7 + 0.3 * tw})`;
          ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, 7); ctx.fill();
          if (on) { ctx.strokeStyle = 'rgba(255,217,179,.6)'; ctx.beginPath(); ctx.arc(s.x, s.y, r + 8 + Math.sin(t * 3) * 2, 0, 7); ctx.stroke(); }
          ctx.font = `${on ? 13 : 11}px "JetBrains Mono", monospace`;
          ctx.fillStyle = on ? '#ffd9b3' : 'rgba(141,149,168,.9)';
          ctx.fillText(s.n, s.x + r + 7, s.y + 4);
        }
      }
      requestAnimationFrame(frame);
    };

    const pos = (e) => { const r = cv.getBoundingClientRect(); hx = e.clientX - r.left; hy = e.clientY - r.top; };
    cv.addEventListener('pointermove', pos);
    cv.addEventListener('pointerdown', pos);
    cv.addEventListener('pointerleave', () => { hx = hy = -999; });

    layout();
    let rT; new ResizeObserver(() => { clearTimeout(rT); rT = setTimeout(layout, 120); }).observe(cv);
    visibleWatch(cv, (v) => { const was = running; running = v; if (v && !was) frame(); });
  })();

  /* ---------------- terminal (press ~) ----------------
     Answers almost anything, a little sarcastically.
     Secret commands are deliberately NOT listed in `help`. */
  (function terminal() {
    if (!$('#term')) document.body.insertAdjacentHTML('beforeend', `<div class="term" id="term" role="dialog" aria-modal="true" aria-label="Terminal" hidden><div class="term-box"><div class="term-bar"><span></span><span></span><span></span><b>shekhar@nepal: ~</b><button type="button" id="term-close" aria-label="Close terminal">esc</button></div><div class="term-out" id="term-out"></div><form class="term-in" id="term-form"><label for="term-input">$</label><input id="term-input" autocomplete="off" spellcheck="false" placeholder="type help"></form></div></div>`);
    if (!$('#term-fab')) document.body.insertAdjacentHTML('beforeend', '<button type="button" class="term-fab" id="term-fab" aria-label="Open terminal">&gt;_</button>');
    const term = $('#term'), out = $('#term-out'), form = $('#term-form'), input = $('#term-input');
    const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const print = (h) => { out.insertAdjacentHTML('beforeend', h + '\n'); out.scrollTop = out.scrollHeight; };
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const C = (s) => `<span class="c">${s}</span>`, M = (s) => `<span class="m">${s}</span>`;
    const L = (href, txt, ext = true) => `<a href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}>${txt}</a>`;
    const MAIL = 'shekharluitelofficial@gmail.com';

    /* ---- effects ---- */
    const toast = (msg) => {
      $$('.toast').forEach((x) => x.remove());
      const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = msg;
      document.body.appendChild(t); setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3200);
    };
    const meteors = (n = 40) => { window.__meteors = (window.__meteors || 0) + n; };
    const rain = (chars, n = 40) => {
      if (reduced) return;
      for (let i = 0; i < n; i++) {
        const s = document.createElement('span'); s.className = 'rain'; s.textContent = pick(chars);
        s.style.left = `${Math.random() * 100}vw`; s.style.animationDuration = `${2 + Math.random() * 2.5}s`;
        s.style.animationDelay = `${Math.random() * 1.2}s`; s.style.fontSize = `${18 + Math.random() * 22}px`;
        document.body.appendChild(s); setTimeout(() => s.remove(), 5500);
      }
    };
    const setSky = (v) => switchMode(v || 'live');

    /* ---- the commands people find in `help` ---- */
    const cmds = {
      help: () => `${M('things you can type:')}
  ${C('whoami')}     who is this guy        ${C('stack')}      what he works with
  ${C('work')}       things he shipped      ${C('writing')}    the blog
  ${C('contact')}    how to reach him       ${C('resume')}     the boring PDF version
  ${C('neofetch')}   system info, obviously ${C('sky')} &lt;day|night|dawn|sunset|live&gt;
  ${C('ls')} ${C('cat')} ${C('pwd')} ${C('date')} ${C('echo')} ${C('history')} ${C('clear')} ${C('exit')}
${M('or just ask something. "are you hiring?", "laravel or symfony?", "tabs or spaces?"')}
${M('there may also be commands that are not on this list. i am not saying there are. i am not saying there aren’t.')}`,
      whoami: () => `you? a visitor with good taste in websites.
${M('me:')} Shekhar Luitel. full stack developer (mid backend, junior frontend, honest about both) @ Veda App, Nepal.
3+ years of PHP, Laravel, Symfony, React & MySQL. Started as an intern in 2023, still here, now with more opinions.`,
      stack: () => `backend   PHP 8 · Laravel · Symfony · CodeIgniter   ${M('# where i live')}
frontend  React · Vue · JS ES6+ · Tailwind          ${M('# where i visit')}
data      MySQL · Redis · EXPLAIN, a lot of EXPLAIN
tools     Git · Docker · Arch/Omarchy · Jira · Bitbucket
${M('not on the list: wordpress plugins at 2am. we don’t talk about that.')}`,
      work: () => `01 ${L('https://veda-app.com', 'veda-app.com')}           core SaaS + mobile APIs for hundreds of schools
02 ${L('https://inventory.ingrails.com', 'inventory.ingrails.com')} multi-tenant ERP (Symfony + React)
03 ${L('https://aabhyas.app/', 'aabhyas.app')}             exam prep for Nepal
04 ${L('https://www.youtube.com/@sashwat_um', 'Sashwat UM')}              youtube, 600+ subscribers
${M('the code is in private orgs. no, you can’t see it. yes, it has tests. some.')}`,
      writing: () => { setTimeout(() => { location.href = '/blog/'; }, 700); return 'opening the blog… bring chiya, some posts are long.'; },
      blog: () => cmds.writing(),
      contact: () => `email     ${L('mailto:' + MAIL, MAIL, false)}
linkedin  ${L('https://www.linkedin.com/in/shekhar-luitel33/', 'shekhar-luitel33')}
phone     +977 9846684310   ${M('(whatsapp works. calls at 3am do not.)')}`,
      resume: () => { open('/resume/', '_blank'); return 'opened the CV in a new tab. it’s the same person, just in a tie.'; },
      cv: () => cmds.resume(),
      neofetch: () => `${C('        /\\         ')}  ${C('shekhar')}@${C('nepal')}
${C('       /  \\        ')}  ----------------
${C('      /\\   \\       ')}  ${C('OS')}       Arch Linux (Omarchy), btw
${C('     /  __  \\      ')}  ${C('Host')}     Veda App (वेद)
${C('    /  (  )  \\     ')}  ${C('Uptime')}   3+ years in production
${C('   / __|  |__\\\\    ')}  ${C('Shell')}    zsh + one very lazy git alias
${C('  /.\`        \`.\\   ')}  ${C('Stack')}    PHP 8, Laravel, Symfony, React, MySQL
                      ${C('Fuel')}     chiya (milk tea), 4 cups/day
                      ${C('Location')} Biratnagar ↔ Lalitpur
                      ${C('Bugs')}     yes`,
      ls: () => `about.txt  stack.md  work/  blog/  resume.pdf  ${M('.secrets/')}`,
      'ls -a': () => cmds.ls(),
      'ls -la': () => cmds.ls(),
      pwd: () => '/home/shekhar/probably-the-office',
      date: () => `${npTime().toDateString()}, ${$('#hero-clock')?.textContent || ''}. ${statusFor(npTime().getHours())}`,
      time: () => cmds.date(),
      history: () => hist.length ? hist.map((h, i) => `${String(i + 1).padStart(3)}  ${esc(h)}`).join('\n') : 'empty. a fresh start. enjoy it.',
      sky: (a) => {
        const ok = ['day', 'night', 'dawn', 'sunset', 'live'];
        if (!a) return `usage: sky day | night | dawn | sunset | live  ${M('(the sky follows real Nepal time by default)')}`;
        if (!ok.includes(a)) return `"${esc(a)}" is not a sky. try day, night, dawn, sunset or live.`;
        setSky(a === 'live' ? null : a); close(); scrollTo({ top: 0, behavior: 'smooth' });
        return null;
      },
      clear: () => { out.innerHTML = ''; return null; },
      exit: () => { close(); return null; },
      cd: (a) => !a || a === '~' ? 'you are already home.' : a === '..' ? 'there is no "up" from here. this is the top. the summit. 8848m.' : `cd: ${esc(a)}: no such directory (but i like your optimism)`,
      cat: (a) => !a ? 'cat what? (try: cat about.txt)'
        : /about/.test(a) ? 'Shekhar. Builds backends in Nepal. Likes clean schemas, quiet APIs and strong chiya. Dislikes N+1 queries and Friday deploys.'
        : /stack/.test(a) ? cmds.stack()
        : /resume/.test(a) ? 'binary file. try `resume` instead, it opens like a normal document.'
        : /secret/.test(a) ? 'Permission denied. nice try though.'
        : `cat: ${esc(a)}: no such file. the cat is confused. 🐈`,
      echo: (a, raw) => esc(raw.replace(/^echo\s*/i, '')) || '…',
      man: (a) => a ? `no manual entry for ${esc(a)}. it’s a portfolio, not a distro.` : 'what manual page do you want? (there aren’t any. try help.)',
      ping: () => 'PONG. 40ms. not bad for a server in Nepal.',
      vim: () => 'you are now stuck in vim. just kidding. (type :q to leave, as is tradition)',
      ':q': () => { close(); return null; },
      ':wq': () => { close(); return null; },
      emacs: () => 'that’s a whole operating system, and this is a small terminal.',
      nano: () => 'respectable choice. no judgement here.',
      git: (a) => a === 'blame' ? 'it was me. it’s always me.' : a === 'push' ? 'pushing to production on a… what day is it? fine. pushed.' : a === 'status' ? 'on branch main. your branch is ahead by 1 portfolio.' : 'git what? (status, blame, push. i have opinions on all three.)',
      npm: () => 'installing 1,284 packages to print "hello"… done. 3 vulnerabilities. as usual.',
      composer: () => 'composer install… ✓ vendor/ is now bigger than the project. normal.',
      php: () => 'PHP is not dead. it is serving your school’s attendance right now.',
      exit_: null,
    };
    delete cmds.exit_;

    /* ---- secret commands: deliberately not in help ---- */
    const secrets = {
      iddqd: () => { meteors(80); toast('✦ god mode enabled'); return `${C('GOD MODE ON.')} you are invincible.\n${M('production is not. please still write tests.')}`; },
      idkfa: () => { toast('✦ all weapons unlocked'); return 'all weapons: PHP, Laravel, Symfony, React, MySQL, EXPLAIN, coffee… no wait, chiya.'; },
      momo: () => { rain(['🥟'], 46); toast('🥟 momo rain'); return 'momo delivery incoming. jhol achar not included.'; },
      chiya: async () => {
        print('brewing chiya…');
        for (const s of ['[■□□□□] boiling water', '[■■□□□] adding tea leaves', '[■■■□□] milk', '[■■■■□] sugar (two spoons, don’t argue)', '[■■■■■] done']) { await sleep(450); print(M(s)); }
        rain(['☕'], 14);
        return 'here you go ☕. now the code will compile.';
      },
      everest: () => { setSky('dawn'); meteors(20); toast('🏔 summit reached'); close(); scrollTo({ top: 0, behavior: 'smooth' }); return null; },
      'sudo make me a sandwich': () => 'okay. 🥪',
      'make me a sandwich': () => 'what? make it yourself.',
      'rm -rf /': async () => {
        for (const f of ['/var/www/veda', '/etc/nginx', '/home/shekhar/chiya-recipes', '/usr/bin/php', '/boot']) { await sleep(320); print(M(`removing ${f} …`)); }
        await sleep(500);
        return `${C('just kidding.')} backups exist. probably. please don’t try this on a real server.`;
      },
      'rm -rf': () => secrets['rm -rf /'](),
      'hire shekhar': () => {
        setTimeout(() => { location.href = `mailto:${MAIL}?subject=${encodeURIComponent('Let’s work together')}`; }, 600);
        toast('📬 excellent decision');
        return 'opening your email client. best command you’ve typed today.';
      },
      sashwat: () => { meteors(30); return `${C('you found the creator’s code.')}\nSashwat UM is where I teach on YouTube → ${L('https://www.youtube.com/@sashwat_um', 'youtube.com/@sashwat_um')}\n${M('subscribing gives +10 karma. scientifically proven.')}`; },
      avenger: () => { try { localStorage.setItem('cheats', '1'); } catch (e) {} showBar(); toast('🛡 avengers, assemble — cheats unlocked ↑'); return `${C('🛡 avengers, assemble.')} ${M('cheat bar unlocked — you clearly know the owner.')}
${M('─────────────────────────────────────────────────────────────')}
  ${C('↑↑↓↓←→←→BA')}         ${M('(press on the page, not here)')} meteor shower
  ${C('tap the moon ×5')}    same thing, for phones 📱 (or the ☄ button up top)
  ${C('iddqd')}              god mode + meteors
  ${C('momo')}               it rains momos 🥟
  ${C('chiya')}              brews tea, step by step ☕
  ${C('everest')}            summit at dawn 🏔
  ${C('hire shekhar')}       opens an email to Shekhar
  ${C('sashwat')}            the creator\u2019s code
  ${C('rm -rf /')}           deletes the server (don\u2019t panic)
  ${C('friday deploy')}      try it. you\u2019ll see.
  ${C('spider')}             your friendly neighbourhood Spider-Man 🕷 drops in
  ${C('sudo make me a sandwich')} · ${C('xyzzy')} · ${C('42')}
${M('─────────────────────────────────────────────────────────────')}
${M('also: sky day | night | dawn | sunset | live')}
${C('↑ the cheat bar is now pinned to the top of the page. ✕ hides it.')}`; },
      avengers: () => secrets.avenger(),
      spider: () => { toggleSpider(); return spiderOn() ? `🕷 spider mode on. Spider-Man follows you as you scroll. click him and see.` : 'spider mode off. he swung back home. 🕸'; },
      spiderman: () => { if (!spiderOn()) toggleSpider(); return `🕷 your friendly neighbourhood Spider-Man is here.\n${M('scroll down — he\u2019ll follow. click him for a spin. type spider to send him home.')}`; },
      xyzzy: () => 'nothing happens. (it’s an old adventure-game thing. you’re clearly a person of culture.)',
      42: () => 'yes. but what was the question?',
      'friday deploy': () => { document.body.classList.add('shake'); setTimeout(() => document.body.classList.remove('shake'), 900); return 'NO.'; },
      konami: () => 'you know what to do. ↑ ↑ ↓ ↓ ← → ← → b a (outside the terminal)',
    };

    /* ---- natural-language-ish answers ---- */
    const talk = [
      [/\b(hi|hello|hey|namaste|namaskar|yo)\b/, () => pick(['namaste 🙏. type help, or just ask me something.', 'hello! you found the terminal. most people just scroll.', 'hey. coffee or chiya? (correct answer: chiya)'])],
      [/hir(e|ing)|job|work with|freelance|available|opportunit/, () => `Full-time at Veda App right now, but open to interesting consulting, architecture chats and good conversations.\nfastest route → ${L('mailto:' + MAIL, MAIL, false)} ${M('(or type the secret command… you’ll figure it out)')}`],
      [/salary|rate|price|cost|charge|money/, () => 'depends on the problem. a weird legacy codebase costs extra. emotional damages.'],
      [/laravel.*symfony|symfony.*laravel/, () => 'Laravel when you want to ship by friday. Symfony when it has to survive for ten years. I use both, so I’m contractually unable to pick.'],
      [/\blaravel\b/, () => 'Laravel: queues, events, Eloquent. it’s like PHP went to therapy and came back nicer.'],
      [/\bsymfony\b/, () => 'Symfony: DI containers, Doctrine, and strong opinions. powers the inventory ERP.'],
      [/\breact\b/, () => 'React: yes. I write it. the frontend team also lets me, which is nice of them.'],
      [/\b(mysql|sql|database|query|index)\b/, () => 'MySQL is my comfort zone. first answer to "why is it slow?": EXPLAIN. second answer: an index. third answer: also an index.'],
      [/wordpress/, () => 'we don’t say that word here. (fine, yes, I can.)'],
      [/\b(java|python|golang|go|rust|c\+\+|node)\b/, () => 'good languages. I mostly speak PHP and JavaScript, and a bit of Nepali-flavoured SQL.'],
      [/tabs.*spaces|spaces.*tabs/, () => 'spaces. 4 of them. PSR-12 said so, and I don’t argue with standards documents.'],
      [/\b(ai|chatgpt|gpt|claude|copilot|llm)\b/, () => 'AI writes code fast. somebody still has to know why it’s wrong. that’s the job now.'],
      [/\b(bug|error|broken|500)\b/, () => 'have you tried turning it off and on again? no? me neither. I read the logs.'],
      [/deploy|production|prod\b/, () => 'deploy rules: never on friday, always with a rollback, and announce it in the channel first.'],
      [/coffee/, () => 'coffee is fine. chiya is better. this is not up for debate.'],
      [/\b(tea|chai)\b/, () => 'you mean chiya. type it. go on.'],
      [/\b(age|old)\b/, () => 'old enough to have deployed on a friday once. young enough to never do it again.'],
      [/where|location|live|from/, () => 'Biratnagar and Lalitpur, Nepal. 26.45°N, 87.27°E. the mountains in the header are (artistically) real.'],
      [/github|source|repo|code/, () => 'most of my code lives in private company orgs. this site’s code? view-source. I won’t stop you.'],
      [/linkedin/, () => `${L('https://www.linkedin.com/in/shekhar-luitel33/', 'linkedin.com/in/shekhar-luitel33')} — 600+ followers, mostly Atlassian community folks.`],
      [/atlassian|jira|confluence|bitbucket|community/, () => 'regular at Atlassian Community Kathmandu & ACE Lalitpur. I also volunteer sometimes. scroll to "out in the community".'],
      [/joke|funny|lol|haha/, () => pick(['why do backend devs hate nature? too many bugs and no logs.', 'a SQL query walks into a bar, goes up to two tables and asks: "can I JOIN you?"', 'there are 10 kinds of people: those who understand binary, and those who don’t.'])],
      [/\b(love|marry|date)\b/, () => 'flattered. but I’m in a committed relationship with my terminal.'],
      [/thank/, () => 'anytime. 🙏'],
      [/weather|rain|cold|hot/, () => 'look at the sky up top. it follows real Nepal time. close enough to a forecast.'],
      [/secret|cheat|easter|hidden/, () => 'secrets? in a portfolio? I would never. (try things. classic game cheat codes are a good start.)'],
      [/who.*(made|built|design)|how.*(made|built)/, () => 'hand-built with vanilla JS, canvas and CSS. no framework, no template. the mountains are randomly generated every visit.'],
    ];

    const unknown = (raw) => {
      const all = Object.keys(cmds);
      const near = all.find((c) => lev(raw.split(' ')[0], c) <= 2);
      if (near) return `command not found: ${esc(raw)}. did you mean ${C(near)}? ${M('(typos happen. I once wrote $tihs.)')}`;
      return pick([
        `command not found: ${esc(raw)}. bold of you to assume this terminal does that.`,
        `${esc(raw)}? I asked the database. it returned 0 rows.`,
        `"${esc(raw)}" — interesting. not supported. try ${C('help')}.`,
        `404: command "${esc(raw)}" not found. even the server is confused.`,
        `I don’t know "${esc(raw)}", but I respect the confidence.`,
      ]);
    };
    const lev = (a, b) => {
      const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
      for (let j = 1; j <= b.length; j++) d[0][j] = j;
      for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      return d[a.length][b.length];
    };

    const run = async (raw) => {
      const low = raw.toLowerCase().trim().replace(/\s+/g, ' ');
      const [name, ...rest] = low.split(' ');
      const arg = rest.join(' ');
      if (secrets[low]) return secrets[low]();
      if (low.startsWith('sudo')) return low === 'sudo' ? 'sudo what?' : 'nice try. this incident will be reported to the DBA.';
      if (cmds[low]) return cmds[low](arg, raw);
      if (cmds[name]) return cmds[name](arg, raw);
      for (const [re, fn] of talk) if (re.test(low)) return fn();
      return unknown(raw);
    };

    /* ---- input, history, tab-complete ---- */
    const hist = []; let hi = 0;
    const openT = () => {
      term.hidden = false;
      if (!out.textContent) print(`${M('shekhar@nepal — tiny shell. type')} ${C('help')}${M(', or just ask something.')}`);
      setTimeout(() => input.focus(), 30);
    };
    const close = () => { term.hidden = true; };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const raw = input.value.trim(); input.value = '';
      if (!raw) return print(M('…you pressed enter on nothing. very zen.'));
      hist.push(raw); hi = hist.length;
      print(`${C('$')} ${esc(raw)}`);
      input.disabled = true;
      try { const res = await run(raw); if (res) print(res); } finally { input.disabled = false; input.focus(); }
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' && hi > 0) { input.value = hist[--hi]; e.preventDefault(); }
      else if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ''; e.preventDefault(); }
      else if (e.key === 'Tab') {
        e.preventDefault();
        const m = Object.keys(cmds).filter((c) => c.startsWith(input.value.toLowerCase()) && !c.startsWith(':'));
        if (m.length === 1) input.value = m[0] + ' ';
        else if (m.length > 1) print(M(m.join('  ')));
      }
    });
    $('#term-open')?.addEventListener('click', openT);
    $('#term-close').addEventListener('click', close);
    term.addEventListener('click', (e) => { if (e.target === term) close(); });

    /* ---- konami code, anywhere on the page ---- */
    const cheat = () => {
      setSky('night'); meteors(120); rain(['✦', '★', '✧'], 50);
      toast('✦ <b>cheat activated:</b> meteor shower');
    };
    window.__cheat = cheat; window.__toast = toast;

    /* ---- spider mode: Spider-Man (3D, js/spider3d.js) hangs from a thread and follows the scroll.
       the little svg spider below shows while the model loads, and stays if WebGL is missing ---- */
    const spiderOn = () => { try { return localStorage.getItem('spider') === '1'; } catch (e) { return !!$('#spider'); } };
    let spiderLoop = null;
    const SPIDER_SVG = `<svg viewBox="0 0 120 140" width="100%" height="100%" aria-hidden="true">
      <g class="legs" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" fill="none">
        <path class="l l1" d="M44 44 Q20 30 10 46"/><path class="l l2" d="M42 56 Q14 52 6 70"/><path class="l l3" d="M42 68 Q16 76 12 96"/><path class="l l4" d="M46 78 Q28 96 30 118"/>
        <path class="l r1" d="M76 44 Q100 30 110 46"/><path class="l r2" d="M78 56 Q106 52 114 70"/><path class="l r3" d="M78 68 Q104 76 108 96"/><path class="l r4" d="M74 78 Q92 96 90 118"/>
      </g>
      <ellipse cx="60" cy="40" rx="24" ry="27" fill="currentColor"/>
      <path d="M50 30 l10 8 l10 -8 M60 38 v12" stroke="#ffd9b3" stroke-width="3" stroke-linecap="round" fill="none" opacity=".85"/>
      <circle cx="60" cy="86" r="21" fill="currentColor"/>
      <g class="eyes"><circle cx="51" cy="88" r="8" fill="#fff"/><circle cx="69" cy="88" r="8" fill="#fff"/>
        <circle class="pupil" cx="51" cy="90" r="3.6" fill="#1d2124"/><circle class="pupil" cx="69" cy="90" r="3.6" fill="#1d2124"/></g>
      <path d="M53 99 Q60 104 67 99" stroke="#ffd9b3" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <circle cx="44" cy="97" r="3" fill="#ff9b5e" opacity=".6"/><circle cx="76" cy="97" r="3" fill="#ff9b5e" opacity=".6"/>
    </svg>`;
    const WEB_SVG = `<svg viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1">
      ${[0, 15, 30, 45, 60, 75, 90].map((a) => { const r = a * Math.PI / 180; return `<path d="M200 0 L${200 - Math.sin(r) * 200} ${Math.cos(r) * 200}"/>`; }).join('')}
      ${[40, 75, 110, 145, 180].map((R) => `<path d="${[0, 15, 30, 45, 60, 75, 90].map((a, k) => { const r = a * Math.PI / 180; return `${k ? 'L' : 'M'}${(200 - Math.sin(r) * R).toFixed(1)} ${(Math.cos(r) * R).toFixed(1)}`; }).join(' ')}"/>`).join('')}
    </svg>`;
    const mountSpider = () => {
      if ($('#spider')) return;
      const el = document.createElement('div');
      el.id = 'spider'; el.className = 'spider';
      el.innerHTML = `<div class="spider-web">${WEB_SVG}</div><div class="spider-rig"><div class="spider-thread"></div><button type="button" class="spider-bug" aria-label="Spider-Man — click me">${SPIDER_SVG}</button></div>`;
      document.body.appendChild(el);
      const rig = el.querySelector('.spider-rig'), thread = el.querySelector('.spider-thread'), bug = el.querySelector('.spider-bug');
      const pupils = [...el.querySelectorAll('.pupil')];
      let s3 = null;
      if (window.WebGLRenderingContext) import('/js/spider3d.js?v=1').then(async (m) => {
        const cv = document.createElement('canvas');
        cv.className = 'spider-3d';
        const api = await m.create(cv, { reduced });
        if (el._gone) { api.dispose(); return; }
        bug.style.setProperty('--k', (api.attach / api.aspect).toFixed(4));
        bug.replaceChildren(cv); bug.classList.add('is-3d');
        s3 = el._s3 = api;
      }).catch(() => {});
      let len = 0, ang = 0, zipUntil = 0, mx2 = innerWidth / 2, my2 = innerHeight / 2;
      const onMove = (e) => { mx2 = e.clientX; my2 = e.clientY; };
      addEventListener('pointermove', onMove, { passive: true });
      bug.addEventListener('click', () => {
        zipUntil = performance.now() + 1100; s3?.spin();
        toast(pick(['thwip! 🕸', 'hey! that tickles', 'back to the web…', 'I fix bugs. I am not one.', 'with great power comes great uptime']));
      });
      requestAnimationFrame(() => el.classList.add('in'));
      const tick = () => {
        if (!$('#spider')) return;
        const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), p = scrollY / max;
        const zip = performance.now() < zipUntil;
        const target = zip ? 0 : (s3 && innerWidth < 700 ? 125 : 70) + p * (innerHeight * (innerWidth < 700 ? 0.55 : 0.68));
        const prev = len; len = lerp(len, target, zip ? 0.18 : 0.07);
        const v = len - prev;
        ang = lerp(ang, Math.max(-22, Math.min(22, -v * 1.6)) + Math.sin(performance.now() / 900) * 3, 0.08);
        thread.style.height = `${len}px`;
        rig.style.transform = `rotate(${ang}deg)`;
        bug.classList.toggle('moving', Math.abs(v) > 0.6);
        const r = bug.getBoundingClientRect(), dx = mx2 - (r.left + r.width / 2), dy = my2 - (r.top + r.height * 0.63), d = Math.hypot(dx, dy) || 1;
        if (s3) { const c = (x) => Math.max(-1, Math.min(1, x)); s3.frame(c(dx / (innerWidth * 0.45)), c(dy / (innerHeight * 0.5)), v); }
        else pupils.forEach((pp) => pp.setAttribute('transform', `translate(${(dx / d * 2.6).toFixed(2)} ${(dy / d * 2.6).toFixed(2)})`));
        spiderLoop = requestAnimationFrame(tick);
      };
      tick();
      el._off = () => removeEventListener('pointermove', onMove);
    };
    const unmountSpider = () => {
      const el = $('#spider'); if (!el) return;
      el._gone = true; el.classList.remove('in'); el._off?.(); cancelAnimationFrame(spiderLoop);
      el._s3?.dispose();
      setTimeout(() => el.remove(), 600);
    };
    const toggleSpider = () => {
      const on = !spiderOn();
      try { localStorage.setItem('spider', on ? '1' : '0'); } catch (e) {}
      on ? mountSpider() : unmountSpider();
      $$('.cheatbar [data-fx="spider"]').forEach((b) => b.classList.toggle('is-on', on));
    };
    if (spiderOn()) mountSpider();

    const FX = {
      meteors: ['☄ meteor shower', () => cheat()],
      god: ['⚡ god mode', () => { meteors(80); toast('✦ god mode enabled'); }],
      momo: ['🥟 momo', () => { rain(['🥟'], 46); toast('🥟 momo rain'); }],
      chiya: ['☕ chiya', () => { rain(['☕'], 18); toast('☕ chiya is ready'); }],
      everest: ['🏔 everest', (e) => { switchMode('dawn', e); meteors(20); toast('🏔 summit reached'); scrollTo({ top: 0, behavior: 'smooth' }); }],
      friday: ['🫨 friday deploy', () => { document.body.classList.add('shake'); setTimeout(() => document.body.classList.remove('shake'), 900); toast('friday deploy? <b>NO.</b>'); }],
      spider: ['🕷 spider', () => { toggleSpider(); toast(spiderOn() ? '🕷 spider mode — scroll down' : '🕸 Spider-Man swung home'); }],
      term: ['&gt;_ terminal', () => openT()],
    };
    const MODES = [['live', '⟳ live'], ['day', '☀ day'], ['dawn', '🌄 dawn'], ['sunset', '🌇 sunset'], ['night', '☾ night']];
    function showBar() {
      if ($('.cheatbar')) return;
      const cur = window.__sky || 'live';
      const bar = document.createElement('div');
      bar.className = 'cheatbar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Cheats');
      bar.innerHTML = `<span class="cb-title">✦ cheats</span>`
        + `<div class="cb-group">${MODES.map(([k, l]) => `<button type="button" data-mode="${k}" class="${k === cur ? 'is-on' : ''}">${l}</button>`).join('')}</div>`
        + `<div class="cb-group">${Object.entries(FX).map(([k, [l]]) => `<button type="button" data-fx="${k}">${l}</button>`).join('')}</div>`
        + `<button type="button" class="cb-x" aria-label="Hide cheat bar">✕</button>`;
      document.body.prepend(bar); body.classList.add('has-cheats');
      bar.querySelector('[data-fx="spider"]')?.classList.toggle('is-on', spiderOn());
      bar.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.mode) switchMode(b.dataset.mode, e);
        else if (b.dataset.fx) FX[b.dataset.fx][1](e);
        else if (b.classList.contains('cb-x')) {
          bar.remove(); body.classList.remove('has-cheats');
          try { localStorage.setItem('cheats', '0'); } catch (err) {}
          toast('cheat bar hidden — type avenger to bring it back');
        }
      });
    }
    try { if (localStorage.getItem('cheats') === '1') showBar(); } catch (e) {}
    $('#term-fab')?.addEventListener('click', openT);
    let typed = '';
    const KON = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
    let kp = 0;
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !term.hidden) return close();
      const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName);
      if ((e.key === '~' || e.key === '`') && !typing) { e.preventDefault(); term.hidden ? openT() : close(); return; }
      if (typing) return;
      if (e.key.length === 1) {
        typed = (typed + e.key.toLowerCase()).slice(-12);
        if (typed.endsWith('avenger')) {
          typed = '';
          try { localStorage.setItem('cheats', '1'); } catch (err) {}
          if ($('.cheatbar')) toast('🛡 cheat bar is already up there ↑'); else { showBar(); toast('🛡 avengers, assemble — cheats unlocked ↑'); meteors(30); }
        }
      }
      kp = e.key.toLowerCase() === KON[kp] ? kp + 1 : (e.key.toLowerCase() === KON[0] ? 1 : 0);
      if (kp === KON.length) {
        kp = 0; cheat();
      }
    });
  })();
})();
