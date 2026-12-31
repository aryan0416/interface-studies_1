(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const motion = document.documentElement.classList.contains('motion');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- Portal: every value is a pure function of scroll position ---------- */
  if (motion) {
    const portal = $('.portal'), stage = $('.stage'), title = $('.title'), [first, last] = $$('.title span');
    const [pl, pr] = $$('.panel'), photo = $('.photo'), wash = $('.wash'), a = $('.spark-a'), t = $('.spark-t'), cue = $('.br');
    const GROW = 1.13, TIGHT = -.055;
    let w = 0, h = 0, range = 1, w1 = 0, w2 = 0, go1 = 0, go2 = 0, seen = false;
    const measure = () => {
      w = stage.clientWidth; h = stage.clientHeight; range = portal.offsetHeight - h;
      title.style.letterSpacing = `${TIGHT}em`;   // measure the words as they will be when fully open
      const c = w / 2, land = c * .95 / GROW;
      w1 = first.offsetWidth; w2 = last.offsetWidth;
      // Each half stops at its own edge of the frame, about half its width away. Never less than a fifth, so phones still open.
      go1 = Math.max(land - (c - first.offsetLeft), w1 * .2); go2 = Math.max(land - (last.offsetLeft + w2 - c), w2 * .2);
      draw();
    };
    const draw = () => {
      const p = clamp((scrollY - portal.offsetTop) / range);
      if (p === 1 && seen) return;           // parked: nothing left to move
      seen = p === 1;
      const open = clamp(p / .86), e = open * open * (3 - 2 * open);
      pl.style.transform = `translate3d(${-106 * e}%,0,0)`;
      pr.style.transform = `translate3d(${106 * e}%,0,0)`;
      photo.style.transform = `scale(${1.16 - .16 * p})`;
      wash.style.opacity = .3 * p;
      // Grow and tighten together, so it reads as a title opening and not as a zoom.
      const drop = clamp(p / .4);                // settle below the record label as the halves part
      title.style.transform = `translate3d(0,${.2 * h * drop * drop * (3 - 2 * drop)}px,0) scale(${1 + (GROW - 1) * open})`;
      title.style.letterSpacing = `${-.02 + (TIGHT + .02) * open}em`;
      first.style.transform = `translate3d(${-go1 * e}px,0,0)`;
      last.style.transform = `translate3d(${go2 * e}px,0,0)`;
      a.style.transform = `translate3d(${-.4 * w * e}px,${-.3 * h * e}px,0)`;
      t.style.transform = `translate3d(${.4 * w * e}px,${.3 * h * e}px,0)`;
      cue.style.opacity = 1 - clamp(p * 4);
    };
    const disc = $('.disc'), fold = $('.fold');
    const drift = () => {
      const r = fold.getBoundingClientRect(), q = clamp((innerHeight - r.top) / (innerHeight + r.height));
      if (q > 0 && q < 1) disc.style.transform = `translate3d(${(1 - q) * 14}vw,${(.5 - q) * 26}vh,0) rotate(${q * 200 - 60}deg)`;
    };
    let queued = false;
    addEventListener('scroll', () => {
      if (queued) return; queued = true;
      requestAnimationFrame(() => { queued = false; draw(); drift(); });
    }, { passive: true });
    addEventListener('resize', () => { seen = false; measure(); drift(); });
    measure(); drift();
    document.fonts.ready.then(() => { seen = false; measure(); });

    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }  // never un-reveals
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach(el => io.observe(el));
  }

  /* ---------- Deck ---------- */
  const deck = $('.deck'), cards = $$('.card'), dots = $('.dots'), live = $('[data-live]'), N = cards.length;
  let order = cards.map((_, i) => i), drag = null, busy = false;
  dots.innerHTML = '<i></i>'.repeat(N);
  const rest = d => `translate3d(${d * 2.1}%,${d * 2.1}%,0) scale(${1 - d * .028}) rotate(${d ? (d % 2 ? 1 : -1) * (1 + d * .55) : 0}deg)`;
  const stack = () => {
    order.forEach((c, d) => { cards[c].style.zIndex = N - d; cards[c].style.transform = rest(d); cards[c].setAttribute('aria-hidden', d > 0); });
    [...dots.children].forEach((el, i) => el.classList.toggle('on', i === order[0]));
  };
  const announce = () => live.textContent = `${cards[order[0]].dataset.name}. ${order[0] + 1} of ${N}.`;
  const after = (el, fn) => {
    if (!motion) return fn();
    let done = false; const go = e => { if (done || (e && e.target !== el)) return; done = true; el.removeEventListener('transitionend', go); fn(); };
    el.addEventListener('transitionend', go); setTimeout(go, 480);
  };
  const out = dir => `translate3d(${dir * deck.clientWidth * 1.08}px,${-deck.clientWidth * .09}px,0) rotate(${dir * 19}deg)`;
  const next = (dir = 1) => {
    if (busy) return; busy = true;
    const el = cards[order[0]];
    el.style.transition = motion ? 'transform .36s cubic-bezier(.3,.5,.4,1)' : 'none';
    el.style.transform = out(dir);
    after(el, () => { el.style.transition = ''; order.push(order.shift()); stack(); announce(); busy = false; });
  };
  const prev = () => {
    if (busy) return; busy = true;
    const el = cards[order[N - 1]];
    el.style.transition = motion ? 'transform .3s cubic-bezier(.3,.5,.4,1)' : 'none';
    el.style.transform = out(-1);
    after(el, () => { el.style.transition = ''; order.unshift(order.pop()); stack(); announce(); busy = false; });
  };
  deck.addEventListener('pointerdown', e => {
    if (busy || drag || e.button) return;
    const el = cards[order[0]];
    if (!el.contains(e.target)) return;
    deck.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, el };
    el.style.transition = 'none';
  });
  deck.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.dx = e.clientX - drag.x;
    drag.el.style.transform = `translate3d(${drag.dx}px,${(e.clientY - drag.y) * .35}px,0) rotate(${drag.dx * .045}deg) scale(1.02)`;
  });
  const release = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { dx, el } = drag; drag = null;
    if (e.type === 'pointerup' && Math.abs(dx) > deck.clientWidth * .1) next(Math.sign(dx));
    else { el.style.transition = ''; el.style.transform = rest(0); }
  };
  deck.addEventListener('pointerup', release);
  deck.addEventListener('pointercancel', release);
  deck.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); next(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  });
  $('[data-next]').addEventListener('click', () => next(1));
  $('[data-prev]').addEventListener('click', prev);
  deck.classList.add('ready');
  stack();
})();
