(() => {
  const $ = s => document.querySelector(s), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const line = $('#line'), ruler = $('#ruler'), read = $('#read'), word = $('#word');
  const WD = [50, 75, 100, 125, 150], WG = [100, 300, 500, 700, 900];
  const fvs = (w, g) => `"wdth" ${w.toFixed(1)}, "wght" ${g.toFixed(0)}`;

  /* Advance width of a character at any point in the design space, measured once on a 5×5 grid and interpolated. */
  const table = new Map();
  const learn = ch => {
    if (table.has(ch)) return;
    ruler.innerHTML = '';
    const cells = WG.flatMap(g => WD.map(w => { const s = document.createElement('span'); s.textContent = ch === ' ' ? '\u00a0' : ch; s.style.fontVariationSettings = fvs(w, g); ruler.append(s); return s; }));
    table.set(ch, cells.map(s => s.getBoundingClientRect().width / 200)); ruler.innerHTML = '';
  };
  const adv = (ch, w, g) => {
    const t = table.get(ch), x = clamp((w - 50) / 25, 0, 4), y = clamp((g - 100) / 200, 0, 4), i = Math.min(3, x | 0), j = Math.min(3, y | 0), u = x - i, v = y - j;
    const at = (a, b) => t[b * 5 + a];
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };

  /* Each letter asks for a share of the line; one factor is solved so that the shares always add up to the full measure. */
  let L = [], em = 100;
  const sum = k => L.reduce((s, l) => s + adv(l.ch, clamp(l.want * k, 50, 150), l.g), 0) * em;
  const fit = (held) => {
    const box = line.clientWidth - 2;
    const at = k => held ? L.reduce((s, l) => s + adv(l.ch, l === held ? l.want : clamp(l.want * k, 50, 150), l.g), 0) * em : sum(k);
    let a = .2, b = 4; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; at(m) < box ? a = m : b = m; }
    const k = (a + b) / 2, sx = clamp(box / at(k), .55, 1.6);   // past the ends of the axis, share the last bit optically
    for (const l of L) {
      l.w = l === held ? l.want : clamp(l.want * k, 50, 150);
      l.el.style.fontVariationSettings = fvs(l.w, l.g);
      l.el.style.width = adv(l.ch, l.w, l.g) * em * sx + 'px';
      l.el.setAttribute('aria-valuenow', Math.round(l.w)); l.el.setAttribute('aria-valuetext', `width ${Math.round(l.w)}, weight ${Math.round(l.g)}`);
    }
  };
  const resize = () => {
    const natural = L.reduce((s, l) => s + adv(l.ch, 88, 640), 0) || 1;
    em = Math.min(line.clientWidth / natural, innerHeight * .92); line.style.fontSize = em + 'px'; fit();
  };
  const say = l => read.textContent = `${l.ch}: width ${Math.round(l.w)}, weight ${Math.round(l.g)}`;
  const build = (text, seeded) => {
    line.innerHTML = ''; const chars = [...text]; chars.forEach(learn);
    const start = [[62, 880], [70, 520], [140, 860], [84, 260], [120, 620], [66, 900], [108, 400], [90, 700], [75, 500]];
    L = chars.map((ch, i) => {
      const el = document.createElement('span'); el.textContent = ch === ' ' ? '\u00a0' : ch; el.tabIndex = 0;
      el.setAttribute('role', 'slider'); el.setAttribute('aria-label', `Letter ${ch}`); el.setAttribute('aria-valuemin', 50); el.setAttribute('aria-valuemax', 150);
      line.append(el);
      const l = { ch, el, want: seeded ? start[i % 9][0] : 100, g: seeded ? start[i % 9][1] : 640, w: 100 };
      let d = null;
      el.addEventListener('pointerdown', e => { if (e.button) return; el.setPointerCapture(e.pointerId); L.forEach(o => o.want = o.w); d = { x: e.clientX, y: e.clientY, w: l.w, g: l.g }; el.classList.add('on'); say(l); });
      el.addEventListener('pointermove', e => {
        if (!d) return;
        l.want = clamp(d.w + (e.clientX - d.x) / line.clientWidth * 340, 50, 150); l.g = clamp(d.g - (e.clientY - d.y) * 2.2, 100, 900); fit(l); say(l);
      });
      const end = () => { if (!d) return; d = null; el.classList.remove('on'); L.forEach(o => o.want = o.w); };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
      el.addEventListener('keydown', e => {
        const k = { ArrowRight: [6, 0], ArrowLeft: [-6, 0], ArrowUp: [0, 50], ArrowDown: [0, -50] }[e.key]; if (!k) return;
        e.preventDefault(); L.forEach(o => o.want = o.w); l.want = clamp(l.w + k[0], 50, 150); l.g = clamp(l.g + k[1], 100, 900); fit(l); say(l);
      });
      return l;
    });
    line.setAttribute('role', 'group'); line.setAttribute('aria-label', `The word ${text}. Arrow keys change the width and weight of each letter.`);
    resize();
  };
  const ease = (target) => {   // move every letter to a new setting; only ever runs in answer to a click
    const from = L.map(l => [l.w, l.g]), t0 = performance.now(), ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 460;
    const me = L; const step = t => {
      if (me !== L) return; const p = clamp((t - t0) / ms, 0, 1), e = 1 - (1 - p) ** 3;
      L.forEach((l, i) => { l.want = from[i][0] + (target[i][0] - from[i][0]) * e; l.g = from[i][1] + (target[i][1] - from[i][1]) * e; }); fit();
      if (p < 1) requestAnimationFrame(step);
    }; requestAnimationFrame(step);
  };
  word.addEventListener('input', () => { const v = word.value.trim(); if (v) build(v, true); });
  $('#set').addEventListener('submit', e => e.preventDefault());
  $('#mix').onclick = () => ease(L.map(() => [50 + Math.random() * 100, 100 + Math.random() * 800]));
  $('#reset').onclick = () => ease(L.map(() => [100, 640]));
  $('#copy').onclick = async () => {
    const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const html = `<span style="font-family:Anybody">${L.map(l => `<span style='font-variation-settings:${fvs(l.w, l.g)}'>${esc(l.ch)}</span>`).join('')}</span>`;
    try { await navigator.clipboard.writeText(html); read.textContent = 'Copied. Paste it into any page that loads Anybody.'; }
    catch { read.textContent = 'Your browser blocked the clipboard. Allow clipboard access for this page and try again.'; }
  };

  /* Forty-five cuts */
  const grid = $('#grid'), tryit = $('#try'), spec = $('#spec');
  const pick = b => {
    grid.querySelectorAll('[aria-pressed=true]').forEach(o => o.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true');
    tryit.style.fontVariationSettings = fvs(+b.dataset.w, +b.dataset.g); spec.textContent = `Width ${b.dataset.w}, weight ${b.dataset.g}`;
  };
  [100, 300, 500, 700, 900].forEach(g => { for (let i = 0; i < 9; i++) {
    const w = Math.round(50 + i * 12.5), b = document.createElement('button'); b.type = 'button'; b.textContent = 'R'; b.dataset.w = w; b.dataset.g = g;
    b.setAttribute('aria-label', `Width ${w}, weight ${g}`); b.setAttribute('aria-pressed', 'false'); b.style.fontVariationSettings = fvs(w, g); b.onclick = () => pick(b); grid.append(b);
    if (g === 900 && w === 150) pick(b);
  } });

  /* Characters */
  const set = $('#set-all'), one = $('#one');
  for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789&?!@#%*()[]{}“”‘’.,:;/+=€£$¥§ß') {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = c; const show = () => one.textContent = c;
    b.onpointerenter = show; b.onfocus = show; b.onclick = show; set.append(b);
  }

  document.fonts.load('200px Anybody').then(() => { build(word.value, true); addEventListener('resize', resize); });
})();
