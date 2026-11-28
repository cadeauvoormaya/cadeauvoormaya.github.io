/*
 * Codeslot zonder de code in de broncode.
 * Het adres van de volgende kamer wordt versleuteld (AES-GCM) met een sleutel
 * die uit de code wordt afgeleid (PBKDF2, veel rondes, dus traag om te raden).
 * In de pagina staat alleen het versleutelde blok: geen code, geen adres.
 * Werkt in de browser (window.Codeslot) en in Node 18+ (module.exports).
 */
(function (root) {
  'use strict';
  var RONDES = 600000;
  var subtle = (root.crypto || globalThis.crypto).subtle;
  var enc = new TextEncoder(), dec = new TextDecoder();

  function norm(s) { return String(s).toLowerCase().replace(/\s+/g, ''); }
  function naarB64(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
  function vanB64(b) { var s = atob(b), u8 = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); return u8; }

  function sleutel(code, zout, rondes) {
    return subtle.importKey('raw', enc.encode(norm(code)), 'PBKDF2', false, ['deriveKey']).then(function (k) {
      return subtle.deriveKey({ name: 'PBKDF2', salt: zout, iterations: rondes, hash: 'SHA-256' },
        k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }

  // Maak een slot: geeft een tekst "rondes.zout.iv.data" terug.
  function maak(code, geheim) {
    var zout = (root.crypto || globalThis.crypto).getRandomValues(new Uint8Array(16));
    var iv = (root.crypto || globalThis.crypto).getRandomValues(new Uint8Array(12));
    return sleutel(code, zout, RONDES).then(function (k) {
      return subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, enc.encode(geheim));
    }).then(function (data) {
      return [RONDES, naarB64(zout), naarB64(iv), naarB64(new Uint8Array(data))].join('.');
    });
  }

  // Probeer een code: geeft het geheim terug, of null als de code fout is.
  function open(code, slot) {
    var d = slot.split('.');
    return sleutel(code, vanB64(d[1]), +d[0]).then(function (k) {
      return subtle.decrypt({ name: 'AES-GCM', iv: vanB64(d[2]) }, k, vanB64(d[3]));
    }).then(function (b) { return dec.decode(b); }, function () { return null; });
  }

  var Codeslot = { maak: maak, open: open, beschikbaar: !!subtle };
  if (typeof module !== 'undefined' && module.exports) module.exports = Codeslot;
  else root.Codeslot = Codeslot;
})(typeof window !== 'undefined' ? window : globalThis);
