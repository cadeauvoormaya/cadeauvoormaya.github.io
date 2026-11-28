// Klein confetti-effect zonder externe bibliotheken.
window.confetti = function (duurMs) {
  var cv = document.getElementById('confetti');
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'confetti'; document.body.appendChild(cv); }
  var ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1;
  var W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr;
  cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
  var kleuren = ['#d1ab62', '#ebe4d2', '#b5473b', '#5f8f5a', '#7b8cc2', '#e0bd77'];
  var stukjes = [];
  for (var i = 0; i < 160; i++) stukjes.push({
    x: Math.random() * W, y: -Math.random() * H * .6, w: (6 + Math.random() * 6) * dpr, h: (3 + Math.random() * 4) * dpr,
    vy: (2 + Math.random() * 3) * dpr, vx: (Math.random() - .5) * 2 * dpr, a: Math.random() * 6.28, va: (Math.random() - .5) * .3,
    k: kleuren[i % kleuren.length]
  });
  var eind = performance.now() + (duurMs || 4000);
  (function stap(t) {
    ctx.clearRect(0, 0, W, H);
    var actief = false;
    stukjes.forEach(function (s) {
      s.x += s.vx; s.y += s.vy; s.a += s.va;
      if (t > eind) s.vy += .15 * dpr;
      if (s.y < H + 20) actief = true;
      else if (t < eind) { s.y = -10; s.x = Math.random() * W; actief = true; }
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a); ctx.fillStyle = s.k;
      ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h); ctx.restore();
    });
    if (actief) requestAnimationFrame(stap); else ctx.clearRect(0, 0, W, H);
  })(performance.now());
};
