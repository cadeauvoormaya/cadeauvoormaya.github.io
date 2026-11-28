/*
 * Kleine schaakmotor: zetten genereren, schaak/mat herkennen en
 * "mat in n" zoeken. Geen rokade of en passant (niet nodig voor de puzzel).
 * Werkt in de browser (window.Schaak) en in Node (module.exports).
 */
(function (root) {
  'use strict';

  // Veld 0 = a8, 7 = h8, 56 = a1, 63 = h1.
  var N_OFF = [-17, -15, -10, -6, 6, 10, 15, 17];
  var K_DIR = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  var R_DIR = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  var B_DIR = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

  function wit(p) { return p >= 'A' && p <= 'Z'; }
  function kleur(p) { return p === '.' ? null : (wit(p) ? 'w' : 'b'); }

  function vanFEN(fen) {
    var d = fen.split(' '), bord = [];
    d[0].split('/').forEach(function (rij) {
      for (var i = 0; i < rij.length; i++) {
        var ch = rij[i];
        if (ch >= '1' && ch <= '8') for (var k = 0; k < +ch; k++) bord.push('.');
        else bord.push(ch);
      }
    });
    return { b: bord, zet: d[1] || 'w' };
  }

  function naarFEN(pos) {
    var s = '';
    for (var r = 0; r < 8; r++) {
      var leeg = 0;
      for (var c = 0; c < 8; c++) {
        var p = pos.b[r * 8 + c];
        if (p === '.') leeg++;
        else { if (leeg) { s += leeg; leeg = 0; } s += p; }
      }
      if (leeg) s += leeg;
      if (r < 7) s += '/';
    }
    return s + ' ' + pos.zet;
  }

  function veldNaam(i) { return 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8)); }
  function veldNr(s) { return (8 - +s[1]) * 8 + 'abcdefgh'.indexOf(s[0]); }

  // Wordt veld sq aangevallen door kleur k?
  function aangevallen(b, sq, k) {
    var r = Math.floor(sq / 8), c = sq % 8, i, rr, cc, p;
    var W = k === 'w';
    // pionnen
    var pr = W ? r + 1 : r - 1;
    if (pr >= 0 && pr < 8) {
      for (i = -1; i <= 1; i += 2) {
        cc = c + i;
        if (cc >= 0 && cc < 8 && b[pr * 8 + cc] === (W ? 'P' : 'p')) return true;
      }
    }
    // paarden
    var paard = W ? 'N' : 'n';
    for (i = 0; i < 8; i++) {
      var t = sq + N_OFF[i];
      if (t < 0 || t > 63) continue;
      if (Math.abs((t % 8) - c) > 2) continue;
      if (b[t] === paard) return true;
    }
    // koning
    var koning = W ? 'K' : 'k';
    for (i = 0; i < 8; i++) {
      rr = r + K_DIR[i][0]; cc = c + K_DIR[i][1];
      if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === koning) return true;
    }
    // lijnen
    function straal(dirs, stukken) {
      for (var j = 0; j < dirs.length; j++) {
        rr = r + dirs[j][0]; cc = c + dirs[j][1];
        while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
          p = b[rr * 8 + cc];
          if (p !== '.') { if (stukken.indexOf(p) >= 0) return true; break; }
          rr += dirs[j][0]; cc += dirs[j][1];
        }
      }
      return false;
    }
    if (straal(R_DIR, W ? 'RQ' : 'rq')) return true;
    if (straal(B_DIR, W ? 'BQ' : 'bq')) return true;
    return false;
  }

  function koningVeld(b, k) { return b.indexOf(k === 'w' ? 'K' : 'k'); }
  function schaak(pos) { return aangevallen(pos.b, koningVeld(pos.b, pos.zet), pos.zet === 'w' ? 'b' : 'w'); }

  function pseudo(pos) {
    var b = pos.b, k = pos.zet, z = [], W = k === 'w';
    for (var sq = 0; sq < 64; sq++) {
      var p = b[sq];
      if (p === '.' || kleur(p) !== k) continue;
      var r = Math.floor(sq / 8), c = sq % 8, t = p.toUpperCase();
      var voeg = function (naar) {
        var nr = Math.floor(naar / 8);
        if ((p === 'P' && nr === 0) || (p === 'p' && nr === 7)) z.push({ van: sq, naar: naar, promo: W ? 'Q' : 'q' });
        else z.push({ van: sq, naar: naar });
      };
      if (t === 'P') {
        var d = W ? -1 : 1, nr = r + d;
        if (nr >= 0 && nr < 8) {
          if (b[nr * 8 + c] === '.') {
            voeg(nr * 8 + c);
            var start = W ? 6 : 1;
            if (r === start && b[(r + 2 * d) * 8 + c] === '.') voeg((r + 2 * d) * 8 + c);
          }
          for (var i = -1; i <= 1; i += 2) {
            var cc = c + i;
            if (cc < 0 || cc > 7) continue;
            var q = b[nr * 8 + cc];
            if (q !== '.' && kleur(q) !== k) voeg(nr * 8 + cc);
          }
        }
      } else if (t === 'N') {
        for (var j = 0; j < 8; j++) {
          var n = sq + N_OFF[j];
          if (n < 0 || n > 63 || Math.abs((n % 8) - c) > 2) continue;
          if (b[n] === '.' || kleur(b[n]) !== k) voeg(n);
        }
      } else if (t === 'K') {
        for (var m = 0; m < 8; m++) {
          var kr = r + K_DIR[m][0], kc = c + K_DIR[m][1];
          if (kr < 0 || kr > 7 || kc < 0 || kc > 7) continue;
          var s2 = kr * 8 + kc;
          if (b[s2] === '.' || kleur(b[s2]) !== k) voeg(s2);
        }
      } else {
        var dirs = t === 'R' ? R_DIR : t === 'B' ? B_DIR : R_DIR.concat(B_DIR);
        for (var e = 0; e < dirs.length; e++) {
          var lr = r + dirs[e][0], lc = c + dirs[e][1];
          while (lr >= 0 && lr < 8 && lc >= 0 && lc < 8) {
            var s3 = lr * 8 + lc;
            if (b[s3] === '.') voeg(s3);
            else { if (kleur(b[s3]) !== k) voeg(s3); break; }
            lr += dirs[e][0]; lc += dirs[e][1];
          }
        }
      }
    }
    return z;
  }

  function speel(pos, z) {
    var b = pos.b.slice();
    b[z.naar] = z.promo || b[z.van];
    b[z.van] = '.';
    return { b: b, zet: pos.zet === 'w' ? 'b' : 'w' };
  }

  function zetten(pos) {
    return pseudo(pos).filter(function (z) {
      var n = speel(pos, z);
      return !aangevallen(n.b, koningVeld(n.b, pos.zet), n.zet);
    });
  }

  function heeftZet(pos) {
    var ps = pseudo(pos);
    for (var i = 0; i < ps.length; i++) {
      var n = speel(pos, ps[i]);
      if (!aangevallen(n.b, koningVeld(n.b, pos.zet), n.zet)) return true;
    }
    return false;
  }

  function mat(pos) { return schaak(pos) && !heeftZet(pos); }
  function pat(pos) { return !schaak(pos) && !heeftZet(pos); }

  // Kan de speler aan zet mat zetten in hoogstens n zetten?
  function kanMatIn(pos, n) {
    var zs = zetten(pos);
    // schaakzetten eerst
    var sch = [], rest = [];
    zs.forEach(function (z) { var p = speel(pos, z); (schaak(p) ? sch : rest).push(p); });
    var lijst = n === 1 ? sch : sch.concat(rest);
    for (var i = 0; i < lijst.length; i++) if (verliest(lijst[i], n - 1)) return true;
    return false;
  }

  // Staat de speler aan zet mat binnen n zetten van de tegenstander, wat hij ook doet?
  function verliest(pos, n) {
    var zs = zetten(pos);
    if (!zs.length) return schaak(pos);
    if (n === 0) return false;
    for (var i = 0; i < zs.length; i++) if (!kanMatIn(speel(pos, zs[i]), n)) return false;
    return true;
  }

  // Kleinste n (1..max) waarvoor kanMatIn waar is, anders Infinity.
  function matAfstand(pos, max) {
    for (var n = 1; n <= max; n++) if (kanMatIn(pos, n)) return n;
    return Infinity;
  }

  // Beste verdediging: de zet die het mat het langst uitstelt (of ontsnapt).
  // voorkeur: lijst van zetten ('f8g8') die bij gelijke stand voorgaan.
  function besteVerdediging(pos, max, voorkeur) {
    var zs = zetten(pos), beste = null, besteD = -1;
    zs.forEach(function (z) {
      var d = matAfstand(speel(pos, z), max);
      var naam = veldNaam(z.van) + veldNaam(z.naar);
      var bonus = voorkeur && voorkeur.indexOf(naam) >= 0 ? 0.5 : 0;
      if (d + bonus > besteD) { besteD = d + bonus; beste = z; }
    });
    return beste;
  }

  var Schaak = {
    vanFEN: vanFEN, naarFEN: naarFEN, zetten: zetten, speel: speel, schaak: schaak,
    mat: mat, pat: pat, kanMatIn: kanMatIn, verliest: verliest, matAfstand: matAfstand,
    besteVerdediging: besteVerdediging, veldNaam: veldNaam, veldNr: veldNr, kleur: kleur
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Schaak;
  else root.Schaak = Schaak;
})(this);
