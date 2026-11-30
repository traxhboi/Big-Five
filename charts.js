/* PSYCHE·LAB — radar chart (canvas) with hover, overlay series, light/dark themes and PNG export. */
(function (root) {
  'use strict';
  const PSY = (root.PSY = root.PSY || {});

  const ORDER = PSY.TRAIT_ORDER;
  const TWO_PI = Math.PI * 2;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const easeOutCubic = (k) => 1 - Math.pow(1 - k, 3);
  const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const THEMES = {
    dark: { grid: 'rgba(140,170,255,0.16)', gridStrong: 'rgba(140,200,255,0.36)', axis: 'rgba(140,170,255,0.22)', sub: '#8a97b8', glow: true },
    light: { grid: 'rgba(0,0,0,0.12)', gridStrong: 'rgba(0,0,0,0.30)', axis: 'rgba(0,0,0,0.18)', sub: '#4b5563', glow: false }
  };

  function hexA(hex, a) {
    const m = hex.replace('#', '');
    const r = parseInt(m.slice(0, 2), 16), g = parseInt(m.slice(2, 4), 16), b = parseInt(m.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }

  function pointAt(g, i, r) {
    const a = -Math.PI / 2 + (i * TWO_PI) / ORDER.length;
    return { x: g.cx + Math.cos(a) * r, y: g.cy + Math.sin(a) * r };
  }

  /* Core renderer in logical coordinates. Returns the geometry used. */
  function render(ctx, W, H, series, opts) {
    opts = opts || {};
    const k = opts.scale || 1;
    const th = THEMES[opts.theme || 'dark'];
    const p = opts.progress == null ? 1 : opts.progress;
    const n = ORDER.length;
    if (!opts.noClear) ctx.clearRect(0, 0, W, H);

    /* size the chart so labels never clip */
    const nameFont = Math.max(9, Math.min(12.5, W / 44 / k)) * k;
    ctx.font = '500 ' + nameFont + 'px "Space Grotesk", system-ui, sans-serif';
    const halfName = Math.max.apply(null, ORDER.map((t) => ctx.measureText(PSY.TRAITS[t].name).width)) / 2;
    const gap = 30 * k, margin = 14 * k, labelH = 18 * k;
    const rH = (W / 2 - halfName - margin) / 0.951 - gap;
    const rV = (H - 2 * margin - 2 * labelH) / 1.809 - gap;
    const R = Math.max(40, Math.min(rH, rV));
    const total = 1.809 * (R + gap) + 2 * labelH;
    const g = { cx: W / 2, cy: (H - total) / 2 + (R + gap + labelH), R: R };

    /* rings */
    for (let ring = 1; ring <= 5; ring++) {
      const r = (g.R * ring) / 5;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const pt = pointAt(g, i, r);
        if (i) ctx.lineTo(pt.x, pt.y); else ctx.moveTo(pt.x, pt.y);
      }
      ctx.closePath();
      ctx.strokeStyle = ring === 5 ? th.gridStrong : th.grid;
      ctx.lineWidth = (ring === 5 ? 1.2 : 1) * k;
      ctx.stroke();
    }
    /* axes */
    for (let i = 0; i < n; i++) {
      const pt = pointAt(g, i, g.R);
      ctx.beginPath();
      ctx.moveTo(g.cx, g.cy);
      ctx.lineTo(pt.x, pt.y);
      ctx.strokeStyle = th.axis;
      ctx.lineWidth = k;
      ctx.stroke();
    }
    /* ring values */
    ctx.fillStyle = th.sub;
    ctx.font = '400 ' + 8.5 * k + 'px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let ring = 1; ring <= 4; ring++) ctx.fillText(String(ring * 20), g.cx + 4 * k, g.cy - (g.R * ring) / 5 - 1 * k);

    /* trait labels */
    ORDER.forEach((t, i) => {
      const pt = pointAt(g, i, g.R + gap);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PSY.TRAITS[t].color;
      ctx.font = '700 ' + 14 * k + 'px "JetBrains Mono", monospace';
      ctx.fillText(t, pt.x, pt.y - 7 * k);
      ctx.fillStyle = th.sub;
      ctx.font = '500 ' + nameFont + 'px "Space Grotesk", system-ui, sans-serif';
      ctx.fillText(PSY.TRAITS[t].name, pt.x, pt.y + 8 * k);
    });

    /* series */
    (series || []).forEach((s, si) => {
      const pts = ORDER.map((t, i) => pointAt(g, i, g.R * clamp((s.values[t] || 0) / 100, 0, 1) * p));
      ctx.beginPath();
      pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
      ctx.closePath();
      const grad = ctx.createRadialGradient(g.cx, g.cy, 0, g.cx, g.cy, g.R);
      grad.addColorStop(0, hexA(s.color, s.dashed ? 0.02 : 0.06));
      grad.addColorStop(1, hexA(s.color, s.dashed ? 0.1 : 0.34));
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.save();
      if (th.glow) {
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 14 * k;
      }
      ctx.strokeStyle = s.color;
      ctx.lineWidth = (s.dashed ? 1.6 : 2.4) * k;
      ctx.lineJoin = 'round';
      if (s.dashed) ctx.setLineDash([6 * k, 5 * k]);
      ctx.stroke();
      ctx.restore();

      if (si === 0) {
        pts.forEach((pt, i) => {
          const hot = opts.hover === i;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, (hot ? 7 : 4) * k, 0, TWO_PI);
          ctx.fillStyle = PSY.TRAITS[ORDER[i]].color;
          ctx.fill();
          if (hot) {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 11 * k, 0, TWO_PI);
            ctx.strokeStyle = hexA(PSY.TRAITS[ORDER[i]].color, 0.5);
            ctx.lineWidth = 1.5 * k;
            ctx.stroke();
          }
        });
      }
    });
    return g;
  }

  /* Mounts an interactive radar on a canvas element. */
  function mount(canvas, options) {
    const opts = options || {};
    const st = { series: [], progress: 1, raf: 0, hover: -1, theme: 'dark', dpr: 1, W: 320, H: 320, geo: null };

    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = canvas.clientWidth || 320;
      const H = canvas.clientHeight || W;
      const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      st.dpr = dpr;
      st.W = W;
      st.H = H;
    }
    function paint() {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
      st.geo = render(ctx, st.W, st.H, st.series, { progress: st.progress, theme: st.theme, hover: st.hover });
    }
    function animate(ms) {
      cancelAnimationFrame(st.raf);
      if (reduce) {
        st.progress = 1;
        paint();
        return;
      }
      const t0 = performance.now();
      st.progress = 0;
      (function tick(now) {
        const kk = Math.min(1, (now - t0) / ms);
        st.progress = easeOutCubic(kk);
        paint();
        if (kk < 1) st.raf = requestAnimationFrame(tick);
      })(t0);
    }

    canvas.addEventListener('pointermove', (e) => {
      if (!st.series.length || !st.geo) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      let best = -1, bd = 28 * 28;
      ORDER.forEach((t, i) => {
        const pt = pointAt(st.geo, i, st.geo.R * clamp((st.series[0].values[t] || 0) / 100, 0, 1));
        const d = Math.pow(pt.x - x, 2) + Math.pow(pt.y - y, 2);
        if (d < bd) { bd = d; best = i; }
      });
      if (best !== st.hover) {
        st.hover = best;
        paint();
      }
      if (opts.onHover) {
        opts.onHover(best < 0 ? null : { trait: ORDER[best], value: st.series[0].values[ORDER[best]], x: e.clientX, y: e.clientY });
      }
    });
    canvas.addEventListener('pointerleave', () => {
      st.hover = -1;
      paint();
      if (opts.onHover) opts.onHover(null);
    });

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => {
        size();
        paint();
      }).observe(canvas);
    }
    window.addEventListener('resize', () => {
      size();
      paint();
    });

    return {
      setSeries(series, animateIn) {
        st.series = series;
        size();
        if (animateIn) animate(1200);
        else {
          cancelAnimationFrame(st.raf);
          st.progress = 1;
          paint();
        }
      },
      setTheme(theme) {
        st.theme = THEMES[theme] ? theme : 'dark';
        size();
        paint();
      }
    };
  }

  /* Renders a shareable 1200×1600 PNG: radar + score table. */
  async function exportPNG(series, meta) {
    meta = meta || {};
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch (e) { /* ignore */ }
    }
    const W = 1200, H = 1600;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#080d1b');
    bg.addColorStop(1, '#04060c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(120,200,255,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#e8eefc';
    ctx.font = '800 46px Orbitron, "Space Grotesk", sans-serif';
    ctx.fillText(meta.title || 'PERSONALITY PROFILE', 70, 120);
    ctx.fillStyle = '#22e6ff';
    ctx.font = '500 26px "JetBrains Mono", monospace';
    ctx.fillText(meta.subtitle || '', 70, 166);

    ctx.save();
    ctx.translate(0, 190);
    render(ctx, W, 1000, series, { scale: 2.2, progress: 1, theme: 'dark', noClear: true });
    ctx.restore();

    (meta.rows || []).forEach((r, i) => {
      const y = 1262 + i * 56;
      ctx.fillStyle = r.color;
      ctx.font = '700 30px "JetBrains Mono", monospace';
      ctx.fillText(r.letter, 70, y);
      ctx.fillStyle = '#e8eefc';
      ctx.font = '500 28px "Space Grotesk", sans-serif';
      ctx.fillText(r.name, 120, y);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(420, y - 22, 420, 14);
      ctx.fillStyle = r.color;
      ctx.fillRect(420, y - 22, (420 * r.score) / 100, 14);
      ctx.fillStyle = '#e8eefc';
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.fillText(String(Math.round(r.score)), 864, y);
      ctx.fillStyle = '#8a97b8';
      ctx.font = '400 22px "JetBrains Mono", monospace';
      ctx.fillText(r.band + ' · p' + r.pct, 930, y);
    });

    ctx.fillStyle = '#8a97b8';
    ctx.font = '400 20px "Space Grotesk", sans-serif';
    ctx.fillText(meta.footer || '', 70, H - 60);

    return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png'));
  }

  PSY.Radar = { mount, exportPNG, render };
})(typeof window !== 'undefined' ? window : globalThis);
