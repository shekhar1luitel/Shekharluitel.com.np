/* shekharluitel.com.np — night shift
   hand-written, no frameworks. */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('one-page'));
  // homepage "scenes": the page itself never scrolls; a wheel, swipe or key plays the move to the next section.
  // Not with reduced motion (normal scrolling page) and never without JS.
  const SCENES = !reduced && !document.documentElement.classList.contains('one-page') && !!document.querySelector('main > section.hero');
  document.documentElement.classList.toggle('scenes', SCENES); // index.html sets it in <head> so the first paint is already a scene
  // "Read as one page" (second skip link): the scenes show one section at a time, so the rest is out of reach for
  // screen readers' reading and heading keys; one-page mode is the plain scrolling layout reduced motion gets
  const onePage = document.getElementById('onepage-link');
  if (onePage) {
    if (document.documentElement.classList.contains('one-page')) { onePage.href = '/?onepage=0'; onePage.textContent = 'Back to scenes'; }
    else if (!SCENES) onePage.hidden = true; // already one page (reduced motion): nothing to offer
  }
  const body = document.body;
  const rand = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------------- trek: live temperature at each real camp (one Open-Meteo request, when the section is seen) ---------------- */
  (() => {
    const tags = $$('.camp-now'), live = $('#trek-live');
    if (tags.length !== 5 || !('IntersectionObserver' in window)) return;
    const show = (t) => {
      t.forEach((c, i) => { if (tags[i] && c) tags[i].textContent = `· ${c.temp > 0 ? '' : c.temp < 0 ? '−' : ''}${Math.abs(c.temp)}°C now`; });
      const top = t[4]; if (live && top) live.textContent = ` right now at base camp: ${top.temp < 0 ? '−' : ''}${Math.abs(top.temp)}°C${top.wind >= 20 ? `, wind ${top.wind} km/h` : ''}.`;
    };
    const load = async () => {
      try {
        let hit = null; try { hit = JSON.parse(sessionStorage.getItem('camps') || 'null'); } catch (e) {} // storage blocked or junk: just fetch
        if (hit && Date.now() - hit.at < 30 * 60000 && Array.isArray(hit.t)) return show(hit.t);
        const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=27.715,28.400,28.530,28.083,28.004&longitude=85.520,83.687,83.878,85.415,86.853&elevation=2175,3210,4130,4380,5364&current=temperature_2m,wind_speed_10m&timezone=Asia%2FKathmandu', { signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined });
        if (!r.ok) return;
        const d = await r.json();
        const t = (Array.isArray(d) ? d : [d]).map((x) => x?.current ? { temp: Math.round(x.current.temperature_2m), wind: Math.round(x.current.wind_speed_10m) } : null);
        try { sessionStorage.setItem('camps', JSON.stringify({ at: Date.now(), t })); } catch (e) {}
        show(t);
      } catch (e) { /* no data: the route stays as it is */ }
    };
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '300px' });
    io.observe($('.trek'));
  })();

  /* ---------------- nepal clock ---------------- */
  const npTime = () => new Date(Date.now() + (5 * 60 + 45) * 60000 + new Date().getTimezoneOffset() * 60000);
  // Bikram Sambat date. Month lengths for 2083–2084 from the official calendar, checked against
  // Poush 1, 2083 = 16 Dec 2026. Outside that range we show nothing rather than a wrong date.
  const BS = { y0: 2083, start: Date.UTC(2026, 3, 14), m: [[31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30]] };
  const BS_NE = ['बैशाख', 'जेठ', 'असार', 'साउन', 'भदौ', 'असोज', 'कात्तिक', 'मंसिर', 'पुस', 'माघ', 'फागुन', 'चैत'];
  const BS_EN = ['Baisakh', 'Jestha', 'Asar', 'Shrawan', 'Bhadra', 'Ashwin', 'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra'];
  const bsDate = (t) => {
    let d = Math.floor((Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - BS.start) / 864e5);
    if (d < 0) return null;
    for (let yi = 0; yi < BS.m.length; yi++) for (let mi = 0; mi < 12; mi++) { if (d < BS.m[yi][mi]) return { y: BS.y0 + yi, m: mi, d: d + 1 }; d -= BS.m[yi][mi]; }
    return null;
  };
  const devDigits = (n) => String(n).replace(/\d/g, (c) => '०१२३४५६७८९'[c]);
  // holidays fixed to a Bikram Sambat date (lunar ones like Dashain move, so they're left out)
  const FEST = { '0-1': 'naya barsha! it’s Nepali New Year today.', '1-15': 'it’s Republic Day in Nepal today.', '2-15': 'it’s Asar 15: rice planting and dahi chiura across Nepal today.',
    '5-3': 'it’s Constitution Day in Nepal today.', '8-27': 'it’s Prithvi Jayanti, National Unity Day in Nepal.', '9-1': 'happy Maghe Sankranti: chaku, til and ghee in every kitchen today.', '10-7': 'it’s Democracy Day in Nepal today.' };
  // holidays on the English calendar that Nepal also keeps (keyed by Nepal-time month-day, 0-based month)
  const GFEST = { '11-25': 'it’s Christmas: a public holiday in Nepal too. merry Christmas!' };
  Object.assign(FEST, { '8-15': 'happy Tamu Lhosar: the Gurung new year.', '9-16': 'it’s Martyrs’ Day (Shahid Diwas) in Nepal today.' });
  // lunar festivals move every year: 2083 BS dates from the government holiday list, checked against the moon phase
  const FEST_Y = {
    '2083-8-9': 'it’s Dhanya Purnima (Jyapu Diwas): the rice-harvest full moon in Kathmandu.',
    '2083-9-24': 'happy Sonam Lhosar: the Tamang new year.', '2083-9-28': 'it’s Saraswati Puja: a good day to start learning something.',
    '2083-10-22': 'it’s Maha Shivaratri: bonfires tonight and crowds at Pashupatinath.', '2083-10-25': 'happy Gyalpo Lhosar: the Sherpa and Tibetan new year.',
    '2083-11-7': 'happy Holi! colours across the hills today (the Terai plays tomorrow).', '2083-11-8': 'happy Holi in the Terai today.',
    '2083-11-23': 'it’s Ghode Jatra: horse races at Tundikhel today.',
  };
  GFEST['2-8'] = 'it’s International Women’s Day: a holiday in Nepal too.';
  const festFor = (b, t) => (b && (FEST_Y[`${b.y}-${b.m}-${b.d}`] || FEST[`${b.m}-${b.d}`])) || (t && GFEST[`${t.getMonth()}-${t.getDate()}`]) || '';
  // the next `max` festivals within `days` of Nepal-time `from`: [{ i: days away, t: date, name }]
  const festName = (f) => f.replace(/^naya barsha! /, '').replace(/^(it’s|happy)\s+/i, '').split(/[:!,]/)[0].replace(/\s*today\.?$/, '').replace(/\.$/, '').replace(/ in Nepal$/, '');
  const nextFests = (from, max = 5, days = 120) => {
    const out = [];
    for (let i = 0; i < days && out.length < max; i++) {
      const t = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, 12), f = festFor(bsDate(t), t);
      if (f) out.push({ i, t, name: festName(f) });
    }
    return out;
  };
  const inDays = (i) => (i === 0 ? 'today' : i === 1 ? 'tomorrow' : `in ${i} days`);
  window.__bs = { date: bsDate, fest: festFor };
  const moonName = (p) => p < 0.03 || p > 0.97 ? 'new moon' : p < 0.22 ? 'waxing crescent' : p < 0.28 ? 'first quarter' : p < 0.47 ? 'waxing gibbous' : p < 0.53 ? 'full moon (purnima)' : p < 0.72 ? 'waning gibbous' : p < 0.78 ? 'last quarter' : 'waning crescent';
  const moonLit = (p) => Math.round((1 - Math.cos(2 * Math.PI * p)) * 50);
  const aqiWord = (a) => a <= 50 ? 'good' : a <= 100 ? 'moderate' : a <= 150 ? 'unhealthy for sensitive groups' : a <= 200 ? 'unhealthy' : 'very unhealthy';
  const hm = (x) => { const t = Math.round(x * 60), h = Math.floor(t / 60) % 24, m = t % 60; return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
  const BS_SEASON = ['new year · rhododendrons on the hills', 'the hottest month · pre-monsoon storms', 'monsoon arrives · rice planting', 'full monsoon · everything is green',
    'monsoon fading · Teej', 'clear skies come back · Dashain season', 'Tihar lights · the best mountain views', 'dry and clear · wedding season',
    'the coldest month · fog in the Terai, chiya season', 'Maghe Sankranti · still cold', 'spring starts · Holi', 'warm and dusty · the year’s last month'];
  const bsText = (t) => { const b = bsDate(t); return b ? `${BS_EN[b.m]} ${b.d}, ${b.y} BS` : ''; };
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
    const bs = $('#hero-bs'), b = bsDate(t);
    if (bs) { bs.textContent = b ? `${BS_NE[b.m]} ${devDigits(b.d)}, ${devDigits(b.y)}` : ''; bs.title = bsText(t); }
    const fest = hh >= 6 && hh < 22 ? festFor(b, t) : '';
    const s = $('#contact-status'); if (s) s.textContent = fest ? `it’s ${festName(fest)} here today — I’ll still reply, maybe a little slower.` : statusFor(hh);
    // the visitor's own time, so people abroad know when a reply is likely
    const lo = $('#contact-local');
    if (lo) {
      const diff = -new Date().getTimezoneOffset() - 345; // minutes the visitor is ahead of Nepal
      if (diff === 0) lo.textContent = 'you’re on Nepal time too. namaste, neighbour.';
      else {
        let city = ''; try { city = (Intl.DateTimeFormat().resolvedOptions().timeZone || '').split('/').pop().replace(/_/g, ' '); city = { Calcutta: 'Kolkata', Saigon: 'Ho Chi Minh City', Kiev: 'Kyiv', Katmandu: 'Kathmandu' }[city] || city; } catch (e) {}
        const mine = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        const a = Math.abs(diff), hrs = Math.floor(a / 60), mins = a % 60, gap = `${hrs ? hrs + 'h' : ''}${hrs && mins ? ' ' : ''}${mins ? mins + 'm' : ''}`;
        lo.textContent = `it’s ${mine}${city ? ' in ' + city : ' for you'} · Nepal is ${gap} ${diff < 0 ? 'ahead of' : 'behind'} you${mins === 45 || mins === 15 ? ` (yes, the ${mins} minutes are real)` : ''}`;
      }
    }
  };
  tick(); setInterval(tick, 20000);

  /* ---------------- navigation and entry animations ---------------- */
  const nav = $('.nav');
  // on the homepage the page never scrolls, a tall scene does: its own scroll counts too, so text never slides under a bare nav
  const onScroll = () => {
    nav.classList.toggle('is-scrolled', body.classList.contains('page-hub') || scrollY > 40 || ((window.__scene && document.getElementById(window.__scene.id))?.scrollTop || 0) > 40);
    nav.classList.toggle('off-sky', !!window.__scene && window.__scene.i > 0); // the sky-coloured nav belongs to the hero; other scenes have paper behind it
  };
  let navRaf = 0; // scroll events from any scene arrive many per frame: read layout once per frame
  addEventListener('scroll', () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; onScroll(); }); }, { passive: true, capture: true }); addEventListener('scenechange', () => setTimeout(onScroll, 50)); onScroll();

  const burger = $('#nav-burger');
  const navLinks = $$('.nav-links a');
  const mobile = matchMedia('(max-width: 900px)');
  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    body.style.overflow = open ? 'hidden' : '';
  };
  if (burger) {
    body.classList.add('has-menu');
    burger.hidden = false;
    burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
    navLinks.forEach((link) => link.addEventListener('click', () => {
      if (!nav.classList.contains('is-open')) return;
      setMenu(false);
      if (link.hash && link.pathname === location.pathname) {
        const section = document.getElementById(link.hash.slice(1));
        if (section) {
          section.tabIndex = -1;
          section.focus({ preventScroll: true });
        }
      }
    }));
    addEventListener('keydown', (event) => {
      if (!nav.classList.contains('is-open')) return;
      if (event.key === 'Escape') { setMenu(false); burger.focus(); return; }
      if (event.key !== 'Tab') return;
      // the open menu covers the page: Tab cycles inside it instead of wandering behind the overlay
      const f = [...nav.querySelectorAll('a[href], button:not([disabled])')].filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
      const i = f.indexOf(document.activeElement);
      if (f.length && (event.shiftKey ? i <= 0 : i < 0 || i === f.length - 1)) { event.preventDefault(); f[event.shiftKey ? f.length - 1 : 0].focus(); }
    });
    mobile.addEventListener('change', (event) => {
      if (!event.matches && nav.classList.contains('is-open')) setMenu(false);
    });
  }

  if ('IntersectionObserver' in window) {
    const navMap = new Map(navLinks.filter((link) => link.hash)
      .map((link) => [link.hash.slice(1), link]));
    const setActive = (cur) => navMap.forEach((link, id) => {
      const active = id === cur;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else if (link.getAttribute('aria-current') === 'location') link.removeAttribute('aria-current');
    });
    // scenes: every section is a fixed full screen, so the observer can't tell which one is showing; the scene change says
    addEventListener('scenechange', (e) => setActive(e.detail.id));
    const navIO = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting || window.__scene) return;
      setActive(entry.target.id);
    }), { rootMargin: '-45% 0px -50% 0px' });
    $$('main > section[id]').forEach((section) => navIO.observe(section));

    if (!reduced) {
      const revealIO = new IntersectionObserver((entries) => entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        revealIO.unobserve(entry.target);
      }), { threshold: 0.12 });
      $$('[data-reveal]').forEach((el, i) => {
        el.classList.add('will-reveal');
        el.style.transitionDelay = `${(i % 3) * 0.08}s`;
        revealIO.observe(el);
      });
    }
  }

  /* ---------------- shared canvas helpers ---------------- */
  const fitCanvas = (cv, maxDpr = 2) => {
    const dpr = Math.min(devicePixelRatio || 1, maxDpr);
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
    if (reduced) go();
    else if (document.startViewTransition) document.startViewTransition(go);
    else { root.classList.add('mode-anim'); go(); setTimeout(() => root.classList.remove('mode-anim'), 1000); }
  };
  window.__switchMode = switchMode;

  /* ---------------- HERO: himalayan sky (live, Nepal time) ---------------- */
  (function hero() {
    const cv = $('#hero-sky'); if (!cv || !cv.getContext('2d')) return;
    let ctx, W, H, starSprite = null, twinklers = [], layered = [], stars = [], ridges = [], lights = [], shooters = [], drawn = [], current = null;
    let mx = 0, my = 0, smx = 0, smy = 0, hoverX = -999, hoverY = -999, running = false, t = 0;

    // sky stage: the sky is fixed behind the whole homepage; a veil of the page colour fades in as you scroll
    // (text stays readable, the sky still glows through) and the mountains slowly sink, so the page starts on
    // the ground and ends among the stars. Without JS the canvas simply stays inside the hero.
    let sink = 0, sinkT = 0, far = false, fc2 = 0;
    const stage = !!cv.closest('.hero');
    if (stage) {
      const veil = document.createElement('div'); veil.className = 'sky-veil'; veil.setAttribute('aria-hidden', 'true');
      document.body.prepend(cv); cv.after(veil);
      document.documentElement.classList.add('sky-stage');
      const onScroll = () => {
        const vh = innerHeight, y = scrollY, max = Math.max(1, document.documentElement.scrollHeight - vh);
        // by day the veil goes thicker: small peach/grey text needs near-cream paper to keep 4.5:1 contrast
        const top = document.documentElement.classList.contains('day') ? 0.95 : 0.8;
        if (SCENES) { // scene mode: the veil and the climb follow the scene, not the (absent) page scroll
          const sc = window.__scene || { i: 0, n: 1 };
          veil.style.opacity = sc.i ? top : 0; sinkT = sc.n > 1 ? sc.i / (sc.n - 1) : 0; return;
        }
        veil.style.opacity = (Math.max(0, Math.min(1, (y - vh * 0.3) / (vh * 0.7))) * top).toFixed(3);
        sinkT = reduced ? 0 : Math.min(1, y / max); if (reduced) sink = 0;
      };
      addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); addEventListener('scenechange', onScroll); onScroll();
      new MutationObserver(onScroll).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }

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
      // the hero is soft gradients and clouds: 1.25x density looks the same and costs far less per frame
      ({ ctx, w: W, h: H } = fitCanvas(cv, lowRes ? 0.75 : 1.25));
      const count = Math.round((W * H) / 3800);
      stars = Array.from({ length: count }, () => ({
        x: Math.random(), y: Math.pow(Math.random(), 1.4) * 0.8,
        r: Math.random() < 0.08 ? rand(1.2, 1.9) : rand(0.3, 1.1),
        z: rand(0.2, 1), ph: rand(0, Math.PI * 2), sp: rand(0.6, 2.2),
        warm: Math.random() < 0.15,
      }));
      // most stars are drawn once into a layer (one drawImage per frame); the bright ones and ~10% more twinkle live
      const dpr = cv.width / W;
      starSprite = document.createElement('canvas'); starSprite.width = cv.width; starSprite.height = cv.height;
      const sx = starSprite.getContext('2d'); sx.setTransform(dpr, 0, 0, dpr, 0, 0);
      twinklers = []; layered = [];
      for (const st of stars) {
        if (st.r >= 1.2 || Math.random() < 0.1) { twinklers.push(st); continue; }
        st.z = 0.6; layered.push(st); // the layer moves as one, at mid depth
        sx.fillStyle = st.warm ? 'rgba(255,217,179,.7)' : 'rgba(244,241,234,.7)';
        sx.beginPath(); sx.arc(st.x * W, st.y * H, st.r, 0, 7); sx.fill();
      }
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
    // real sunrise/sunset for Lalitpur (NOAA approximation, ~1 min accurate), in Nepal clock hours
    // moon age as a fraction of the synodic month (0 new, 0.5 full), from the new moon of 6 Jan 2000 18:14 UTC
    const moonPhase = (ms) => ((((ms - 947182440000) / 864e5 / 29.530588853) % 1) + 1) % 1;
    let moonP = moonPhase(Date.now());
    const sunTimes = (t) => {
      const N = Math.floor((Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - Date.UTC(t.getFullYear(), 0, 1)) / 864e5) + 1;
      const g = 2 * Math.PI / 365 * (N - 1), la = 27.67 * Math.PI / 180;
      const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
      const d = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
      const ha = Math.acos(Math.cos(90.833 * Math.PI / 180) / (Math.cos(la) * Math.cos(d)) - Math.tan(la) * Math.tan(d)) * 180 / Math.PI;
      return { rise: (720 - 4 * (85.32 + ha) - eq + 345) / 60, set: (720 - 4 * (85.32 - ha) - eq + 345) / 60 };
    };
    // the sky keyframes are drawn for a sun that rises at 5.8 and sets at 19.0: stretch the real day onto them
    const skyHour = (t) => {
      const r = t.getHours() + t.getMinutes() / 60, { rise, set } = sunTimes(t);
      return r < rise ? r * 5.8 / rise : r <= set ? 5.8 + (r - rise) / (set - rise) * 13.2 : 19 + (r - set) * 5 / (24 - set);
    };
    window.__sun = { times: sunTimes, hour: skyHour, moon: (p) => { if (p != null) moonP = p; return moonP; } };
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
    /* ---- live weather in Lalitpur (Open-Meteo, no key). The sky shows real clouds, rain, fog and snow ---- */
    let wx = null, drops = [], flash = 0;
    const WX = { 0: 'clear', 1: 'mostly clear', 2: 'partly cloudy', 3: 'overcast', 45: 'foggy', 48: 'foggy', 51: 'light drizzle', 53: 'drizzle', 55: 'heavy drizzle',
      56: 'freezing drizzle', 57: 'freezing drizzle', 61: 'light rain', 63: 'rain', 65: 'heavy rain', 66: 'freezing rain', 67: 'freezing rain',
      71: 'light snow', 73: 'snow', 75: 'heavy snow', 77: 'snow grains', 80: 'rain showers', 81: 'rain showers', 82: 'heavy showers',
      85: 'snow showers', 86: 'snow showers', 95: 'thunderstorm', 96: 'thunderstorm with hail', 99: 'thunderstorm with hail' };
    const kindOf = (c) => c >= 95 ? 'storm' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'rain' : c === 45 || c === 48 ? 'fog' : 'dry';
    const setWx = (w) => {
      wx = w; wx.kind = kindOf(w.code); wx.label = WX[w.code] || 'some weather';
      if (wx.kind === 'fog' && wx.cover < 60) wx.cover = 60;
      const heavy = /heavy|thunder/.test(wx.label) ? 1.6 : /light|drizzle/.test(wx.label) ? 0.55 : 1;
      const n = wx.kind === 'rain' || wx.kind === 'storm' ? Math.round((W < 700 ? 70 : 150) * heavy) : wx.kind === 'snow' ? (W < 700 ? 45 : 90) : 0;
      drops = Array.from({ length: n }, () => ({ x: rand(0, W), y: rand(-H, H), z: rand(0.4, 1) }));
      if (W) makeClouds();
      readSky();
      if (reduced) frame(true);
    };
    window.__wx = { get: () => wx, set: (kind) => { if (kind === 'haze') { setWx({ ...(wx || { temp: null }), code: 0, cover: 10, aqi: 185, demo: true }); wx.label = 'valley haze'; readSky(); return; }
      const C = { rain: 63, storm: 95, snow: 73, fog: 45, clear: 0, cloudy: 3 };
      setWx({ ...(wx || { temp: null }), code: C[kind], cover: kind === 'clear' ? 0 : 100, demo: true });
    } };
    const loadWx = async () => {
      try {
        const hit = JSON.parse(sessionStorage.getItem('wx2') || 'null');
        const age = hit ? Date.now() - hit.at : Infinity;
        if (hit && age < (hit.w.aqi == null ? 3 : 20) * 60000) return setWx(hit.w); // without air data, retry sooner
        const get = (u) => fetch(u, { signal: AbortSignal.timeout ? AbortSignal.timeout(6000) : undefined }).then((x) => (x.ok ? x.json() : null));
        const aqP = get('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=27.67&longitude=85.32&current=us_aqi&timezone=Asia%2FKathmandu').catch(() => null);
        const c = (await get('https://api.open-meteo.com/v1/forecast?latitude=27.67&longitude=85.32&current=temperature_2m,weather_code,cloud_cover,visibility&timezone=Asia%2FKathmandu'))?.current;
        if (!c) return;
        const w = { temp: Math.round(c.temperature_2m), code: c.weather_code, cover: c.cloud_cover, aqi: null };
        if (c.visibility < 2500 && kindOf(w.code) === 'dry') w.code = 45;
        const save = () => { try { sessionStorage.setItem('wx2', JSON.stringify({ at: Date.now(), w })); } catch (e) {} };
        setWx(w); save(); // show and keep the weather now; air quality joins when (if) it arrives
        w.aqi = (await aqP)?.current?.us_aqi ?? null;
        if (w.aqi != null) save();
        if (wx === w) { readSky(); if (reduced) frame(true); } // skip if a preview replaced it meanwhile
      } catch (e) { /* offline or blocked: keep the plain sky */ }
    };
    const makeClouds = () => {
      const cover = wx ? wx.cover / 100 : 0.45;
      const n = Math.max(2, Math.min(W < 700 || lowRes ? 5 : 8, Math.round((W < 700 ? 4 : 7) * (0.35 + cover * 0.9)))); // overcast reads through the tint, not more sprites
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
    // "what's live?" card under the hint: every real input the sky is drawn from
    const card = $('#sky-card'), cardBtn = $('#hero-hint-btn');
    const fillCard = () => {
      if (!card || card.hidden) return;
      const t = npTime(), S = sunTimes(t), w = wx && !wx.demo ? wx : null;
      const rows = [
        ['time', `${$('#hero-clock')?.textContent || ''}${bsText(t) ? ' · ' + bsText(t) : ''}`],
        ['sun', `rises ${hm(S.rise)} · sets ${hm(S.set)}`],
        ...(bsDate(t) ? [['season', `${BS_EN[bsDate(t).m]}: ${BS_SEASON[bsDate(t).m]}`]] : []),
        ['moon', `${moonName(moonP)}, ${moonLit(moonP)}% lit`],
        ['weather', w ? `${w.temp}°C, ${w.label}, ${w.cover}% cloud` : wx?.demo ? `preview: ${wx.label} (reload for real)` : 'not loaded (offline?)'],
        ['air', w && w.aqi != null ? `US AQI ${w.aqi}, ${aqiWord(w.aqi)}` : '—'],
        ...nextFests(t, 1, 60).map((x) => ['holiday', `${x.name}, ${inDays(x.i)}`]),
      ];
      $('#sky-card-list').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    };
    if (card && cardBtn) {
      const set = (open) => { card.hidden = !open; cardBtn.setAttribute('aria-expanded', String(open)); if (open) { fillCard(); if (card.closest('.hero-flow')) requestAnimationFrame(() => card.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })); } }; // flowing hero: bring the card fully into view
      cardBtn.addEventListener('click', (e) => { e.stopPropagation(); set(card.hidden); });
      document.addEventListener('click', (e) => { if (!card.hidden && !card.contains(e.target)) set(false); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !card.hidden) { set(false); cardBtn.focus(); } });
    }
    const readSky = (snap) => {
      const ov = window.__sky;
      const n = npTime(), h = PRESET[ov] ?? skyHour(n);
      skyTarget = skyAt(h);
      body.classList.toggle('sky-day', skyTarget.day > 0.5);
      const lab = $('#sky-phase');
      const wxTxt = wx && !wx.demo ? ` · ${wx.temp}°C, ${wx.label}` : wx?.demo ? ` · preview: ${wx.label}` : '';
      if (lab) lab.textContent = (ov && PRESET[ov] ? `${ov === "day" ? "morning" : ov} mode · your choice` : `live sky · ${phaseName(h)} in Nepal`) + wxTxt;
      fillCard();
      const cw = $('#contact-wx');
      if (cw) cw.textContent = wx && !wx.demo ? `here in Lalitpur: ${wx.temp}°C, ${wx.label}${wx.aqi > 100 ? ', hazy' : ''}.` : '';
      const hint = $('#hero-hint-text');
      const fest = festFor(bsDate(n), n);
      if (hint) hint.textContent = fest ? fest : wx && !wx.demo && wx.kind !== 'dry' ? `it’s ${wx.label} in Lalitpur right now. so is this sky.` : moonP > 0.483 && moonP < 0.517 && skyTarget.day < 0.3 ? `purnima tonight: a full moon over Kathmandu${wx && !wx.demo && wx.cover > 70 ? ', somewhere behind the clouds' : wx && !wx.demo && wx.aqi > 100 ? ', glowing through the haze' : ''}.` : wx && !wx.demo && wx.aqi > 100 ? `hazy over the valley today (AQI ${wx.aqi}). the Himalaya is hiding here too.` : wx && !wx.demo && wx.aqi != null && wx.aqi <= 60 && wx.cover < 35 && skyTarget.day > 0.5 ? 'clear air over Kathmandu today: the Himalaya is out. here too.' : wx && !wx.demo && wx.cover < 25 && skyTarget.day < 0.3 ? `clear night over Lalitpur${moonP > 0.4 && moonP < 0.6 ? ', and a big moon' : ''}. go outside and look up.` : wx && !wx.demo && wx.cover > 80 ? 'grey over Lalitpur today. the sky here agrees.' : skyTarget.starA > 0.4 ? 'this sky follows real Nepal time' : `the stars come out after ${hm(sunTimes(n).set + 0.75)} Nepal time`;
      if (snap === true) { sky = skyTarget; ridgeCols = null; }
    };
    window.__skyRefresh = readSky;
    readSky(); sky = skyTarget;
    setInterval(() => {
      readSky(reduced);
      window.__modeApply?.();
      if (reduced) frame(true);
    }, 60000);
    let ridgeCols = null;
    const colorRidges = () => { ridgeCols = ridges.map((r) => [mix(r.top, r.dtop, sky.day), mix(r.bot, r.dbot, sky.day)]); };

    // adaptive quality: if frames are slow on this device, draw every other frame, then at lower resolution
    let skip = false, lowRes = false, still = false, stillT = 0, fc = 0, costs = [], costN = 0, lastT = 0, warm = 0;
    const frame = (once) => {
      if (!running && once !== true) return;
      if (once !== true && ((skip && (fc++ & 1)) || (far && (fc2++ % 3)))) { requestAnimationFrame(frame); return; }
      const t0 = performance.now();
      t += 1 / 60;
      if (still) { sink = sinkT; smx = mx; smy = my; if (sky !== skyTarget) { sky = skyTarget; ridgeCols = null; } } // ~1 fps: easing would crawl, so arrive at once
      if (Math.abs(sinkT - sink) > 0.0005) sink += (sinkT - sink) * 0.045; // the camera eases up/down the mountain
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

      // sky (the overcast tint is mixed into the gradient stops: same pixels as a flat tint on top, two full-screen fills fewer)
      const ovk = wx ? Math.max(0, (wx.cover - 55) / 45) * (wx.kind === 'dry' || wx.kind === 'fog' ? 1 : 1.25) : 0; // 0 … ~1.25 overcast
      let stops = sky.stops;
      if (ovk > 0) {
        const wet = wx.kind === 'rain' || wx.kind === 'storm';
        const da = Math.min(0.62, (wet ? 0.5 : 0.36) * ovk) * D, na = Math.min(0.5, 0.32 * ovk) * (1 - D);
        const T1 = wet ? [126, 134, 146] : [160, 166, 176], T2 = [14, 18, 28];
        stops = stops.map((c) => {
          let v = c.match(/\d+/g).slice(0, 3).map(Number);
          if (da > 0.01) v = v.map((x, j) => x * (1 - da) + T1[j] * da);
          if (na > 0.01) v = v.map((x, j) => x * (1 - na) + T2[j] * na);
          return `rgb(${v.map(Math.round).join(',')})`;
        });
      }
      const g = ctx.createLinearGradient(0, 0, 0, H);
      stops.forEach((c, i) => g.addColorStop([0, 0.55, 0.85, 1][i], c));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const veil = 1 - Math.min(0.75, ovk * 0.6); // sun and moon behind cloud (still tappable)

      // sun — arcs from east (left) to west (right) across the day
      if (D > 0.02) {
        const p = Math.max(0, Math.min(1, (sky.h - 5.8) / 13.2)), lift = Math.sin(Math.PI * p);
        const sx = W * (0.12 + 0.76 * p) + smx * 6, sy = H * (0.62 - (W < 700 ? 0.4 : 0.48) * lift) + smy * 4 - sink * H * 0.12, sr = Math.max(22, Math.min(W, H) * 0.04);
        const warm = 1 - Math.min(1, lift * 1.6);
        ctx.globalAlpha = Math.min(1, D * 1.4) * veil;
        const sg = ctx.createRadialGradient(sx, sy, sr * 0.6, sx, sy, sr * 9);
        sg.addColorStop(0, warm > 0.4 ? 'rgba(255,170,100,.55)' : 'rgba(255,245,220,.6)'); sg.addColorStop(1, 'rgba(255,230,200,0)');
        ctx.fillStyle = sg; ctx.fillRect(sx - sr * 9, sy - sr * 9, sr * 18, sr * 18); // only the glow's box, not the whole canvas
        ctx.fillStyle = mix('#fff8e8', '#ffab66', warm); ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 7); ctx.fill();
        if (D > 0.5) orb = { x: sx, y: sy, r: sr };
        ctx.globalAlpha = 1;
      }

      // moon
      if (SA > 0.02) {
        ctx.globalAlpha = Math.min(1, SA * 1.2) * veil;
        const mxp = W * (W < 900 ? 0.66 : W < 1200 ? 0.52 : 0.62) + smx * 8, myp = H * (W < 900 ? 0.31 : 0.22) + smy * 5 - sink * H * 0.12, /* clear of the clock/weather label */ mr = Math.max(26, Math.min(W, H) * 0.045);
        const glow = ctx.createRadialGradient(mxp, myp, mr * 0.5, mxp, myp, mr * 7);
        glow.addColorStop(0, 'rgba(255,217,179,.28)'); glow.addColorStop(1, 'rgba(255,217,179,0)');
        ctx.fillStyle = glow; ctx.fillRect(mxp - mr * 7, myp - mr * 7, mr * 14, mr * 14);
        ctx.fillStyle = '#ffe9d2'; ctx.beginPath(); ctx.arc(mxp, myp, mr, 0, 7); ctx.fill();
        if (D <= 0.5) orb = { x: mxp, y: myp, r: mr };
        ctx.fillStyle = 'rgba(10,14,22,.14)';
        ctx.beginPath(); ctx.arc(mxp - mr * .3, myp - mr * .2, mr * .22, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(mxp + mr * .35, myp + mr * .3, mr * .14, 0, 7); ctx.fill();
        // tonight's real phase: shade the unlit part (lit side on the right while waxing, as seen from Nepal)
        const k = Math.cos(2 * Math.PI * moonP), waning = moonP > 0.5;
        if (k > -0.995) {
          ctx.save(); ctx.translate(mxp, myp); if (waning) ctx.scale(-1, 1);
          ctx.fillStyle = 'rgba(12,16,28,.86)'; ctx.beginPath();
          ctx.arc(0, 0, mr + 0.5, -Math.PI / 2, Math.PI / 2, true);
          ctx.ellipse(0, 0, (mr + 0.5) * Math.abs(k), mr + 0.5, 0, Math.PI / 2, -Math.PI / 2, k > 0);
          ctx.fill(); ctx.restore();
        }
        ctx.globalAlpha = 1;
      }

      // stars
      if (SA > 0.02) {
        const k = SA * (1 - Math.min(0.85, ovk * 0.7)); // night strength × cloud cover
        if (starSprite && k > 0.04) {
          const dpr = cv.width / W;
          ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = k;
          ctx.drawImage(starSprite, smx * 0.6 * 26 * dpr, smy * 0.6 * 14 * dpr); ctx.restore();
        }
        for (const s of twinklers) {
          const [x, y] = starPos(s);
          let a = 0.45 + 0.55 * Math.sin(t * s.sp + s.ph) * 0.5 + 0.25;
          const hd = Math.hypot(x - hoverX, y - hoverY);
          if (hd < 140) a = Math.min(1, a + (1 - hd / 140) * 0.8);
          a *= k; if (a < 0.03) continue;
          ctx.fillStyle = s.warm ? `rgba(255,217,179,${a})` : `rgba(244,241,234,${a})`;
          ctx.beginPath(); ctx.arc(x, y, s.r * (hd < 140 ? 1 + (1 - hd / 140) * 0.8 : 1), 0, 7); ctx.fill();
        }
        if (hoverX > -999) for (const s of layered) { // mouse glow over the layered stars
          const [x, y] = starPos(s), hd = Math.hypot(x - hoverX, y - hoverY);
          if (hd >= 140) continue;
          const g = (1 - hd / 140);
          ctx.fillStyle = s.warm ? `rgba(255,217,179,${g * 0.8 * k})` : `rgba(244,241,234,${g * 0.8 * k})`;
          ctx.beginPath(); ctx.arc(x, y, s.r * (1 + g * 0.8), 0, 7); ctx.fill();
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
      const haze = wx && wx.aqi != null ? Math.max(0, Math.min(1, (wx.aqi - 60) / 140)) : 0;
      ridges.forEach((rg, ri) => {
        const off = smx * rg.z * 40, n = 160, dn = sink * H * (0.35 + rg.z * 0.45);
        let minY = H;
        ctx.beginPath(); ctx.moveTo(-60, H);
        for (let i = 0; i <= n; i++) {
          const fx = i / n, x = -60 + fx * (W + 120) + off, y = ridgeY(rg, fx) + smy * rg.z * 10 + dn;
          minY = Math.min(minY, y); ctx.lineTo(x, y);
        }
        ctx.lineTo(W + 60, H); ctx.closePath();
        const mg = ctx.createLinearGradient(0, minY, 0, H * rg.base + 20 + dn);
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
        // Kathmandu valley haze (real US AQI): the far Himalaya fades, nearer hills stay sharp
        if (ri === 0 && haze > 0.02) {
          ctx.fillStyle = D > 0.5 ? `rgba(196,186,170,${0.6 * haze * D})` : `rgba(58,54,62,${0.5 * haze * (1 - D)})`;
          ctx.fillRect(0, 0, W, H);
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
          const x = -60 + l.x * (W + 120) + off, y = ridgeY(l.ridge, l.x) + smy * 10 + l.dy + sink * H * (0.35 + l.ridge.z * 0.45);
          const a = LA * (0.55 + 0.45 * Math.sin(t * 1.3 + l.ph) * (Math.sin(t * 0.37 + l.ph * 3) > 0.92 ? 0 : 1));
          ctx.fillStyle = l.hue === 32 ? `rgba(255,196,140,${a})` : `rgba(190,220,255,${a * 0.8})`;
          ctx.fillRect(x, y, l.r, l.r);
        }
      }

      // weather in front of the mountains: valley mist, rain streaks, snow, lightning
      if (wx && (wx.kind === 'fog' || ovk > 0.6)) {
        const mk = wx.kind === 'fog' ? 1 : 0.4, mg2 = ctx.createLinearGradient(0, H * 0.45, 0, H);
        mg2.addColorStop(0, 'rgba(210,216,224,0)'); mg2.addColorStop(1, `rgba(${D > 0.5 ? '226,230,236' : '70,78,98'},${0.55 * mk})`);
        ctx.fillStyle = mg2; ctx.fillRect(0, H * 0.45, W, H * 0.55);
      }
      if (drops.length && !reduced) {
        if (wx.kind === 'snow') {
          ctx.fillStyle = `rgba(250,250,252,${0.55 + 0.3 * D})`;
          for (const d of drops) {
            d.y += 0.6 + d.z * 0.9; d.x += Math.sin((d.y + d.z * 90) / 40) * 0.4;
            if (d.y > H) { d.y = -4; d.x = rand(0, W); }
            ctx.beginPath(); ctx.arc(d.x, d.y, 0.8 + d.z * 1.4, 0, 7); ctx.fill();
          }
        } else {
          ctx.strokeStyle = D > 0.5 ? 'rgba(90,104,124,.35)' : 'rgba(190,205,230,.28)'; ctx.lineWidth = 1; ctx.beginPath();
          for (const d of drops) {
            const v = 9 + d.z * 9; d.y += v; d.x += v * 0.18;
            if (d.y > H) { d.y = rand(-40, 0); d.x = rand(-W * 0.1, W); }
            ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - v * 0.18 * 1.6, d.y - v * 1.6);
          }
          ctx.stroke();
        }
      }
      if (wx && wx.kind === 'storm' && !reduced) {
        if (flash <= 0 && Math.random() < 0.004) flash = 1;
        if (flash > 0) { ctx.fillStyle = `rgba(235,240,255,${0.28 * flash})`; ctx.fillRect(0, 0, W, H); flash -= 0.08; }
      }
      if (once !== true && !still) {
        // real time between drawn frames (includes painting, which happens after this code returns)
        if (lastT && t0 - lastT < 1000 && ++warm > 8) { costs.push(t0 - lastT); costN++; } // skip the noisy first frames
        lastT = t0;
        if (costN === 10) { // slow devices get relief within ~20 frames, not ~45
          const avg = costs.reduce((x, c) => x + Math.min(c, 60), 0) / costs.length; costs.length = costN = 0; // each frame capped at 60ms: one hitch (GC, font swap) can't downgrade a fast device, a slow one still averages high
          if (!skip && avg > 24) skip = true;            // under ~40 fps: draw at half rate
          else if (skip && !lowRes && avg > 50) { lowRes = true; build(); } // still under ~20 fps: lower resolution
          else if (lowRes && avg > 50) still = true; // even that is too much for this device: hold the sky, redraw about once a second
        }
      }
      if (!reduced && once !== true) { if (still) { clearTimeout(stillT); stillT = setTimeout(() => requestAnimationFrame(frame), 1000); } else requestAnimationFrame(frame); }
    };
    window.__skyDraw = () => frame(true);
    // each mode shows off its own animation when you switch to it
    window.__modeFx = () => {
      if (reduced) return;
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
    });
    const finish = () => {
      if (!current) return;
      if (current.pts.length > 1) {
        current.name = names[drawn.length % names.length];
        drawn.push(current);
      }
      current = null;
      if (reduced) frame(true);
    };
    addEventListener('pointerup', finish);
    addEventListener('pointercancel', finish);

    build();
    let rT;
    new ResizeObserver(() => {
      clearTimeout(rT);
      // the observer also fires once on start: rebuilding at the same size only wiped the first frame (a blank sky until load)
      rT = setTimeout(() => { if (cv.clientWidth === W && cv.clientHeight === H) return; build(); frame(true); }, 120);
    }).observe(cv);
    // paint once now; start animating after the page has loaded, so first load stays light on slow phones
    frame(true);
    const wxGo = () => loadWx();
    if (reduced) wxGo();
    if (!reduced) {
      let ready = false, seen = true;
      visibleWatch(heroEl, (v) => { far = stage && !v; if (stage) v = true; seen = v; const was = running; running = v && ready; if (running && !was) frame(); });
      const go = () => { ready = true; wxGo(); if (seen && !running) { running = true; frame(); } };
      const later = () => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 800));
      document.readyState === 'complete' ? later() : addEventListener('load', later, { once: true });
    }
  })();

  /* ---------------- terminal (press ~) ----------------
     Answers almost anything, a little sarcastically.
     Secret commands are deliberately NOT listed in `help`. */
  (function terminal() {
    if (!$('#term')) document.body.insertAdjacentHTML('beforeend', `<div class="term" id="term" role="dialog" aria-modal="true" aria-label="Terminal" hidden><div class="term-box"><div class="term-bar"><span></span><span></span><span></span><b>shekhar@nepal: ~</b><button type="button" id="term-close" aria-label="Close terminal">esc</button></div><div class="term-out" id="term-out" tabindex="0" aria-label="Terminal output"></div><form class="term-in" id="term-form"><label for="term-input">$</label><input id="term-input" autocomplete="off" spellcheck="false" placeholder="type help"></form></div></div>`);
    if (!$('#term-fab')) document.body.insertAdjacentHTML('beforeend', '<button type="button" class="term-fab" id="term-fab" aria-label="Open terminal">&gt;_</button>');
    const term = $('#term'), out = $('#term-out'), form = $('#term-form'), input = $('#term-input');
    $$('#term-open, #term-fab').forEach((button) => { button.hidden = false; });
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
      const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.innerHTML = msg;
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
      help: () => {
        const rows = [['whoami', 'who is this guy'], ['stack', 'what he works with'], ['work', 'things he shipped'], ['writing', 'the blog'],
          ['contact', 'how to reach him'], ['resume', 'the boring PDF version'], ['neofetch', 'system info, obviously'],
          ['sky', 'day|night|dawn|sunset|live'], ['weather', 'live, or try: weather haze'],
          ['trek', 'the route to the backend'], ['moon', 'tonight’s moon over Nepal'], ['patro', 'this month, Nepali calendar'], ['holidays', 'the next festivals in Nepal'], ['time london', 'any city vs Nepal time']];
        const list = rows.map(([c, d]) => `  ${C(c)}${' '.repeat(Math.max(1, 10 - c.length))}${d}`);
        return `${M('things you can type:')}
${list.join('\n')}
  ${C('ls')} ${C('cat')} ${C('pwd')} ${C('date')} ${C('echo')} ${C('history')} ${C('clear')} ${C('exit')}
${M('or just ask something. "are you hiring?", "laravel or symfony?", "tabs or spaces?"')}
${M('there may also be commands that are not on this list. i am not saying there are. i am not saying there aren’t.')}`;
      },
      whoami: () => `you? a visitor with good taste in websites.
${M('me:')} Shekhar Luitel. full stack developer (mid backend, junior frontend, honest about both) @ Veda App, Nepal.
3+ years of PHP, Laravel, Symfony, React & MySQL. Started as an intern in 2023, still here, now with more opinions.`,
      stack: () => innerWidth < 640 ? `${C('backend')}  PHP 8 · Laravel · Symfony · CodeIgniter ${M('# where i live')}
${C('frontend')} React · Vue · JS ES6+ · Tailwind ${M('# where i visit')}
${C('data')}     MySQL · Redis · EXPLAIN, a lot of EXPLAIN
${C('tools')}    Git · Docker · Arch/Omarchy · Jira · Bitbucket
${M('not on the list: wordpress plugins at 2am. we don’t talk about that.')}` : `backend   PHP 8 · Laravel · Symfony · CodeIgniter   ${M('# where i live')}
frontend  React · Vue · JS ES6+ · Tailwind          ${M('# where i visit')}
data      MySQL · Redis · EXPLAIN, a lot of EXPLAIN
tools     Git · Docker · Arch/Omarchy · Jira · Bitbucket
${M('not on the list: wordpress plugins at 2am. we don’t talk about that.')}`,
      work: () => innerWidth < 640 ? `${[['https://veda-app.com', 'veda-app.com', 'core SaaS + mobile APIs for hundreds of schools'], ['https://inventory.ingrails.com', 'inventory.ingrails.com', 'multi-tenant ERP (Symfony + React)'], ['https://aabhyas.app/', 'aabhyas.app', 'exam prep for Nepal'], ['https://www.youtube.com/@sashwat_um', 'Sashwat UM', 'youtube, 600+ subscribers']].map(([u, t, d], i) => `0${i + 1} ${L(u, t)}\n   ${M(d)}`).join('\n')}\n${M('the code is in private orgs. no, you can’t see it. yes, it has tests. some.')}` : `01 ${L('https://veda-app.com', 'veda-app.com')}           core SaaS + mobile APIs for hundreds of schools
02 ${L('https://inventory.ingrails.com', 'inventory.ingrails.com')} multi-tenant ERP (Symfony + React)
03 ${L('https://aabhyas.app/', 'aabhyas.app')}             exam prep for Nepal
04 ${L('https://www.youtube.com/@sashwat_um', 'Sashwat UM')}              youtube, 600+ subscribers
${M('the code is in private orgs. no, you can’t see it. yes, it has tests. some.')}`,
      writing: (a) => { const to = a ? '/blog/?q=' + encodeURIComponent(a) : '/blog/'; setTimeout(() => { location.href = to; }, 700); return a ? `searching the notes for “${esc(a)}”…` : 'opening the blog… bring chiya, some posts are long.'; },
      blog: (a) => cmds.writing(a),
      contact: () => `email     ${L('mailto:' + MAIL, MAIL, false)}
linkedin  ${L('https://www.linkedin.com/in/shekhar-luitel33/', 'shekhar-luitel33')}
phone     +977 9846684310   ${M('(whatsapp works. calls at 3am do not.)')}`,
      resume: () => { open('/resume/', '_blank'); return `opened the CV in a new tab. it’s the same person, just in a tie.\n${M('need a file to attach? ')}<a href="/resume/Shekhar-Luitel-Resume.pdf" download>Shekhar-Luitel-Resume.pdf</a>`; },
      cv: () => cmds.resume(),
      neofetch: () => innerWidth < 640 ? `${C('shekhar')}@${C('nepal')}
----------------
${[['OS', 'Arch Linux (Omarchy), btw'], ['Host', 'Veda App (वेद)'], ['Uptime', '3+ years in production'], ['Shell', 'zsh + one very lazy git alias'], ['Stack', 'PHP 8, Laravel, Symfony, React, MySQL'], ['Fuel', 'chiya (milk tea), 4 cups/day'], ['Location', 'Biratnagar ↔ Lalitpur'], ['Bugs', 'yes']].map(([k, v]) => `${C(k)}${' '.repeat(10 - k.length)}${v}`).join('\n')}` : `${C('        /\\         ')}  ${C('shekhar')}@${C('nepal')}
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
      uptime: () => {
        const t = npTime(), since = (y0, m0) => { const n = (t.getFullYear() - y0) * 12 + t.getMonth() - m0; const y = Math.floor(n / 12), mo = n % 12, pl = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`; return [y && pl(y, 'year'), mo && pl(mo, 'month')].filter(Boolean).join(', ') || 'a few weeks'; };
        return `up ${since(2023, 6)} in production (first job: Jul 2023). at Veda App for ${since(2023, 11)}.\n${M('load average: 0.42, 0.37, 0.31 (mostly chiya)')}`;
      },
      date: () => `${npTime().toDateString()}${bsText(npTime()) ? ' (' + bsText(npTime()) + ')' : ''}, ${$('#hero-clock')?.textContent || ''}. ${statusFor(npTime().getHours())}`,
      time: (a) => {
        if (!a) return cmds.date();
        const CITY = { london: 'Europe/London', uk: 'Europe/London', berlin: 'Europe/Berlin', germany: 'Europe/Berlin', paris: 'Europe/Paris', amsterdam: 'Europe/Amsterdam',
          'new york': 'America/New_York', nyc: 'America/New_York', boston: 'America/New_York', toronto: 'America/Toronto', chicago: 'America/Chicago',
          'san francisco': 'America/Los_Angeles', sf: 'America/Los_Angeles', 'los angeles': 'America/Los_Angeles', seattle: 'America/Los_Angeles',
          dubai: 'Asia/Dubai', doha: 'Asia/Qatar', qatar: 'Asia/Qatar', kuwait: 'Asia/Kuwait', riyadh: 'Asia/Riyadh', 'saudi arabia': 'Asia/Riyadh', bahrain: 'Asia/Bahrain', muscat: 'Asia/Muscat', oman: 'Asia/Muscat',
          'kuala lumpur': 'Asia/Kuala_Lumpur', malaysia: 'Asia/Kuala_Lumpur', 'hong kong': 'Asia/Hong_Kong', korea: 'Asia/Seoul', israel: 'Asia/Jerusalem', 'tel aviv': 'Asia/Jerusalem',
          australia: 'Australia/Sydney', 'us': 'America/New_York', usa: 'America/New_York', delhi: 'Asia/Kolkata', india: 'Asia/Kolkata', bangalore: 'Asia/Kolkata', mumbai: 'Asia/Kolkata', dhaka: 'Asia/Dhaka',
          singapore: 'Asia/Singapore', tokyo: 'Asia/Tokyo', japan: 'Asia/Tokyo', seoul: 'Asia/Seoul', sydney: 'Australia/Sydney', melbourne: 'Australia/Melbourne', utc: 'UTC' };
        const tz = CITY[a] || a.replace(/(^|\/|_)([a-z])/g, (m, p, c) => p + c.toUpperCase());
        let here;
        try { here = new Date().toLocaleTimeString('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }); } catch (e) { return `I don’t know where “${esc(a)}” is. try a city like london, tokyo or new york.`; }
        const off = (z) => { // minutes ahead of UTC, from formatToParts (parsing a locale string back into a Date is not reliable across browsers)
          const d = new Date(), p = new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(d);
          const v = (k) => +p.find((x) => x.type === k).value;
          return Math.round((Date.UTC(v('year'), v('month') - 1, v('day'), v('hour') % 24, v('minute')) - Math.floor(d.getTime() / 60000) * 60000) / 60000);
        };
        const g = 345 - off(tz);
        if (!Number.isFinite(g)) return `${here} in ${esc(a)}.`;
        const h = Math.floor(Math.abs(g) / 60), m = Math.abs(g) % 60, gap = [h && `${h}h`, m && `${m}m`].filter(Boolean).join(' ');
        const place = esc(CITY[a] && a.length > 3 ? a.replace(/\b[a-z]/g, (c) => c.toUpperCase()) : CITY[a] ? a.toUpperCase() : tz.split('/').pop().replace(/_/g, ' '));
        return `${here} in ${place}. ${g === 0 ? 'same time as Nepal.' : `Nepal is ${gap} ${g > 0 ? 'ahead' : 'behind'}.`} ${M(`it’s ${hm(npTime().getHours() + npTime().getMinutes() / 60)} in Nepal.`)}`;
      },
      skills: () => cmds.stack(), projects: () => cmds.work(), experience: () => cmds.work(),
      trek: () => {
        const camps = [[5364, 'Everest Base Camp', 'backend', 'PHP · Laravel · Symfony · CodeIgniter'], [4380, 'Gosaikunda', 'data', 'MySQL · indexes · Redis'],
          [4130, 'Annapurna Base Camp', 'architecture', 'REST · multi-tenant · RBAC'], [3210, 'Poon Hill', 'frontend', 'React · Vue · Tailwind'], [2175, 'Nagarkot', 'tooling', 'Git · Docker · Arch Linux']];
        if (innerWidth < 640) return `${M('the route. altitude = how deep i go.')}\n\n${camps.map(([m, place, cat, tools]) => `${m.toLocaleString('en-US')} m  ${place}\n  ${C('█'.repeat(Math.round((m - 1400) / 260)))} ${cat}\n  ${M(tools)}`).join('\n')}\n\n${M('Kathmandu valley, 1,400 m: where every project starts.')}`;
        const rows = camps.map(([m, place, cat, tools]) => `${m.toLocaleString('en-US').padStart(5)} m  ${place.padEnd(20)} ${C('█'.repeat(Math.round((m - 1400) / 220)).padEnd(19))} ${cat.padEnd(13)}${M(tools)}`);
        return `${M('the route. altitude = how deep i go. (scroll to "Technical stack" for the pretty version)')}\n\n${rows.join('\n')}\n\n${M('       Kathmandu valley, 1,400 m: where every project starts.')}`;
      },
      route: () => cmds.trek(),
      patro: () => {
        const t = npTime(), b = bsDate(t);
        if (!b) return 'my patro only covers 2083–2084 BS. time to buy a new calendar.';
        const len = BS.m[b.y - BS.y0][b.m], first = (t.getDay() - (b.d - 1) % 7 + 7) % 7; // weekday of day 1 (0 = Aaitabar)
        const cell = (x, cls = '', tip = '') => `<span class="patro-c${cls}"${tip ? ` title="${tip}"` : ''}>${x}</span>`;
        const head = ['आ', 'सो', 'मं', 'बु', 'बि', 'शु', 'श'].map((d) => cell(d, ' patro-h')).join('');
        const days = Array(first).fill(cell('')).concat(Array.from({ length: len }, (_, i) => {
          const dt = new Date(t.getFullYear(), t.getMonth(), t.getDate() - b.d + 1 + i, 12), f = festFor({ y: b.y, m: b.m, d: i + 1 }, dt);
          return cell(devDigits(i + 1), (i + 1 === b.d ? ' patro-today' : '') + (f ? ' patro-fest' : ''), f ? festName(f) : '');
        })).join('');
        const fests = Array.from({ length: len }, (_, i) => { const dt = new Date(t.getFullYear(), t.getMonth(), t.getDate() - b.d + 1 + i, 12), f = festFor({ y: b.y, m: b.m, d: i + 1 }, dt); return f ? `${devDigits(i + 1)} ${festName(f)}` : ''; }).filter(Boolean);
        const fest = festFor(b, t);
        return `<span lang="ne">${C(BS_NE[b.m] + ' ' + devDigits(b.y))}</span>  ${M(`(${BS_EN[b.m]} ${b.y})`)}\n<span class="patro" lang="ne" role="group" aria-label="${BS_EN[b.m]} ${b.y} calendar, today is the ${b.d}th">${head}${days}</span>${M(`today: ${['Aaitabar', 'Sombar', 'Mangalbar', 'Budhabar', 'Bihibar', 'Shukrabar', 'Sanibar'][t.getDay()]}, ${BS_EN[b.m]} ${b.d}.`)}${fest ? ' ' + fest : ''}${fests.length ? '\n' + M('this month: ' + fests.join(' · ')) : ''}`;
      },
      calendar: () => cmds.patro(), cal: () => cmds.patro(),
      holidays: () => {
        const out = nextFests(npTime()).map((x) => `${inDays(x.i).padEnd(11)} ${M(x.t.toDateString().slice(4, 10))}  ${x.name}`);
        return out.length ? `${C('coming up in Nepal')}\n${out.join('\n')}` : 'no holidays I know of in the next 4 months. back to work, I guess.';
      },
      parba: () => cmds.holidays(), festivals: () => cmds.holidays(),
      moon: () => {
        const p = window.__sun?.moon(); if (p == null) return 'no sky on this page. try the homepage.';
        const lit = moonLit(p), age = p * 29.53, name = moonName(p);
        const toFull = ((0.5 - p + 1) % 1) * 29.53, toNew = (1 - p) * 29.53;
        const next = toFull < toNew ? `full moon in ${toFull < 1 ? 'under a day' : Math.round(toFull) + ' days'}` : `new moon (aunsi) in ${toNew < 1 ? 'under a day' : Math.round(toNew) + ' days'}`;
        return `${name}, ${lit}% lit, ${Math.round(age)} days old. ${next}.\n${M('the moon in the hero is drawn at tonight’s real phase.')}`;
      },
      weather: (a) => {
        const W = window.__wx; if (!W) return 'no sky on this page. try the homepage.';
        if (a) {
          if (!['rain', 'storm', 'snow', 'fog', 'clear', 'cloudy', 'haze'].includes(a)) return `usage: weather [rain | storm | snow | fog | haze | clear | cloudy]  ${M('(preview only: reload for the real sky)')}`;
          W.set(a); close(); scrollTo({ top: 0, behavior: 'smooth' }); return null;
        }
        const w = W.get();
        if (!w) return `the weather report hasn’t arrived yet. ${M('(or open-meteo.com is blocked on this network)')}`;
        if (w.demo) return `this is a preview: ${w.label}. reload the page for the real sky.`;
        const S = window.__sun?.times(npTime());
        return `Lalitpur, Nepal: ${w.temp}°C, ${w.label}, ${w.cover}% cloud cover.${w.aqi != null ? `\nair: US AQI ${w.aqi} (${aqiWord(w.aqi)})` : ''}${S ? `\nsunrise ${hm(S.rise)} · sunset ${hm(S.set)} (the sky and the page theme follow these)` : ''}\n${M('the hero sky uses this live. data: open-meteo.com · try: weather rain')}`;
      },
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
        : /work|project/.test(a) ? cmds.work()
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
  ${C('spider')}             a friendly neighbourhood spider 🕷 follows you down
  ${C('sudo make me a sandwich')} · ${C('xyzzy')} · ${C('42')}
${M('─────────────────────────────────────────────────────────────')}
${M('also: sky day | night | dawn | sunset | live')}
${C('↑ the cheat bar is now pinned to the top of the page. ✕ hides it.')}`; },
      avengers: () => secrets.avenger(),
      spider: () => { toggleSpider(); return spiderOn() ? `🕷 spider mode on. it follows you as you scroll. click it and see.` : 'spider mode off. it went back to its web.'; },
      spiderman: () => { if (!spiderOn()) toggleSpider(); return `the famous one is busy (and trademarked). his cousin from Nepal showed up instead 🕷\n${M('scroll down — he\u2019ll follow. type spider to send him home.')}`; },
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
      [/atlassian|jira|confluence|bitbucket|community/, () => 'regular at Atlassian Community Kathmandu & ACE Lalitpur. I also volunteer sometimes. scroll to "Community".'],
      [/joke|funny|lol|haha/, () => pick(['why do backend devs hate nature? too many bugs and no logs.', 'a SQL query walks into a bar, goes up to two tables and asks: "can I JOIN you?"', 'there are 10 kinds of people: those who understand binary, and those who don’t.'])],
      [/\b(love|marry|date)\b/, () => 'flattered. but I’m in a committed relationship with my terminal.'],
      [/thank/, () => 'anytime. 🙏'],
      [/weather|rain|cold|hot/, () => 'look at the sky up top. it follows real Nepal time. close enough to a forecast.'],
      [/secret|cheat|easter|hidden/, () => 'secrets? in a portfolio? I would never. (try things. classic game cheat codes are a good start.)'],
      [/who.*(made|built|design)|how.*(made|built)/, () => 'hand-built with vanilla JS, canvas and CSS. no framework, no template. the mountains are randomly generated every visit.'],
      // romanized Nepali, the way people actually type it
      [/\b(k ?(cha|xa|chha)|ke ?(cha|xa)|kasto ?(cha|xa|chha)|sanchai)\b/, () => `sanchai cha, hajur. tapai lai kasto cha? ${M('(all good. how are you? the servers are up and the chiya is hot.)')}`],
      [/\b(khana|dal ?bhat|bhat)\b/, () => `khana khaye! dal bhat, obviously. ${M('(dal bhat power, 24 hour. the only fuel that scales.)')}`],
      [/\b(dhanyabad|dhanyabaad|dhanyawad|dhanyabaad)\b/, () => 'dhanyabad hajur 🙏. come back any time.'],
      [/\b(chiya|chai)\b/, () => `chiya ready cha. ${M('4 cups a day. milk, sugar, a little ginger. this is not negotiable.')}`],
      [/\b(ramro|ekdam ramro|jhakkas|dami)\b/, () => `dhanyabad! ${M('(thank you. tell your friends. or your recruiter.)')}`],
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
    // phones: keep the terminal inside the part of the screen the keyboard leaves visible
    const vv = window.visualViewport;
    const fitVV = () => { if (!vv || term.hidden) return; term.style.top = vv.offsetTop + 'px'; term.style.height = vv.height + 'px'; term.style.bottom = 'auto'; };
    let opener = null;
    const openT = () => {
      opener = document.activeElement !== document.body ? document.activeElement : null; // focus goes back here on close
      term.hidden = false;
      if (vv) { vv.addEventListener('resize', fitVV); vv.addEventListener('scroll', fitVV); fitVV(); }
      if (!out.textContent) print(`${M('shekhar@nepal — tiny shell. type')} ${C('help')}${M(', or just ask something.')}`);
      setTimeout(() => input.focus(), 30);
    };
    const close = () => { term.hidden = true; if (vv) { vv.removeEventListener('resize', fitVV); vv.removeEventListener('scroll', fitVV); } term.style.top = term.style.height = term.style.bottom = ''; if (opener && opener.isConnected && opener.getClientRects().length) opener.focus({ preventScroll: true }); opener = null; };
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

    /* ---- spider mode: an original little spider that hangs from a thread and follows the scroll ---- */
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
      el.innerHTML = `<div class="spider-web">${WEB_SVG}</div><div class="spider-rig"><div class="spider-thread"></div><button type="button" class="spider-bug" aria-label="Spider — click me">${SPIDER_SVG}</button></div>`;
      document.body.appendChild(el);
      const rig = el.querySelector('.spider-rig'), thread = el.querySelector('.spider-thread'), bug = el.querySelector('.spider-bug');
      const pupils = [...el.querySelectorAll('.pupil')];
      let len = 0, ang = 0, zipUntil = 0, mx2 = innerWidth / 2, my2 = innerHeight / 2;
      const onMove = (e) => { mx2 = e.clientX; my2 = e.clientY; };
      addEventListener('pointermove', onMove, { passive: true });
      bug.addEventListener('click', () => {
        zipUntil = performance.now() + 1100; toast(pick(['thwip! 🕸', 'hey! that tickles', 'back to the web…', 'I fix bugs. I am not one.']));
      });
      requestAnimationFrame(() => el.classList.add('in'));
      const tick = () => {
        if (!$('#spider')) return;
        const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), p = scrollY / max;
        const zip = performance.now() < zipUntil;
        const target = zip ? 0 : 70 + p * (innerHeight * (innerWidth < 700 ? 0.6 : 0.68));
        const prev = len; len = lerp(len, target, zip ? 0.18 : 0.07);
        const v = len - prev;
        ang = lerp(ang, Math.max(-22, Math.min(22, -v * 1.6)) + Math.sin(performance.now() / 900) * 3, 0.08);
        thread.style.height = `${len}px`;
        rig.style.transform = `rotate(${ang}deg)`;
        bug.classList.toggle('moving', Math.abs(v) > 0.6);
        const r = bug.getBoundingClientRect(), dx = mx2 - (r.left + r.width / 2), dy = my2 - (r.top + r.height * 0.63), d = Math.hypot(dx, dy) || 1;
        pupils.forEach((pp) => pp.setAttribute('transform', `translate(${(dx / d * 2.6).toFixed(2)} ${(dy / d * 2.6).toFixed(2)})`));
        spiderLoop = requestAnimationFrame(tick);
      };
      tick();
      el._off = () => removeEventListener('pointermove', onMove);
    };
    const unmountSpider = () => {
      const el = $('#spider'); if (!el) return;
      el.classList.remove('in'); el._off?.(); cancelAnimationFrame(spiderLoop);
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
      spider: ['🕷 spider', () => { toggleSpider(); toast(spiderOn() ? '🕷 spider mode — scroll down' : '🕸 spider went home'); }],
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

  /* email links also copy the address: on a laptop with no mail app set up, mailto: does nothing visible */
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="mailto:"]');
    if (!a || !navigator.clipboard) return;
    const addr = a.getAttribute('href').slice(7).split('?')[0];
    navigator.clipboard.writeText(addr).then(() => window.__toast?.(`copied ${addr}`), () => {});
  });
})();

// "Selected work" holds still while you scroll: the first card is already down, the others fly in one by one,
// then the page carries on. Desktop: each card lands in its column. Phone: they stack like a deck.
// Only when the stage fits the screen; off for reduced motion, without JS (normal grid) and in print.
(() => {
  const sec = document.querySelector('section.work'), grid = sec?.querySelector('.project-grid');
  if (!sec || !grid || (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('one-page')) || document.documentElement.classList.contains('scenes')) return;
  const cards = [...grid.querySelectorAll('.project-card')], n = cards.length;
  if (n < 2) return;
  const stage = document.createElement('div'); stage.className = 'work-stage';
  while (sec.firstChild) stage.appendChild(sec.firstChild);
  sec.appendChild(stage);
  const SPAN = n - 1 + 0.4; // card flights, plus a short hold at the end
  const ease = (x) => 1 - (1 - x) ** 3, clamp = (x) => Math.max(0, Math.min(1, x));
  let on = false, deck = false, raf = 0;
  const prog = () => { const total = sec.offsetHeight - innerHeight; return total > 0 ? clamp(-sec.getBoundingClientRect().top / total) : 1; };
  const paint = () => {
    raf = 0;
    if (!on) return;
    const k = prog() * SPAN + 1, e = cards.map((_, i) => ease(clamp(k - i)));
    cards.forEach((c, i) => {
      const t = e[i];
      if (deck) {
        const depth = e.slice(i + 1).reduce((a, b) => a + b, 0); // cards landed on top of this one
        c.style.transform = `translate3d(${(1 - t) * 115}vw, ${(1 - t) * 6 - depth * 14}px, 0) rotate(${(1 - t) * 14 + (i % 2 ? 1.2 : -1.2)}deg) scale(${1 - depth * 0.05})`;
        c.style.opacity = t < 0.02 ? 0 : 1; c.style.zIndex = i + 1;
      } else if (t >= 1) { c.style.transform = ''; c.style.opacity = ''; c.classList.remove('is-flying'); }
      else {
        c.classList.add('is-flying');
        c.style.transform = `translate3d(${(1 - t) * (i - 1) * 18}vw, ${(1 - t) * 75}vh, 0) rotate(${(1 - t) * (i % 2 ? 10 : -10)}deg)`;
        c.style.opacity = Math.min(1, t * 1.6);
      }
    });
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(paint); };
  const setup = () => {
    const want = innerHeight >= 600, wantDeck = innerWidth < 900;
    if (want !== on || wantDeck !== deck) {
      on = want; deck = wantDeck;
      sec.classList.toggle('work--pin', on); sec.classList.toggle('work--deck', on && deck);
      sec.style.setProperty('--pin-span', SPAN);
      if (!on || !deck) cards.forEach((c) => { c.style.transform = ''; c.style.opacity = ''; c.style.zIndex = ''; c.classList.remove('is-flying'); });
    }
    queue();
  };
  // keyboard: tabbing into a card that hasn't arrived scrolls until it has
  cards.forEach((c, i) => c.addEventListener('focusin', () => {
    if (!on) return;
    const need = Math.max(0, i - 1 + 1) / SPAN, total = sec.offsetHeight - innerHeight;
    if (prog() < need) scrollTo({ top: sec.offsetTop + total * need + 2, behavior: 'instant' });
  }));
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', setup);
  addEventListener('beforeprint', () => { sec.classList.remove('work--pin', 'work--deck'); cards.forEach((c) => { c.style.transform = ''; c.style.opacity = ''; }); on = false; });
  addEventListener('afterprint', setup);
  setup();
})();

// Homepage polish: section titles rise word by word out of a mask, and an altimeter at the right edge climbs
// from the valley (Lalitpur ~1,350 m) to 8,848 m at "Say namaste", the sections as camps on the way up.
(() => {
  if (!document.documentElement.classList.contains('sky-stage') || (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('one-page'))) return;
  // 1. titles: split into words (screen readers get the plain title through aria-label)
  const titles = [...document.querySelectorAll('main .section-title')];
  const split = (node, out) => {
    [...node.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(w); return; }
          const o = document.createElement('span'), i = document.createElement('span');
          o.className = 'tw'; i.className = 'tw-in'; i.textContent = w; o.append(i); frag.append(o); out.push(i);
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1) split(c, out);
    });
  };
  const tio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('tw-on'); tio.unobserve(e.target); } }), { threshold: 0.35 });
  titles.forEach((h) => {
    if (!document.documentElement.classList.contains('scenes') && h.getBoundingClientRect().top < innerHeight * 0.85) return; // already on screen: leave it be
    h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
    const words = []; split(h, words);
    words.forEach((w, i) => { w.setAttribute('aria-hidden', 'true'); w.style.transitionDelay = `${i * 0.08}s`; });
    h.classList.add('tw-ready'); tio.observe(h);
  });

  // 2. altimeter (decorative; desktop only, see CSS)
  const camps = [...document.querySelectorAll('main > section[id]')].filter((s) => s.id !== 'hero');
  const names = { work: 'work', letter: 'about', sky: 'stack', logbook: 'logbook', community: 'community', writing: 'writing', contact: 'summit' };
  const LOW = 1350, TOP = 8848;
  const alt = document.createElement('div'); alt.className = 'altimeter'; alt.setAttribute('aria-hidden', 'true');
  alt.innerHTML = '<span class="alt-rail"></span>' + camps.map(() => '<i class="alt-camp"></i>').join('') +
    '<span class="alt-mark"><b class="alt-val"></b><span class="alt-name"></span></span><span class="alt-top">8,848</span>';
  document.body.append(alt);
  const dots = [...alt.querySelectorAll('.alt-camp')], mark = alt.querySelector('.alt-mark'), val = alt.querySelector('.alt-val'), nm = alt.querySelector('.alt-name');
  let raf = 0, lastCamp = '';
  const hidden = matchMedia('(max-width: 1199px), (max-height: 620px)'); // same query that hides it in CSS
  const place = () => {
    raf = 0;
    if (hidden.matches) return; // nothing to draw, and the layout reads below would be paid for nothing
    const sc = window.__scene, scn = document.documentElement.classList.contains('scenes') && sc;
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), p = scn ? sc.i / Math.max(1, sc.n - 1) : Math.min(1, scrollY / max);
    alt.classList.toggle('is-on', scn ? sc.i > 0 : scrollY > innerHeight * 0.55);
    dots.forEach((d, i) => { const q = scn ? (i + 1) / Math.max(1, sc.n - 1) : Math.min(1, Math.max(0, (camps[i].offsetTop - innerHeight * 0.4) / max)); d.style.setProperty('--q', q); d.classList.toggle('is-past', p >= q - 0.002); });
    mark.style.setProperty('--q', p);
    val.textContent = `${Math.round(LOW + p * (TOP - LOW)).toLocaleString('en-US')} m`;
    let cur = camps[0];
    if (scn) cur = camps[sc.i - 1] || camps[0]; else camps.forEach((s) => { if (s.getBoundingClientRect().top < innerHeight * 0.45) cur = s; });
    const n = p > 0.995 ? 'summit' : names[cur.id] || cur.id;
    if (n !== lastCamp) { lastCamp = n; nm.textContent = n; nm.classList.remove('flip'); void nm.offsetWidth; nm.classList.add('flip'); }
    alt.classList.toggle('is-summit', p > 0.995);
  };
  const q = () => { if (!raf) raf = requestAnimationFrame(place); };
  addEventListener('scroll', q, { passive: true }); addEventListener('resize', q); addEventListener('scenechange', q); hidden.addEventListener('change', q); q();
})();

// Scenes over the fixed sky: as you scroll, the hero's text dissolves where it stands (the name drifts apart)
// and every later block fades, lifts and softens as it reaches the top, so the next content arrives into the
// same sky instead of the page just sliding by. transform/opacity stay free for the reveal and pin code:
// this uses the separate `translate` property and filter.
(() => {
  if (!document.documentElement.classList.contains('sky-stage') || (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('one-page'))) return;
  const hero = document.getElementById('hero'); if (!hero || document.documentElement.classList.contains('scenes')) return;
  const copy = hero.querySelector('.hero-copy'), title = hero.querySelector('.hero-title'), side = [...hero.querySelectorAll('.hero-meta, .hero-hint')];
  let first = null;
  if (title && title.firstChild?.nodeType === 3) { first = document.createElement('span'); first.className = 'hero-first'; first.textContent = title.firstChild.textContent; title.firstChild.replaceWith(first); }
  const last = title?.querySelector('em');
  const soft = matchMedia('(min-width: 900px)').matches; // blur only where there's GPU headroom
  const blocks = [...document.querySelectorAll('.portfolio-facts > *, #work .section-head, .letter, #sky .section-head, .trek, #logbook .section-head, .log-entry, #community .section-head, .board, #writing .section-head, .notes')];
  const fx = (el, t, dy) => {
    if (t <= 0) { if (el.style.translate) { el.style.translate = ''; el.style.filter = ''; el.style.visibility = ''; } return; }
    el.style.visibility = t >= 1 ? 'hidden' : ''; // gone means gone: no invisible links over the next scene
    el.style.translate = `0 ${dy.toFixed(1)}px`;
    el.style.filter = `${soft ? `blur(${(t * 6).toFixed(2)}px) ` : ''}opacity(${(1 - t).toFixed(3)})`;
  };
  let raf = 0;
  const run = () => {
    raf = 0;
    const vh = innerHeight, y = scrollY, hh = hero.offsetHeight;
    // hero: the copy counter-scrolls (stays nearly put) while it dissolves; "Shekhar" and "Luitel" part ways
    const th = Math.min(1, Math.max(0, y / (hh * 0.42)));
    const yc = Math.min(y, hh * 0.42);
    if (copy) fx(copy, th, yc * 0.12);
    side.forEach((el) => fx(el, Math.min(1, th * 1.4), 0));
    hero.style.setProperty('--hero-fog', (1 - Math.min(1, y / (hh * 0.8))).toFixed(3)); // the readability wash fades with the text: no seam against the fixed sky
    if (first && last) {
      const s = th * th;
      first.style.translate = s ? `${(-s * 9).toFixed(2)}vw 0` : ''; last.style.translate = s ? `${(s * 9).toFixed(2)}vw 0` : '';
    }
    // later blocks: start leaving when their bottom passes 40% of the screen, gone as it reaches the nav
    blocks.forEach((el) => {
      const b = el.getBoundingClientRect().bottom, t = Math.min(1, Math.max(0, (vh * 0.4 - b) / (vh * 0.32)));
      fx(el, t, -t * 36);
    });
  };
  const q = () => { if (!raf) raf = requestAnimationFrame(run); };
  addEventListener('scroll', q, { passive: true }); addEventListener('resize', q);
  addEventListener('beforeprint', () => [copy, first, last, ...side, ...blocks].forEach((el) => { if (el) { el.style.translate = ''; el.style.filter = ''; el.style.visibility = ''; } }));
  run();
})();

// Scene engine (homepage, html.scenes): every <main> section is a full-screen scene over the fixed sky. The page never
// scrolls; wheel, swipe, arrow/Page keys and in-page links play the change: the old scene lifts away, the next rises in
// piece by piece. A scene taller than the screen scrolls inside itself first, then the next gesture moves on.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('scenes')) return;
  const scenes = [...document.querySelectorAll('main > section[id]')], n = scenes.length;
  if (n < 2) return;
  const foot = document.querySelector('footer.foot'); if (foot) scenes[n - 1].append(foot); // the footer lives in the last scene
  const facts = document.querySelector('main > .portfolio-facts'); // the career strip sits at the foot of the first scene
  if (facts) {
    scenes[0].append(facts);
    const hero = scenes[0];
    // large text (browser text scaling, a big default font) can outgrow the pinned hero: when the copy no longer fits
    // above the strip, everything flows instead (as on short screens) and the hero scrolls like any tall scene
    const fit = () => {
      if (!hero.clientHeight) return; // not on screen
      const st = hero.scrollTop; // measuring drops the class for a moment, which would clamp the reader's scroll
      hero.classList.remove('hero-flow');
      const pinned = getComputedStyle(facts).position === 'absolute'; // the short-screen layouts already flow
      hero.classList.toggle('hero-flow', pinned && hero.scrollHeight > hero.clientHeight + 2);
      if (hero.scrollTop !== st) hero.scrollTop = st;
    };
    new ResizeObserver(() => { hero.style.setProperty('--facts-h', facts.offsetHeight + 'px'); fit(); }).observe(facts);
    new ResizeObserver(fit).observe(hero);
    document.fonts?.ready.then(fit);
    addEventListener('scenechange', (e) => { if (e.detail.i === 0) requestAnimationFrame(fit); });
  }
  // the pieces that animate in, in order (cards, entries and notes one by one)
  scenes.forEach((sc) => {
    let k = 0;
    [...sc.children].forEach((c) => {
      const parts = c.matches('.project-grid, .notes, .contact-grid, .log, .board') ? [...c.children] : [c];
      parts.forEach((p) => { if (p.matches('canvas, script')) return; p.classList.add('sc-a'); p.style.setProperty('--k', Math.min(k++, 9)); });
    });
  });
  const term = document.getElementById('term'), nav = document.querySelector('.nav');
  const ids = scenes.map((s) => s.id);
  let cur = Math.max(0, ids.indexOf(decodeURIComponent(location.hash.slice(1)))), lockUntil = 0, acc = 0, lastWheel = 0;
  const announce = () => { window.__scene = { i: cur, n, id: ids[cur] }; dispatchEvent(new CustomEvent('scenechange', { detail: window.__scene })); };
  scenes.forEach((s) => { if (!s.hasAttribute('tabindex')) s.setAttribute('tabindex', '-1'); });
  scenes[cur].classList.add('is-scene'); announce();
  root.classList.add('scenes-ready');
  const canScroll = (sc, dir) => dir > 0 ? sc.scrollTop + sc.clientHeight < sc.scrollHeight - 2 : sc.scrollTop > 2;
  // a scene taller than the screen fades out at its foot while there's more below, so "keep scrolling" is visible
  const markMore = (sc) => sc.classList.toggle('has-more', canScroll(sc, 1));
  scenes.forEach((sc) => { let r = 0; sc.addEventListener('scroll', () => { if (!r) r = requestAnimationFrame(() => { r = 0; markMore(sc); }); }, { passive: true }); }); // once per frame
  addEventListener('resize', () => markMore(scenes[cur]));
  addEventListener('scenechange', () => { const sc = scenes[cur]; setTimeout(() => markMore(sc), 1550); }); // after the entrance: pieces still sliding in add overflow
  requestAnimationFrame(() => markMore(scenes[cur]));
  const go = (to, opts = {}) => {
    to = Math.max(0, Math.min(n - 1, to));
    if (to === cur) { // already here (the skip link on the hero): still honour top and focus
      if (opts.top) scenes[cur].scrollTop = 0;
      if (opts.focus) (opts.focus === true ? scenes[cur] : opts.focus).focus({ preventScroll: true });
      return;
    }
    const from = scenes[cur], next = scenes[to], dir = to > cur ? 1 : -1;
    lockUntil = performance.now() + 1050;
    scenes.forEach((s) => s.classList.remove('sc-leave', 'sc-enter'));
    root.style.setProperty('--dir', dir);
    from.classList.add('sc-leave');
    next.classList.add('is-scene', 'sc-enter');
    next.scrollTop = dir > 0 || opts.top ? 0 : next.scrollHeight; // coming back up lands at the scene's end
    cur = to; announce();
    history.replaceState(history.state, '', to ? '#' + ids[to] : location.pathname + location.search);
    setTimeout(() => { if (scenes[cur] !== from) from.classList.remove('is-scene', 'sc-leave'); }, 560);
    setTimeout(() => next.classList.remove('sc-enter'), 1500);
    if (opts.focus) setTimeout(() => (opts.focus === true ? next : opts.focus).focus({ preventScroll: true }), 600);
  };
  window.__sceneGo = go;
  const busy = () => (term && !term.hidden) || nav?.classList.contains('is-open');
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || busy()) return;
    const now = performance.now(), sc = scenes[cur];
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // sideways: the community board
    if (now < lockUntil) { lockUntil = Math.max(lockUntil, now + 140); e.preventDefault(); return; } // eat the trackpad's inertia tail
    const dir = Math.sign(e.deltaY); if (!dir) return;
    if (canScroll(sc, dir)) { acc = 0; return; } // tall scene: let it scroll inside first
    e.preventDefault();
    if (now - lastWheel > 220) acc = 0;
    lastWheel = now; acc += e.deltaY;
    if (Math.abs(acc) > 40) { acc = 0; go(cur + dir); }
  }, { passive: false });
  let ty = 0, tx = 0, edge = { up: false, down: false };
  addEventListener('touchstart', (e) => {
    const t = e.touches[0]; ty = t.clientY; tx = t.clientX;
    const sc = scenes[cur]; edge = { down: !canScroll(sc, 1), up: !canScroll(sc, -1) };
  }, { passive: true });
  addEventListener('touchend', (e) => {
    if (busy() || performance.now() < lockUntil) return;
    const t = e.changedTouches[0], dy = ty - t.clientY, dx = tx - t.clientX;
    if (Math.abs(dy) < 55 || Math.abs(dy) < Math.abs(dx) * 1.3) return;
    if (dy > 0 && edge.down) go(cur + 1); else if (dy < 0 && edge.up) go(cur - 1);
  }, { passive: true });
  // Tab walks on through the scenes: past a scene's last control it opens the next scene at its first (Shift+Tab mirrors it)
  const tabbables = (sc) => [...sc.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, summary, [tabindex]:not([tabindex="-1"])')]
    .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && !el.closest('details:not([open]) > :not(summary)'));
  addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey || busy()) return;
    const list = tabbables(scenes[cur]), a = document.activeElement;
    if (!e.shiftKey && !list.length && nav && a === tabbables(nav).pop()) { e.preventDefault(); scenes[cur].focus({ preventScroll: true }); return; } // past the nav into a scene with no links of its own
    const to = !e.shiftKey && (a === list[list.length - 1] || (!list.length && scenes[cur].contains(a))) ? cur + 1 : e.shiftKey && cur > 0 && (a === list[0] || a === scenes[cur]) ? cur - 1 : -1;
    if (to < 0 || to >= n) return;
    const fwd = to > cur;
    e.preventDefault(); go(to, { top: fwd });
    const t = tabbables(scenes[to]), el = fwd ? t[0] : t[t.length - 1], r = el?.getBoundingClientRect();
    (r && r.top < innerHeight - 40 && r.bottom > 0 ? el : scenes[to]).focus({ preventScroll: true }); // below the fold: land on the scene, the next Tab scrolls to it
  });
  addEventListener('keydown', (e) => {
    if (busy() || e.altKey || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
    const sc = scenes[cur], next = ['ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !e.shiftKey && document.activeElement?.tagName !== 'BUTTON'),
      prev = ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey);
    if (e.key === 'Home') { e.preventDefault(); go(0); return; }
    if (e.key === 'End') { e.preventDefault(); go(n - 1); return; }
    if (!next && !prev) return;
    const dir = next ? 1 : -1;
    e.preventDefault();
    if (performance.now() < lockUntil) return;
    if (canScroll(sc, dir)) sc.scrollBy({ top: dir * sc.clientHeight * (e.key.startsWith('Arrow') ? 0.25 : 0.85), behavior: 'smooth' });
    else go(cur + dir);
  });
  // in-page links (nav, "Explore my work", skip link) play the scene change instead of jumping
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const id = decodeURIComponent(a.getAttribute('href').slice(1)), el = id === 'top' ? scenes[0] : document.getElementById(id);
    const sc = el && (scenes.includes(el) ? el : el.closest('main > section[id]')); if (!sc) return;
    e.preventDefault();
    go(scenes.indexOf(sc), { top: true, focus: e.detail === 0 ? true : false }); // keyboard activation moves focus into the scene
  });
  addEventListener('hashchange', () => { const i = ids.indexOf(decodeURIComponent(location.hash.slice(1))); if (i > -1) go(i, { top: true }); });
  addEventListener('beforeprint', () => root.classList.remove('scenes'));
  addEventListener('afterprint', () => root.classList.add('scenes'));
  // first visit: a quiet nudge on the hero that the page moves by scrolling
  const hint = document.createElement('div'); hint.className = 'scene-cue'; hint.setAttribute('aria-hidden', 'true'); hint.innerHTML = '<span>scroll</span><i></i>';
  scenes[0].append(hint);
  addEventListener('scenechange', () => hint.remove(), { once: true });
})();
