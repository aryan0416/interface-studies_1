(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

  /* Menu on small screens */
  const burger = $('.burger'), menu = $('#menu');
  const toggle = open => { menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); burger.textContent = open ? 'Close' : 'Menu'; };
  burger.onclick = () => toggle(!menu.classList.contains('open'));
  menu.addEventListener('click', e => { if (e.target.closest('a')) toggle(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { toggle(false); burger.focus(); } });

  /* Dashboard. The total is always the sum of the bars. */
  const sets = {
    week: { x: ['M', 'T', 'W', 'T', 'F', 'S', 'S'], y: [820, 940, 760, 1280, 1490, 610, 540], chan: 'Newsletter', share: 41 },
    month: { x: ['W1', 'W2', 'W3', 'W4'], y: [5210, 6440, 5980, 7320], chan: 'LinkedIn', share: 36 },
    year: { x: ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'], y: [11800, 12600, 14900, 14100, 16300, 17800, 17200, 19500, 21400, 20800, 23600, 24950], chan: 'Search', share: 47 }
  };
  const bars = $('#bars');
  const show = key => {
    const d = sets[key], max = Math.max(...d.y), sum = d.y.reduce((a, b) => a + b, 0);
    $('#sum').textContent = '$' + sum.toLocaleString('en-US'); $('#chan').textContent = d.chan; $('#share').textContent = `${d.share}% of revenue this ${key}`;
    bars.innerHTML = d.x.map((l, i) => `<div class="${d.y[i] === max ? 'top' : ''}">${l}<i style="height:0"></i></div>`).join('');
    bars.setAttribute('aria-label', `Bar chart, highest bar $${max.toLocaleString('en-US')}`);
    bars.offsetHeight; [...bars.children].forEach((b, i) => b.lastChild.style.height = d.y[i] / max * 78 + '%');
    $$('.tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === key));
  };
  $$('.tabs button').forEach(b => b.onclick = () => show(b.dataset.p)); show('week');
  $$('#queue button').forEach(b => b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'));

  /* Marquee: two identical halves, so the loop has no seam */
  const names = ['ACME', 'GLOBEX', 'INITECH', 'UMBRA', 'HOOLI', 'SOYLENT', 'VANDELAY'];
  const half = [...names, ...names].map(n => `<span>${n}</span>`).join(''); $('.track').innerHTML = half + half;
  $('#pause').onclick = e => { const off = $('.marquee').classList.toggle('off'); e.target.textContent = off ? 'Play' : 'Pause'; e.target.setAttribute('aria-pressed', off); };

  $$('.stars').forEach(s => s.innerHTML = '<svg><use href="#star"/></svg>'.repeat(5));

  const email = $('#email'), msg = $('#msg');
  $('#trial').addEventListener('submit', e => {
    e.preventDefault(); const ok = email.value.trim() && email.checkValidity(); email.setAttribute('aria-invalid', !ok);
    msg.textContent = ok ? 'The form works. This is a design study, so nothing was sent or saved.' : 'Enter an email address like you@company.com.';
    if (!ok) email.focus();
  });
})();
