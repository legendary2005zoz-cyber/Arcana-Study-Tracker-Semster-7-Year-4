/* ==================== ARCANA SESSION PERSIST ====================
   Keeps the study/Pomodoro timer, the OSCE station timer and the study-session
   stakes alive across a refresh or a closed tab.

   Loaded after the app script (last thing before </body>), so every function it
   calls already exists. Everything here is best effort: no storage, blocked
   storage or a broken blob must leave the page exactly as it was, never break it.

   Storage: localStorage["arcana_session_v1"]
   {
     pomo:   { left, total, studySec, breakSec, osceSec, kind, mode, running, endAt, warned1m },
     stakes: { phase, total, selectedKind, pausedAt, started },
     osce:   { running, endAt, sec },
     savedAt: Date.now(),
     meta:   { creditedEndAt }        // idempotency marker for the XP of a finished session
   }
   ================================================================ */
(function () {
  'use strict';

  var KEY = 'arcana_session_v1';
  var SAVE_EVERY_MS = 1000;

  var saveTimer = null;
  var restored = false;
  var creditedEndAt = 0;   // endAt of the last study session whose XP we already paid
  var POMO_KINDS = ['pomo', 'break', 'osce'];
  var PHASES = ['idle', 'running', 'paused', 'done', 'lost'];

  // ---------- small helpers ----------
  function storage() {
    try {
      var s = window.localStorage;
      if (!s) return null;
      return s;
    } catch (e) { return null; }
  }
  function num(v, dflt) {
    if (typeof v === 'number' && isFinite(v)) return v;
    if (typeof v === 'string' && v !== '' && isFinite(Number(v))) return Number(v);
    return dflt;
  }
  function isTrue(v) { return v === true; }
  function pick(v, allowed, dflt) { return allowed.indexOf(v) >= 0 ? v : dflt; }
  function getPomo() { try { return (typeof pomo !== 'undefined') ? pomo : null; } catch (e) { return null; } }
  function getStakes() { try { return (typeof STAKES !== 'undefined') ? STAKES : null; } catch (e) { return null; } }
  function call(name) {
    // Every app function we need is a top-level declaration, so it lives on window.
    try {
      var f = window[name];
      if (typeof f === 'function') return f.apply(window, Array.prototype.slice.call(arguments, 1));
    } catch (e) { /* a missing or throwing helper must never break the page */ }
    return undefined;
  }

  // ---------- save ----------
  function snapshot() {
    var now = Date.now();
    var out = { savedAt: now, meta: { creditedEndAt: creditedEndAt } };
    var p = getPomo();
    if (p) {
      out.pomo = {
        left: num(p.left, 0),
        total: num(p.total, 0),
        studySec: num(p.studySec, 0),
        breakSec: num(p.breakSec, 0),
        osceSec: num(p.osceSec, 0),
        kind: pick(p.kind, POMO_KINDS, 'pomo'),
        mode: typeof p.mode === 'string' ? p.mode : '25/5',
        running: isTrue(p.running),
        endAt: num(p.endAt, 0),
        warned1m: isTrue(p.warned1m)
      };
    }
    var s = getStakes();
    if (s) {
      out.stakes = {
        phase: pick(s.phase, PHASES, 'idle'),
        total: num(s.total, 0),
        selectedKind: (s.selectedKind === null || POMO_KINDS.indexOf(s.selectedKind) >= 0) ? s.selectedKind : null,
        pausedAt: num(s.pausedAt, 0),
        started: isTrue(s.started)
      };
    }
    var oRunning = false;
    try { oRunning = (typeof osceTimerRunning !== 'undefined') ? isTrue(osceTimerRunning) : false; } catch (e) { oRunning = false; }
    var oSec = 0;
    try { oSec = (typeof osceTimerSec !== 'undefined') ? num(osceTimerSec, 0) : 0; } catch (e) { oSec = 0; }
    out.osce = { running: oRunning, endAt: num(window.__osceTimerEndAt, 0), sec: oSec };
    return out;
  }

  function save() {
    try {
      var s = storage();
      if (!s) return;
      s.setItem(KEY, JSON.stringify(snapshot()));
    } catch (e) { /* quota / private mode / disabled storage: stay quiet */ }
  }

  // ---------- display helpers ----------
  function paintDone() {
    try {
      var d = document.getElementById('pomoDisplay');
      if (d) { d.textContent = '00:00'; d.setAttribute('data-session-done', '1'); }
      var b = document.getElementById('pomoStartBtn');
      var p = getPomo();
      if (b && p) b.textContent = p.kind === 'osce' ? 'Start OSCE' : (p.kind === 'break' ? 'Start Break' : 'Start Study');
      var wrap = document.getElementById('pomoClockWrap');
      if (wrap && !document.getElementById('arcSessionDoneNote')) {
        var note = document.createElement('div');
        note.id = 'arcSessionDoneNote';
        note.textContent = 'خلصت ✓';
        note.style.cssText = 'font-size:13px;font-weight:800;color:var(--islamic,#10B981);margin-top:2px;';
        if (d && d.parentNode === wrap) wrap.insertBefore(note, d.nextSibling);   // right under the clock
        else wrap.appendChild(note);
      }
    } catch (e) { /* display is cosmetic */ }
  }

  function clearDoneNote() {
    try {
      var note = document.getElementById('arcSessionDoneNote');
      if (note && note.parentNode) note.parentNode.removeChild(note);
      var d = document.getElementById('pomoDisplay');
      if (d) d.removeAttribute('data-session-done');
    } catch (e) { /* ignore */ }
  }

  function paintOsce() {
    try {
      var d = document.getElementById('osceTimerDisplay');
      if (d) d.textContent = call('formatOsceTime', osceTimerSec) || '00:00';
      var b = document.getElementById('osceTimerToggle');
      if (b) b.textContent = osceTimerRunning ? 'Pause' : 'Start';
    } catch (e) { /* ignore */ }
  }

  // ---------- timers ----------
  function startPomoInterval() {
    var p = getPomo();
    if (!p) return;
    try {
      if (p.interval) { clearInterval(p.interval); p.interval = null; }   // never stack a second loop
      p.interval = setInterval(function () { call('stepPomoTick'); }, 500);
    } catch (e) { /* ignore */ }
  }

  function stopPomoInterval() {
    var p = getPomo();
    if (!p) return;
    try {
      if (p.interval) { clearInterval(p.interval); p.interval = null; }
    } catch (e) { /* ignore */ }
  }

  function startOsceInterval() {
    try {
      if (typeof osceTimerInterval !== 'undefined' && osceTimerInterval) {
        clearInterval(osceTimerInterval);
        osceTimerInterval = null;
      }
      osceTimerInterval = setInterval(function () { call('stepOsceTabTimer'); }, 500);
    } catch (e) { /* ignore */ }
  }

  // ---------- restore ----------
  // A finished study session pays its XP exactly once. The marker lives in the
  // blob, keyed by endAt, so a second reload of the same finished session pays nothing.
  function creditFinishedSession(endAt) {
    var p = getPomo();
    if (!p) return;
    if (!endAt || endAt <= 0) return;                     // nothing we can safely pay for
    if (creditedEndAt === endAt) return;                   // already paid
    var kind = p.kind;
    creditedEndAt = endAt;
    save();                                                // write the marker before the XP lands
    if (kind === 'pomo' || kind === 'osce') {
      // Same call the page makes when a session finishes on screen: +1 XP per study
      // minute, the study day recorded, and the "خلصت الجلسة" notice.
      call('creditStudySession', num(p.total, 0));
    }
  }

  function restorePomo(now, data) {
    var p = getPomo();
    if (!p || !data.pomo || typeof data.pomo !== 'object') return null;
    var sp = data.pomo;

    p.total = num(sp.total, p.total);
    p.studySec = num(sp.studySec, p.studySec);
    p.breakSec = num(sp.breakSec, p.breakSec);
    p.osceSec = num(sp.osceSec, p.osceSec);
    p.kind = pick(sp.kind, POMO_KINDS, p.kind);
    p.mode = typeof sp.mode === 'string' ? sp.mode : p.mode;
    p.warned1m = isTrue(sp.warned1m);

    var wasRunning = isTrue(sp.running);
    var endAt = num(sp.endAt, 0);
    var left = Math.max(0, num(sp.left, p.left));

    if (wasRunning && endAt > now) {
      // still ticking: pick the clock up where the wall clock says it should be
      p.running = true;
      p.endAt = endAt;
      p.left = Math.max(1, Math.ceil((endAt - now) / 1000));
      clearDoneNote();
      startPomoInterval();
      call('updatePomoDisplay');
      call('requestAppWakeLock');
      call('sessionTick');
      return 'live';
    }

    if (wasRunning) {
      // the session ran out while the page was closed
      p.running = false;
      p.endAt = endAt;
      p.left = 0;
      stopPomoInterval();
      creditFinishedSession(endAt);
      call('updatePomoDisplay');
      paintDone();
      return 'expired';
    }

    p.running = false;
    p.left = left;
    if (p.left <= 0) paintDone();
    return 'idle';
  }

  function applyStakesFields(data) {
    var s = getStakes();
    if (!s || !data.stakes || typeof data.stakes !== 'object') return;
    var ss = data.stakes;
    s.phase = pick(ss.phase, PHASES, 'idle');
    s.total = num(ss.total, s.total);
    s.selectedKind = (ss.selectedKind === null || POMO_KINDS.indexOf(ss.selectedKind) >= 0) ? ss.selectedKind : null;
    s.pausedAt = num(ss.pausedAt, 0);
    if (isTrue(ss.started)) s.started = true;
  }

  // Runs after the timer state is settled: a finished session is a win, a session
  // left paused past the pause limit is the abandon the page would have fired itself.
  function resolveStakes(now, pomoState, savedAt) {
    var s = getStakes();
    if (!s) return;
    if (s.phase !== 'running' && s.phase !== 'paused') return;   // idle / done / lost need no work

    var p = getPomo();
    var limit = num(s.pauseLimit, 10 * 60 * 1000);

    if (pomoState === 'expired') {
      // The session finished while the page was closed: it is a win, not a loss.
      // creditFinishedSession already turned it into a "done" session and showed
      // the notice; this only covers the paths that skipped the credit.
      if (s.phase !== 'done') s.phase = 'done';
      return;
    }

    if (pomoState === 'live') {
      // The clock is still running, so the session is alive.
      s.phase = 'running';
      s.pausedAt = 0;
      try { activeStudyStake = true; } catch (e) {}
      try { activeStakeSelectionKind = s.selectedKind || (p ? p.kind : null); } catch (e) {}
      call('sessionTick');
      return;
    }

    // Timer is not running: the session was paused when the page went away.
    var pausedAt = s.pausedAt || savedAt || now;
    if (now - pausedAt > limit) {
      s.phase = 'paused';            // sessionLose only acts on running / paused
      s.pausedAt = pausedAt;
      call('sessionLose', 'abandon');
      return;
    }
    s.phase = 'paused';
    s.pausedAt = pausedAt;
    try { activeStudyStake = true; } catch (e) {}
    try { activeStakeSelectionKind = s.selectedKind || (p ? p.kind : null); } catch (e) {}
    call('pauseWatchStart');
  }

  function restoreOsce(now, data) {
    if (typeof osceTimerRunning === 'undefined') return;
    if (!data.osce || typeof data.osce !== 'object') return;
    var so = data.osce;
    var endAt = num(so.endAt, 0);

    if (isTrue(so.running) && endAt > now) {
      osceTimerRunning = true;
      window.__osceTimerEndAt = endAt;
      osceTimerSec = Math.max(1, Math.ceil((endAt - now) / 1000));
      startOsceInterval();
      call('requestAppWakeLock');
      paintOsce();
      return;
    }
    if (isTrue(so.running)) {
      // ran out while away: sit at zero, no negative number, no sound in a dead tab
      osceTimerRunning = false;
      try { if (osceTimerInterval) { clearInterval(osceTimerInterval); osceTimerInterval = null; } } catch (e) {}
      osceTimerSec = 0;
      window.__osceTimerEndAt = 0;
      paintOsce();
      return;
    }
    osceTimerSec = Math.max(0, num(so.sec, osceTimerSec));
  }

  function restore() {
    if (restored) return;      // one restore per page load, however many times this is called
    restored = true;
    try {
      var store = storage();
      if (!store) return;
      var raw = store.getItem(KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return;

      var now = Date.now();
      var savedAt = num(data.savedAt, 0);
      if (data.meta && typeof data.meta === 'object') creditedEndAt = num(data.meta.creditedEndAt, 0);

      applyStakesFields(data);                 // phase first: the credit below ends in "done"
      var pomoState = restorePomo(now, data);
      resolveStakes(now, pomoState, savedAt);
      restoreOsce(now, data);
    } catch (e) {
      // A broken blob means "no saved session", nothing more.
    }
  }

  // ---------- wire up ----------
  function onStartOrResetClick(e) {
    try {
      var t = e.target;
      if (!t || !t.closest) return;
      if (!t.closest('#pomoStartBtn, #pomoResetBtn')) return;
      clearDoneNote();
      var p = getPomo();
      // Starting a timer that already reads 00:00 would finish instantly (and pay XP
      // for a session that never ran), so give it its full length back first.
      if (p && t.closest('#pomoStartBtn') && !p.running && p.left <= 0) p.left = num(p.total, 0);
    } catch (err) { /* ignore */ }
  }

  try {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { setTimeout(restore, 0); });
    } else {
      setTimeout(restore, 0);
    }
    window.addEventListener('load', restore);
  } catch (e) {
    try { setTimeout(restore, 0); } catch (e2) { /* nothing left to try */ }
  }

  try {
    document.addEventListener('click', onStartOrResetClick, true);
    document.addEventListener('visibilitychange', save);
    window.addEventListener('beforeunload', save);
    window.addEventListener('pagehide', save);
    document.addEventListener('freeze', save);
    if (!saveTimer) saveTimer = setInterval(save, SAVE_EVERY_MS);
  } catch (e) { /* no storage / no timers: the page runs as before */ }

  // Small handle for debugging and for the automated checks.
  try {
    window.__arcanaSessionPersist = { key: KEY, save: save, restore: restore };
  } catch (e) {}
})();
