(() => {
  // All text and photo captions live in js/content.js
  const C = window.SITE_CONTENT;
  if (!C) {
    // content.js is missing or has a typo: keep the fallback text visible and say what's wrong
    document.documentElement.classList.remove('js');
    const msg = document.createElement('p');
    msg.className = 'content-error';
    msg.textContent = 'The site text could not be loaded. Check js/content.js for a missing comma or quote mark.';
    document.body.prepend(msg);
    return;
  }
  // Animations are skipped for people who ask their device for less motion.
  // Add ?motion to the address to preview them anyway.
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches && !new URLSearchParams(location.search).has('motion');
  let filter = 'all';

  const $ = id => document.getElementById(id);
  const grid = $('grid'), roomsEl = $('rooms');
  const plateNo = i => 'No. ' + String(i + 1).padStart(2, '0');
  const metaLine = p => [p.place, p.date].filter(Boolean).join(', ');

  // ---------- Text ----------
  // Escape the text, then turn *words* into gold italics
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = raw => esc(raw).replace(/\*([^*]+)\*/g, '<em>$1</em>');

  function applyText() {
    document.querySelectorAll('[data-edit]').forEach(el => {
      const v = C.text[el.dataset.edit];
      if (v != null) el.innerHTML = fmt(v);
    });
    if (C.text['site.title']) document.title = C.text['site.title'];
  }

  // ---------- Gallery ----------
  function buildRooms() {
    const counts = { all: C.photos.length };
    C.photos.forEach(p => counts[p.cat] = (counts[p.cat] || 0) + 1);
    const keys = ['all', ...Object.keys(C.categories).filter(k => counts[k])];
    roomsEl.innerHTML = '';
    keys.forEach(k => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'room'; b.setAttribute('aria-pressed', String(k === filter));
      b.innerHTML = `${k === 'all' ? 'All' : esc(C.categories[k])}<sup>${counts[k]}</sup>`;
      b.onclick = () => { filter = k; buildRooms(); applyFilter(true); };
      roomsEl.appendChild(b);
    });
  }

  function applyFilter(animate) {
    let n = 0;
    [...grid.children].forEach((fig, i) => {
      fig.hidden = filter !== 'all' && C.photos[i].cat !== filter;
      // Re-develop the prints that remain, in a quick cascade
      if (animate && !fig.hidden && !reduceMotion && !document.body.classList.contains('editing')) {
        fig.classList.remove('in'); void fig.offsetWidth;
        fig.style.setProperty('--delay', `${Math.min(n++, 8) * 70}ms`);
        fig.classList.add('in');
      }
    });
  }

  function plaqueHTML(p, i) {
    return `<span class="no">${plateNo(i)}</span>` +
      `<h3 data-photo="${i}" data-field="title">${esc(p.title)}</h3>` +
      `<p class="where"><span data-photo="${i}" data-field="place">${esc(p.place || '')}</span><span class="sep">, </span><span data-photo="${i}" data-field="date">${esc(p.date || '')}</span></p>` +
      `<p class="tech" data-photo="${i}" data-field="tech">${esc(p.tech || '')}</p>`;
  }

  function buildGrid() {
    unwatch(grid.children);
    grid.innerHTML = '';
    C.photos.forEach((p, i) => {
      const fig = document.createElement('figure'); fig.className = 'shot'; fig.dataset.reveal = 'print';
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'frame';
      btn.setAttribute('aria-label', `View ${p.title} larger`);
      const img = new Image();
      img.src = `images/web/thumbs/${p.file}`; img.alt = p.alt || p.title;
      img.width = p.w; img.height = p.h; img.loading = i < 3 ? 'eager' : 'lazy'; img.decoding = 'async';
      btn.appendChild(img);
      btn.onclick = () => openLb(i);
      const cap = document.createElement('figcaption'); cap.className = 'plaque';
      cap.innerHTML = plaqueHTML(p, i);
      fig.append(btn, cap); grid.appendChild(fig);
    });
    buildRooms(); applyFilter(false);
    watchReveals(grid.children);
  }

  // ---------- Scroll reveals ----------
  // Elements marked data-reveal start hidden (CSS) and get .in when they scroll into view.
  // They lose .in again once fully out of view, so the animation replays every time.
  // Things entering together are staggered so they arrive one after another.
  // Text and images revealed with a clip ("mask", "shutter") are watched through their
  // parent: while fully clipped, some browsers treat them as invisible and never report them.
  const groups = new Map();   // watched element -> the reveal elements it controls
  const watchTarget = el => /^(mask|shutter)$/.test(el.dataset.reveal) ? el.parentElement : el;
  const editing = () => document.body.classList.contains('editing');

  const io = 'IntersectionObserver' in window && !reduceMotion ? new IntersectionObserver(entries => {
    const entering = [];
    entries.forEach(e => {
      const els = groups.get(e.target) || [];
      if (e.isIntersecting) entering.push(...els.filter(el => !el.classList.contains('in')));
      else if (!editing()) els.forEach(el => el.classList.remove('in'));
    });
    entering
      .map(el => ({ el, r: el.getBoundingClientRect() }))
      .sort((a, b) => (a.r.top - b.r.top) || (a.r.left - b.r.left))
      .forEach(({ el }, i) => {
        el.style.setProperty('--delay', `${Math.min(i, 6) * 110}ms`);
        el.classList.add('in');
        if (el.matches('.facts')) countUp(el);
      });
  }, { threshold: 0, rootMargin: '0px 0px -8% 0px' }) : null;

  function watchReveals(els) {
    [...els].forEach(el => {
      if (!io) { el.classList.add('in'); return; }
      const t = watchTarget(el);
      if (!groups.has(t)) { groups.set(t, []); io.observe(t); }
      groups.get(t).push(el);
    });
  }
  function unwatch(els) {
    [...els].forEach(el => { const t = watchTarget(el); if (t === el && io) { io.unobserve(el); groups.delete(el); } });
  }
  function revealAll() {
    document.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('in'));
  }

  // Numbers in the About facts count up from zero each time they appear
  function countUp(box) {
    if (document.body.classList.contains('editing')) return;
    box.querySelectorAll('[data-count]').forEach(el => {
      const raw = C.text[el.dataset.edit] ?? el.textContent, target = parseInt(raw, 10);
      if (!/^\d+$/.test(String(raw).trim())) return;
      const t0 = performance.now(), dur = 1400;
      const tick = now => {
        const k = Math.min(1, (now - t0) / dur), eased = 1 - Math.pow(1 - k, 3);
        el.textContent = Math.round(target * eased);
        if (k < 1) requestAnimationFrame(tick); else el.innerHTML = fmt(raw);
      };
      requestAnimationFrame(tick);
    });
  }

  // ---------- Parallax + scroll progress ----------
  const heroFig = document.querySelector('.hero-print'), heroImg = heroFig.querySelector('img');
  const heroTitle = document.querySelector('.hero-title'), progress = document.querySelector('.progress');
  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      if (reduceMotion) return;
      const h = heroFig.offsetHeight;
      if (y < heroFig.offsetTop + h + 200) {
        // The photo drifts down at a fraction of scroll speed (it's 20% taller than its frame),
        // while the name lifts slightly faster than the page
        const shift = Math.min(y * .22, h * .1);
        heroImg.style.transform = `translate3d(0, ${shift}px, 0) scale(${1 + Math.min(y, 800) * .00006})`;
        heroTitle.style.transform = `translate3d(0, ${-Math.min(y, 800) * .08}px, 0)`;
      }
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  // ---------- Lightbox ----------
  const lb = $('lb'); let cur = 0, lastFocus = null;
  const visible = () => C.photos.map((_, i) => i).filter(i => filter === 'all' || C.photos[i].cat === filter);
  function showLb() {
    const p = C.photos[cur], stage = $('lbStage'); stage.innerHTML = '';
    const img = new Image(); img.src = `images/web/${p.file}`; img.alt = p.alt || p.title; stage.appendChild(img);
    $('lbTitle').textContent = p.title;
    $('lbMeta').textContent = [metaLine(p), p.tech, C.gear].filter(Boolean).join(' · ');
    const vis = visible(); $('lbCount').textContent = `${plateNo(cur)}  ·  ${vis.indexOf(cur) + 1} of ${vis.length}`;
    // Warm the cache for the neighbours so paging feels instant
    [1, -1].forEach(d => { const n = vis[(vis.indexOf(cur) + d + vis.length) % vis.length]; new Image().src = `images/web/${C.photos[n].file}`; });
  }
  function openLb(i) { lastFocus = document.activeElement; cur = i; lb.hidden = false; document.body.style.overflow = 'hidden'; showLb(); $('lbClose').focus(); }
  function closeLb() { lb.hidden = true; document.body.style.overflow = ''; $('lbStage').innerHTML = ''; lastFocus && lastFocus.focus(); }
  function step(d) { const vis = visible(); cur = vis[(vis.indexOf(cur) + d + vis.length) % vis.length]; showLb(); }
  $('lbClose').onclick = closeLb; $('lbPrev').onclick = () => step(-1); $('lbNext').onclick = () => step(1);
  lb.addEventListener('click', e => { if (e.target === lb || e.target.id === 'lbStage') closeLb(); });
  addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb(); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
  });
  let tx = null;
  lb.addEventListener('touchstart', e => tx = e.touches[0].clientX, { passive: true });
  lb.addEventListener('touchend', e => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); tx = null; });

  // ---------- Contact ----------
  async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
  $('copyEmail').onclick = async () => {
    const ok = await copy($('email').textContent);
    if (!ok) { const r = document.createRange(); r.selectNodeContents($('email')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    $('copyEmail').textContent = ok ? 'Copied' : 'Selected';
    setTimeout(() => $('copyEmail').textContent = 'Copy', 1800);
  };
  $('inquiry').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, st = $('status');
    const missing = ['name', 'email', 'message'].filter(n => !f[n].value.trim());
    if (missing.length) { st.textContent = `Please fill in your ${missing.join(', ')}.`; f[missing[0]].focus(); return; }
    if (!f.email.checkValidity()) { st.textContent = 'That email address looks incomplete. Check it and try again.'; f.email.focus(); return; }
    const text = `About: ${f.type.value}\nFrom: ${f.name.value} <${f.email.value}>\n\n${f.message.value}`;
    const ok = await copy(text);
    st.textContent = ok ? `Message copied. Paste it into an email to ${$('email').textContent}.` : `Copy isn't available here. Email ${$('email').textContent} with your details.`;
  });

  // ---------- Boot ----------
  applyText();
  buildGrid();
  watchReveals(document.querySelectorAll('[data-reveal]:not(.shot)'));
  // Anything already on screen when the page opens plays straight away, even right at the
  // bottom edge of a short window, so the landing view is never left half empty
  if (io) [...document.querySelectorAll('[data-reveal]')]
    .filter(el => { const r = watchTarget(el).getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; })
    .forEach((el, i) => { el.style.setProperty('--delay', `${Math.min(i, 6) * 110}ms`); el.classList.add('in'); });
  onScroll();

  // Used by editor.js
  window.SITE = { content: C, fmt, esc, applyText, buildGrid, revealAll };
})();
