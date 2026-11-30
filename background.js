/* PSYCHE·LAB — animated neural-network backdrop (canvas). */
(function () {
  'use strict';
  const PSY = (window.PSY = window.PSY || {});
  const canvas = document.getElementById('bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LINK = 140;
  const MOUSE_R = 180;
  let w = 0, h = 0, dpr = 1, nodes = [], raf = 0;
  let speed = 1, targetSpeed = 1;
  const mouse = { x: -9999, y: -9999 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.max(28, Math.min(100, Math.floor((w * h) / 18000)));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      r: Math.random() * 1.4 + 0.5,
      c: Math.random() < 0.6 ? '34,230,255' : '139,92,246'
    }));
    if (reduce) draw(false);
  }

  function draw(advance) {
    ctx.clearRect(0, 0, w, h);
    speed += (targetSpeed - speed) * 0.04;

    if (advance) {
      for (const n of nodes) {
        n.x += n.vx * speed;
        n.y += n.vy * speed;
        if (n.x < -20) n.x = w + 20;
        else if (n.x > w + 20) n.x = -20;
        if (n.y < -20) n.y = h + 20;
        else if (n.y > h + 20) n.y = -20;
      }
    }

    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < LINK * LINK) {
          const alpha = (1 - Math.sqrt(d2) / LINK) * 0.22;
          ctx.strokeStyle = 'rgba(120,190,255,' + alpha.toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      const mx = a.x - mouse.x, my = a.y - mouse.y;
      const md = Math.sqrt(mx * mx + my * my);
      if (md < MOUSE_R) {
        ctx.strokeStyle = 'rgba(34,230,255,' + ((1 - md / MOUSE_R) * 0.45).toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.stroke();
      }
    }

    for (const n of nodes) {
      ctx.fillStyle = 'rgba(' + n.c + ',0.85)';
      ctx.shadowColor = 'rgba(' + n.c + ',0.9)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  function loop() {
    draw(true);
    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (reduce || raf) return;
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  window.addEventListener('pointerleave', () => {
    mouse.x = mouse.y = -9999;
  });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

  resize();
  start();

  /* Speeds the field up while the analysis animation runs. */
  PSY.Background = {
    boost(on) {
      targetSpeed = on ? 6 : 1;
    }
  };
})();
