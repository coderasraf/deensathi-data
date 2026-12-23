/* Deen Sathi site: smooth scroll, hero parallax and screen switch, the feature carousel and the rail. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Smooth scroll, parallax and in-view reveals (Locomotive Scroll), only when motion is welcome. */
  let loco = null;
  if (!reduce && window.LocomotiveScroll) {
    try {
      loco = new window.LocomotiveScroll({ lenisOptions: { lerp: 0.1, smoothWheel: true } });
      document.documentElement.classList.add('loco');
    } catch (e) { loco = null; }
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const t = document.querySelector(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    if (loco) loco.scrollTo(t, { offset: -24 }); else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* Hero: the phones lean toward the pointer. */
  const stage = $('[data-stage]');
  if (stage && finePointer && !reduce) {
    const hero = stage.closest('.hero');
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const tick = () => {
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      stage.style.setProperty('--mx', x.toFixed(4));
      stage.style.setProperty('--my', y.toFixed(4));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width * 2 - 1;
      ty = (e.clientY - r.top) / r.height * 2 - 1;
      if (!raf) raf = requestAnimationFrame(tick);
    });
    hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(tick); });
  }

  /* Hero: switch the screen on the centre phone. */
  const heroDev = $('[data-screens]');
  $$('.switch button').forEach(b => b.addEventListener('click', () => {
    $$('.switch button').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
    $$('.scr', heroDev).forEach(s => s.classList.toggle('is-on', s.dataset.screen === b.dataset.show));
    if (stage) stage.dataset.on = b.dataset.show;
  }));

  /* Hero: the next-prayer countdown ticks like it does in the app. */
  const count = $('[data-count]');
  if (count) {
    const BN = '০১২৩৪৫৬৭৮৯', bn = v => String(v).replace(/\d/g, d => BN[d]);
    let left = Number(count.dataset.count);
    setInterval(() => {
      left = left > 0 ? left - 1 : 11876;
      const h = Math.floor(left / 3600), m = Math.floor(left % 3600 / 60), sec = left % 60;
      count.textContent = bn(`${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`);
    }, 1000);
  }

  /* Feature carousel: a coverflow of phones, tabs, arrows, swipe, keys and a pausable autoplay. */
  const car = $('[data-carousel]');
  if (car) {
    const devs = $$('.cdev', car), panels = $$('.panel', car), tabs = $$('.feat-tabs button', car);
    const pauseBtn = $('[data-pause]', car), track = $('.panel-track', car);
    const n = devs.length, DWELL = 7000;
    let cur = 0, paused = reduce, hover = false, visible = false, raf = 0;

    const render = () => {
      devs.forEach((d, i) => {
        let o = i - cur;
        if (o > n / 2) o -= n; if (o < -n / 2) o += n;
        const a = Math.abs(o);
        d.style.setProperty('--o', o); d.style.setProperty('--a', a);
        d.dataset.o = o;
        d.toggleAttribute('data-far', a > 2);
        d.setAttribute('aria-hidden', String(o !== 0));
      });
      track.style.setProperty('--cur', cur);
      car.style.setProperty('--hue', `var(--hue-${panels[cur].dataset.hue || 'gold'})`);
      panels.forEach((p, i) => { p.classList.toggle('is-on', i === cur); p.setAttribute('aria-hidden', String(i !== cur)); });
      tabs.forEach((t, i) => { t.toggleAttribute('aria-current', i === cur); if (i === cur) t.setAttribute('aria-current', 'true'); t.style.setProperty('--p', 0); });
    };
    const go = i => { cur = (i + n) % n; el = 0; render(); };
    let last = performance.now(), el = 0;
    const loop = now => {
      const dt = Math.min(now - last, 64); last = now;
      const running = !paused && !hover && visible && !document.hidden;
      if (running) el += dt;
      const p = Math.min(el / DWELL, 1);
      tabs[cur].style.setProperty('--p', p.toFixed(4));
      if (p >= 1) go(cur + 1);
      raf = requestAnimationFrame(loop);
    };
    tabs.forEach((t, i) => t.addEventListener('click', () => go(i)));
    devs.forEach((d, i) => d.addEventListener('click', () => { if (i !== cur && !dragged) go(i); }));
    $('[data-prev]', car).addEventListener('click', () => go(cur - 1));
    $('[data-next]', car).addEventListener('click', () => go(cur + 1));
    car.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); }
    });
    const setPaused = v => { paused = v; pauseBtn.setAttribute('aria-pressed', String(v)); pauseBtn.textContent = v ? 'চালু করুন' : 'থামান'; };
    pauseBtn.addEventListener('click', () => setPaused(!paused));
    if (reduce) setPaused(true);
    car.addEventListener('pointerenter', () => { hover = true; });
    car.addEventListener('pointerleave', () => { hover = false; });
    car.addEventListener('focusin', () => { hover = true; });
    car.addEventListener('focusout', () => { hover = false; });
    new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; }), { threshold: 0.35 }).observe(car);

    // swipe or drag the phones
    const st = $('[data-stage3d]', car);
    let sx = null, dragged = false;
    st.addEventListener('pointerdown', e => { sx = e.clientX; dragged = false; st.classList.add('is-drag'); });
    st.addEventListener('pointermove', e => { if (sx !== null && Math.abs(e.clientX - sx) > 8) dragged = true; });
    const end = e => {
      if (sx === null) return;
      const dx = e.clientX - sx; sx = null; st.classList.remove('is-drag');
      if (Math.abs(dx) > 48) go(cur + (dx < 0 ? 1 : -1));
      setTimeout(() => { dragged = false; }, 0);
    };
    st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end); st.addEventListener('pointerleave', end);

    render(); raf = requestAnimationFrame(loop);
  }

  /* Rail: arrows, mouse drag, and a small lift on the card nearest the middle. */
  const rail = $('[data-rail]');
  if (rail) {
    const cards = $$('.rcard', rail);
    const step = () => cards[0].getBoundingClientRect().width + 24;
    $('[data-rail-prev]').addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }));
    $('[data-rail-next]').addEventListener('click', () => rail.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }));
    let down = null, moved = false;
    rail.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = { x: e.clientX, l: rail.scrollLeft }; moved = false; });
    window.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - down.x;
      if (Math.abs(dx) > 4) { moved = true; rail.classList.add('is-drag'); }
      rail.scrollLeft = down.l - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!down) return; down = null;
      if (moved) { rail.classList.remove('is-drag'); const w = step(); rail.scrollTo({ left: Math.round(rail.scrollLeft / w) * w, behavior: reduce ? 'auto' : 'smooth' }); }
    });
    rail.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    rail.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { rail.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { rail.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }); e.preventDefault(); }
    });
    if (!reduce) {
      let pending = false;
      const lift = () => {
        pending = false;
        const mid = rail.getBoundingClientRect().left + rail.clientWidth / 2;
        cards.forEach(c => {
          const r = c.getBoundingClientRect();
          const d = Math.min(Math.abs(r.left + r.width / 2 - mid) / rail.clientWidth, 1);
          c.querySelector('.device').style.setProperty('--lift', `${(-14 * (1 - d * 1.6)).toFixed(1)}px`);
        });
      };
      rail.addEventListener('scroll', () => { if (!pending) { pending = true; requestAnimationFrame(lift); } }, { passive: true });
      lift();
    }
  }
})();
