/* A local, optional December layer. The evergreen site remains the default. */
(() => {
  'use strict';
  const start = Date.parse('2026-12-01T00:00:00+05:30');
  const end = Date.parse('2027-01-01T00:00:00+05:30');
  const root = document.documentElement;
  const decorations = Array.from(document.querySelectorAll('[data-december]'));
  if (!decorations.length || Date.now() < start || Date.now() >= end) return;

  const motion = document.querySelector('.december-motion');
  const label = motion.querySelector('[data-december-label]');
  const icon = motion.querySelector('.december-motion__icon');
  const canvas = document.querySelector('.december-snow');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let context;
  try { context = canvas.getContext('2d', { alpha: true }); } catch (_) { /* The CSS artwork still works. */ }
  let userPaused = false;
  try { userPaused = sessionStorage.getItem('zubrex-december-motion') === 'paused'; } catch (_) { /* Preference storage is optional. */ }
  let active = true;
  let frame = 0;
  let expiryTimer;
  let previousTime = 0;
  let width = 0;
  let height = 0;
  let flakes = [];

  function resize() {
    if (!context || !active) return;
    width = document.documentElement.clientWidth;
    height = window.innerHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    const count = width < 600 ? 24 : 52;
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 3 + Math.random() * 3,
      speed: 13 + Math.random() * 20,
      drift: (Math.random() - .5) * 8,
      phase: Math.random() * Math.PI * 2,
      rotation: Math.random() * Math.PI / 3,
      spin: (Math.random() - .5) * .16,
      tint: Math.random(),
      opacity: .22 + Math.random() * .28
    }));
    previousTime = 0;
  }

  function paint(time) {
    frame = 0;
    if (!active || userPaused || reduced.matches || document.hidden || !context) return;
    if (!previousTime || time - previousTime >= 1000 / 30) {
      const delta = previousTime ? Math.min((time - previousTime) / 1000, .06) : 0;
      previousTime = time;
      context.clearRect(0, 0, width, height);
      flakes.forEach(flake => {
        flake.y += flake.speed * delta;
        flake.x += (flake.drift + Math.sin(time / 3500 + flake.phase) * 7) * delta;
        flake.rotation += flake.spin * delta;
        if (flake.y > height + 8) { flake.y = -8; flake.x = Math.random() * width; }
        if (flake.x < -8) flake.x = width + 8;
        if (flake.x > width + 8) flake.x = -8;
        const colour = flake.tint < .78 ? '112,151,143' : '188,151,94';
        context.strokeStyle = `rgba(${colour},${flake.opacity})`;
        context.lineWidth = .55 + flake.radius * .075;
        context.lineCap = 'round';
        context.beginPath();
        for (let arm = 0; arm < 6; arm++) {
          const angle = flake.rotation + arm * Math.PI / 3;
          const jointX = flake.x + Math.cos(angle) * flake.radius * .56;
          const jointY = flake.y + Math.sin(angle) * flake.radius * .56;
          context.moveTo(flake.x, flake.y);
          context.lineTo(flake.x + Math.cos(angle) * flake.radius, flake.y + Math.sin(angle) * flake.radius);
          for (const side of [-1, 1]) {
            const branch = angle + side * Math.PI / 3;
            context.moveTo(jointX, jointY);
            context.lineTo(jointX + Math.cos(branch) * flake.radius * .34, jointY + Math.sin(branch) * flake.radius * .34);
          }
        }
        context.stroke();
      });
    }
    frame = window.requestAnimationFrame(paint);
  }

  function syncMotion() {
    if (Date.now() >= end || Date.now() < start) { expire(); return; }
    const playing = active && !userPaused && !reduced.matches && !document.hidden;
    root.dataset.decemberPlaying = String(playing);
    motion.hidden = !active || reduced.matches;
    label.textContent = userPaused ? 'Play seasonal motion' : 'Pause seasonal motion';
    motion.setAttribute('aria-label', label.textContent);
    icon.textContent = userPaused ? '▷' : 'Ⅱ';
    window.cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    if (playing && context) frame = window.requestAnimationFrame(paint);
    if (reduced.matches && context) context.clearRect(0, 0, width, height);
  }

  function toggleMotion() {
    userPaused = !userPaused;
    try { sessionStorage.setItem('zubrex-december-motion', userPaused ? 'paused' : 'playing'); } catch (_) { /* The button still works without storage. */ }
    syncMotion();
  }

  function scheduleExpiry() {
    window.clearTimeout(expiryTimer);
    if (Date.now() >= end) { expire(); return; }
    expiryTimer = window.setTimeout(scheduleExpiry, Math.min(end - Date.now() + 20, 2147480000));
  }

  function expire() {
    if (!active) return;
    active = false;
    window.cancelAnimationFrame(frame);
    window.clearTimeout(expiryTimer);
    root.classList.remove('december-season');
    root.removeAttribute('data-december-playing');
    decorations.forEach(element => { element.hidden = true; });
    if (context) context.clearRect(0, 0, width, height);
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', syncMotion);
    reduced.removeEventListener('change', syncMotion);
    motion.removeEventListener('click', toggleMotion);
  }

  root.classList.add('december-season');
  decorations.forEach(element => { element.hidden = false; });
  resize();
  motion.addEventListener('click', toggleMotion);
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', syncMotion);
  reduced.addEventListener('change', syncMotion);
  syncMotion();
  scheduleExpiry();
})();
