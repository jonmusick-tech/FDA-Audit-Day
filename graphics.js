/* FDA AUDIT DAY — illustrated graphics leap.
 * Rebuilds lab/plant textures, expressive auditors and staff, evidence props,
 * and HUD faces after the original art modules load. Procedural canvas only.
 * Kept modest in resolution so phones stay smooth.
 */
(function () {
  'use strict';
  var Art = window.GameArt = window.GameArt || {};

  function canvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    return c;
  }
  function rr(g, x, y, w, h, r) {
    var m = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + m, y);
    g.arcTo(x + w, y, x + w, y + h, m);
    g.arcTo(x + w, y + h, x, y + h, m);
    g.arcTo(x, y + h, x, y, m);
    g.arcTo(x, y, x + w, y, m);
    g.closePath();
  }
  function noise(g, w, h, n, a) {
    for (var i = 0; i < n; i++) {
      g.fillStyle = 'rgba(255,255,255,' + (Math.random() * a) + ')';
      g.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 1, 1);
    }
  }

  function wallTex(kind) {
    var c = canvas(256, 256), g = c.getContext('2d');
    var pal = {
      floor3: { top: '#f4efe4', mid: '#d7cbb6', bot: '#b7a48a', wain: '#1f6f78', stripe: '#f0c14a', trim: '#16343c' },
      stair: { top: '#c5ced6', mid: '#8b97a3', bot: '#5c6772', wain: '#3d4a55', stripe: '#d0a24a', trim: '#2a333c' },
      basement: { top: '#6a6258', mid: '#4a433c', bot: '#2c2824', wain: '#6a2a22', stripe: '#e0b14a', trim: '#1a1612' }
    }[kind];
    var grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, pal.top); grd.addColorStop(0.55, pal.mid); grd.addColorStop(1, pal.bot);
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    noise(g, 256, 256, 900, 0.07);

    // illustrated wainscot + chair rail
    g.fillStyle = pal.wain; g.fillRect(0, 168, 256, 88);
    g.fillStyle = pal.stripe; g.fillRect(0, 162, 256, 8);
    g.fillStyle = pal.trim; g.fillRect(0, 168, 256, 3);
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2;
    for (var p = 0; p < 4; p++) { g.strokeRect(8 + p * 62, 180, 54, 64); }

    // window with blinds on the upper wall
    g.fillStyle = '#1b2833'; rr(g, 28, 22, 92, 78, 6); g.fill();
    var sky = g.createLinearGradient(32, 26, 32, 96);
    sky.addColorStop(0, kind === 'basement' ? '#3a2a22' : '#9fd4f2');
    sky.addColorStop(1, kind === 'basement' ? '#1c1410' : '#d7eef8');
    g.fillStyle = sky; g.fillRect(34, 28, 80, 66);
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2;
    for (var b = 0; b < 7; b++) { g.beginPath(); g.moveTo(34, 34 + b * 8); g.lineTo(114, 34 + b * 8); g.stroke(); }
    g.strokeStyle = '#dfe7ee'; g.lineWidth = 4; g.strokeRect(28, 22, 92, 78);

    // posted SOP / evidence sheet
    g.save(); g.translate(168, 36); g.rotate(0.04);
    g.fillStyle = '#f7f1df'; g.fillRect(0, 0, 62, 78);
    g.strokeStyle = '#c4b48a'; g.strokeRect(0.5, 0.5, 61, 77);
    g.fillStyle = '#b42318'; g.fillRect(0, 0, 62, 12);
    g.fillStyle = '#fff'; g.font = 'bold 8px sans-serif'; g.fillText('SOP', 22, 9);
    g.strokeStyle = '#8a7a58'; g.lineWidth = 1;
    for (var ln = 0; ln < 6; ln++) { g.beginPath(); g.moveTo(8, 22 + ln * 8); g.lineTo(54, 22 + ln * 8); g.stroke(); }
    g.restore();

    // outlet + scuff
    g.fillStyle = '#d9dee4'; rr(g, 214, 118, 18, 26, 3); g.fill();
    g.fillStyle = '#2a333c'; g.fillRect(219, 124, 3, 6); g.fillRect(226, 124, 3, 6);
    g.fillStyle = 'rgba(40,30,20,0.12)'; g.beginPath(); g.ellipse(70, 200, 28, 8, 0.2, 0, 7); g.fill();
    return c;
  }

  function doorTex(kind) {
    var c = wallTex(kind), g = c.getContext('2d');
    g.fillStyle = 'rgba(20,40,52,0.55)'; g.fillRect(48, 18, 160, 220);
    var glass = g.createLinearGradient(56, 26, 200, 220);
    glass.addColorStop(0, 'rgba(170,220,235,0.55)');
    glass.addColorStop(1, 'rgba(70,120,140,0.35)');
    g.fillStyle = glass; g.fillRect(58, 28, 140, 150);
    g.strokeStyle = '#d7e6ee'; g.lineWidth = 6; g.strokeRect(48, 18, 160, 220);
    g.fillStyle = '#c9a227'; g.beginPath(); g.arc(188, 140, 7, 0, 7); g.fill();
    g.fillStyle = '#f4efe2'; g.font = 'bold 14px sans-serif'; g.fillText('LAB', 108, 200);
    return c;
  }

  function floorTex(kind) {
    var c = canvas(256, 256), g = c.getContext('2d');
    var base = kind === 'basement' ? '#3a342e' : kind === 'stair' ? '#6a6258' : '#e2d3b4';
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = kind === 'floor3' ? 'rgba(90,70,40,0.28)' : 'rgba(0,0,0,0.28)';
    g.lineWidth = 2;
    for (var i = 0; i <= 256; i += 32) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
    }
    noise(g, 256, 256, 700, 0.08);
    if (kind === 'basement') {
      g.fillStyle = 'rgba(224,177,74,0.55)';
      for (var s = -256; s < 256; s += 28) {
        g.save(); g.translate(s, 0); g.rotate(-0.6); g.fillRect(0, 0, 10, 400); g.restore();
      }
    } else {
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.beginPath(); g.ellipse(80, 90, 50, 18, 0.3, 0, 7); g.fill();
    }
    return c;
  }

  function ceilTex(kind) {
    var c = canvas(256, 256), g = c.getContext('2d');
    g.fillStyle = kind === 'basement' ? '#1a1d22' : '#d5dde6';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = kind === 'basement' ? '#0c0e12' : '#b7c2ce';
    g.lineWidth = 3;
    for (var i = 0; i <= 256; i += 64) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
    }
    g.fillStyle = kind === 'basement' ? '#ffb59a' : '#fff8e0';
    g.fillRect(80, 80, 96, 28);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(84, 84, 88, 8);
    return c;
  }

  function buildTheme(kind) {
    return { wall: wallTex(kind), wallAlt: doorTex(kind), floor: floorTex(kind), ceiling: ceilTex(kind) };
  }

  Art.themes = { floor3: buildTheme('floor3'), stair: buildTheme('stair'), basement: buildTheme('basement') };
  Art.wall = Art.themes.floor3.wall;
  Art.wallAlt = Art.themes.floor3.wallAlt;
  Art.floor = Art.themes.floor3.floor;
  Art.ceiling = Art.themes.floor3.ceiling;

  function person(opt) {
    var c = canvas(160, 220), g = c.getContext('2d');
    var bob = opt.bob || 0, lean = opt.lean || 0;
    g.translate(80, 210 + bob);
    g.rotate(lean);
    // shadow
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(0, 4, 34, 8, 0, 0, 7); g.fill();
    // legs
    g.fillStyle = opt.pants; rr(g, -18, -52, 14, 50, 5); g.fill(); rr(g, 4, -52, 14, 50, 5); g.fill();
    g.fillStyle = '#1a1a1a'; rr(g, -20, -8, 18, 8, 3); g.fill(); rr(g, 2, -8, 18, 8, 3); g.fill();
    // torso
    g.fillStyle = opt.shirt; rr(g, -28, -118, 56, 70, 12); g.fill();
    if (opt.coat) { g.fillStyle = opt.coat; rr(g, -32, -120, 64, 78, 12); g.fill(); g.fillStyle = opt.shirt; g.fillRect(-6, -118, 12, 70); }
    if (opt.vest) { g.fillStyle = opt.vest; rr(g, -30, -112, 60, 52, 8); g.fill(); }
    // arms
    g.fillStyle = opt.skin; rr(g, -42, -112, 14, 48, 6); g.fill(); rr(g, 28, -112, 14, 48, 6); g.fill();
    // clipboard / papers
    if (opt.clipboard) {
      g.save(); g.translate(34, -78); g.rotate(opt.clipRot || -0.2);
      g.fillStyle = '#8a5a2b'; rr(g, 0, 0, 28, 38, 3); g.fill();
      g.fillStyle = '#f4efe2'; g.fillRect(3, 6, 22, 28);
      g.fillStyle = '#b42318'; g.fillRect(3, 6, 22, 5);
      g.restore();
    }
    // head
    g.fillStyle = opt.skin; g.beginPath(); g.ellipse(0, -142, 24, 28, 0, 0, 7); g.fill();
    // hair / hairnet
    if (opt.hairnet) {
      g.fillStyle = 'rgba(180,210,230,0.85)'; g.beginPath(); g.ellipse(0, -154, 26, 18, 0, Math.PI, 0); g.fill();
    } else {
      g.fillStyle = opt.hair; g.beginPath(); g.ellipse(0, -156, 25, 16, 0, Math.PI, 0.1); g.fill();
    }
    // brows + eyes — expressive
    g.strokeStyle = '#2a2118'; g.lineWidth = 2.4;
    var brow = opt.mood === 'panic' ? -6 : opt.mood === 'stern' ? 3 : opt.mood === 'eager' ? -3 : 0;
    g.beginPath(); g.moveTo(-16, -150 + brow); g.lineTo(-6, -148 - brow * 0.2); g.stroke();
    g.beginPath(); g.moveTo(16, -150 + brow); g.lineTo(6, -148 - brow * 0.2); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-10, -142, 6, opt.mood === 'panic' ? 7 : 5, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(10, -142, 6, opt.mood === 'panic' ? 7 : 5, 0, 0, 7); g.fill();
    g.fillStyle = '#1b2833'; g.beginPath(); g.arc(-9, -141, 2.6, 0, 7); g.fill(); g.beginPath(); g.arc(11, -141, 2.6, 0, 7); g.fill();
    if (opt.glasses) {
      g.strokeStyle = '#243040'; g.lineWidth = 2;
      g.strokeRect(-18, -148, 14, 12); g.strokeRect(4, -148, 14, 12);
      g.beginPath(); g.moveTo(-4, -142); g.lineTo(4, -142); g.stroke();
    }
    // mouth
    g.strokeStyle = '#7a3a32'; g.lineWidth = 2;
    g.beginPath();
    if (opt.mood === 'panic') { g.ellipse(0, -128, 6, 5, 0, 0, 7); }
    else if (opt.mood === 'stern') { g.moveTo(-8, -126); g.lineTo(8, -126); }
    else if (opt.mood === 'dead') { g.moveTo(-7, -124); g.quadraticCurveTo(0, -130, 7, -124); }
    else { g.moveTo(-8, -128); g.quadraticCurveTo(0, -122, 8, -128); }
    g.stroke();
    // sweat / reaction
    if (opt.mood === 'panic' || opt.mood === 'eager') {
      g.fillStyle = '#7ec8ff';
      g.beginPath(); g.ellipse(22, -150, 3, 5, 0.3, 0, 7); g.fill();
      g.beginPath(); g.ellipse(26, -140, 2.4, 4, 0.2, 0, 7); g.fill();
    }
    if (opt.badge) {
      g.fillStyle = '#f4efe2'; rr(g, -10, -108, 20, 12, 2); g.fill();
      g.fillStyle = '#b42318'; g.font = 'bold 7px sans-serif'; g.fillText(opt.badge, -8, -99);
    }
    return c;
  }

  function auditorSet(cfg) {
    var walk = [0, 1, 2, 3].map(function (i) {
      return person(Object.assign({}, cfg, { bob: (i % 2) ? -3 : 0, lean: (i - 1.5) * 0.03, mood: cfg.mood }));
    });
    var attack = [0, 1].map(function (i) {
      return person(Object.assign({}, cfg, { lean: i ? 0.12 : -0.06, clipRot: i ? -0.7 : -0.1, mood: 'stern', bob: i ? -2 : 0 }));
    });
    var die = [0, 1, 2, 3, 4].map(function (i) {
      return person(Object.assign({}, cfg, { lean: 0.15 * i, bob: i * 6, mood: 'dead', clipboard: i < 3 }));
    });
    return { walk: walk, attack: attack, die: die };
  }

  Art.auditors = Art.auditors || {};
  Art.auditors.junior = auditorSet({
    skin: '#f0c7a0', hair: '#3a2a1a', shirt: '#d9e7f2', pants: '#2c3d55', coat: '#eef3f7',
    clipboard: true, mood: 'eager', badge: 'JR', glasses: false
  });
  Art.auditors.senior = auditorSet({
    skin: '#d7a57a', hair: '#2a2420', shirt: '#c5d0c8', pants: '#243044', coat: '#dfe6ea',
    clipboard: true, mood: 'stern', badge: 'SR', glasses: true
  });
  Art.auditors.inspector = auditorSet({
    skin: '#c48a62', hair: '#1a1614', shirt: '#1d2a3a', pants: '#121820', coat: '#243044',
    clipboard: true, mood: 'stern', badge: 'IG', glasses: true
  });
  Art.auditor = Art.auditors.junior;

  function staffSet(cfg) {
    var walk = [0, 1].map(function (i) { return person(Object.assign({}, cfg, { bob: i ? -2 : 0, mood: 'ok' })); });
    var panic = [0, 1, 2].map(function (i) { return person(Object.assign({}, cfg, { bob: -4 - i, lean: (i - 1) * 0.08, mood: 'panic' })); });
    return { walk: walk, panic: panic };
  }
  var pink = staffSet({ skin: '#e8b892', hair: '#5a2a22', shirt: '#2a2a2a', pants: '#334155', vest: '#ff5aa5', hairnet: true, mood: 'ok' });
  var coat = staffSet({ skin: '#c98b62', hair: '#1f1a16', shirt: '#dfe7ee', pants: '#3b4a5c', coat: '#f4f7fb', hairnet: true, mood: 'ok' });
  var hi = staffSet({ skin: '#f0c7a0', hair: '#3d2a18', shirt: '#1f2933', pants: '#334155', vest: '#d6ff4a', hairnet: false, mood: 'ok' });
  Art.friendlies = Art.friendlies || {};
  Art.friendlies.worker_pink = pink;
  Art.friendlies.worker_coat = coat;
  Art.friendlies.worker_hi = hi;
  var variants = [];
  var skins = ['#f0c7a0', '#e0b089', '#c98b62', '#8d5a3a', '#f3d2b3'];
  var hairs = ['#1f1a16', '#3d2a18', '#6a3a22', '#c9a227', '#2a2420'];
  for (var v = 0; v < 12; v++) {
    variants.push(staffSet({
      skin: skins[v % skins.length], hair: hairs[v % hairs.length],
      shirt: v % 2 ? '#dfe7ee' : '#2a3340', pants: '#334155',
      coat: v % 3 === 0 ? '#f4f7fb' : null, vest: v % 3 === 1 ? '#ff5aa5' : v % 3 === 2 ? '#d6ff4a' : null,
      hairnet: v % 2 === 0, mood: 'ok'
    }));
  }
  Art.friendlies.variants = variants;

  function face(mood) {
    var c = canvas(96, 96), g = c.getContext('2d');
    g.fillStyle = '#1a2733'; rr(g, 0, 0, 96, 96, 12); g.fill();
    g.fillStyle = '#f0c7a0'; g.beginPath(); g.ellipse(48, 52, 28, 32, 0, 0, 7); g.fill();
    g.fillStyle = '#2a2118'; g.beginPath(); g.ellipse(48, 28, 28, 16, 0, Math.PI, 0.1); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(38, 50, 7, mood === 'bad' ? 8 : 6, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(58, 50, 7, mood === 'bad' ? 8 : 6, 0, 0, 7); g.fill();
    g.fillStyle = '#1b2833'; g.beginPath(); g.arc(39, 51, 3, 0, 7); g.fill(); g.beginPath(); g.arc(59, 51, 3, 0, 7); g.fill();
    g.strokeStyle = '#7a3a32'; g.lineWidth = 2.5; g.beginPath();
    if (mood === 'good') { g.moveTo(36, 66); g.quadraticCurveTo(48, 76, 60, 66); }
    else if (mood === 'ok') { g.moveTo(38, 68); g.lineTo(58, 68); }
    else { g.moveTo(36, 72); g.quadraticCurveTo(48, 64, 60, 72); }
    g.stroke();
    if (mood === 'bad') { g.fillStyle = '#7ec8ff'; g.beginPath(); g.ellipse(70, 40, 3, 5, 0, 0, 7); g.fill(); }
    return c;
  }
  Art.face = [face('good'), face('ok'), face('bad'), face('bad')];

  function paperDoc() {
    var c = canvas(96, 112), g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(48, 104, 28, 6, 0, 0, 7); g.fill();
    g.fillStyle = '#f7f1df'; rr(g, 16, 8, 64, 88, 4); g.fill();
    g.strokeStyle = '#c4b48a'; g.stroke();
    g.fillStyle = '#b42318'; g.fillRect(16, 8, 64, 14);
    g.fillStyle = '#fff'; g.font = 'bold 9px sans-serif'; g.fillText('UNSIGNED', 24, 19);
    g.strokeStyle = '#8a7a58';
    for (var i = 0; i < 6; i++) { g.beginPath(); g.moveTo(24, 34 + i * 9); g.lineTo(70, 34 + i * 9); g.stroke(); }
    g.fillStyle = '#b42318'; g.font = 'bold 11px sans-serif'; g.fillText('483?', 34, 90);
    return c;
  }
  function glassDoc() {
    var c = canvas(96, 112), g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(48, 104, 26, 6, 0, 0, 7); g.fill();
    var gl = g.createLinearGradient(30, 20, 66, 96);
    gl.addColorStop(0, 'rgba(190,230,255,0.9)'); gl.addColorStop(1, 'rgba(90,150,190,0.7)');
    g.fillStyle = gl; rr(g, 30, 28, 36, 68, 8); g.fill();
    g.strokeStyle = '#d7eef8'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#7ec8ff'; g.fillRect(34, 58, 28, 30);
    g.fillStyle = '#b42318'; g.font = 'bold 10px sans-serif'; g.fillText('???', 38, 22);
    return c;
  }
  Art.cache = Art.cache || {};
  Art.cache.doc = paperDoc();
  Art.cache.glass = glassDoc();

  function station() {
    var c = canvas(140, 160), g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(70, 150, 40, 8, 0, 0, 7); g.fill();
    g.fillStyle = '#2f6f78'; rr(g, 28, 48, 84, 96, 8); g.fill();
    g.fillStyle = '#1d3d48'; g.fillRect(36, 58, 68, 18);
    g.fillStyle = '#f4efe2'; g.font = 'bold 11px sans-serif'; g.fillText('SHRED', 50, 71);
    g.fillStyle = '#46c6b6'; g.fillRect(40, 88, 60, 8);
    g.fillStyle = '#0e1a20'; g.fillRect(48, 108, 44, 22);
    return c;
  }
  Art.station = station();

  function reaction(kind) {
    var c = canvas(64, 64), g = c.getContext('2d');
    g.fillStyle = kind === 'alert' ? '#b42318' : '#1d4e89';
    g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 32px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(kind === 'alert' ? '!' : '?', 32, 34);
    return c;
  }
  Art.reaction = { alert: reaction('alert'), ask: reaction('ask') };

  window.GameArt = Art;
})();
