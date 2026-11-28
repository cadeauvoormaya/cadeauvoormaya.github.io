/*
 * Speelbaar nonogram in de browser.
 * Gebruik: NonogramSpel({ puzzel: window.PUZZEL, kamer: 1, bord: el, ... })
 * De oplossing wordt niet opgeslagen in de code: ze wordt bij het laden
 * berekend uit de aanwijzingen.
 */
window.NonogramSpel = function (opt) {
  'use strict';
  var N = window.Nonogram, P = opt.puzzel, n = P.size;
  var LEEG = 0, VOL = 1, KRUIS = 2;

  var sol = N.solve(P.rows, P.cols, N.applyGivens(N.emptyState(n, n), P.givens)).grid;

  var sleutel = 'nonogram:' + opt.kamer + ':' + hash(JSON.stringify([P.rows, P.cols]));
  var opgeslagen = window.ESCAPE.opslag.get(sleutel);
  var st, hints = 0, zoom = 1;
  var vast = {};
  P.givens.forEach(function (g) { vast[g[0] * n + g[1]] = g[2] === 1 ? VOL : KRUIS; });

  if (opgeslagen && opgeslagen.st && opgeslagen.st.length === n * n) {
    st = opgeslagen.st; hints = opgeslagen.hints || 0; zoom = opgeslagen.zoom || 1;
  } else {
    st = new Array(n * n).fill(LEEG);
  }
  Object.keys(vast).forEach(function (i) { st[i] = vast[i]; });

  var undo = [], modus = VOL, klaar = false;

  // ---------- Bord opbouwen ----------
  var bord = opt.bord, cellen = [], rKlues = [], cKlues = [];
  bord.innerHTML = '';
  bord.style.gridTemplateColumns = 'auto repeat(' + n + ', var(--cell))';
  bord.appendChild(div('corner'));
  for (var c = 0; c < n; c++) {
    var cc = div('cclue');
    cc.innerHTML = (P.cols[c].length ? P.cols[c] : [0]).map(function (x) { return '<span>' + x + '</span>'; }).join('');
    bord.appendChild(cc); cKlues.push(cc);
  }
  for (var r = 0; r < n; r++) {
    var rc = div('rclue');
    rc.innerHTML = (P.rows[r].length ? P.rows[r] : [0]).map(function (x) { return '<span>' + x + '</span>'; }).join('');
    bord.appendChild(rc); rKlues.push(rc);
    for (var c2 = 0; c2 < n; c2++) {
      var cls = 'cell';
      if (c2 === 0) cls += ' c0';
      if (r === 0) cls += ' r0';
      if (c2 === n - 1) cls += ' cl'; else if (c2 % 5 === 4) cls += ' c5';
      if (r === n - 1) cls += ' rl'; else if (r % 5 === 4) cls += ' r5';
      if (vast[r * n + c2] !== undefined) cls += ' given';
      var el = div(cls); el.dataset.i = r * n + c2;
      bord.appendChild(el); cellen.push(el);
    }
  }

  function div(cls) { var d = document.createElement('div'); d.className = cls; return d; }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

  // ---------- Grootte ----------
  function maxLen(arr) { return arr.reduce(function (m, a) { return Math.max(m, a.length || 1); }, 1); }
  var rijKlueBreedte = maxLen(P.rows), kolKlueHoogte = maxLen(P.cols);
  function pasGrootteAan() {
    var beschikbaar = opt.papier.clientWidth - 30;
    var basis = Math.floor(beschikbaar / (n + rijKlueBreedte * 0.95 + 0.6));
    basis = Math.max(11, Math.min(26, basis));
    bord.style.setProperty('--cell', basis + 'px');
    // Meet de echte breedte (aanwijzingen inbegrepen) en verklein tot het past.
    for (var poging = 0; poging < 4 && bord.offsetWidth > beschikbaar && basis > 9; poging++) {
      basis = Math.max(9, Math.floor(basis * beschikbaar / bord.offsetWidth));
      bord.style.setProperty('--cell', basis + 'px');
    }
    bord.style.setProperty('--cell', Math.max(9, Math.round(basis * zoom)) + 'px');
  }
  window.addEventListener('resize', pasGrootteAan);

  // ---------- Tekenen ----------
  function tekenCel(i) {
    var el = cellen[i];
    el.classList.toggle('f', st[i] === VOL);
    el.classList.toggle('x', st[i] === KRUIS);
  }
  function rijKlopt(r) {
    var lijn = []; for (var c = 0; c < n; c++) lijn.push(st[r * n + c] === VOL ? 1 : 0);
    return N.lineClue(lijn).join(',') === P.rows[r].join(',');
  }
  function kolKlopt(c) {
    var lijn = []; for (var r = 0; r < n; r++) lijn.push(st[r * n + c] === VOL ? 1 : 0);
    return N.lineClue(lijn).join(',') === P.cols[c].join(',');
  }
  function tekenKlues(r, c) {
    if (r !== undefined) rKlues[r].classList.toggle('ok', rijKlopt(r));
    if (c !== undefined) cKlues[c].classList.toggle('ok', kolKlopt(c));
  }
  function tekenAlles() {
    for (var i = 0; i < n * n; i++) tekenCel(i);
    for (var k = 0; k < n; k++) tekenKlues(k, k);
    status();
  }
  function status(tekst) {
    var rijenOk = 0; for (var r = 0; r < n; r++) if (rKlues[r].classList.contains('ok')) rijenOk++;
    opt.status.textContent = tekst || (rijenOk + '/' + n + ' rijen kloppen' + (hints ? ' · ' + hints + ' hint' + (hints > 1 ? 's' : '') : ''));
  }

  function bewaar() { window.ESCAPE.opslag.set(sleutel, { st: st, hints: hints, zoom: zoom }); }

  function zet(i, waarde, slag) {
    if (vast[i] !== undefined || st[i] === waarde) return;
    if (slag) slag.push([i, st[i]]);
    st[i] = waarde; tekenCel(i);
    tekenKlues(Math.floor(i / n), i % n);
  }

  function naWijziging() {
    status(); bewaar(); controleerOpgelost();
  }

  function controleerOpgelost() {
    if (klaar) return;
    for (var i = 0; i < n * n; i++) if ((st[i] === VOL) !== (sol[Math.floor(i / n)][i % n] === 1)) return;
    klaar = true;
    bord.classList.add('done');
    if (opt.opgelost) opt.opgelost(sol, hints);
  }

  // ---------- Invoer (muis + touch) ----------
  var slag = null, start = null, startWaarde, doel, as = null, laatste = null;
  function celOnder(e) {
    var el = document.elementFromPoint(e.clientX, e.clientY);
    return el && el.dataset && el.dataset.i !== undefined && el.classList.contains('cell') ? +el.dataset.i : null;
  }
  bord.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  bord.addEventListener('pointerdown', function (e) {
    if (klaar) return;
    var i = celOnder(e); if (i === null || vast[i] !== undefined) return;
    e.preventDefault();
    try { bord.setPointerCapture(e.pointerId); } catch (err) {}
    var gewenst = (e.button === 2 || modus === KRUIS) ? KRUIS : VOL;
    startWaarde = st[i];
    doel = st[i] === gewenst ? LEEG : gewenst;
    slag = []; start = i; as = null; laatste = i;
    zet(i, doel, slag);
  });
  bord.addEventListener('pointermove', function (e) {
    var i = celOnder(e);
    markeerKlues(i);
    if (!slag || i === null || i === laatste) return;
    var r0 = Math.floor(start / n), c0 = start % n, r = Math.floor(i / n), c = i % n;
    if (!as) as = (r === r0) ? 'rij' : (c === c0 ? 'kol' : (Math.abs(c - c0) >= Math.abs(r - r0) ? 'rij' : 'kol'));
    var van, tot, k;
    if (as === 'rij') { van = Math.min(c0, c); tot = Math.max(c0, c); for (k = van; k <= tot; k++) verf(r0 * n + k); }
    else { van = Math.min(r0, r); tot = Math.max(r0, r); for (k = van; k <= tot; k++) verf(k * n + c0); }
    laatste = i;
  });
  function verf(i) { if (st[i] === startWaarde || st[i] === doel) zet(i, doel, slag); }
  function stopSlag() {
    if (!slag) return;
    if (slag.length) { undo.push(slag); opt.knoppen.terug.disabled = false; }
    slag = null; naWijziging();
  }
  bord.addEventListener('pointerup', stopSlag);
  bord.addEventListener('pointercancel', stopSlag);
  bord.addEventListener('pointerleave', function () { markeerKlues(null); });

  var hlR = null, hlC = null;
  function markeerKlues(i) {
    if (hlR !== null) { rKlues[hlR].classList.remove('hl'); cKlues[hlC].classList.remove('hl'); hlR = hlC = null; }
    if (i === null || i === undefined) return;
    hlR = Math.floor(i / n); hlC = i % n;
    rKlues[hlR].classList.add('hl'); cKlues[hlC].classList.add('hl');
  }

  // ---------- Knoppen ----------
  var K = opt.knoppen;
  function zetModus(m) {
    modus = m;
    K.vullen.setAttribute('aria-pressed', m === VOL);
    K.kruis.setAttribute('aria-pressed', m === KRUIS);
  }
  K.vullen.onclick = function () { zetModus(VOL); };
  K.kruis.onclick = function () { zetModus(KRUIS); };
  K.terug.disabled = true;
  K.terug.onclick = function () {
    var s = undo.pop(); if (!s || klaar) return;
    for (var j = s.length - 1; j >= 0; j--) { st[s[j][0]] = s[j][1]; tekenCel(s[j][0]); tekenKlues(Math.floor(s[j][0] / n), s[j][0] % n); }
    K.terug.disabled = !undo.length; naWijziging();
  };
  K.plus.onclick = function () { zoom = Math.min(2.5, zoom * 1.2); pasGrootteAan(); bewaar(); };
  K.min.onclick = function () { zoom = Math.max(0.5, zoom / 1.2); pasGrootteAan(); bewaar(); };

  function fouten() {
    var f = [];
    for (var i = 0; i < n * n; i++) {
      var moet = sol[Math.floor(i / n)][i % n];
      if ((st[i] === VOL && moet === 0) || (st[i] === KRUIS && moet === 1)) f.push(i);
    }
    return f;
  }
  K.controleer.onclick = function () {
    if (klaar) return;
    var f = fouten();
    f.forEach(function (i) { cellen[i].classList.add('wrong'); });
    setTimeout(function () { f.forEach(function (i) { cellen[i].classList.remove('wrong'); }); }, 2600);
    status(f.length ? (f.length === 1 ? '1 vakje klopt niet' : f.length + ' vakjes kloppen niet') : 'Alles wat je hebt ingevuld klopt ✓');
    setTimeout(function () { status(); }, 3000);
  };

  K.hint.onclick = function () {
    if (klaar) return;
    hints++;
    var f = fouten(), i;
    if (f.length) {
      i = f[Math.floor(Math.random() * f.length)];
      zet(i, st[i] === VOL ? KRUIS : VOL, null);
      flits(i);
      status('Dit vakje was fout, ik heb het verbeterd');
    } else {
      // Zoek een vakje dat je nu logisch kunt afleiden uit één rij of kolom.
      var kennis = [], r, c;
      for (r = 0; r < n; r++) { var rij = []; for (c = 0; c < n; c++) { var v = st[r * n + c]; rij.push(v === VOL ? 1 : v === KRUIS ? 0 : -1); } kennis.push(rij); }
      var kandidaten = [];
      for (r = 0; r < n; r++) {
        var uit = N.solveLine(kennis[r], P.rows[r]);
        for (c = 0; c < n; c++) if (uit && kennis[r][c] === -1 && uit[c] !== -1) kandidaten.push([r * n + c, uit[c], 'r', r]);
      }
      for (c = 0; c < n; c++) {
        var kol = []; for (r = 0; r < n; r++) kol.push(kennis[r][c]);
        var uit2 = N.solveLine(kol, P.cols[c]);
        for (r = 0; r < n; r++) if (uit2 && kol[r] === -1 && uit2[r] !== -1) kandidaten.push([r * n + c, uit2[r], 'k', c]);
      }
      var vol = kandidaten.filter(function (k) { return k[1] === 1; });
      var keuze = (vol.length ? vol : kandidaten)[Math.floor(Math.random() * (vol.length || kandidaten.length))];
      if (!keuze) { hints--; return; }
      i = keuze[0];
      zet(i, keuze[1] === 1 ? VOL : KRUIS, null);
      flits(i);
      var klue = keuze[2] === 'r' ? rKlues[keuze[3]] : cKlues[keuze[3]];
      klue.classList.add('hl'); setTimeout(function () { klue.classList.remove('hl'); }, 1600);
      status('Kijk eens naar de oplichtende ' + (keuze[2] === 'r' ? 'rij' : 'kolom'));
    }
    undo = []; K.terug.disabled = true;
    setTimeout(function () { status(); }, 3500);
    bewaar(); controleerOpgelost();
  };
  function flits(i) { cellen[i].classList.remove('flash'); void cellen[i].offsetWidth; cellen[i].classList.add('flash'); cellen[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); }

  var resetKlaar = false, resetTimer;
  K.opnieuw.onclick = function () {
    if (!resetKlaar) {
      resetKlaar = true; K.opnieuw.textContent = 'Zeker? Klik nogmaals';
      resetTimer = setTimeout(function () { resetKlaar = false; K.opnieuw.textContent = 'Opnieuw'; }, 3000);
      return;
    }
    clearTimeout(resetTimer); resetKlaar = false; K.opnieuw.textContent = 'Opnieuw';
    for (var i = 0; i < n * n; i++) st[i] = vast[i] !== undefined ? vast[i] : LEEG;
    undo = []; K.terug.disabled = true; tekenAlles(); bewaar();
  };

  zetModus(VOL);
  pasGrootteAan();
  tekenAlles();
  controleerOpgelost();

  return { oplossing: sol };
};

// Tekent een raster als QR-code (met witte rand) op een canvas.
window.tekenQR = function (canvas, grid) {
  var n = grid.length, rand = 4, schaal = 12, maat = (n + rand * 2) * schaal;
  canvas.width = canvas.height = maat;
  var ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, maat, maat);
  ctx.fillStyle = '#000';
  for (var r = 0; r < n; r++) for (var c = 0; c < n; c++)
    if (grid[r][c] === 1) ctx.fillRect((c + rand) * schaal, (r + rand) * schaal, schaal, schaal);
};
