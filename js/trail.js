/* Reading trail for blog posts: a dotted trail across the top fills as you read,
   and an altitude counter climbs from Kathmandu (1,400 m) to Everest Base Camp (5,364 m) at the end. */
(function () {
  var art = document.querySelector('.article-body');
  if (!art) return;
  var bar = document.createElement('div');
  bar.className = 'read-trail';
  bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<span class="read-trail-fill"></span><span class="read-trail-alt"></span>';
  document.body.appendChild(bar);
  var fill = bar.firstChild, alt = bar.lastChild, idle, ticking = false;
  var LOW = 1400, HIGH = 5364, started = 0, took = 0, firstP = null, scrolled = false;

  function update() {
    ticking = false;
    var r = art.getBoundingClientRect(), vh = window.innerHeight, y = window.scrollY;
    var start = r.top + y - vh * 0.4;                       // the climb starts when the article reaches 40% of the screen
    var end = Math.min(r.bottom + y - vh * 0.85,            // and ends when its last lines are on screen,
      document.documentElement.scrollHeight - vh);          // or at the bottom of the page if that comes first
    var p = end > start ? Math.min(1, Math.max(0, (y - start) / (end - start))) : 1;
    fill.style.transform = 'scaleX(' + p + ')';
    var m = Math.round((LOW + (HIGH - LOW) * p) / 10) * 10;
    if (p >= 0.985) m = HIGH;
    if (firstP === null) firstP = p;
    if (p > 0.02 && !started && scrolled && firstP < 0.985) started = Date.now(); // the climb starts with real scrolling, not a restored position
    if (p >= 0.985 && !took && started) took = Date.now() - started < 30000 ? -1 : Math.max(1, Math.round((Date.now() - started) / 60000)); // -1: skimmed to the end, no claim
    alt.textContent = p >= 0.985 ? HIGH.toLocaleString('en-US') + ' m · base camp' + (took > 0 ? ' · ' + took + ' min climb' : '') : m.toLocaleString('en-US') + ' m';
    var W = bar.clientWidth, rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; // moves on translate: no layout on scroll
    alt.style.translate = Math.min(W - 4.2 * rem, Math.max(3.2 * rem, p * W)) + 'px 0';
    bar.classList.toggle('is-top', p >= 0.985);
  }
  function onScroll() {
    scrolled = true;
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
    bar.classList.add('is-moving');
    clearTimeout(idle);
    idle = setTimeout(function () { bar.classList.remove('is-moving'); }, 1400);
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();
})();

/* Share button next to "Discuss on LinkedIn": native share sheet on phones, copy link elsewhere */
(function () {
  var like = document.querySelector('.devto-reaction-btn');
  if (!like || !like.parentNode) return;
  var b = document.createElement('button');
  b.type = 'button'; b.className = 'btn btn-sm btn-outline read-share';
  b.textContent = navigator.share ? 'Share ↗' : 'Copy link';
  like.parentNode.appendChild(b);
  var said = document.createElement('span'); // the label change alone is not announced: a polite live region says it
  said.setAttribute('role', 'status'); said.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
  like.parentNode.appendChild(said);
  var url = (document.querySelector('link[rel="canonical"]') || {}).href || location.href;
  b.addEventListener('click', function () {
    if (navigator.share) { navigator.share({ title: document.title, url: url }).catch(function () {}); return; }
    var done = function () { b.textContent = 'link copied ✓'; said.textContent = 'Link copied'; setTimeout(function () { b.textContent = 'Copy link'; said.textContent = ''; }, 2000); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { prompt('Copy this link:', url); });
    else prompt('Copy this link:', url);
  });
})();

/* photo viewer: tap (or Enter) on a post photo to see it full-screen */
(function () {
  var imgs = document.querySelectorAll('.article-body img, .article-figure img, .photo-grid img');
  if (!imgs.length || typeof HTMLDialogElement === 'undefined') return;
  var dlg = document.createElement('dialog');
  dlg.className = 'photo-view';
  dlg.setAttribute('aria-label', 'Photo');
  dlg.innerHTML = '<button type="button" class="photo-view-x" aria-label="Close photo">×</button><img alt=""><p class="photo-view-cap"></p>';
  document.body.appendChild(dlg);
  var big = dlg.querySelector('img'), cap = dlg.querySelector('.photo-view-cap');
  var open = function (im) {
    big.src = im.currentSrc || im.src; big.alt = im.alt;
    cap.textContent = im.alt;
    dlg.showModal();
  };
  dlg.addEventListener('click', function () { dlg.close(); });          // a tap anywhere closes it
  dlg.addEventListener('close', function () { big.removeAttribute('src'); });
  [].forEach.call(imgs, function (im) {
    im.classList.add('photo-zoomable'); im.tabIndex = 0; im.setAttribute('role', 'button');
    im.setAttribute('aria-label', 'View larger: ' + (im.alt || 'photo'));
    im.addEventListener('click', function () { open(im); });
    // Enter opens on keydown; Space on keyup, or its keyup would "click" the close button that gets focus and shut the viewer at once
    im.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); open(im); } else if (e.key === ' ') e.preventDefault(); });
    im.addEventListener('keyup', function (e) { if (e.key === ' ') { e.preventDefault(); open(im); } });
  });
})();

// printing: day palette (dark ink on light paper) and the FAQ answers opened; both undone afterwards
window.addEventListener('beforeprint', function () { var r = document.documentElement; if (!r.classList.contains('day')) { r.classList.add('day'); r.dataset.printDay = '1'; } document.querySelectorAll('details:not([open])').forEach(function (d) { d.open = true; d.dataset.printOpened = '1'; }); });
window.addEventListener('afterprint', function () { var r = document.documentElement; if (r.dataset.printDay) { r.classList.remove('day'); delete r.dataset.printDay; } document.querySelectorAll('details[data-print-opened]').forEach(function (d) { d.open = false; delete d.dataset.printOpened; }); });

// scroll reveal, same feel as the homepage: blocks below the fold fade and rise in as you reach them.
// Anything already on screen at load is left alone (no flash, no late LCP); reduced motion and printing skip it.
(function () {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var sel = '.article-body > h2, .article-body > h3, .article-body > p, .article-body > ul, .article-body > ol, .article-body > blockquote, .article-body > pre, .article-body > .code-box, ' +
    '.article-body > figure, .photo-grid img, .ai-quick-summary, .faq-card, .timeline-card, .related-posts-section .blog-card';
  var vh = innerHeight, els = [].filter.call(document.querySelectorAll(sel), function (el) { return el.getBoundingClientRect().top > vh * 0.92; });
  if (!els.length) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('rv-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  els.forEach(function (el, i) {
    el.classList.add('rv');
    if (el.matches('.photo-grid img, .related-posts-section .blog-card')) el.style.transitionDelay = (i % 2) * 90 + 'ms';
    io.observe(el);
  });
  window.addEventListener('beforeprint', function () { els.forEach(function (el) { el.classList.add('rv-in'); }); });
})();

