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

  /* ---------------- HERO: himalayan night sky ---------------- */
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
        { pts: ridge(8, 0.55, 0.9), base: 0.62, amp: 0.30, z: 0.15, top: '#4a5470', bot: '#141b2b', snow: true },
        { pts: ridge(7, 0.5, 0.7), base: 0.72, amp: 0.16, z: 0.35, top: '#1c2436', bot: '#111725' },
        { pts: ridge(7, 0.5, 0.6), base: 0.80, amp: 0.12, z: 0.6, top: '#121927', bot: '#0d121d' },
        { pts: ridge(6, 0.45, 0.5), base: 0.88, amp: 0.08, z: 1, top: '#0b1019', bot: '#0a0e16' },
      ];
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

    const frame = () => {
      if (!running) return;
      t += 1 / 60;
      smx = lerp(smx, mx, 0.05); smy = lerp(smy, my, 0.05);

      // sky
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#05070d'); g.addColorStop(0.55, '#0e1424'); g.addColorStop(0.85, '#1e1e2c'); g.addColorStop(1, '#2a2230');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // moon
      const mxp = W * 0.8 + smx * 8, myp = H * 0.22 + smy * 5, mr = Math.max(26, Math.min(W, H) * 0.045);
      const glow = ctx.createRadialGradient(mxp, myp, mr * 0.5, mxp, myp, mr * 7);
      glow.addColorStop(0, 'rgba(255,217,179,.28)'); glow.addColorStop(1, 'rgba(255,217,179,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffe9d2'; ctx.beginPath(); ctx.arc(mxp, myp, mr, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(10,14,22,.14)';
      ctx.beginPath(); ctx.arc(mxp - mr * .3, myp - mr * .2, mr * .22, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(mxp + mr * .35, myp + mr * .3, mr * .14, 0, 7); ctx.fill();

      // stars
      for (const s of stars) {
        const [x, y] = starPos(s);
        let a = 0.45 + 0.55 * Math.sin(t * s.sp + s.ph) * 0.5 + 0.25;
        const hd = Math.hypot(x - hoverX, y - hoverY);
        if (hd < 140) a = Math.min(1, a + (1 - hd / 140) * 0.8);
        ctx.fillStyle = s.warm ? `rgba(255,217,179,${a})` : `rgba(244,241,234,${a})`;
        ctx.beginPath(); ctx.arc(x, y, s.r * (hd < 140 ? 1 + (1 - hd / 140) * 0.8 : 1), 0, 7); ctx.fill();
      }

      // hover web
      if (hoverX > -900 && !current) {
        ctx.lineWidth = 0.6;
        for (const s of stars) {
          const [x, y] = starPos(s), d = Math.hypot(x - hoverX, y - hoverY);
          if (d < 120) {
            ctx.strokeStyle = `rgba(255,217,179,${(1 - d / 120) * 0.35})`;
            ctx.beginPath(); ctx.moveTo(hoverX, hoverY); ctx.lineTo(x, y); ctx.stroke();
          }
        }
      }

      // user constellations
      const drawPath = (c, alpha) => {
        if (c.pts.length < 1) return;
        ctx.strokeStyle = `rgba(255,217,179,${alpha * 0.8})`; ctx.lineWidth = 1.1;
        ctx.beginPath();
        c.pts.forEach((s, i) => { const [x, y] = starPos(s); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.stroke();
        c.pts.forEach((s) => {
          const [x, y] = starPos(s);
          ctx.fillStyle = `rgba(255,233,210,${alpha})`;
          ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill();
          ctx.strokeStyle = `rgba(255,217,179,${alpha * 0.4})`;
          ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.stroke();
        });
        if (c.name && c.pts.length > 2) {
          const [x, y] = starPos(c.pts[c.pts.length - 1]);
          ctx.fillStyle = `rgba(255,217,179,${alpha})`;
          ctx.font = '20px Mansalva, cursive';
          ctx.fillText(c.name, x + 12, y - 10);
        }
      };
      drawn = drawn.filter((c) => (c.life -= 1 / 60 / 9) > 0);
      drawn.forEach((c) => drawPath(c, Math.min(1, c.life * 2)));
      if (current) drawPath(current, 1);

      // shooting stars
      if (!reduced && Math.random() < 0.004) {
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

      // mountains
      for (const rg of ridges) {
        const off = smx * rg.z * 40, n = 160;
        let minY = H;
        ctx.beginPath(); ctx.moveTo(-60, H);
        for (let i = 0; i <= n; i++) {
          const fx = i / n, x = -60 + fx * (W + 120) + off, y = ridgeY(rg, fx) + smy * rg.z * 10;
          minY = Math.min(minY, y); ctx.lineTo(x, y);
        }
        ctx.lineTo(W + 60, H); ctx.closePath();
        const mg = ctx.createLinearGradient(0, minY, 0, H * rg.base + 20);
        mg.addColorStop(0, rg.top); mg.addColorStop(1, rg.bot);
        ctx.fillStyle = mg; ctx.fill();
        if (rg.snow) {
          // moonlit snow on the highest peaks
          ctx.save(); ctx.clip();
          const sg = ctx.createLinearGradient(0, minY, 0, minY + H * 0.09);
          sg.addColorStop(0, 'rgba(244,241,234,.55)'); sg.addColorStop(1, 'rgba(244,241,234,0)');
          ctx.fillStyle = sg; ctx.fillRect(0, minY, W, H * 0.09);
          ctx.restore();
        }
      }

      // haze above city
      const hz = ctx.createLinearGradient(0, H * 0.7, 0, H);
      hz.addColorStop(0, 'rgba(255,155,94,0)'); hz.addColorStop(1, 'rgba(255,155,94,.07)');
      ctx.fillStyle = hz; ctx.fillRect(0, H * 0.7, W, H * 0.3);

      // city lights on the nearest ridge
      for (const l of lights) {
        const off = smx * l.ridge.z * 40;
        const x = -60 + l.x * (W + 120) + off, y = ridgeY(l.ridge, l.x) + smy * 10 + l.dy;
        const a = 0.55 + 0.45 * Math.sin(t * 1.3 + l.ph) * (Math.sin(t * 0.37 + l.ph * 3) > 0.92 ? 0 : 1);
        ctx.fillStyle = l.hue === 32 ? `rgba(255,196,140,${a})` : `rgba(190,220,255,${a * 0.8})`;
        ctx.fillRect(x, y, l.r, l.r);
      }

      requestAnimationFrame(frame);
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

  /* ---------------- terminal (press ~) ---------------- */
  (function terminal() {
    const term = $('#term'), out = $('#term-out'), form = $('#term-form'), input = $('#term-input');
    if (!term) return;
    const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const print = (html) => { out.insertAdjacentHTML('beforeend', html + '\n'); out.scrollTop = out.scrollHeight; };
    const cmds = {
      help: () => '<span class="m">commands:</span> whoami  stack  work  writing  contact  resume  sky  time  clear  exit',
      whoami: () => 'Shekhar Luitel — full stack developer (mid backend, jr frontend) @ Veda App, Nepal.\n3+ years · PHP · Laravel · Symfony · React · MySQL',
      stack: () => 'backend  : PHP 8, Laravel, Symfony, CodeIgniter\nfrontend : React, Vue, JS ES6+, Tailwind\ndata     : MySQL, Redis, query tuning\ntools    : Git, Docker, Arch/Omarchy, Jira, Bitbucket',
      work: () => '01 <a href="https://veda-app.com" target="_blank" rel="noopener">veda-app.com</a>          core SaaS + mobile APIs\n02 <a href="https://inventory.ingrails.com" target="_blank" rel="noopener">inventory.ingrails.com</a> multi-tenant ERP\n03 <a href="https://aabhyas.app/" target="_blank" rel="noopener">aabhyas.app</a>            exam prep for Nepal',
      writing: () => { location.href = '/blog/'; return 'opening /blog/ …'; },
      contact: () => 'email    : <a href="mailto:shekharluitelofficial@gmail.com">shekharluitelofficial@gmail.com</a>\nlinkedin : <a href="https://www.linkedin.com/in/shekhar-luitel33/" target="_blank" rel="noopener">shekhar-luitel33</a>\nphone    : +977 9846684310',
      resume: () => { open('/resume/', '_blank'); return 'opening resume in a new tab …'; },
      sky: () => { close(); scrollTo({ top: 0, behavior: 'smooth' }); return ''; },
      time: () => `${$('#hero-clock').textContent} — ${statusFor(npTime().getHours())}`,
      sudo: () => 'nice try. this incident will be reported to the DBA.',
      clear: () => { out.innerHTML = ''; return null; },
      exit: () => { close(); return null; },
    };
    const openT = () => {
      term.hidden = false;
      if (!out.textContent) print('<span class="m">shekhar@nepal — tiny shell. type</span> <span class="c">help</span>');
      setTimeout(() => input.focus(), 30);
    };
    const close = () => { term.hidden = true; };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = input.value.trim(); input.value = '';
      if (!raw) return;
      print(`<span class="c">$</span> ${esc(raw)}`);
      const fn = cmds[raw.toLowerCase().split(/\s+/)[0]];
      const res = fn ? fn() : `command not found: ${esc(raw)} — try <span class="c">help</span>`;
      if (res) print(res);
    });
    $('#term-open').addEventListener('click', openT);
    $('#term-close').addEventListener('click', close);
    term.addEventListener('click', (e) => { if (e.target === term) close(); });
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !term.hidden) return close();
      const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName);
      if ((e.key === '~' || e.key === '`') && !typing) { e.preventDefault(); term.hidden ? openT() : close(); }
    });
  })();
})();
