(() => {
  const $ = s => document.querySelector(s), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
  /* k: how strongly a full-strength brew absorbs red, green and blue. tau: how quickly the leaf gives itself up, in seconds. */
  const teas = [
    { id: 'kangra', short: 'Kangra', name: 'Kangra green', where: 'Himachal Pradesh, pan-fired leaf', temp: 80, best: 120, price: 340, k: [.13, .1, .85], tau: 95, leaf: '#4c5a2a',
      taste: ['Hot water and the smell of cut grass.', 'Faint and sweet, like the water peas were boiled in.', 'Soft, green, a little nutty. This is the cup you want.', 'Louder now. It starts to dry the sides of the tongue.', 'Bitter. The leaf has nothing kind left to say.'] },
    { id: 'darjeeling', short: 'Darjeeling', name: 'Darjeeling, first flush', where: 'West Bengal, picked in March', temp: 90, best: 180, price: 620, k: [.12, .42, 1.6], tau: 130, leaf: '#6b5a2c',
      taste: ['Barely tea. Warm, with something floral above it.', 'Light and brisk, with green grape in it.', 'Muscat grape, a clean edge, a long finish. Pour it now.', 'The grape gives way to wood and orange pith.', 'Sharp enough to need milk, which would be a pity.'] },
    { id: 'nilgiri', short: 'Nilgiri', name: 'Nilgiri winter black', where: 'Tamil Nadu, picked after frost', temp: 95, best: 210, price: 420, k: [.18, .95, 2.7], tau: 125, leaf: '#4a2c17',
      taste: ['Copper at the edges, still water in the middle.', 'Bright and thin, with a little citrus.', 'Round, fragrant, clear as a bell. It will stay clear on ice.', 'Darker and flatter. The perfume has gone.', 'Only strength is left. Add lemon and forgive it.'] },
    { id: 'assam', short: 'Assam', name: 'Assam second flush', where: 'Upper Assam, picked in June', temp: 98, best: 240, price: 380, k: [.52, 1.7, 3.6], tau: 110, leaf: '#2e1a10',
      taste: ['It colours at once. Give it time all the same.', 'Malt already, but no body behind it yet.', 'Thick, malty, honest. Milk if you like.', 'Heavy. It wants sugar and an early train.', 'Strong enough to stand a spoon in.'] }
  ];
  let tea = teas[1], t = 90, running = false, last = 0;
  const strength = (x, s) => 1 - Math.exp(-s / x.tau);
  const colour = (x, s, depth) => x.k.map((k, i) => Math.round([250, 251, 246][i] * Math.exp(-k * strength(x, s) * depth)));
  const css = c => `rgb(${c})`, mmss = s => `${s / 60 | 0}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- the glass ---------- */
  const cv = $('#tea'), lf = $('#leaf'), gl = cv.getContext('webgl', { antialias: false }), g = lf.getContext('2d'); let U = null, W = 1, H = 1;
  if (gl) {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision highp float;uniform vec2 r;uniform vec3 k;uniform float s,c,flow;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+17.;a*=.5;}return v;}
      void main(){vec2 u=gl_FragCoord.xy/r;float a=r.x/r.y;vec2 q=vec2(u.x*a,u.y);
        float top=.9+.0035*sin(q.x*9.+flow*3.);
        vec2 w=vec2(fb(q*vec2(3.,1.5)+vec2(0.,flow)),fb(q*vec2(3.,1.5)+vec2(5.2,flow*1.2)));
        float pl=fb(q*vec2(5.,1.3)+w*1.9+vec2(0.,flow*1.6));
        float mixd=smoothstep(.05,.92,c);
        float front=smoothstep(0.,.55,c*2.6-u.y*1.15+(pl-.5)*1.5);
        float conc=c*mix(front*(.55+pl*1.1),1.,mixd*.86)*(1.+(1.-u.y)*.42);
        vec3 light=mix(vec3(.93,.955,.95),vec3(1.,1.,.985),smoothstep(-.1,1.,u.y))*(1.-.1*pow(abs(u.x-.5)*2.,3.));
        vec3 col=light*exp(-k*conc*1.5);
        float glow=exp(-pow((u.x-.27)*5.,2.))*.09*smoothstep(0.,.9,u.y);col+=glow*exp(-k*conc);
        float under=smoothstep(top-.022,top-.002,u.y);col=mix(col,col*exp(-k*c*.5)*.96,under);
        vec3 air=mix(vec3(.985,.99,.985),light,.3)*mix(vec3(1.),exp(-k*c*.35),.75);
        col=mix(col,air,smoothstep(top-.0015,top+.0015,u.y));
        col+=(h(gl_FragCoord.xy)-.5)*.012;gl_FragColor=vec4(col,1.);}`));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['r', 'k', 's', 'c', 'flow'].map(n => [n, gl.getUniformLocation(pr, n)]));
  }
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const leaves = Array.from({ length: 74 }, () => ({ x: rnd(), d: rnd(), len: .6 + rnd() * .8, a: rnd() * 6.3, spin: (rnd() - .5) * 5, sway: rnd() * 6.3, pile: rnd(), curl: (rnd() - .5) * 1.4, near: rnd() }));
  leaves.sort((a, b) => a.near - b.near);
  const drawLeaves = () => {
    g.clearRect(0, 0, W, H); const u = Math.min(W, H) * .036;
    g.lineCap = 'round';
    for (const l of leaves) {
      const go = smooth((t - l.d * 150) / 95), floor = H - u * (.35 + l.pile * l.pile * 2.6), y = H * .1 + u * .2 + (floor - H * .1) * go;
      const x = W * (.03 + l.x * .94) + Math.sin(go * 7 + l.sway) * u * 1.3 * go, open = .45 + .55 * strength(tea, t);
      const s = u * l.len * open, flat = go < .02 || go > .98 ? .35 : 1;
      g.save(); g.translate(x, y); g.rotate(l.a * flat + l.spin * go * flat); g.scale(1, .5 + .5 * open);
      g.globalAlpha = .62 + .38 * l.near; g.fillStyle = tea.leaf; g.beginPath(); g.moveTo(-s, 0);
      g.quadraticCurveTo(-s * .1, -s * (.42 + l.curl * .3), s, l.curl * s * .5); g.quadraticCurveTo(0, s * (.3 - l.curl * .2), -s, 0); g.fill();
      g.strokeStyle = 'rgba(255,240,200,.2)'; g.lineWidth = Math.max(.6, u * .04); g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * .06, s, l.curl * s * .5); g.stroke();
      g.restore();
    }
  };
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2), b = lf.parentElement.getBoundingClientRect(); W = b.width; H = b.height;
    lf.width = W * d; lf.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); cv.width = W * Math.min(d, 1.25); cv.height = H * Math.min(d, 1.25); if (gl) gl.viewport(0, 0, cv.width, cv.height);
  };

  /* ---------- page ---------- */
  const slider = $('#t'), clock = $('#clock'), taste = $('#taste'), advice = $('#advice'), go = $('#go'), root = document.documentElement;
  const stage = () => { const q = t / tea.best; return q < .2 ? 0 : q < .72 ? 1 : q < 1.22 ? 2 : q < 1.7 ? 3 : 4; };
  let queued = false;
  const paint = () => {
    queued = false;
    if (gl) { gl.uniform2f(U.r, cv.width, cv.height); gl.uniform3fv(U.k, tea.k); gl.uniform1f(U.s, t); gl.uniform1f(U.c, strength(tea, t)); gl.uniform1f(U.flow, t * .006); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else cv.style.background = css(colour(tea, t, 1.5));
    drawLeaves();
    root.style.setProperty('--page', css(colour(tea, t, .46))); root.style.setProperty('--brew', css(colour(tea, t, 1.2)));
    clock.textContent = mmss(t); slider.value = t; slider.setAttribute('aria-valuetext', `${t / 60 | 0} minutes ${Math.floor(t % 60)} seconds`);
    const n = tea.taste[stage()]; if (taste.textContent !== n) taste.textContent = n;
    const left = tea.best - t; advice.innerHTML = `Water at ${tea.temp}°C<br>${left > 0 ? `Best at ${mmss(tea.best)}` : left > -tea.best * .22 ? 'Take the leaves out' : 'Past its best'}`;
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  const set = v => { t = clamp(v, 0, 360); queue(); };
  const stop = msg => { running = false; go.textContent = msg || (t > 0 ? 'Keep steeping' : 'Start the timer'); };
  const tick = now => {
    if (!running) return; const dt = (now - last) / 1000; last = now; const was = t; set(t + dt);
    if (was < tea.best && t >= tea.best) { t = tea.best; stop('Steep it longer'); queue(); return; }
    if (t >= 360) return stop('Steeped');
    requestAnimationFrame(tick);
  };
  go.onclick = () => { if (running) return stop(); if (t >= 360) t = 0; running = true; last = performance.now(); go.textContent = 'Pause'; requestAnimationFrame(tick); };
  const glide = (to, ms) => {      // answers a click: water clears, or the colour runs to the new tea
    const from = t, t0 = performance.now(); if (calm) return set(to);
    const f = n => { const p = clamp((n - t0) / ms); set(from + (to - from) * smooth(p)); if (p < 1 && !running) requestAnimationFrame(f); }; requestAnimationFrame(f);
  };
  $('#pour').onclick = () => { stop(); glide(0, 900); go.textContent = 'Start the timer'; };
  slider.addEventListener('input', () => { stop(); set(+slider.value); });
  const best = () => { const p = tea.best / 360; $('#best').style.left = `calc(13px + ${p} * (100% - 26px))`; };
  const choose = (x, scroll) => {
    tea = x; $('#name').textContent = x.name; $(`#p-${x.id}`).checked = true; best(); stop(); queue();
    if (scroll) { scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); t = 0; glide(x.best, 1800); }
  };
  teas.forEach(x => {
    const l = document.createElement('label'); l.innerHTML = `<input type="radio" name="tea" id="p-${x.id}">${x.short}`; $('.pick').append(l);
    l.firstChild.onchange = () => choose(x);
    const li = document.createElement('li');
    li.innerHTML = `<button type="button" class="cup" aria-label="Steep ${x.name}" style="background:${css(colour(x, x.best, 1.1))}"></button><h3>${x.name}</h3><p class="where">${x.where}</p><p class="price">₹${x.price} for 50 g</p><button type="button" class="add" aria-label="Add 50 grams of ${x.name}">Add</button>`;
    li.querySelector('.cup').onclick = () => choose(x, true); li.querySelector('.add').onclick = e => { basket[x.id] = (basket[x.id] || 0) + 1; tally(); e.target.textContent = `Added (${basket[x.id]})`; }; $('#tins').append(li); x.li = li;
  });

  /* ---------- basket ---------- */
  const basket = {}, dlg = $('#basket');
  const tally = () => {
    const rows = teas.filter(x => basket[x.id]), n = rows.reduce((s, x) => s + basket[x.id], 0);
    $('#count').textContent = n ? `(${n})` : '(0)'; $('#items').innerHTML = '';
    rows.forEach(x => { const li = document.createElement('li'); li.innerHTML = `<span>${x.name}, ${basket[x.id] * 50} g</span><span>₹${basket[x.id] * x.price}</span><button type="button" aria-label="Remove ${x.name}">Remove</button>`; li.lastChild.onclick = () => { delete basket[x.id]; x.li.querySelector('.add').textContent = 'Add'; tally(); }; $('#items').append(li); });
    $('#total').textContent = n ? `Total ₹${rows.reduce((s, x) => s + basket[x.id] * x.price, 0)}` : 'Nothing here yet. Add a tea from the shelf.'; $('#small').hidden = !n;
  };
  $('#open').onclick = () => { tally(); dlg.showModal(); };
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  size(); choose(tea); addEventListener('resize', () => { size(); queue(); });
})();
