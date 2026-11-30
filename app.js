/* PSYCHE·LAB — UI controller: screens, test flow, results rendering, exports. */
(function () {
  'use strict';
  const PSY = window.PSY;
  const E = PSY.Engine;
  const S = PSY.Store;

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const TOTAL = PSY.ITEMS.length;
  const ITEM = {};
  PSY.ITEMS.forEach((i) => (ITEM[i.id] = i));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SEC_PER_ITEM = 8;

  const state = { seed: 0, order: [], index: 0, responses: {}, shownAt: 0, lock: false, viewingId: null, radar: null, compare: false, series: [] };

  /* ---------- helpers ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const num = (n, d) => (Number.isFinite(Number(n)) ? Number(n) : d || 0);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = (iso) => {
    const d = new Date(iso);
    if (isNaN(d)) return '—';
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) + ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  };
  const stamp = (iso) => {
    const d = new Date(iso);
    return isNaN(d) ? 'report' : d.toISOString().slice(0, 10);
  };
  const randomSeed = () => {
    try {
      return window.crypto.getRandomValues(new Uint32Array(1))[0];
    } catch (e) {
      return Math.floor(Math.random() * 4294967295);
    }
  };

  let toastTimer = 0;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  function showScreen(name) {
    $$('.screen').forEach((el) => el.classList.toggle('active', el.dataset.screen === name));
    document.body.dataset.screen = name;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    const h = $('.screen[data-screen="' + name + '"] [data-focus]');
    if (h) {
      h.setAttribute('tabindex', '-1');
      h.focus({ preventScroll: true });
    }
  }

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  /* ---------- intro ---------- */
  function validSession(s) {
    return !!(
      s && Array.isArray(s.order) && s.order.length === TOTAL && s.order.every((id) => ITEM[id]) &&
      new Set(s.order).size === TOTAL && s.responses && typeof s.responses === 'object' &&
      Number.isInteger(s.index) && s.index >= 0 && s.index < TOTAL
    );
  }

  function refreshIntro() {
    const session = S.getSession();
    const ok = validSession(session);
    const answered = ok ? Object.keys(session.responses).length : 0;
    const resume = $('#btn-resume');
    resume.hidden = !(ok && answered > 0);
    resume.textContent = 'Resume session · ' + answered + '/' + TOTAL;
    const hist = S.getHistory();
    $('#btn-view-last').hidden = hist.length === 0;
    $('#btn-history').hidden = hist.length === 0;
  }

  /* ---------- test flow ---------- */
  function buildLikert() {
    const wrap = $('#likert');
    wrap.innerHTML = PSY.SCALE.map(
      (s) =>
        '<button type="button" class="lk" role="radio" aria-checked="false" data-v="' + s.v + '" aria-label="' + s.label + ' (key ' + s.v + ')">' +
        '<span class="node"><i></i></span><span class="lk-key mono">' + s.v + '</span><span class="lk-label">' + s.label + '</span></button>'
    ).join('');
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('.lk');
      if (b) answer(Number(b.dataset.v));
    });
  }

  function persist() {
    S.saveSession({ seed: state.seed, order: state.order, index: state.index, responses: state.responses, savedAt: Date.now() });
    const ind = $('#saved-indicator');
    ind.classList.remove('flash');
    void ind.offsetWidth;
    ind.classList.add('flash');
  }

  function startNew() {
    if (validSession(S.getSession()) && Object.keys(S.getSession().responses).length > 0) {
      if (!window.confirm('Start over? Your unfinished session will be discarded.')) return;
    }
    state.seed = randomSeed();
    state.order = E.buildOrder(state.seed);
    state.index = 0;
    state.responses = {};
    persist();
    showScreen('test');
    renderQuestion('fwd');
  }

  function resume() {
    const s = S.getSession();
    if (!validSession(s)) {
      refreshIntro();
      return;
    }
    state.seed = s.seed;
    state.order = s.order;
    state.index = s.index;
    state.responses = {};
    Object.keys(s.responses).forEach((id) => {
      const r = s.responses[id];
      if (ITEM[id] && r && r.v >= 1 && r.v <= 5) state.responses[id] = { v: r.v, t: num(r.t) };
    });
    showScreen('test');
    renderQuestion('fwd');
  }

  function renderQuestion(dir) {
    const id = state.order[state.index];
    const item = ITEM[id];
    $('#q-text').textContent = item.text;
    $('#hud-count').textContent = pad(state.index + 1);
    $('#q-meta').textContent = 'STATEMENT ' + pad(state.index + 1) + ' · HOW WELL DOES THIS DESCRIBE YOU?';
    const pct = Math.round((state.index / TOTAL) * 100);
    $('#progress-fill').style.width = pct + '%';
    $('#progress').setAttribute('aria-valuenow', String(pct));
    const left = TOTAL - state.index;
    $('#hud-eta').textContent = '~' + Math.max(1, Math.round((left * SEC_PER_ITEM) / 60)) + ' min left';
    const chosen = state.responses[id] ? state.responses[id].v : 0;
    $$('#likert .lk').forEach((b) => {
      const on = Number(b.dataset.v) === chosen;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    $('#btn-back').disabled = state.index === 0;
    const card = $('#qcard');
    card.classList.remove('enter-fwd', 'enter-back');
    void card.offsetWidth;
    card.classList.add(dir === 'back' ? 'enter-back' : 'enter-fwd');
    state.lock = false;
    state.shownAt = performance.now();
  }

  function answer(v) {
    if (state.lock || document.body.dataset.screen !== 'test') return;
    const id = state.order[state.index];
    state.responses[id] = { v: v, t: Math.round(performance.now() - state.shownAt) };
    $$('#likert .lk').forEach((b) => {
      const on = Number(b.dataset.v) === v;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    state.lock = true;
    persist();
    setTimeout(advance, reduceMotion ? 0 : 280);
  }

  function advance() {
    if (state.index < TOTAL - 1) {
      state.index++;
      persist();
      renderQuestion('fwd');
    } else {
      finish();
    }
  }

  function back() {
    if (state.lock || state.index === 0) return;
    state.index--;
    persist();
    renderQuestion('back');
  }

  function forwardIfAnswered() {
    if (state.lock) return;
    const id = state.order[state.index];
    if (state.responses[id] && state.index < TOTAL - 1) {
      state.index++;
      persist();
      renderQuestion('fwd');
    }
  }

  /* ---------- analysis animation ---------- */
  const SCAN_LINES = [
    'Normalizing 50 responses',
    'Applying reverse-keyed statements',
    'Scoring 5 domains · 10 facets',
    'Cross-checking paired statements',
    'Estimating percentiles vs. reference sample',
    'Matching archetype vectors',
    'Compiling report'
  ];

  function runScan() {
    const log = $('#scan-log');
    const bar = $('#scan-bar');
    log.innerHTML = '';
    bar.style.width = '0%';
    const step = reduceMotion ? 50 : 430;
    if (PSY.Background) PSY.Background.boost(true);
    return new Promise((resolve) => {
      let i = 0;
      (function next() {
        if (i >= SCAN_LINES.length) {
          setTimeout(() => {
            if (PSY.Background) PSY.Background.boost(false);
            resolve();
          }, reduceMotion ? 0 : 500);
          return;
        }
        const li = document.createElement('li');
        li.textContent = SCAN_LINES[i++];
        log.appendChild(li);
        requestAnimationFrame(() => li.classList.add('in'));
        bar.style.width = (i / SCAN_LINES.length) * 100 + '%';
        setTimeout(next, step);
      })();
    });
  }

  function finish() {
    let result;
    try {
      result = E.score(state.responses, state.order);
    } catch (err) {
      toast('Could not score: ' + err.message);
      state.lock = false;
      return;
    }
    showScreen('analyzing');
    runScan().then(() => {
      S.addResult(result);
      S.clearSession();
      refreshIntro();
      openResult(result.id, true);
    });
  }

  /* ---------- results ---------- */
  function openResult(id, animate) {
    const result = S.getHistory().find((r) => r.id === id);
    if (!result) {
      refreshIntro();
      showScreen('intro');
      return;
    }
    showScreen('results');
    renderResults(result, animate);
  }

  function currentPrev(result) {
    const hist = S.getHistory();
    const i = hist.findIndex((r) => r.id === result.id);
    return i >= 0 ? hist[i + 1] || null : null;
  }

  function valuesOf(r) {
    const v = {};
    PSY.TRAIT_ORDER.forEach((t) => (v[t] = num(r.traits[t] && r.traits[t].score)));
    return v;
  }

  function renderResults(result, animate) {
    state.viewingId = result.id;
    $('#res-date').textContent = '// REPORT ' + fmtDate(result.createdAt);
    renderArchetype(result);
    const prev = currentPrev(result);
    const chk = $('#chk-compare');
    chk.disabled = !prev;
    chk.checked = !!prev && state.compare;
    $('#compare-wrap').classList.toggle('disabled', !prev);
    drawRadar(result, prev, animate);
    renderTraits(result, animate);
    renderQuality(result);
    renderHistory(result.id);
  }

  function renderArchetype(result) {
    const a = PSY.ARCHETYPES.find((x) => x.id === result.archetype.id) || PSY.ARCHETYPES[PSY.ARCHETYPES.length - 1];
    const match = clamp(num(result.archetype.match), 0, 100);
    const alts = (result.archetype.ranking || [])
      .slice(1, 3)
      .map((r) => {
        const x = PSY.ARCHETYPES.find((y) => y.id === r.id);
        return x ? esc(x.name) + ' (' + num(r.match) + '%)' : '';
      })
      .filter(Boolean)
      .join(' · ');
    $('#archetype-card').innerHTML =
      '<p class="eyebrow mono">ARCHETYPE ALIGNMENT · ' + esc(a.code) + '</p>' +
      '<h3 class="arch-name">' + esc(a.name) + '</h3>' +
      '<p class="arch-tag">' + esc(a.tagline) + '</p>' +
      '<div class="match"><div class="match-ring" style="--p:' + match + '"><span class="mono">' + match + '%</span></div><p>' + esc(a.description) + '</p></div>' +
      '<div class="arch-cols"><div><h4>Strengths</h4><ul>' + a.strengths.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul></div>' +
      '<div><h4>Growth edge</h4><ul>' + a.growth.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul></div></div>' +
      (alts ? '<p class="arch-alt mono">Also close: ' + alts + '</p>' : '') +
      '<p class="fine">A playful lens built from your five scores. It is not a clinical type.</p>';
  }

  function buildSeries(result, prev, showPrev) {
    const s = [{ label: 'Current', color: '#22e6ff', values: valuesOf(result) }];
    if (prev && showPrev) s.push({ label: 'Previous', color: '#a78bfa', dashed: true, values: valuesOf(prev) });
    return s;
  }

  function onRadarHover(info) {
    const tip = $('#tooltip');
    if (!info) {
      tip.hidden = true;
      return;
    }
    const T = PSY.TRAITS[info.trait];
    tip.hidden = false;
    tip.innerHTML = '<b style="color:' + T.color + '">' + esc(T.name) + '</b> <span class="mono">' + Math.round(num(info.value)) + '/100</span>';
    tip.style.left = info.x + 14 + 'px';
    tip.style.top = info.y + 14 + 'px';
  }

  function drawRadar(result, prev, animate) {
    if (!state.radar) state.radar = PSY.Radar.mount($('#radar'), { onHover: onRadarHover });
    state.series = buildSeries(result, prev, state.compare && !!prev);
    state.radar.setSeries(state.series, !!animate);
    $('#radar-legend').innerHTML = state.series
      .map((s) => '<span class="lg"><i class="' + (s.dashed ? 'dash' : '') + '" style="--c:' + s.color + '"></i>' + esc(s.label) + '</span>')
      .join('');
  }

  function countUp(el, to) {
    if (reduceMotion) {
      el.textContent = String(Math.round(to));
      return;
    }
    const t0 = performance.now();
    (function tick(now) {
      const k = Math.min(1, (now - t0) / 1100);
      el.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }

  function renderTraits(result, animate) {
    const wrap = $('#trait-cards');
    wrap.classList.remove('go');
    wrap.innerHTML = PSY.TRAIT_ORDER.map((t, i) => {
      const T = PSY.TRAITS[t];
      const r = result.traits[t];
      const b = E.BANDS[r.band] || E.BANDS.mid;
      const nar = PSY.NARRATIVE[t][b.group];
      const score = clamp(num(r.score), 0, 100);
      const facets = Object.keys(T.facets)
        .map((f) => {
          const v = clamp(num(r.facets && r.facets[f]), 0, 100);
          return '<div class="facet"><span>' + esc(T.facets[f]) + '</span><div class="fbar"><i style="--w:' + v + '%"></i></div><b class="mono">' + Math.round(v) + '</b></div>';
        })
        .join('');
      return (
        '<article class="panel trait reveal" style="--tc:' + T.color + ';--i:' + i + '">' +
        '<header><span class="badge mono">' + t + '</span><div><h3>' + esc(T.name) + '</h3><p class="dim small">' + esc(T.tagline) + '</p></div>' +
        '<div class="score"><b class="mono" data-count="' + score + '">' + (animate ? 0 : Math.round(score)) + '</b><span class="mono">/100</span></div></header>' +
        '<div class="meter" role="img" aria-label="' + esc(T.name) + ' score ' + Math.round(score) + ' out of 100"><i class="fill" style="--w:' + score + '%"></i><i class="ref" style="left:' + PSY.NORMS[t].mean + '%" title="Reference average"></i></div>' +
        '<div class="meta mono"><span class="pill">' + esc(b.label) + '</span><span>≈ ' + E.ordinal(clamp(num(r.pct), 1, 99)) + ' percentile</span></div>' +
        '<p>' + esc(nar.summary) + '</p>' +
        '<div class="facets">' + facets + '</div>' +
        '<div class="sw"><div><h4>Strength</h4><p>' + esc(nar.strength) + '</p></div><div><h4>Watch-out</h4><p>' + esc(nar.watch) + '</p></div></div>' +
        '</article>'
      );
    }).join('');
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        wrap.classList.add('go');
        if (animate) $$('[data-count]', wrap).forEach((el) => countUp(el, Number(el.dataset.count)));
      })
    );
  }

  const REL_COPY = {
    high: 'Your answers look attentive and internally consistent, so this profile is a reasonably faithful read.',
    moderate: 'Mostly consistent, with a few signals worth keeping in mind. Treat borderline scores as approximate.',
    low: 'Several quality signals were flagged. Consider retaking when you can answer without rushing.'
  };

  function renderQuality(result) {
    const q = result.quality || {};
    const rel = REL_COPY[q.reliability] ? q.reliability : 'moderate';
    const rows = (q.metrics || [])
      .map((m) => {
        const st = ['good', 'fair', 'low'].indexOf(m.status) >= 0 ? m.status : 'fair';
        return (
          '<li class="qrow ' + st + '"><div class="qtop"><span>' + esc(m.label) + '</span><b class="mono">' + esc(m.display) + '</b></div>' +
          '<div class="qbar"><i style="width:' + clamp(num(m.fit), 0, 100) + '%"></i></div><p class="small dim">' + esc(m.hint) + '</p></li>'
        );
      })
      .join('');
    $('#quality-card').innerHTML =
      '<div class="panel-head"><h3>Response quality</h3><span class="rel ' + rel + ' mono">' + rel.toUpperCase() + ' CONFIDENCE</span></div>' +
      '<p class="small">' + esc(REL_COPY[rel]) + '</p><ul class="qlist">' + rows + '</ul>';
  }

  function renderHistory(currentId) {
    const hist = S.getHistory();
    const items = hist
      .map((r) => {
        const a = PSY.ARCHETYPES.find((x) => x.id === r.archetype.id);
        const bars = PSY.TRAIT_ORDER.map(
          (t) => '<i style="height:' + clamp(num(r.traits[t] && r.traits[t].score), 4, 100) + '%;--c:' + PSY.TRAITS[t].color + '" title="' + t + '"></i>'
        ).join('');
        return (
          '<li class="hist-item' + (r.id === currentId ? ' current' : '') + '" data-id="' + esc(r.id) + '">' +
          '<div class="mini" aria-hidden="true">' + bars + '</div>' +
          '<div class="hist-main"><b>' + esc(a ? a.name : 'Report') + '</b><span class="mono small dim">' + esc(fmtDate(r.createdAt)) + '</span></div>' +
          '<div class="hist-actions"><button class="btn ghost sm" data-act="view"' + (r.id === currentId ? ' disabled' : '') + '>View</button>' +
          '<button class="btn ghost sm" data-act="del" aria-label="Delete this report">✕</button></div></li>'
        );
      })
      .join('');
    $('#history-card').innerHTML =
      '<div class="panel-head"><h3>Session history</h3><button class="btn ghost sm" data-act="clear">Clear all</button></div>' +
      '<p class="small dim">Stored only in this browser (localStorage). Up to 20 reports.</p><ul class="hist">' + items + '</ul>';
  }

  /* ---------- actions ---------- */
  function currentResult() {
    return S.getHistory().find((r) => r.id === state.viewingId) || null;
  }

  function reportObject(result) {
    const a = PSY.ARCHETYPES.find((x) => x.id === result.archetype.id);
    return {
      tool: 'PSYCHE·LAB Big Five analyzer',
      version: result.version,
      createdAt: result.createdAt,
      disclaimer: 'Self-report instrument for reflection and education. Not a clinical or diagnostic tool.',
      archetype: { name: a ? a.name : result.archetype.id, alignmentPct: result.archetype.match },
      traits: PSY.TRAIT_ORDER.reduce((acc, t) => {
        const r = result.traits[t];
        acc[PSY.TRAITS[t].name] = { score: r.score, approxPercentile: r.pct, band: E.BANDS[r.band] ? E.BANDS[r.band].label : r.band, facets: Object.keys(r.facets).reduce((f, k) => ((f[PSY.TRAITS[t].facets[k]] = r.facets[k]), f), {}) };
        return acc;
      }, {}),
      quality: result.quality,
      answers: result.answers
    };
  }

  async function downloadPNG(result) {
    try {
      const a = PSY.ARCHETYPES.find((x) => x.id === result.archetype.id);
      const blob = await PSY.Radar.exportPNG(state.series, {
        title: 'PERSONALITY PROFILE',
        subtitle: (a ? a.name.toUpperCase() + ' · ' : '') + stamp(result.createdAt),
        rows: PSY.TRAIT_ORDER.map((t) => ({
          letter: t,
          name: PSY.TRAITS[t].name,
          color: PSY.TRAITS[t].color,
          score: num(result.traits[t].score),
          pct: num(result.traits[t].pct),
          band: (E.BANDS[result.traits[t].band] || E.BANDS.mid).label
        })),
        footer: 'PSYCHE·LAB · Big Five self-report · for reflection, not diagnosis'
      });
      download(blob, 'personality-radar-' + stamp(result.createdAt) + '.png');
    } catch (e) {
      toast('Could not export the image.');
    }
  }

  function copySummary(result) {
    const text = E.summaryText(result);
    const done = () => toast('Summary copied to clipboard');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
    } else fallbackCopy(text, done);
  }
  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('Copy failed'); }
    ta.remove();
  }

  function onAction(act) {
    const result = currentResult();
    switch (act) {
      case 'json':
        if (result) download(new Blob([JSON.stringify(reportObject(result), null, 2)], { type: 'application/json' }), 'personality-profile-' + stamp(result.createdAt) + '.json');
        break;
      case 'png':
        if (result) downloadPNG(result);
        break;
      case 'print':
        window.print();
        break;
      case 'copy':
        if (result) copySummary(result);
        break;
      case 'retake':
        startNew();
        break;
      case 'wipe':
        if (window.confirm('Delete all saved sessions and reports from this browser?')) {
          S.clearAll();
          state.viewingId = null;
          refreshIntro();
          showScreen('intro');
          toast('All local data deleted');
        }
        break;
    }
  }

  /* ---------- events ---------- */
  function bind() {
    $('#btn-start').addEventListener('click', startNew);
    $('#btn-resume').addEventListener('click', resume);
    $('#btn-view-last').addEventListener('click', () => {
      const h = S.getHistory();
      if (h.length) openResult(h[0].id, true);
    });
    $('#btn-history').addEventListener('click', () => {
      const h = S.getHistory();
      if (!h.length) return;
      openResult(state.viewingId && h.find((r) => r.id === state.viewingId) ? state.viewingId : h[0].id, false);
      setTimeout(() => $('#history-card').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }), 60);
    });
    $('#brand').addEventListener('click', (e) => {
      e.preventDefault();
      refreshIntro();
      showScreen('intro');
    });
    $('#btn-back').addEventListener('click', back);
    $('#btn-exit').addEventListener('click', () => {
      persist();
      refreshIntro();
      showScreen('intro');
      toast('Progress saved');
    });
    $('#chk-compare').addEventListener('change', (e) => {
      state.compare = e.target.checked;
      const r = currentResult();
      if (r) drawRadar(r, currentPrev(r), false);
    });
    $('.actions-bar').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (b) onAction(b.dataset.act);
    });
    $('#history-card').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const li = b.closest('.hist-item');
      if (b.dataset.act === 'view' && li) openResult(li.dataset.id, true);
      else if (b.dataset.act === 'del' && li) {
        if (!window.confirm('Delete this report?')) return;
        const left = S.deleteResult(li.dataset.id);
        refreshIntro();
        if (li.dataset.id === state.viewingId) {
          if (left.length) openResult(left[0].id, false);
          else showScreen('intro');
        } else {
          renderHistory(state.viewingId);
          const r = currentResult();
          if (r) {
            const prev = currentPrev(r);
            $('#chk-compare').disabled = !prev;
            drawRadar(r, prev, false);
          }
        }
      } else if (b.dataset.act === 'clear') onAction('wipe');
    });

    const dlg = $('#dlg-method');
    $('#btn-about').addEventListener('click', () => (dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '')));
    $('#link-method').addEventListener('click', (e) => {
      e.preventDefault();
      if (dlg.showModal) dlg.showModal();
      else dlg.setAttribute('open', '');
    });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });

    document.addEventListener('keydown', (e) => {
      if (document.body.dataset.screen !== 'test' || $('#dlg-method').open || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[1-5]$/.test(e.key)) {
        e.preventDefault();
        answer(Number(e.key));
      } else if (e.key === 'ArrowLeft' || e.key === 'Backspace') {
        e.preventDefault();
        back();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        forwardIfAnswered();
      }
    });

    /* print with a light-themed radar */
    window.addEventListener('beforeprint', () => state.radar && state.radar.setTheme('light'));
    window.addEventListener('afterprint', () => state.radar && state.radar.setTheme('dark'));
  }

  /* ---------- init ---------- */
  buildLikert();
  bind();
  refreshIntro();
  showScreen('intro');
})();
