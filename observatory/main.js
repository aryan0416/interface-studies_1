(() => {
  const $ = s => document.querySelector(s), D = Math.PI / 180;
  const LAT = 32.78 * D, LON = 78.96, T0 = Date.UTC(2027, 0, 7, 12, 0), HOURS = 14;   // 17:30 IST onward
  const { stars, lines, names, named } = SKY;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- astronomy ---------- */
  const days = h => (T0 + h * 36e5 - Date.UTC(2000, 0, 1, 12)) / 864e5;
  const lst = h => (((280.46061837 + 360.98564736629 * days(h) + LON) % 360) + 360) % 360;
  const sunAlt = h => {                       // low-precision solar position, good to about 0.01°
    const n = days(h), g = (357.529 + .98560028 * n) * D, q = 280.459 + .98564736 * n;
    const L = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * D, e = 23.436 * D;
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
    return Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(lst(h) * D - ra)) / D;
  };
  const transit = ra => { const d = ((ra - lst(0)) % 360 + 360) % 360; return d / 15.0410686; };

  /* ---------- projection: stereographic, facing south, tilted up ---------- */
  const TILT = 41 * D, ct = Math.cos(TILT), st = Math.sin(TILT), sl = Math.sin(LAT), cl = Math.cos(LAT);
  let W, H, S, cx, cy, dpr;
  const toScreen = (s, w, z) => {             // south, west, up
    const f = s * ct + z * st; if (f < -.35) return null;
    const k = 2 / (1 + f); return [cx + k * w * S, cy - k * (z * ct - s * st) * S];
  };
  const project = (ra, dec, L) => {
    const h = (L - ra) * D, d = dec * D, c = Math.cos(d), C = c * Math.cos(h), sd = Math.sin(d);
    const z = C * cl + sd * sl; if (z < -.06) return null;
    return toScreen(C * sl - sd * cl, c * Math.sin(h), z);
  };

  /* ---------- fixed scenery ---------- */
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gauss = () => rnd() + rnd() + rnd() - 1.5;
  const galactic = (l, b) => {                // galactic to equatorial
    l *= D; b *= D; const a = 192.859 * D, d = 27.128 * D, n = 122.932 * D;
    const dec = Math.asin(Math.sin(d) * Math.sin(b) + Math.cos(d) * Math.cos(b) * Math.cos(n - l));
    const ra = a + Math.atan2(Math.cos(b) * Math.sin(n - l), Math.cos(d) * Math.sin(b) - Math.sin(d) * Math.cos(b) * Math.cos(n - l));
    return [ra / D, dec / D];
  };
  const haze = Array.from({ length: 460 }, () => [...galactic(rnd() * 360, gauss() * 8), .5 + rnd()]);
  const dust = Array.from({ length: 2600 }, () => [...galactic(rnd() * 360, gauss() * 13), .25 + rnd() * .5]);
  const ridge = Array.from({ length: 241 }, (_, i) => {
    const a = (i / 240 - .5) * 260, n = Math.sin(a * .061 + 1) * 2.1 + Math.sin(a * .17 + 2) * 1.1 + Math.sin(a * .43) * .5 + Math.sin(a * 1.31) * .18;
    return [a * D, (4.4 + n) * D];
  });
  const puff = document.createElement('canvas'); puff.width = puff.height = 128;
  { const p = puff.getContext('2d'), g = p.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(176,190,255,1)'); g.addColorStop(.5, 'rgba(150,165,240,.32)'); g.addColorStop(1, 'rgba(140,150,230,0)'); p.fillStyle = g; p.fillRect(0, 0, 128, 128); }
  const tint = bv => bv < 0 ? '#b8ccff' : bv < .3 ? '#dbe4ff' : bv < .7 ? '#fff8ee' : bv < 1.1 ? '#ffe3b8' : '#ffc08a';
  const figures = Object.entries(lines).map(([id, segs]) => {
    let len = 0, x = 0, y = 0, n = 0;
    const r0 = segs[0][0][0];
    segs.forEach(l => l.forEach(([a, d], i) => { x += Math.cos(a * D); y += Math.sin(a * D); n++; if (i) len++; }));
    const dec = segs.flat().reduce((s, p) => s + p[1], 0) / n;
    return { name: names[id], segs, len, ra: (Math.atan2(y, x) / D + 360) % 360, dec };
  });

  /* ---------- sky colour by height of the Sun ---------- */
  const ramp = [[-18, [7, 13, 36], [19, 28, 64]], [-12, [13, 24, 60], [44, 52, 104]], [-6, [27, 45, 98], [150, 88, 110]], [-1, [47, 76, 136], [206, 124, 104]], [6, [62, 100, 160], [214, 158, 124]]];
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t)))})`;
  const skyAt = alt => {
    if (alt <= ramp[0][0]) return [mix(ramp[0][1], ramp[0][1], 0), mix(ramp[0][2], ramp[0][2], 0)];
    for (let i = 1; i < ramp.length; i++) if (alt < ramp[i][0] || i === ramp.length - 1) {
      const [a, b] = [ramp[i - 1], ramp[i]], t = clamp((alt - a[0]) / (b[0] - a[0])); return [mix(a[1], b[1], t), mix(a[2], b[2], t)];
    }
  };

  /* ---------- draw ---------- */
  const cv = $('#sky'), g = cv.getContext('2d'); let hour = 0, spots = [];
  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
    S = Math.max(H * .56, W * .3); cx = W * (W > 900 ? .56 : .5); cy = H * .5;
  };
  const draw = () => {
    const alt = sunAlt(hour), L = lst(hour), dark = clamp((-alt - 5) / 11);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const [top, low] = skyAt(alt), bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, top); bg.addColorStop(.5, top); bg.addColorStop(1, low); g.fillStyle = bg; g.fillRect(0, 0, W, H);

    if (dark > 0) {
      g.globalCompositeOperation = 'lighter';
      for (const [r, d, a] of haze) { const p = project(r, d, L); if (!p) continue; const R = S * .17 * (.6 + a * .5); g.globalAlpha = .045 * a * dark; g.drawImage(puff, p[0] - R, p[1] - R, R * 2, R * 2); }
      g.fillStyle = '#c4ceff';
      for (const [r, d, a] of dust) { const p = project(r, d, L); if (!p) continue; g.globalAlpha = a * .5 * dark; g.fillRect(p[0], p[1], .9, .9); }
      g.globalCompositeOperation = 'source-over';
    }

    // Figures: drawn stroke by stroke as they climb towards due south, fading once they are well past it.
    g.lineCap = 'round'; g.textAlign = 'center'; g.font = '500 15px "Anek Latin",sans-serif';
    for (const f of figures) {
      let ha = ((L - f.ra + 540) % 360 - 180) / 15;
      const grow = clamp((ha + 3.1) / 2.2), fade = clamp((4.4 - ha) / 1.4) * dark;
      if (grow <= 0 || fade <= 0) continue;
      let left = grow * f.len;
      g.strokeStyle = '#ffd9a0'; g.lineWidth = 1.1; g.globalAlpha = .62 * fade; g.beginPath();
      for (const l of f.segs) for (let i = 1; i < l.length && left > 0; i++, left--) {
        const a = project(l[i - 1][0], l[i - 1][1], L), b = project(l[i][0], l[i][1], L); if (!a || !b) continue;
        const t = Math.min(1, left); g.moveTo(a[0], a[1]); g.lineTo(lerp(a[0], b[0], t), lerp(a[1], b[1], t));
      }
      g.stroke();
      const c = project(f.ra, f.dec, L);
      if (c && grow > .8 && c[1] > 70 && c[1] < H * .84) { g.globalAlpha = (grow - .8) * 4 * fade; g.fillStyle = '#c9cdec'; g.strokeStyle = top; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeText(f.name, c[0], c[1]); g.fillText(f.name, c[0], c[1]); }
    }

    const limit = lerp(-1.6, 5.8, clamp((-alt - 1) / 15)), u = clamp(Math.min(W, H) / 800, .75, 1.3);
    for (let i = 0; i < stars.length; i += 4) {
      const m = stars[i + 2]; if (m > limit) continue;
      const p = project(stars[i], stars[i + 1], L); if (!p || p[0] < -5 || p[0] > W + 5 || p[1] < -5) continue;
      const r = Math.max(.55, 4.1 * Math.pow(.72, m + .6)) * u;
      g.fillStyle = tint(stars[i + 3]); g.globalAlpha = clamp((limit - m) * .8) * clamp(1.15 - m * .13, .3, 1);
      if (r < .8) { g.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); continue; }
      g.beginPath(); g.arc(p[0], p[1], r, 0, 6.3); g.fill();
    }
    g.globalAlpha = 1;
    spots = named.filter(n => n[3] < limit).map(n => [n[0], project(n[1], n[2], L)]).filter(n => n[1]);

    // Meridian mark, ridge and dome
    const pt = (a, e) => toScreen(Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e));
    g.fillStyle = mix([4, 7, 20], [22, 26, 52], clamp((alt + 14) / 18)); g.beginPath(); g.moveTo(-10, H + 10);
    let started = false;
    for (const [a, e] of ridge) { const p = pt(a, e); if (p) { started = true; g.lineTo(p[0], p[1]); } }
    g.lineTo(W + 10, H + 10); g.fill();
    if (started) { // observatory dome on the ridge, a little west of south
      const b = pt(17 * D, 4.6 * D), r = S * .042; g.fillRect(b[0] - r, b[1] - r * .9, r * 2, r * 2.4); g.beginPath(); g.arc(b[0], b[1] - r * .9, r * 1.06, Math.PI, 0); g.fill();
      g.strokeStyle = top; g.lineWidth = Math.max(1, r * .16); g.beginPath(); g.moveTo(b[0] + r * .1, b[1] - r * 1.05); g.lineTo(b[0] + r * .42, b[1] - r * 1.82); g.stroke();
    }
  };

  /* ---------- page ---------- */
  document.documentElement.classList.add('run');
  const night = $('#night'), time = $('#time'), phase = $('#phase'), rail = $('.rail'), intro = $('.intro'), dawn = $('.dawn'), clock = $('.clock');
  const span = () => night.offsetHeight - innerHeight;
  const chapters = [...document.querySelectorAll('.chapters li')].map(el => {
    const at = transit(+el.dataset.ra), b = document.createElement('button');
    b.type = 'button'; b.textContent = el.querySelector('h2').lastChild.textContent.trim(); b.setAttribute('aria-label', b.textContent);
    b.style.top = at / HOURS * 100 + '%'; b.onclick = () => { stop(); scrollTo({ top: at / HOURS * span(), behavior: calm ? 'auto' : 'smooth' }); };
    rail.append(b); return { el, at, b };
  });
  const mark = document.createElement('i'); rail.append(mark);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const label = (alt, h) => { const am = h > 7; return alt > -.8 ? (am ? 'Sunrise' : 'Sunset') : alt > -6 ? (am ? 'First light' : 'Dusk') : alt > -18 ? (am ? 'Before dawn' : 'Nightfall') : 'Full dark'; };
  const update = () => {
    const p = clamp(scrollY / span()); hour = p * HOURS; draw();
    const m = Math.round(17.5 * 60 + hour * 60) % 1440;
    time.textContent = String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    phase.textContent = label(sunAlt(hour), hour); mark.style.top = p * 100 + '%';
    for (const c of chapters) {
      const o = clamp(1.7 - Math.abs(hour - c.at) / .26);
      c.el.style.opacity = o; c.el.style.visibility = o ? 'visible' : 'hidden'; c.b.classList.toggle('on', o > .5);
    }
    const o = clamp((hour - 13.42) / .3); dawn.style.opacity = o; dawn.style.visibility = o ? 'visible' : 'hidden';
    tip.style.opacity = 0;
  };
  let queued = false; const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } };
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', () => { size(); queue(); });

  // Point at a bright star to read its name.
  const tip = $('#tip');
  addEventListener('pointermove', e => {
    let best = null, bd = 22 * 22;
    for (const [n, p] of spots) { const d = (p[0] - e.clientX) ** 2 + (p[1] - e.clientY) ** 2; if (d < bd) { bd = d; best = [n, p]; } }
    tip.style.opacity = best ? 1 : 0;
    if (best) { tip.textContent = best[0]; tip.style.transform = `translate(${Math.min(best[1][0] + 12, W - 110)}px,${best[1][1] - 26}px)`; }
  });

  const play = $('#play'); let raf = 0, y = 0, last = 0;
  const stop = () => { if (!raf) return; cancelAnimationFrame(raf); raf = 0; play.textContent = 'Let the night run'; play.setAttribute('aria-pressed', 'false'); };
  const step = t => { y += Math.min(50, t - last) * span() / 9e4; last = t; if (y >= span()) { scrollTo(0, span()); return stop(); } scrollTo(0, y); raf = requestAnimationFrame(step); };
  play.onclick = () => {
    if (raf) return stop();
    y = scrollY >= span() - 2 ? 0 : scrollY; last = performance.now(); play.textContent = 'Pause the night'; play.setAttribute('aria-pressed', 'true'); raf = requestAnimationFrame(step);
  };
  ['wheel', 'touchmove'].forEach(k => addEventListener(k, stop, { passive: true }));
  addEventListener('keydown', e => { if (/Arrow|Page|Home|End/.test(e.key)) stop(); });

  size(); update(); document.fonts.ready.then(update);
})();
