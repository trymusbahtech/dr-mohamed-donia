(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WA = '201090057910';

  /* header border */
  const header = $('#header');
  const onScroll = () => header && header.classList.toggle('is-scrolled', scrollY > 10);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* mobile menu + dropdown */
  const burger = $('#burger'), menu = $('#menu');
  const setMenu = open => {
    burger.classList.toggle('is-open', open); menu.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open); document.body.style.overflow = open ? 'hidden' : '';
    document.body.classList.toggle('menu-open', open);
  };
  burger?.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  $$('.dd > button').forEach(b => b.addEventListener('click', () => {
    const dd = b.parentElement, open = !dd.classList.contains('is-open');
    dd.classList.toggle('is-open', open); b.setAttribute('aria-expanded', open);
  }));
  document.addEventListener('click', e => $$('.dd.is-open').forEach(dd => { if (!dd.contains(e.target) && innerWidth > 1020) dd.classList.remove('is-open'); }));

  /* reveal on scroll */
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { threshold: 0, rootMargin: '0px 0px 12% 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  /* count-up */
  const cio = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    if (reduce) return;
    const el = e.target, end = +el.dataset.count, t0 = performance.now(), dur = 1300;
    const tick = now => {
      const p = Math.min((now - t0) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: .6 });
  $$('[data-count]').forEach(el => cio.observe(el));

  /* generic filters: <div data-filters="id"> tabs with data-f, items in #id with data-cat */
  $$('[data-filters]').forEach(group => {
    const items = $$('[data-cat]', $('#' + group.dataset.filters));
    $$('[data-f]', group).forEach(t => t.addEventListener('click', () => {
      $$('[data-f]', group).forEach(x => { x.classList.toggle('is-active', x === t); x.setAttribute('aria-selected', x === t); });
      items.forEach(i => i.classList.toggle('is-hidden', t.dataset.f !== 'all' && !i.dataset.cat.split(' ').includes(t.dataset.f)));
    }));
  });

  /* WhatsApp float: hide while the hero or the footer is on screen, so it never covers their buttons */
  const wa = $('.wa-float');
  if (wa) {
    const seen = new Set();
    const io2 = new IntersectionObserver(es => {
      es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target));
      wa.classList.toggle('is-away', seen.size > 0);
    }, { threshold: .15 });
    ['.hero', '.footer'].forEach(sel => { const el = $(sel); if (el) io2.observe(el); });
  }

  /* before/after slider: range input drives --x */
  $$('[data-ba]').forEach(f => {
    const r = $('.ba__range', f);
    r.addEventListener('input', () => f.style.setProperty('--x', r.value + '%'));
  });

  /* videos that load lazily and play only while visible */
  $$('video[data-autoplay]').forEach(v => {
    let loaded = false;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        if (!loaded) { $$('source[data-src]', v).forEach(s => { s.src = s.dataset.src; }); v.load(); loaded = true; }
        v.play().catch(() => {});
      } else v.pause();
    }, { threshold: .2 }).observe(v);
  });

  /* video player modal */
  const player = $('#player');
  if (player) {
    const vid = $('#playerVideo'), title = $('#playerTitle');
    const close = () => { vid.pause(); vid.removeAttribute('src'); vid.load(); player.classList.remove('is-open'); document.body.style.overflow = ''; };
    $$('[data-video]').forEach(c => c.addEventListener('click', () => {
      vid.src = c.dataset.video; title.textContent = c.querySelector('h3')?.textContent || '';
      player.classList.add('is-open'); document.body.style.overflow = 'hidden';
      vid.muted = false; vid.play().catch(() => { vid.muted = true; vid.play().catch(() => {}); });
    }));
    $('#playerClose').addEventListener('click', close);
    player.addEventListener('click', e => { if (e.target === player) close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && player.classList.contains('is-open')) close(); });
  }

  /* booking form -> WhatsApp */
  $$('form[data-book]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(f);
    const lines = ['السلام عليكم، عايزة أحجز استشارة مع د. محمد دنيا.', `الاسم: ${d.get('name')}`, `الموبايل: ${d.get('phone')}`, `الخدمة: ${d.get('service')}`];
    if (d.get('time')) lines.push(`الوقت المناسب: ${d.get('time')}`);
    if (d.get('notes')) lines.push(`ملاحظات: ${d.get('notes')}`);
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
  }));

  /* rails (horizontal video lists) */
  $$('[data-rail]').forEach(nav => {
    const rail = $('#' + nav.dataset.rail);
    $$('button', nav).forEach(b => b.addEventListener('click', () => {
      const step = rail.clientWidth * .75 * (b.dataset.dir === 'next' ? -1 : 1);
      rail.scrollBy({ left: step, behavior: reduce ? 'auto' : 'smooth' });
    }));
  });

  /* hero: progress dots follow the video's scenes */
  const hv = $('#heroVideo'), dots = $$('.hero__dots i');
  /* hero autoplay safety net: some Android browsers, in-app browsers and battery saver block autoplay.
     Force muted, retry now, then on the first touch / scroll / when the tab comes back. */
  if (hv) {
    hv.muted = true; hv.defaultMuted = true; hv.playsInline = true;
    const tryPlay = () => { if (hv.paused) hv.play().catch(() => {}); };
    tryPlay();
    hv.addEventListener('canplay', tryPlay, { once: true });
    ['touchstart', 'scroll', 'click'].forEach(ev => addEventListener(ev, tryPlay, { passive: true, once: true }));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tryPlay(); });
  }
  if (hv && dots.length) {
    const cuts = [0, 5.4, 10.2];
    hv.addEventListener('timeupdate', () => {
      let k = 0; cuts.forEach((c, i) => { if (hv.currentTime >= c) k = i; });
      dots.forEach((d, i) => d.classList.toggle('is-on', i === k));
    });
  }

  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
