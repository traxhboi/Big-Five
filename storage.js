/* PSYCHE·LAB — localStorage wrapper. Everything stays in the visitor's browser. */
(function (root) {
  'use strict';
  const PSY = (root.PSY = root.PSY || {});

  const KEY = { session: 'psychelab.session.v1', history: 'psychelab.history.v1' };
  const MAX_HISTORY = 20;

  function read(key, fallback) {
    try {
      const raw = root.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function write(key, value) {
    try {
      root.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }
  function remove(key) {
    try {
      root.localStorage.removeItem(key);
    } catch (e) {
      /* storage unavailable */
    }
  }

  function getHistory() {
    const h = read(KEY.history, []);
    return Array.isArray(h) ? h.filter((r) => r && typeof r.id === 'string' && r.traits && r.archetype) : [];
  }

  PSY.Store = {
    getSession: () => read(KEY.session, null),
    saveSession: (s) => write(KEY.session, s),
    clearSession: () => remove(KEY.session),
    getHistory,
    addResult(r) {
      const h = getHistory().filter((x) => x.id !== r.id);
      h.unshift(r);
      write(KEY.history, h.slice(0, MAX_HISTORY));
      return h;
    },
    deleteResult(id) {
      const h = getHistory().filter((x) => x.id !== id);
      write(KEY.history, h);
      return h;
    },
    clearAll() {
      remove(KEY.session);
      remove(KEY.history);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
