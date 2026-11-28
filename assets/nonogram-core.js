/*
 * Nonogram-kern: aanwijzingen berekenen, logisch oplossen (regel per regel),
 * en een QR-code omzetten naar een puzzel met één unieke oplossing.
 * Werkt in de browser (window.Nonogram) en in Node (require).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Nonogram = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var UNKNOWN = -1, EMPTY = 0, FILLED = 1;

  function lineClue(cells) {
    var clue = [], run = 0;
    for (var i = 0; i < cells.length; i++) {
      if (cells[i] === FILLED) run++;
      else if (run) { clue.push(run); run = 0; }
    }
    if (run) clue.push(run);
    return clue;
  }

  function cluesFromGrid(grid) {
    var n = grid.length, m = grid[0].length, rows = [], cols = [];
    for (var r = 0; r < n; r++) rows.push(lineClue(grid[r]));
    for (var c = 0; c < m; c++) {
      var col = [];
      for (var r2 = 0; r2 < n; r2++) col.push(grid[r2][c]);
      cols.push(lineClue(col));
    }
    return { rows: rows, cols: cols };
  }

  // Bepaalt voor één regel welke cellen zeker gevuld / zeker leeg zijn.
  // Geeft null terug bij een tegenstrijdigheid.
  function solveLine(cells, clue) {
    var n = cells.length, k = clue.length, i, j;
    var emp = new Array(n + 1); emp[0] = 0;           // # cellen zeker leeg in [0,x)
    for (i = 0; i < n; i++) emp[i + 1] = emp[i] + (cells[i] === EMPTY ? 1 : 0);
    var canFillRange = function (a, b) { return emp[b] - emp[a] === 0; };
    var canEmpty = function (p) { return cells[p] !== FILLED; };

    // F[i][j]: prefix [0,i) bevat precies blokken 0..j-1
    var F = [], B = [];
    for (i = 0; i <= n; i++) { F.push(new Array(k + 1).fill(false)); B.push(new Array(k + 2).fill(false)); }
    F[0][0] = true;
    for (i = 1; i <= n; i++) {
      for (j = 0; j <= k; j++) {
        var ok = F[i - 1][j] && canEmpty(i - 1);
        if (!ok && j > 0) {
          var L = clue[j - 1], s = i - L;
          if (s >= 0 && canFillRange(s, i)) {
            if (s === 0) ok = (j === 1);
            else ok = canEmpty(s - 1) && F[s - 1][j - 1];
          }
        }
        F[i][j] = ok;
      }
    }
    // B[i][j]: suffix [i,n) bevat precies blokken j..k-1
    B[n][k] = true;
    for (i = n - 1; i >= 0; i--) {
      for (j = k; j >= 0; j--) {
        var ok2 = B[i + 1][j] && canEmpty(i);
        if (!ok2 && j < k) {
          var L2 = clue[j], e = i + L2;
          if (e <= n && canFillRange(i, e)) {
            if (e === n) ok2 = (j === k - 1);
            else ok2 = canEmpty(e) && B[e + 1][j + 1];
          }
        }
        B[i][j] = ok2;
      }
    }
    if (!F[n][k]) return null;

    var mayEmpty = new Array(n).fill(false), fillDiff = new Array(n + 1).fill(0);
    for (i = 0; i < n; i++) {
      if (!canEmpty(i)) continue;
      for (j = 0; j <= k; j++) if (F[i][j] && B[i + 1][j]) { mayEmpty[i] = true; break; }
    }
    for (j = 0; j < k; j++) {
      var len = clue[j];
      for (var s2 = 0; s2 + len <= n; s2++) {
        if (!canFillRange(s2, s2 + len)) continue;
        var pre = s2 === 0 ? j === 0 : (canEmpty(s2 - 1) && F[s2 - 1][j]);
        if (!pre) continue;
        var e2 = s2 + len;
        var post = e2 === n ? j === k - 1 : (canEmpty(e2) && B[e2 + 1][j + 1]);
        if (!post) continue;
        fillDiff[s2]++; fillDiff[e2]--;
      }
    }
    var out = new Array(n), acc = 0;
    for (i = 0; i < n; i++) {
      acc += fillDiff[i];
      var mf = acc > 0, me = mayEmpty[i];
      if (!mf && !me) return null;
      out[i] = mf && me ? UNKNOWN : (mf ? FILLED : EMPTY);
    }
    return out;
  }

  // Lost zo ver mogelijk op met regel-logica. state wordt gekopieerd.
  function solve(rows, cols, state) {
    var n = rows.length, m = cols.length, r, c;
    var g = state ? state.map(function (row) { return row.slice(); }) : null;
    if (!g) { g = []; for (r = 0; r < n; r++) g.push(new Array(m).fill(UNKNOWN)); }
    var rowDirty = new Array(n).fill(true), colDirty = new Array(m).fill(true), changed = true;
    while (changed) {
      changed = false;
      for (r = 0; r < n; r++) {
        if (!rowDirty[r]) continue; rowDirty[r] = false;
        var res = solveLine(g[r], rows[r]);
        if (!res) return { grid: g, contradiction: true, unknown: -1 };
        for (c = 0; c < m; c++) if (res[c] !== g[r][c]) { g[r][c] = res[c]; colDirty[c] = true; changed = true; }
      }
      for (c = 0; c < m; c++) {
        if (!colDirty[c]) continue; colDirty[c] = false;
        var col = []; for (r = 0; r < n; r++) col.push(g[r][c]);
        var res2 = solveLine(col, cols[c]);
        if (!res2) return { grid: g, contradiction: true, unknown: -1 };
        for (r = 0; r < n; r++) if (res2[r] !== g[r][c]) { g[r][c] = res2[r]; rowDirty[r] = true; changed = true; }
      }
    }
    var unknown = 0;
    for (r = 0; r < n; r++) for (c = 0; c < m; c++) if (g[r][c] === UNKNOWN) unknown++;
    return { grid: g, contradiction: false, unknown: unknown };
  }

  function rng(seed) {
    var s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }

  function emptyState(n, m) { var g = []; for (var r = 0; r < n; r++) g.push(new Array(m).fill(UNKNOWN)); return g; }
  function applyGivens(state, givens) { givens.forEach(function (gv) { state[gv[0]][gv[1]] = gv[2]; }); return state; }

  // Voegt zo weinig mogelijk "gratis" cellen toe tot de puzzel logisch oplosbaar is.
  function makePuzzle(solution, opts) {
    opts = opts || {};
    var n = solution.length, m = solution[0].length;
    var clues = cluesFromGrid(solution);
    var givens = (opts.preGivens || []).slice();
    var rand = rng(opts.seed || 12345), sample = opts.sample || 40;
    var res = solve(clues.rows, clues.cols, applyGivens(emptyState(n, m), givens));
    while (res.unknown > 0) {
      var unk = [];
      for (var r = 0; r < n; r++) for (var c = 0; c < m; c++) if (res.grid[r][c] === UNKNOWN) unk.push([r, c]);
      for (var i = unk.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = unk[i]; unk[i] = unk[j]; unk[j] = t; }
      var best = null, bestRes = null;
      // Voorkeur voor gevulde cellen als hint: die zijn duidelijker.
      var cand = unk.filter(function (p) { return solution[p[0]][p[1]] === FILLED; }).slice(0, sample);
      if (!cand.length) cand = unk.slice(0, sample);
      for (var q = 0; q < cand.length; q++) {
        var p = cand[q], st = res.grid.map(function (row) { return row.slice(); });
        st[p[0]][p[1]] = solution[p[0]][p[1]];
        var rr = solve(clues.rows, clues.cols, st);
        if (!bestRes || rr.unknown < bestRes.unknown) { best = p; bestRes = rr; }
      }
      givens.push([best[0], best[1], solution[best[0]][best[1]]]);
      res = bestRes;
    }
    return { size: n, rows: clues.rows, cols: clues.cols, givens: givens };
  }

  function finderGivens(solution) {
    var n = solution.length, out = [];
    var add = function (r0, c0) {
      for (var r = r0; r < r0 + 8; r++) for (var c = c0; c < c0 + 8; c++)
        if (r >= 0 && c >= 0 && r < n && c < n) out.push([r, c, solution[r][c]]);
    };
    add(0, 0); add(0, n - 8); add(n - 8, 0);
    return out;
  }

  // Maakt de QR-matrix met de qrcode-generator bibliotheek (window.qrcode of require).
  function qrMatrix(qrcodeLib, text, ecc, mask) {
    var qr = qrcodeLib(0, ecc);
    qr.forcedMask = mask;
    qr.addData(text, 'Byte');
    qr.make();
    var n = qr.getModuleCount(), g = [];
    for (var r = 0; r < n; r++) { var row = []; for (var c = 0; c < n; c++) row.push(qr.isDark(r, c) ? FILLED : EMPTY); g.push(row); }
    return g;
  }

  // Probeert alle foutcorrectieniveaus en maskers, kiest de kleinste/makkelijkst op te lossen variant.
  function puzzleFromUrl(qrcodeLib, url, opts) {
    opts = opts || {};
    var levels = opts.levels || ['L', 'M'], best = null;
    levels.forEach(function (ecc) {
      for (var mask = 0; mask < 8; mask++) {
        var sol = qrMatrix(qrcodeLib, url, ecc, mask);
        var pre = opts.finderHint ? finderGivens(sol) : [];
        var pz = makePuzzle(sol, { preGivens: pre, seed: 1000 + mask, sample: opts.sample });
        var extra = pz.givens.length - pre.length;
        var score = pz.size * 10000 + extra;
        if (!best || score < best.score) best = { score: score, puzzle: pz, solution: sol, ecc: ecc, mask: mask, extraGivens: extra };
      }
    });
    return best;
  }

  return {
    UNKNOWN: UNKNOWN, EMPTY: EMPTY, FILLED: FILLED,
    lineClue: lineClue, cluesFromGrid: cluesFromGrid, solveLine: solveLine, solve: solve,
    emptyState: emptyState, applyGivens: applyGivens, makePuzzle: makePuzzle,
    finderGivens: finderGivens, qrMatrix: qrMatrix, puzzleFromUrl: puzzleFromUrl
  };
});
