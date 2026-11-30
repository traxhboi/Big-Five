/* PSYCHE·LAB — scoring engine (pure functions, no DOM).
 * Works in the browser and in Node (require('./data.js'); require('./engine.js')). */
(function (root) {
  'use strict';
  const PSY = (root.PSY = root.PSY || {});

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const r1 = (x) => Math.round(x * 10) / 10;
  const r2 = (x) => Math.round(x * 100) / 100;
  const avg = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);

  /* ---------- seeded ordering ---------- */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(arr, rnd) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* Interleaves traits round-robin so no two consecutive statements share a trait. */
  function buildOrder(seed) {
    const rnd = mulberry32(seed);
    const traits = PSY.TRAIT_ORDER;
    const pools = {};
    traits.forEach((t) => {
      pools[t] = shuffle(PSY.ITEMS.filter((i) => i.trait === t).map((i) => i.id), rnd);
    });
    const rounds = pools[traits[0]].length;
    const order = [];
    let last = null;
    for (let r = 0; r < rounds; r++) {
      const ts = shuffle(traits, rnd);
      if (ts[0] === last) {
        const j = 1 + Math.floor(rnd() * (ts.length - 1));
        [ts[0], ts[j]] = [ts[j], ts[0]];
      }
      ts.forEach((t) => order.push(pools[t][r]));
      last = ts[ts.length - 1];
    }
    return order;
  }

  /* ---------- statistics ---------- */
  function erf(x) {
    const s = x < 0 ? -1 : 1;
    x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-x * x);
    return s * y;
  }
  const phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));

  const BANDS = {
    'very-low': { id: 'very-low', label: 'Very low', group: 'low' },
    low: { id: 'low', label: 'Low', group: 'low' },
    mid: { id: 'mid', label: 'Moderate', group: 'mid' },
    high: { id: 'high', label: 'High', group: 'high' },
    'very-high': { id: 'very-high', label: 'Very high', group: 'high' }
  };

  function bandFor(pct) {
    if (pct < 15) return BANDS['very-low'];
    if (pct < 35) return BANDS.low;
    if (pct <= 65) return BANDS.mid;
    if (pct <= 85) return BANDS.high;
    return BANDS['very-high'];
  }

  const scoreItem = (item, v) => (item.key > 0 ? v : 6 - v);

  /* ---------- archetype matching ---------- */
  function matchArchetypes(traits) {
    const z = {};
    PSY.TRAIT_ORDER.forEach((t) => (z[t] = clamp(traits[t].z, -2.5, 2.5)));
    return PSY.ARCHETYPES.map((a) => {
      let d2 = 0;
      PSY.TRAIT_ORDER.forEach((t) => (d2 += Math.pow(z[t] - a.vec[t], 2)));
      const d = Math.sqrt(d2);
      return { id: a.id, distance: r2(d), match: Math.round(100 / (1 + d / 2.2)) };
    }).sort((x, y) => x.distance - y.distance);
  }

  /* ---------- response quality ---------- */
  function median(arr) {
    if (!arr.length) return 0;
    const s = arr.slice().sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  function quality(responses, order) {
    const byId = {};
    PSY.ITEMS.forEach((i) => (byId[i.id] = i));

    const pairs = PSY.PAIRS.map(([a, b]) => {
      const sa = scoreItem(byId[a], responses[a].v);
      const sb = scoreItem(byId[b], responses[b].v);
      return { diff: Math.abs(sa - sb), raw: (responses[a].v + responses[b].v) / 2 };
    });
    const meanDiff = avg(pairs.map((p) => p.diff));
    const consistency = clamp(Math.round(100 * (1 - meanDiff / 2)), 0, 100);
    const acq = r2(avg(pairs.map((p) => p.raw)) - 3);

    let run = 1;
    let longest = 1;
    for (let i = 1; i < order.length; i++) {
      run = responses[order[i]].v === responses[order[i - 1]].v ? run + 1 : 1;
      if (run > longest) longest = run;
    }

    const times = order.map((id) => Number(responses[id].t) || 0).filter((t) => t > 0);
    const med = median(times);

    const status = {
      consistency: consistency >= 60 ? 'good' : consistency >= 40 ? 'fair' : 'low',
      acquiescence: Math.abs(acq) <= 0.5 ? 'good' : Math.abs(acq) <= 0.9 ? 'fair' : 'low',
      streak: longest <= 6 ? 'good' : longest <= 9 ? 'fair' : 'low',
      speed: !times.length ? 'good' : med >= 1500 ? 'good' : med >= 900 ? 'fair' : 'low'
    };

    const metrics = [
      {
        id: 'consistency', label: 'Pair consistency', display: consistency + '/100', status: status.consistency, fit: consistency,
        hint: 'How closely opposite-worded statements agree after reverse scoring.'
      },
      {
        id: 'acquiescence', label: 'Agreement bias', display: (acq >= 0 ? '+' : '') + acq.toFixed(2), status: status.acquiescence,
        fit: clamp(100 - (Math.abs(acq) / 1.5) * 100, 0, 100),
        hint: 'Tendency to agree (or disagree) with statements regardless of their content.'
      },
      {
        id: 'streak', label: 'Longest identical streak', display: longest + ' in a row', status: status.streak,
        fit: clamp(100 - ((longest - 3) / 9) * 100, 0, 100),
        hint: 'Long runs of one answer can signal inattentive responding.'
      },
      {
        id: 'speed', label: 'Median response time', display: times.length ? (med / 1000).toFixed(1) + ' s' : 'n/a', status: status.speed,
        fit: times.length ? clamp((med / 3000) * 100, 0, 100) : 100,
        hint: 'Very fast answers suggest statements were not fully read.'
      }
    ];

    const lows = metrics.filter((m) => m.status === 'low').length;
    const fairs = metrics.filter((m) => m.status === 'fair').length;
    const reliability = lows >= 2 || status.consistency === 'low' ? 'low' : lows === 1 || fairs >= 2 ? 'moderate' : 'high';

    return { reliability, consistency, acquiescence: acq, longestStreak: longest, medianMs: Math.round(med), metrics };
  }

  /* ---------- main scoring ---------- */
  function score(responses, order) {
    const items = PSY.ITEMS;
    items.forEach((it) => {
      const r = responses[it.id];
      if (!r || !(r.v >= 1 && r.v <= 5)) throw new Error('Missing response for statement ' + it.id);
    });
    order = order && order.length === items.length ? order : items.map((i) => i.id);

    const traits = {};
    PSY.TRAIT_ORDER.forEach((t) => {
      const its = items.filter((i) => i.trait === t);
      const sum = its.reduce((a, i) => a + scoreItem(i, responses[i.id].v), 0);
      const sc = ((sum - its.length) / (its.length * 4)) * 100;
      const norm = PSY.NORMS[t];
      const z = (sc - norm.mean) / norm.sd;
      const pct = clamp(Math.round(phi(z) * 100), 1, 99);
      const facets = {};
      Object.keys(PSY.TRAITS[t].facets).forEach((f) => {
        const fi = its.filter((i) => i.facet === f);
        const fs = fi.reduce((a, i) => a + scoreItem(i, responses[i.id].v), 0);
        facets[f] = r1(((fs - fi.length) / (fi.length * 4)) * 100);
      });
      traits[t] = { score: r1(sc), pct, z: r2(z), band: bandFor(pct).id, facets };
    });

    const ranked = matchArchetypes(traits);
    const answers = {};
    items.forEach((i) => (answers[i.id] = responses[i.id].v));

    return {
      id: 'r_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      version: PSY.VERSION,
      createdAt: new Date().toISOString(),
      traits,
      archetype: { id: ranked[0].id, match: ranked[0].match, ranking: ranked.slice(0, 3) },
      quality: quality(responses, order),
      answers
    };
  }

  function ordinal(n) {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  function summaryText(result) {
    const a = PSY.ARCHETYPES.find((x) => x.id === result.archetype.id);
    const lines = [
      'PSYCHE·LAB — Big Five profile (' + new Date(result.createdAt).toLocaleDateString() + ')',
      'Archetype: ' + (a ? a.name : '—') + ' (' + result.archetype.match + '% alignment)',
      ''
    ];
    PSY.TRAIT_ORDER.forEach((t) => {
      const r = result.traits[t];
      lines.push(t + '  ' + PSY.TRAITS[t].name.padEnd(18) + String(Math.round(r.score)).padStart(3) + '/100 · ~' + ordinal(r.pct) + ' pct · ' + BANDS[r.band].label);
    });
    lines.push('', 'Response quality: ' + result.quality.reliability, 'Self-report tool for reflection; not a clinical instrument.');
    return lines.join('\n');
  }

  PSY.Engine = { buildOrder, score, quality, matchArchetypes, bandFor, BANDS, phi, ordinal, summaryText };
})(typeof window !== 'undefined' ? window : globalThis);
