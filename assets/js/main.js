/* Semáforos Yaracuy — interacciones */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const body = document.body;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Semáforo del hero ---------- */
  const PHASES = { red: 9, green: 9, amber: 3 };          // segundos por fase
  const NEXT = { red: 'green', green: 'amber', amber: 'red' };
  const STATUS = { red: 'Alto', amber: 'Precaución', green: 'Avance' };

  const lamps = $$('.lamp');
  const digits = $('.counter__digits');
  const statusText = $('.status-text');
  const word = $('.swap__word');
  const modeBtn = $('.device__mode');
  const miniCounter = $('.mini-counter span');

  let phase = 'red', remaining = PHASES.red, auto = true, timer;

  function setPhase(p, manual = false) {
    if (p !== phase && word) {
      word.classList.remove('is-in');
      word.classList.add('is-out');
      setTimeout(() => {
        word.textContent = word.dataset[p];
        word.classList.remove('is-out');
        word.classList.add('is-in');
      }, reduced ? 0 : 260);
    }
    phase = p;
    remaining = PHASES[p];
    body.dataset.phase = p;
    lamps.forEach(l => l.classList.toggle('is-on', l.dataset.set === p));
    statusText.textContent = STATUS[p];
    render();
    if (manual) setAuto(false);
  }
  function render() { digits.textContent = String(remaining).padStart(2, '0'); }
  function tick() {
    if (!auto) return;
    remaining -= 1;
    if (remaining <= 0) setPhase(NEXT[phase]); else render();
  }
  function setAuto(on) {
    auto = on;
    modeBtn.setAttribute('aria-pressed', on);
    modeBtn.textContent = on ? 'Ciclo automático' : 'Reanudar ciclo';
  }
  lamps.forEach(l => l.addEventListener('click', () => setPhase(l.dataset.set, true)));
  modeBtn.addEventListener('click', () => { setAuto(!auto); if (auto) remaining = PHASES[phase], render(); });
  setPhase('red');
  timer = setInterval(tick, 1000);

  // contador de la tarjeta de producto
  if (miniCounter) {
    let n = 27;
    setInterval(() => {
      n = n <= 0 ? 27 : n - 1;
      miniCounter.textContent = String(n).padStart(2, '0');
      miniCounter.style.color = n > 6 ? 'var(--green)' : n > 3 ? 'var(--amber)' : 'var(--red)';
    }, 1000);
  }

  /* ---------- Nav ---------- */
  const nav = $('.nav');
  const toggle = $('.nav__toggle');
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', open);
  });
  $$('.nav__links a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', false);
  }));

  /* ---------- Scroll: nav, rail, sección activa, carretera ---------- */
  const rail = $('.rail'), railFill = $('.rail__fill'), railLabel = $('.rail__label');
  const sections = $$('[data-label]');
  const navLinks = $$('.nav__links a');
  const road = $('.road');
  const steps = $$('.road__steps li');

  function onScroll() {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle('is-scrolled', y > 30);
    rail.classList.toggle('is-visible', y > innerHeight * .6);
    railFill.style.height = `${Math.min(100, (y / h) * 100)}%`;

    let current = 'Inicio';
    sections.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .4) current = s.dataset.label; });
    railLabel.textContent = current;
    navLinks.forEach(a => a.classList.toggle('is-active', a.hash === '#' + (sections.find(s => s.dataset.label === current)?.id || '')));

    if (road) {
      const r = road.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (innerHeight * .85 - r.top) / (innerHeight * .7)));
      road.style.setProperty('--p', p.toFixed(3));
      steps.forEach((li, i) => li.classList.toggle('is-lit', p >= (i + .5) / steps.length - .05));
    }
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Reveal ---------- */
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = `${(i % 3) * 70}ms`; io.observe(el); });

  /* ---------- Conteo de cifras ---------- */
  $$('[data-count]').forEach(el => {
    const end = +el.dataset.count;
    if (reduced) { el.textContent = end; return; }
    const t0 = performance.now(), d = 1600;
    const step = t => {
      const k = Math.min(1, (t - t0) / d);
      el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    setTimeout(() => requestAnimationFrame(step), 400);
  });

  /* ---------- Filtros ---------- */
  function filters(btnAttr, items) {
    const btns = $$(`[${btnAttr}]`);
    btns.forEach(b => b.addEventListener('click', () => {
      const f = b.getAttribute(btnAttr);
      btns.forEach(x => { x.classList.toggle('is-active', x === b); x.setAttribute('aria-selected', x === b); });
      items.forEach(it => {
        const show = f === 'all' || it.dataset.cat === f;
        it.classList.toggle('is-hidden', !show);
        if (show) it.classList.add('is-in');
      });
    }));
  }
  filters('data-filter', $$('.card'));
  filters('data-gfilter', $$('.shot'));

  /* ---------- Lightbox ---------- */
  const lb = $('.lightbox'), lbImg = $('img', lb), lbCap = $('figcaption', lb);
  let idx = 0;
  const visible = () => $$('.shot:not(.is-hidden)');
  function openLb(i) {
    const list = visible(); idx = (i + list.length) % list.length;
    const a = list[idx];
    lbImg.src = a.href; lbImg.alt = a.textContent.trim(); lbCap.textContent = a.textContent.trim();
    lbImg.style.animation = 'none'; lbImg.offsetHeight; lbImg.style.animation = '';
    lb.hidden = false; body.style.overflow = 'hidden';
  }
  function closeLb() { lb.hidden = true; body.style.overflow = ''; }
  $$('.shot').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openLb(visible().indexOf(a)); }));
  $('.lightbox__close').addEventListener('click', closeLb);
  $('.lightbox__prev').addEventListener('click', () => openLb(idx - 1));
  $('.lightbox__next').addEventListener('click', () => openLb(idx + 1));
  lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
  addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') openLb(idx - 1);
    if (e.key === 'ArrowRight') openLb(idx + 1);
  });

  /* ---------- Formulario → WhatsApp / correo ---------- */
  const form = $('#quote'), err = $('.form__error', form);
  const WA = '584145497902';
  const MAIL = 'semaforosyaracuy@hotmail.com';

  function level() { // el semáforo del formulario avanza según se completa
    const n = ['nombre', 'tel'].filter(k => form[k].value.trim()).length;
    const needs = $$('input[name="need"]:checked', form).length;
    form.dataset.level = n === 2 && (needs || form.msg.value.trim()) ? 3 : n >= 1 ? 2 : 1;
  }
  form.addEventListener('input', level); level();

  function compose() {
    const needs = $$('input[name="need"]:checked', form).map(i => i.value);
    return [
      'Hola, Semáforos Yaracuy. Quisiera solicitar una cotización.',
      '',
      `Nombre: ${form.nombre.value.trim()}`,
      form.org.value.trim() && `Organización: ${form.org.value.trim()}`,
      `Teléfono: ${form.tel.value.trim()}`,
      needs.length && `Necesito: ${needs.join(', ')}`,
      form.msg.value.trim() && `Detalles: ${form.msg.value.trim()}`,
    ].filter(Boolean).join('\n');
  }
  function valid() {
    const ok = form.nombre.value.trim() && form.tel.value.trim();
    err.hidden = !!ok;
    return ok;
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!valid()) return;
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(compose())}`, '_blank', 'noopener');
  });
  $('#mailAlt').addEventListener('click', e => {
    e.preventDefault();
    if (!valid()) return;
    location.href = `mailto:${MAIL}?subject=${encodeURIComponent('Solicitud de cotización')}&body=${encodeURIComponent(compose())}`;
  });

  $('#year').textContent = new Date().getFullYear();
})();
