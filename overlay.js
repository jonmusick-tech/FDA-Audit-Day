/* FDA AUDIT DAY overlay: menus, how-to, touch, save/resume, share. No tracking. */
(function () {
  'use strict';

  var PREF_KEY = 'fda-audit-day-prefs';
  var SAVE_KEY = 'fda-audit-day-run';
  var ui = {};
  var howToForced = false;
  var stickId = null;
  var lookId = null;
  var lookLast = null;
  var touch = { x: 0, y: 0, turn: 0, pitch: 0 };
  var toastT = 0;
  var lastShare = '';

  function $(id) { return document.getElementById(id); }
  function api() { return window.FDAAuditDay; }

  function loadPrefs() {
    try { return JSON.parse(localStorage.getItem(PREF_KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function savePrefs(p) {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch (e) {}
  }

  function isTouchPlay() {
    return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 900;
  }

  function toast(msg) {
    ui.toast.textContent = msg;
    ui.toast.classList.add('on');
    toastT = 2.4;
  }

  function buzz(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) {}
  }

  function show(el, on) { el.classList.toggle('on', !!on); }

  function syncMenuFromPrefs() {
    var p = loadPrefs();
    if (p.name) ui.name.value = p.name;
    if (api()) {
      api().setName(ui.name.value.trim());
      api().setDifficulty(p.difficulty === 'hard' ? 'hard' : 'easy');
    }
    ui.easy.classList.toggle('on', (p.difficulty || 'easy') !== 'hard');
    ui.hard.classList.toggle('on', p.difficulty === 'hard');
    ui.resume.hidden = !(api() && api().hasSave());
    ui.best.textContent = p.best ? ('Best grade: ' + p.best) : 'No grade yet — the closing meeting is waiting.';
  }

  function persistMenuPrefs() {
    var p = loadPrefs();
    p.name = ui.name.value.trim().slice(0, 14);
    p.difficulty = ui.hard.classList.contains('on') ? 'hard' : 'easy';
    savePrefs(p);
    if (api()) {
      api().setName(p.name);
      api().setDifficulty(p.difficulty);
    }
  }

  function openHowTo(fromMenu) {
    howToForced = !!fromMenu;
    show(ui.howto, true);
    show(ui.menu, false);
  }

  function closeHowTo(markSeen) {
    show(ui.howto, false);
    if (markSeen) {
      var p = loadPrefs();
      p.howToSeen = true;
      savePrefs(p);
    }
    var snap = api() && api().snapshot();
    if (!snap || snap.state === 'menu') show(ui.menu, true);
  }

  function startRun(resume) {
    persistMenuPrefs();
    show(ui.menu, false);
    show(ui.howto, false);
    show(ui.pause, false);
    if (resume) api().resume();
    else api().start();
    buzz(18);
  }

  function shareResult() {
    var line = (api() && api().shareLine()) || lastShare;
    if (!line) return;
    lastShare = line;
    function ok() { toast('Copied. Paste it anywhere — no tracking, just bragging rights.'); }
    if (navigator.share) {
      navigator.share({ title: 'FDA AUDIT DAY', text: line }).then(ok).catch(function () {
        copyText(line, ok);
      });
    } else copyText(line, ok);
  }

  function copyText(line, ok) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(line).then(ok).catch(function () { fallbackCopy(line, ok); });
    } else fallbackCopy(line, ok);
  }

  function fallbackCopy(line, ok) {
    var ta = document.createElement('textarea');
    ta.value = line;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); ok(); } catch (e) { toast(line); }
    document.body.removeChild(ta);
  }

  function setTouchClass() {
    document.body.classList.toggle('touch', isTouchPlay());
  }

  function applyStick(ev) {
    var r = ui.stick.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var dx = ev.clientX - cx, dy = ev.clientY - cy;
    var max = r.width * 0.36;
    var mag = Math.hypot(dx, dy) || 1;
    if (mag > max) { dx = dx / mag * max; dy = dy / mag * max; }
    ui.knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    touch.x = dx / max;
    touch.y = -dy / max;
    if (api()) api().setTouch(touch);
  }

  function resetStick() {
    stickId = null;
    ui.knob.style.transform = 'translate(0,0)';
    touch.x = 0; touch.y = 0;
    if (api()) api().setTouch(touch);
  }

  function bindStick() {
    ui.stick.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      stickId = e.pointerId;
      ui.stick.setPointerCapture(e.pointerId);
      applyStick(e);
    });
    ui.stick.addEventListener('pointermove', function (e) {
      if (stickId !== e.pointerId) return;
      applyStick(e);
    });
    function end(e) { if (stickId === e.pointerId) resetStick(); }
    ui.stick.addEventListener('pointerup', end);
    ui.stick.addEventListener('pointercancel', end);
  }

  function bindLook() {
    ui.look.addEventListener('pointerdown', function (e) {
      if (!document.body.classList.contains('playing')) return;
      lookId = e.pointerId;
      lookLast = { x: e.clientX, y: e.clientY };
      ui.look.setPointerCapture(e.pointerId);
    });
    ui.look.addEventListener('pointermove', function (e) {
      if (lookId !== e.pointerId || !lookLast) return;
      var dx = e.clientX - lookLast.x, dy = e.clientY - lookLast.y;
      lookLast = { x: e.clientX, y: e.clientY };
      if (api()) api().look(dx, dy);
    });
    function end(e) { if (lookId === e.pointerId) { lookId = null; lookLast = null; } }
    ui.look.addEventListener('pointerup', end);
    ui.look.addEventListener('pointercancel', end);
  }

  function holdButton(btn, on, off) {
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      btn.classList.add('held');
      on();
    });
    function up() { btn.classList.remove('held'); off(); }
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
  }

  function tick() {
    var a = api();
    if (!a) { requestAnimationFrame(tick); return; }
    var s = a.snapshot();
    document.body.classList.toggle('playing', s.state === 'play' && !s.paused && s.praiseT <= 0);
    document.body.classList.toggle('ended', s.state === 'win' || s.state === 'lose');
    document.body.classList.toggle('praise', s.state === 'play' && s.praiseT > 0);
    document.body.classList.toggle('paused', !!s.paused);

    if (s.state === 'menu' && !ui.howto.classList.contains('on') && !ui.pause.classList.contains('on')) {
      show(ui.menu, true);
    } else if (s.state !== 'menu') {
      show(ui.menu, false);
    }

    ui.continuePraise.hidden = !(s.state === 'play' && s.praiseT > 0);
    ui.share.hidden = !(s.state === 'win' || s.state === 'lose');
    ui.replay.hidden = !(s.state === 'win' || s.state === 'lose');
    ui.skipEnd.hidden = s.state !== 'ending';

    if (a.hudLayout) {
      var lay = a.hudLayout();
      var stack = (lay.hudH || 100) + (lay.hudPad || 64) + 12;
      document.documentElement.style.setProperty('--stick-bottom', stack + 'px');
      document.documentElement.style.setProperty('--fire-bottom', (stack + 8) + 'px');
    }

    if (s.state === 'win' || s.state === 'lose') {
      lastShare = a.shareLine();
      var prefs = loadPrefs();
      if (s.grade && (!prefs.best || gradeRank(s.grade) > gradeRank(prefs.best))) {
        prefs.best = s.grade;
        savePrefs(prefs);
      }
    }

    if (toastT > 0) {
      toastT -= 1 / 60;
      if (toastT <= 0) ui.toast.classList.remove('on');
    }
    requestAnimationFrame(tick);
  }

  function gradeRank(g) {
    return { 'A+': 8, A: 7, 'A-': 6, 'B+': 5, B: 4, C: 3, D: 2, F: 1 }[g] || 0;
  }

  function boot() {
    ui.menu = $('menu');
    ui.howto = $('howto');
    ui.pause = $('pause');
    ui.name = $('player-name');
    ui.easy = $('diff-easy');
    ui.hard = $('diff-hard');
    ui.resume = $('btn-resume');
    ui.best = $('best-grade');
    ui.toast = $('toast');
    ui.stick = $('stick');
    ui.knob = $('knob');
    ui.look = $('look');
    ui.fire = $('fire');
    ui.share = $('btn-share');
    ui.replay = $('btn-replay');
    ui.skipEnd = $('btn-skip-end');
    ui.continuePraise = $('btn-continue');

    window.FDAOverlayActive = true;
    setTouchClass();
    window.addEventListener('resize', setTouchClass);
    window.addEventListener('orientationchange', setTouchClass);

    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    document.addEventListener('dblclick', function (e) { e.preventDefault(); });
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    ui.name.addEventListener('input', persistMenuPrefs);
    ui.easy.addEventListener('click', function () {
      ui.easy.classList.add('on'); ui.hard.classList.remove('on'); persistMenuPrefs();
    });
    ui.hard.addEventListener('click', function () {
      ui.hard.classList.add('on'); ui.easy.classList.remove('on'); persistMenuPrefs();
    });
    $('btn-howto').addEventListener('click', function () { openHowTo(true); });
    $('btn-skip-howto').addEventListener('click', function () { closeHowTo(true); });
    $('btn-gotit').addEventListener('click', function () { closeHowTo(true); startRun(false); });
    $('btn-start').addEventListener('click', function () {
      startRun(false);
    });
    ui.resume.addEventListener('click', function () { startRun(true); });
    $('btn-pause').addEventListener('click', function () {
      api().setPaused(true); show(ui.pause, true);
    });
    $('btn-unpause').addEventListener('click', function () {
      api().setPaused(false); show(ui.pause, false);
    });
    $('btn-quit').addEventListener('click', function () {
      api().saveNow(); api().quitToMenu(); show(ui.pause, false); show(ui.menu, true); syncMenuFromPrefs();
    });
    $('btn-map').addEventListener('click', function () { api().action('map'); });
    $('btn-reply').addEventListener('click', function () { api().action('reply'); });
    $('btn-donut').addEventListener('click', function () { api().action('donut'); });
    $('btn-elev').addEventListener('click', function () { api().action('elev'); });
    $('btn-weapon').addEventListener('click', function () { api().action('weapon'); });
    $('btn-voices').addEventListener('click', function () { api().action('voices'); });
    ui.share.addEventListener('click', shareResult);
    ui.replay.addEventListener('click', function () { startRun(false); });
    ui.skipEnd.addEventListener('click', function () { api().action('skip'); });
    ui.continuePraise.addEventListener('click', function () { api().action('praise'); });
    holdButton(ui.fire, function () { api().setAttack(true); buzz(8); }, function () { api().setAttack(false); });

    bindStick();
    bindLook();

    function ready() {
      if (!api()) { setTimeout(ready, 30); return; }
      syncMenuFromPrefs();
      var p = loadPrefs();
      if (!p.howToSeen) openHowTo(false);
      requestAnimationFrame(tick);
    }
    ready();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
