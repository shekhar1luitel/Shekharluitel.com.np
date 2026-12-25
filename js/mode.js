/* Site-wide day/night mode. Runs in <head> before paint.
   Default: follows real Nepal time ("live"). Override: ?sky=… or localStorage "sky-mode".
   Also injects the ☀ / ☾ / ⟳ switch into the nav on every page. */
(function () {
  var root = document.documentElement;
  // JS is on: use the phone burger menu from the first paint (avoids the nav jumping when night.js loads)
  root.classList.add('has-menu');
  function current() {
    var o = null;
    try { o = localStorage.getItem('sky-mode'); } catch (e) {}
    var q = new URLSearchParams(location.search).get('sky');
    if (q) o = q === 'live' ? null : q;
    return o;
  }
  // real Lalitpur sunrise/sunset (NOAA approximation), stretched onto the sky keyframes (sun up 5.8 → down 19.0).
  // Keep in step with sunTimes/skyHour in night.js.
  function skyHour(t) {
    var N = Math.floor((Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - Date.UTC(t.getFullYear(), 0, 1)) / 864e5) + 1;
    var g = 2 * Math.PI / 365 * (N - 1), la = 27.67 * Math.PI / 180, c = Math.cos, s = Math.sin;
    var eq = 229.18 * (0.000075 + 0.001868 * c(g) - 0.032077 * s(g) - 0.014615 * c(2 * g) - 0.040849 * s(2 * g));
    var d = 0.006918 - 0.399912 * c(g) + 0.070257 * s(g) - 0.006758 * c(2 * g) + 0.000907 * s(2 * g) - 0.002697 * c(3 * g) + 0.00148 * s(3 * g);
    var ha = Math.acos(c(90.833 * Math.PI / 180) / (c(la) * c(d)) - Math.tan(la) * Math.tan(d)) * 180 / Math.PI;
    var rise = (720 - 4 * (85.32 + ha) - eq + 345) / 60, set = (720 - 4 * (85.32 - ha) - eq + 345) / 60;
    var r = t.getHours() + t.getMinutes() / 60;
    return r < rise ? r * 5.8 / rise : r <= set ? 5.8 + (r - rise) / (set - rise) * 13.2 : 19 + (r - set) * 5 / (24 - set);
  }
  // the highlighted button is the current mode: say so to screen readers too
  function pressed() { var day = root.classList.contains('day'); [].forEach.call(document.querySelectorAll('.mode-toggle [data-m]'), function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-m') === 'day') === day)); }); }
  function apply() {
    var o = current();
    var P = { night: 23, dawn: 6.2, day: 12, sunset: 18.3 };
    var n = new Date(Date.now() + (345 + new Date().getTimezoneOffset()) * 60000);
    var h = o && P[o] != null ? P[o] : skyHour(n);
    // daylight curve — same keyframes as the hero sky in night.js
    var K = [[0, 0], [4.8, 0], [5.8, .25], [7, .85], [9, 1], [16, 1], [17.6, .7], [18.6, .35], [19.6, .05], [21, 0], [24, 0]];
    var i = 0; while (K[i + 1][0] < h) i++;
    var k = (h - K[i][0]) / (K[i + 1][0] - K[i][0] || 1), d = K[i][1] + (K[i + 1][1] - K[i][1]) * k;
    root.classList.toggle('day', d > 0.5);
    root.setAttribute('data-mode', o || 'live');
    pressed();
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = d > 0.5 ? '#efe9dd' : '#0a0e16';
  }
  window.__modeApply = apply;
  apply();
  // pages without night.js (posts, CV) catch up with sunrise/sunset when the reader comes back to the tab,
  // never mid-paragraph
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') apply(); });

  // fallback switch for pages without night.js (articles, CV)
  function basicSwitch(v, ev) {
    var val = !v || v === 'live' ? null : v;
    try { val ? localStorage.setItem('sky-mode', val) : localStorage.removeItem('sky-mode'); } catch (e) {}
    if (new URLSearchParams(location.search).has('sky')) { var u = new URL(location.href); u.searchParams.delete('sky'); history.replaceState(null, '', u); }
    root.style.setProperty('--vx', ev && ev.clientX != null ? ev.clientX + 'px' : '50%');
    root.style.setProperty('--vy', ev && ev.clientY != null ? ev.clientY + 'px' : '0px');
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !reduce) document.startViewTransition(apply); else apply();
  }

  var css = '.mode-toggle{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:99px;border:1px solid var(--line,rgba(128,128,128,.3));background:rgba(128,128,128,.08)}.nav .mode-toggle{margin-left:1.4rem}'
    + '.mode-toggle button{width:30px;height:26px;border:0;border-radius:99px;background:none;color:inherit;font:inherit;font-size:14px;line-height:1;cursor:pointer;opacity:.65;transition:background .3s,opacity .3s,color .3s}'
    + '.mode-toggle button:hover{opacity:1}'
    + 'html:not(.day) .mode-toggle [data-m="night"]{background:#ffd9b3;color:#0a0e16;opacity:1}'
    + 'html.day .mode-toggle [data-m="day"]{background:#b45a1e;color:#fbf8f2;opacity:1}'
    + '.nav .mode-toggle + .nav-cv{margin-left:.6rem}'
    + '.mode-toggle--float{position:fixed;top:14px;right:14px;z-index:70;background:rgba(10,14,22,.8);color:#f4f1ea;backdrop-filter:blur(8px)}'
    + '.mode-toggle button{display:inline-grid;place-items:center;line-height:1}.mode-toggle svg{display:block}.mode-toggle button{touch-action:manipulation;-webkit-tap-highlight-color:transparent}.mode-toggle button:active{transform:scale(.88)}'
    + '@media (max-width:900px){.nav .mode-toggle{margin-left:auto;padding:0;border:0;background:none}.nav .mode-toggle + .nav-cv{margin-left:.5rem}'
    + 'html:not(.day) .mode-toggle [data-m="night"],html.day .mode-toggle [data-m="day"]{display:none}'
    + '.mode-toggle button{width:40px;height:40px;font-size:18px;opacity:1;border:1px solid var(--line,rgba(128,128,128,.3));background:rgba(128,128,128,.1)!important;color:inherit!important;transition:transform .15s}'
    + 'html:not(.day) .mode-toggle [data-m="day"]{color:#ffd9b3!important}html.day .mode-toggle [data-m="night"]{color:#1d2124!important}}'
    + '[data-mode-slot] .mode-toggle{align-self:center}'
    + '@media print{.mode-toggle{display:none}}';

  function mount() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var t = document.createElement('div');
    t.className = 'mode-toggle'; t.setAttribute('role', 'group'); t.setAttribute('aria-label', 'Day or night mode');
    t.innerHTML = '<button type="button" data-m="day" title="Switch to morning" aria-label="Switch to morning mode"><svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg></button>'
      + '<button type="button" data-m="night" title="Switch to night" aria-label="Switch to night mode"><svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="currentColor" d="M20.2 14.6A8.6 8.6 0 0 1 9.4 3.8a8.6 8.6 0 1 0 10.8 10.8z"/></svg></button>';
    var nav = document.querySelector('.nav'), cv = nav && nav.querySelector('.nav-cv');
    var slot = document.querySelector('[data-mode-slot]'); // a page without the nav (résumé) can host it in its own toolbar
    if (nav && cv) nav.insertBefore(t, cv);
    else if (slot) slot.insertBefore(t, slot.firstChild);
    else { t.classList.add('mode-toggle--float'); document.body.appendChild(t); }
    pressed();
    t.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      (window.__switchMode || basicSwitch)(b.getAttribute('data-m'), e);
    });
  }
  // mount as soon as the parser creates the nav's résumé link, before first paint, so the nav doesn't shift
  var mounted = false;
  function once() { if (!mounted) { mounted = true; mount(); } }
  if (document.readyState === 'loading') {
    var mo = new MutationObserver(function () { if (document.querySelector('.nav .nav-cv, [data-mode-slot]')) { mo.disconnect(); once(); } });
    mo.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', function () { mo.disconnect(); once(); });
  } else once();
})();
