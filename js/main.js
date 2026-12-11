(function () {
  const header = document.getElementById('siteHeader');
  const hero = document.querySelector('.hero');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // header shadow on scroll
  const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 10);
  onScroll();
  const loader = document.getElementById('heroLoader');
  let heroStarted = false;

  // reveals the hero: loader fades out, then all hero animations start
  function startHero() {
    if (heroStarted) return;
    heroStarted = true;

    hero.classList.remove('hero--loading');   // un-pauses .reveal / shapes / mascot animations
    if (loader) {
      loader.classList.add('is-done');        // fade out
      setTimeout(() => loader.remove(), 600); // then delete from the DOM
    }

    // after the entrance finishes, shapes + mascot switch to their looping float
    setTimeout(() => {
      document.querySelectorAll('.shape,.hero__boy').forEach(el => {
        el.style.opacity = 1;
        el.classList.add('is-live');
      });
    }, 1600);
  }

  (function initLoader() {
    // no loader in the HTML, or the visitor prefers reduced motion -> show the hero straight away
    if (!loader || reduce) { startHero(); return; }

    const video = loader.querySelector('video');

    // Safety: always reveal hero after 6s max, no matter what
    const safetyTimer = setTimeout(startHero, 6000);

    function done() {
      clearTimeout(safetyTimer);
      startHero();
    }

    if (!video) { done(); return; }

    // Wait for video to finish playing completely
    video.addEventListener('ended', done, { once: true });
    video.addEventListener('error', done, { once: true });

    const p = video.play();
    if (p && p.catch) p.catch(done); // autoplay blocked -> skip loader immediately
  })();

  addEventListener('scroll', onScroll, { passive: true });

  // mouse parallax on shapes (desktop only)
  if (!reduce && matchMedia('(hover:hover) and (min-width:992px)').matches) {
    const layers = [...document.querySelectorAll('[data-depth]')].filter(l => !l.classList.contains('hero__bg'));
    hero.addEventListener('mousemove', e => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      layers.forEach(l => {
        const d = parseFloat(l.dataset.depth);
        l.style.translate = `${x * d * 28}px ${y * d * 28}px`;
      });
    });
    hero.addEventListener('mouseleave', () => layers.forEach(l => l.style.translate = '0 0'));
    layers.forEach(l => l.style.transition = 'translate .6s cubic-bezier(.22,1,.36,1)');
  }

  // form
  const SHEET_URL = 'https://script.google.com/macros/library/d/18XMdObV8D8gquCNqH3tK6ipzh4y7MzFnLOzr-jaTmsrbRzxZC59A50_X/2';

  const form = document.getElementById('enquire');
  const msg = document.getElementById('formMsg');
  const phone = document.getElementById('fPhone');
  phone.addEventListener('input', () => phone.value = phone.value.replace(/\D/g, ''));

  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll('.field').forEach(f => {
      const i = f.querySelector('input,select');
      const bad = !i.value.trim() || (i.name === 'phone' && !/^[6-9]\d{9}$/.test(i.value));
      f.classList.toggle('is-invalid', bad);
      if (bad) ok = false;
    });
    if (!ok) {
      msg.className = 'form-msg err';
      msg.textContent = 'Please fill all fields with a valid 10-digit mobile number.';
      return;
    }

    const name = form.querySelector('[name="name"]').value.trim();
    const phone_ = form.querySelector('[name="phone"]').value.trim();
    const course = form.querySelector('[name="course"]').value.trim();

    // disable button while submitting
    const btn = form.querySelector('[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Sending…';

    const body = new FormData();
    body.append('name', name);
    body.append('phone', phone_);
    body.append('course', course);
    body.append('type', 'Leads');
    body.append('page_url', location.href);

    fetch(SHEET_URL, { method: 'POST', body })
      .catch(() => {/* silent – still redirect */ })
      .finally(() => {
        form.reset();
        const params = new URLSearchParams({ name, phone: phone_, course });
        window.location.href = '/thank-you?' + params.toString();
      });
  });
})();


/* ================= ABOUT SECTION — reveal + count-up ================= */
(function () {

  document.documentElement.classList.add('js');

  const items = document.querySelectorAll('.rv');

  const countEls = document.querySelectorAll('[data-count]');

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function countUp(el) {

    const end = +el.dataset.count;

    if (reduce) { el.textContent = end; return; }

    const dur = 1400, t0 = performance.now();

    (function tick(t) {

      const p = Math.min((t - t0) / dur, 1);

      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));

      if (p < 1) requestAnimationFrame(tick);

    })(t0);

  }

  const io = new IntersectionObserver((entries) => {

    entries.forEach((e) => {

      if (!e.isIntersecting) return;

      e.target.classList.add('is-in');

      e.target.querySelectorAll?.('[data-count]').forEach(countUp);

      io.unobserve(e.target);

    });

  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });

  items.forEach((el) => io.observe(el));

  countEls.forEach((el) => (el.textContent = '0')); // start counters from 0

})();


/* ================= FAQ — accordion ================= */
(function () {
  const items = document.querySelectorAll('.faq__item');
  items.forEach((item) => {
    const btn = item.querySelector('.faq__q');
    btn.addEventListener('click', () => {
      const open = item.classList.contains('is-open');
      // one open at a time
      items.forEach((i) => {
        i.classList.remove('is-open');
        i.querySelector('.faq__q').setAttribute('aria-expanded', 'false');
      });
      if (!open) {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
})();


/* ================= WHY ZICA — pointer-glow on cards ================= */
/* Needs the .rv scroll-reveal observer above (observes every .rv on the page).
   If used without the About section, ensure that IIFE is present too. */
(function () {

  if (!matchMedia('(hover:hover)').matches) return;

  document.querySelectorAll('.why__card').forEach((card) => {

    card.addEventListener('pointermove', (e) => {

      const r = card.getBoundingClientRect();

      card.style.setProperty('--mx', e.clientX - r.left + 'px');

      card.style.setProperty('--my', e.clientY - r.top + 'px');

    });

  });

})();
