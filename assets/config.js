// ============================================================
//  Pas hier de teksten van je escape room aan.
// ============================================================
window.ESCAPE = {
  // Naam van de jarige (laat leeg voor een algemene titel)
  naam: "",

  // Van wie komt het cadeau? (verschijnt onderaan de startpagina)
  afzender: "",

  // Hoeveel kamers (deuren) toon je op de startpagina?
  aantalKamers: 3
};

// ------------------------------------------------------------
//  Hieronder niets aanpassen.
//  Elke kamer onthoudt dat ze bereikt/opgelost is, zodat de
//  startpagina die deuren kan openen. De adressen van latere
//  kamers staan dus nergens in de code van de startpagina.
// ------------------------------------------------------------
window.ESCAPE.opslag = {
  get: function (k) { try { return JSON.parse(localStorage.getItem('escape:' + k)); } catch (e) { return null; } },
  set: function (k, v) { try { localStorage.setItem('escape:' + k, JSON.stringify(v)); } catch (e) {} }
};
window.ESCAPE.bereikt = function (nr, titel) {
  var lijst = window.ESCAPE.opslag.get('kamers') || {};
  var oud = lijst[nr] || {};
  lijst[nr] = { url: location.href.split('#')[0], titel: titel, opgelost: !!oud.opgelost };
  window.ESCAPE.opslag.set('kamers', lijst);
};
window.ESCAPE.opgelost = function (nr) {
  var lijst = window.ESCAPE.opslag.get('kamers') || {};
  if (lijst[nr]) { lijst[nr].opgelost = true; window.ESCAPE.opslag.set('kamers', lijst); }
};
