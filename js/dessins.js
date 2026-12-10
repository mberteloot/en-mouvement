// Personnages et objets dessinés au canvas, avec des mouvements calculés (cycle de course,
// pédalier, roulement sans glissement) pour que les animations restent crédibles.
(function () {
  'use strict';
  var TAU = Math.PI * 2;
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  function segment(ctx, a, b, ep) {
    ctx.lineWidth = ep;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  function chaine(ctx, pts, ep) {
    ctx.lineWidth = ep;
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  }
  function pt(x, y) { return { x: x, y: y }; }

  // Cinématique inverse à deux segments : renvoie l'articulation (genou, coude).
  // sens = 1 : articulation du côté « avant » (x croissant) ; -1 : de l'autre côté.
  function ik(a, b, l1, l2, sens) {
    var dx = b.x - a.x, dy = b.y - a.y;
    var d = clamp(Math.hypot(dx, dy), 0.001, l1 + l2 - 0.001);
    var base = Math.atan2(dy, dx);
    var cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    var ang = base - sens * Math.acos(cosA);
    return pt(a.x + l1 * Math.cos(ang), a.y + l1 * Math.sin(ang));
  }

  // ------------------------------------------------------------------ coureur vu de profil
  // o : { x (bassin, px), sol (px), m (px par mètre), phase (0..1, avance avec la distance),
  //       allure (0 marche … 1 sprint), couleur, ombre, sens (1 vers la droite) }
  // Renvoie les positions du bassin et des pieds (utile pour le pointage).
  var LONG_CYCLE = function (allure) { return lerp(1.45, 4.3, allure); }; // mètres par cycle complet
  function jambe(p, a) {
    var s = Math.sin(TAU * p), c = Math.cos(TAU * p);
    var cuisse = lerp(0.06, 0.22, a) + lerp(0.36, 0.66, a) * s;
    var genou = lerp(0.08, 0.2, a) + lerp(0.95, 1.75, a) * Math.pow(Math.max(0, Math.cos(TAU * (p + 0.04))), 1.5) +
      lerp(0.08, 0.3, a) * Math.pow(Math.max(0, -c), 2);
    var tibia = cuisse - genou;
    var pointe = lerp(0.1, 0.5, a) * Math.max(0, Math.sin(TAU * (p + 0.2))) ; // pied tendu en fin d'appui
    return { cuisse: cuisse, tibia: tibia, pointe: pointe };
  }
  function coureur(ctx, o) {
    var m = o.m, a = clamp(o.allure == null ? 1 : o.allure, 0, 1), sens = o.sens || 1;
    var L1 = 0.46, L2 = 0.45;
    var jA = jambe(o.phase, a), jB = jambe(o.phase + 0.5, a);
    function ext(j) { return L1 * Math.cos(j.cuisse) + L2 * Math.cos(j.tibia); }
    var vol = a * 0.07 * Math.max(0, Math.cos(TAU * 2 * o.phase + 0.9));
    var hBassin = Math.max(ext(jA), ext(jB)) + 0.08 + vol;
    var bassin = pt(o.x, o.sol - hBassin * m);
    var pencher = lerp(0.05, 0.22, a);
    function vers(depart, ang, l) { return pt(depart.x + sens * Math.sin(ang) * l * m, depart.y + Math.cos(ang) * l * m); }
    var epaule = vers(bassin, Math.PI - pencher, 0.52);
    var tete = vers(epaule, Math.PI - pencher * 1.3, 0.22);

    function membres(j, brasPhase) {
      var genou = vers(bassin, j.cuisse, L1);
      var cheville = vers(genou, j.tibia, L2);
      // pied : perpendiculaire au tibia, tendu (pointe) en fin d'appui
      var orteil = pt(cheville.x + sens * Math.cos(j.tibia - j.pointe) * 0.17 * m,
        cheville.y - Math.sin(j.tibia - j.pointe) * 0.17 * m + 0.02 * m);
      // bras en opposition avec la jambe du même côté, coude plus fléchi en course
      var bras = -lerp(0.3, 0.95, a) * Math.sin(TAU * brasPhase) + 0.05;
      var coudeAng = lerp(0.3, 1.55, a) + 0.25 * a * Math.max(0, Math.sin(TAU * brasPhase));
      var coude = vers(epaule, bras, 0.29);
      var main = vers(coude, bras + coudeAng, 0.26);
      return { genou: genou, cheville: cheville, orteil: orteil, coude: coude, main: main };
    }
    var A = membres(jA, o.phase), B = membres(jB, o.phase + 0.5);
    var coul = o.couleur || '#222';
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (o.ombre) {
      ctx.fillStyle = o.ombre;
      ctx.beginPath(); ctx.ellipse(o.x, o.sol + 0.02 * m, 0.38 * m, 0.06 * m, 0, 0, TAU); ctx.fill();
    }
    // côté éloigné (jambe B, bras A), un peu plus sombre
    ctx.strokeStyle = o.couleurLoin || coul;
    chaine(ctx, [bassin, B.genou, B.cheville], 0.12 * m);
    segment(ctx, B.cheville, B.orteil, 0.08 * m);
    chaine(ctx, [epaule, A.coude, A.main], 0.085 * m);
    // tronc et tête
    ctx.strokeStyle = coul;
    segment(ctx, bassin, epaule, 0.27 * m);
    ctx.fillStyle = coul;
    ctx.beginPath(); ctx.arc(tete.x, tete.y, 0.115 * m, 0, TAU); ctx.fill();
    // côté proche (jambe A, bras B)
    chaine(ctx, [bassin, A.genou, A.cheville], 0.13 * m);
    segment(ctx, A.cheville, A.orteil, 0.085 * m);
    chaine(ctx, [epaule, B.coude, B.main], 0.09 * m);
    if (o.dossard) {
      ctx.fillStyle = o.dossard;
      var mil = pt(lerp(bassin.x, epaule.x, 0.55), lerp(bassin.y, epaule.y, 0.55));
      ctx.fillRect(mil.x - 0.07 * m, mil.y - 0.07 * m, 0.14 * m, 0.13 * m);
    }
    ctx.restore();
    return { bassin: bassin, pied: A.cheville, piedLoin: B.cheville, tete: tete };
  }

  // ------------------------------------------------------------------ cycliste vu de profil
  // o : { x (roue arrière, px), sol, m, dist (mètres parcourus), couleur, velo, peau }
  function cycliste(ctx, o) {
    var m = o.m, R = 0.34;
    function P(x, y) { return pt(o.x + x * m, o.sol - y * m); }
    var ar = P(0, R), av = P(1.02, R), pedalier = P(0.42, 0.28);
    var selle = P(0.3, 0.9), potence = P(0.9, 0.92), guidon = P(1.0, 0.95);
    var rot = o.dist / R;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    function roue(c) {
      ctx.strokeStyle = '#2a2a33'; ctx.lineWidth = 0.05 * m;
      ctx.beginPath(); ctx.arc(c.x, c.y, R * m, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(40,40,50,.45)'; ctx.lineWidth = 0.008 * m + 0.4;
      for (var i = 0; i < 8; i++) {
        var an = rot + i * TAU / 8;
        ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + Math.cos(an) * R * m, c.y + Math.sin(an) * R * m); ctx.stroke();
      }
    }
    roue(ar); roue(av);
    var manivelle = o.dist / (R * 2.7);
    function pedale(dec) { var an = manivelle + dec; return pt(pedalier.x + Math.cos(an) * 0.17 * m, pedalier.y + Math.sin(an) * 0.17 * m); }
    var pLoin = pedale(Math.PI), pProche = pedale(0);
    var hanche = P(0.32, 0.98), epaule = P(0.78, 1.36), tete = P(0.9, 1.5);
    var coul = o.couleur || '#c43';
    // jambe éloignée
    ctx.strokeStyle = o.peauLoin || '#7a4a35';
    var gL = ik(hanche, pLoin, 0.46 * m, 0.46 * m, 1);
    chaine(ctx, [hanche, gL, pLoin], 0.1 * m);
    // cadre
    ctx.strokeStyle = o.velo || '#1f6f8b'; ctx.lineWidth = 0.045 * m;
    ctx.beginPath();
    ctx.moveTo(ar.x, ar.y); ctx.lineTo(pedalier.x, pedalier.y); ctx.lineTo(selle.x, selle.y); ctx.lineTo(ar.x, ar.y);
    ctx.moveTo(selle.x, selle.y); ctx.lineTo(potence.x, potence.y); ctx.lineTo(pedalier.x, pedalier.y);
    ctx.moveTo(potence.x, potence.y); ctx.lineTo(av.x, av.y);
    ctx.stroke();
    ctx.strokeStyle = '#222'; ctx.lineWidth = 0.035 * m;
    segment(ctx, potence, guidon, 0.035 * m);
    segment(ctx, pedalier, pProche, 0.03 * m);
    // buste, tête, bras
    ctx.strokeStyle = coul;
    segment(ctx, hanche, epaule, 0.26 * m);
    ctx.fillStyle = o.peau || '#8d5a40';
    ctx.beginPath(); ctx.arc(tete.x, tete.y, 0.11 * m, 0, TAU); ctx.fill();
    ctx.fillStyle = o.casque || '#f2c230';
    ctx.beginPath(); ctx.arc(tete.x - 0.01 * m, tete.y - 0.02 * m, 0.12 * m, Math.PI * 1.05, Math.PI * 2.05); ctx.fill();
    ctx.strokeStyle = o.peau || '#8d5a40';
    var coude = ik(epaule, guidon, 0.29 * m, 0.27 * m, -1);
    chaine(ctx, [epaule, coude, guidon], 0.075 * m);
    // jambe proche
    ctx.strokeStyle = o.peau || '#8d5a40';
    var g = ik(hanche, pProche, 0.46 * m, 0.46 * m, 1);
    ctx.strokeStyle = o.short || '#222';
    segment(ctx, hanche, pt(lerp(hanche.x, g.x, 0.55), lerp(hanche.y, g.y, 0.55)), 0.15 * m);
    ctx.strokeStyle = o.peau || '#8d5a40';
    chaine(ctx, [pt(lerp(hanche.x, g.x, 0.5), lerp(hanche.y, g.y, 0.5)), g, pProche], 0.105 * m);
    ctx.restore();
  }

  // ------------------------------------------------------------------ petits objets
  function ballon(ctx, x, y, r, angle, c1, c2) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = c1 || '#f4f1ea';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.fillStyle = c2 || '#2b2b2b';
    for (var i = 0; i < 5; i++) {
      var an = i * TAU / 5;
      ctx.beginPath(); ctx.arc(Math.cos(an) * r * 0.62, Math.sin(an) * r * 0.62, r * 0.22, 0, TAU); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 0, r * 0.25, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  }
  function oiseau(ctx, x, y, s, phase, coul) {
    var b = Math.sin(TAU * phase);
    ctx.save();
    ctx.strokeStyle = coul || '#334'; ctx.lineWidth = s * 0.16; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - s, y - b * s * 0.7);
    ctx.quadraticCurveTo(x - s * 0.45, y - s * 0.15 - b * s * 0.2, x, y);
    ctx.quadraticCurveTo(x + s * 0.45, y - s * 0.15 - b * s * 0.2, x + s, y - b * s * 0.7);
    ctx.stroke();
    ctx.restore();
  }
  function arbre(ctx, x, sol, m, h, teinte) {
    ctx.save();
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(x - 0.15 * m, sol - h * 0.45 * m, 0.3 * m, h * 0.45 * m);
    ctx.fillStyle = teinte || '#3f7a4a';
    var c = [[0, 0.62, 0.42], [-0.22, 0.75, 0.33], [0.2, 0.78, 0.34], [0, 0.92, 0.3]];
    c.forEach(function (k) { ctx.beginPath(); ctx.arc(x + k[0] * h * m, sol - k[1] * h * m, k[2] * h * m, 0, TAU); ctx.fill(); });
    ctx.fillStyle = 'rgba(255,255,255,.08)';
    ctx.beginPath(); ctx.arc(x - 0.12 * h * m, sol - 0.85 * h * m, 0.16 * h * m, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // Skieuse vue de dessus (cap en radians, 0 = vers la droite, π/2 = vers le bas)
  function skieuse(ctx, x, y, cap, s, coul) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(cap);
    ctx.fillStyle = '#26303a';
    ctx.fillRect(-s * 0.9, -s * 0.32, s * 1.8, s * 0.12);
    ctx.fillRect(-s * 0.9, s * 0.2, s * 1.8, s * 0.12);
    ctx.fillStyle = coul || '#c33';
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.3, s * 0.42, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#20242a';
    ctx.beginPath(); ctx.arc(s * 0.05, 0, s * 0.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#555'; ctx.lineWidth = s * 0.06;
    ctx.beginPath(); ctx.moveTo(0, -s * 0.4); ctx.lineTo(-s * 0.6, -s * 0.6); ctx.moveTo(0, s * 0.4); ctx.lineTo(-s * 0.6, s * 0.6); ctx.stroke();
    ctx.restore();
  }

  // Athlète vu de dessus (100 m) : épaules, bras et jambes qui alternent.
  function athleteDessus(ctx, x, y, s, phase, coul, peau) {
    var b = Math.sin(TAU * phase);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = peau || '#8d5a40';
    ctx.lineWidth = s * 0.22;
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.18); ctx.lineTo(x + b * s * 0.8, y - s * 0.22);
    ctx.moveTo(x, y + s * 0.18); ctx.lineTo(x - b * s * 0.8, y + s * 0.22);
    ctx.stroke();
    ctx.lineWidth = s * 0.17;
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.45); ctx.lineTo(x - b * s * 0.55, y - s * 0.55);
    ctx.moveTo(x, y + s * 0.45); ctx.lineTo(x + b * s * 0.55, y + s * 0.55);
    ctx.stroke();
    ctx.fillStyle = coul || '#c33';
    ctx.beginPath(); ctx.ellipse(x, y, s * 0.26, s * 0.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1d1d22';
    ctx.beginPath(); ctx.arc(x + s * 0.05, y, s * 0.19, 0, TAU); ctx.fill();
    ctx.restore();
  }

  window.DESSINS = {
    TAU: TAU, lerp: lerp, clamp: clamp, ik: ik, pt: pt,
    coureur: coureur, LONG_CYCLE: LONG_CYCLE, cycliste: cycliste, ballon: ballon, oiseau: oiseau,
    arbre: arbre, skieuse: skieuse, athleteDessus: athleteDessus
  };
})();
