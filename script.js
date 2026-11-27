// Year
document.getElementById('yr').textContent = new Date().getFullYear();

// Nav scroll state
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 40);
onScroll(); window.addEventListener('scroll', onScroll, {passive:true});

// Mobile menu
const burger = document.getElementById('burger');
const navLinks = document.getElementById('navLinks');
const toggleMenu = () => { burger.classList.toggle('open'); navLinks.classList.toggle('open'); };
burger.addEventListener('click', toggleMenu);
burger.addEventListener('keypress', e => { if(e.key==='Enter'||e.key===' ') toggleMenu(); });
navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  burger.classList.remove('open'); navLinks.classList.remove('open');
}));

// Scroll reveal
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => { if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
}, {threshold:.14});
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// Booking form -> mailto
const form = document.getElementById('bookForm');
const note = document.getElementById('formNote');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  if(!f.name.value.trim() || !f.email.value.trim()){
    note.textContent = 'Please add your name and email so I can reply.';
    note.classList.remove('ok'); return;
  }
  const subject = encodeURIComponent(`Booking Request — ${f.service.value} — ${f.name.value}`);
  const body = encodeURIComponent(
    `Name: ${f.name.value}\nEmail: ${f.email.value}\nService: ${f.service.value}\nEvent Date: ${f.date.value || 'TBD'}\n\nDetails:\n${f.details.value || '(none provided)'}`
  );
  window.location.href = `mailto:booking@mkcreatives.com?subject=${subject}&body=${body}`;
  note.textContent = 'Opening your email app… if nothing happens, email booking@mkcreatives.com directly.';
  note.classList.add('ok');
});

// ---------- Turntable crossfader (What I Do) ----------
// The section is tall with a sticky inner panel. While it's pinned, scrolling
// down moves the crossfader left -> right (and back when scrolling up). Once the
// fader reaches the end, normal scrolling continues to the next section.
(() => {
  const section = document.getElementById('services');
  if (!section) return;
  const fit = document.getElementById('svcFit');
  const pin = section.querySelector('.svc-pin');
  const deckA = document.getElementById('deckA'), deckB = document.getElementById('deckB');
  const vinylA = document.getElementById('vinylA'), vinylB = document.getElementById('vinylB');
  const armA = deckA.querySelector('.tonearm'), armB = deckB.querySelector('.tonearm');
  const vuA = [...document.querySelectorAll('#vuA i')], vuB = [...document.querySelectorAll('#vuB i')];
  const fader = document.getElementById('xfader'), cap = document.getElementById('xfCap');
  const narrow = window.matchMedia('(max-width:860px)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  const HOLD = 0.12;   // short pause at each end before/after the fade
  let x = 0, lvlA = 1, lvlB = 0;
  const clamp = v => Math.min(1, Math.max(0, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const travel = () => Math.max(1, section.offsetHeight - window.innerHeight);
  const sectionTop = () => section.getBoundingClientRect().top + window.scrollY;

  // Scale the pinned content down if it's taller than the screen
  function fitToScreen() {
    fit.style.transform = 'none';
    const avail = pin.clientHeight - 16;
    const h = fit.scrollHeight;
    const k = Math.min(1, avail / h);
    fit.style.transform = k < 1 ? `scale(${k})` : 'none';
  }

  function render() {
    const p = clamp(-section.getBoundingClientRect().top / travel());
    x = clamp((p - HOLD) / (1 - 2 * HOLD));
    if (narrow.matches) {           // stacked decks: full crossfade
      lvlA = 1 - smooth(.35, .65, x); lvlB = smooth(.35, .65, x);
    } else {                        // equal-power curve, like a real mixer
      lvlA = Math.cos(x * Math.PI / 2); lvlB = Math.sin(x * Math.PI / 2);
    }
    deckA.style.setProperty('--lvl', lvlA.toFixed(3));
    deckB.style.setProperty('--lvl', lvlB.toFixed(3));
    deckA.classList.toggle('is-hidden', narrow.matches && lvlA < .5);
    deckB.classList.toggle('is-hidden', narrow.matches && lvlB < .5);
    section.style.setProperty('--x', x.toFixed(3));
    armA.style.setProperty('--arm', (-8 + 30 * lvlA) + 'deg');
    armB.style.setProperty('--arm', (-8 + 30 * lvlB) + 'deg');
    cap.style.left = (x * 100) + '%';
    fader.setAttribute('aria-valuenow', Math.round(x * 100));
  }

  // Move the fader by moving the page to the matching scroll position
  const setX = (v, smoothScroll) => {
    const p = HOLD + clamp(v) * (1 - 2 * HOLD);
    window.scrollTo({ top: sectionTop() + p * travel(), behavior: smoothScroll ? 'smooth' : 'instant' });
  };

  window.addEventListener('scroll', render, { passive: true });
  window.addEventListener('resize', () => { fitToScreen(); render(); });
  narrow.addEventListener('change', () => { fitToScreen(); render(); });
  document.fonts && document.fonts.ready.then(fitToScreen);
  fitToScreen(); render();

  // Drag / click the crossfader
  let dragging = false;
  const fromPointer = e => {
    const r = fader.getBoundingClientRect();
    setX((e.clientX - r.left) / r.width, false);
  };
  fader.addEventListener('pointerdown', e => { dragging = true; fader.setPointerCapture(e.pointerId); fromPointer(e); });
  fader.addEventListener('pointermove', e => { if (dragging) fromPointer(e); });
  fader.addEventListener('pointerup', () => dragging = false);
  fader.addEventListener('pointercancel', () => dragging = false);
  fader.addEventListener('click', e => e.stopPropagation());

  // Keyboard
  fader.addEventListener('keydown', e => {
    const step = { ArrowLeft: -.1, ArrowDown: -.1, ArrowRight: .1, ArrowUp: .1 }[e.key];
    if (step !== undefined) { e.preventDefault(); setX(x + step, true); }
    else if (e.key === 'Home') { e.preventDefault(); setX(0, true); }
    else if (e.key === 'End')  { e.preventDefault(); setX(1, true); }
  });

  // Click a deck to bring it in
  [deckA, deckB].forEach(d => d.addEventListener('click', () => setX(+d.dataset.side, true)));

  // Spin the records at a speed set by each channel's level (33⅓ rpm ≈ 200°/s)
  let angA = 0, angB = 0, last = 0, visible = false, raf = 0;
  const vuLight = (bars, lvl, t, seed) => {
    const n = Math.round(bars.length * lvl * (.75 + .25 * Math.abs(Math.sin(t / 140 + seed))));
    bars.forEach((b, i) => b.classList.toggle('on', i < n));
  };
  function tick(t) {
    const dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
    angA = (angA + 200 * lvlA * dt) % 360; angB = (angB + 200 * lvlB * dt) % 360;
    vinylA.style.transform = `rotate(${angA}deg)`; vinylB.style.transform = `rotate(${angB}deg)`;
    vuLight(vuA, lvlA, t, 0); vuLight(vuB, lvlB, t, 1.7);
    raf = visible ? requestAnimationFrame(tick) : 0;
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting && !reduce.matches;
    if (visible && !raf) { last = 0; raf = requestAnimationFrame(tick); }
  }).observe(section);
})();
