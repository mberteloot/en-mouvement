// Accueil et étapes 1 à 5 : mouvement, référentiel, trajectoire, tri des mouvements, vitesse.
(function () {
  'use strict';
  var M = window.MVT, D = window.DESSINS, $ = M.$, $$ = M.$$;
  var TAU = D.TAU, lerp = D.lerp, clamp = D.clamp;

  // ==================================================================== ACCUEIL
  // Petite chronophotographie qui se construit : une coureuse traverse, une image toutes les 0,25 s.
  (function accueil() {
    var t = M.toile($('#cv-accueil'), 520, 300);
    var ctx = t.ctx, m = 62, sol = 250;
    var x0 = -0.6, v = 4.2, tmax = 2.4, fantomes = [];
    t.dessiner = function (temps) {
      ctx.fillStyle = '#17181c'; ctx.fillRect(0, 0, t.w, t.h);
      ctx.fillStyle = '#2a2b31';
      for (var i = 0; i < 12; i++) ctx.fillRect(i * 46, 0, 1, sol);
      ctx.fillStyle = '#d9d2c3'; ctx.fillRect(0, sol + 4, t.w, 3);
      fantomes.forEach(function (f, k) {
        ctx.globalAlpha = 0.55;
        D.coureur(ctx, { x: f.x, sol: sol, m: m, phase: f.ph, allure: 0.8, couleur: '#efe9dc' });
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#e4572e';
        ctx.beginPath(); ctx.arc(f.b.x, f.b.y, 4, 0, TAU); ctx.fill();
        ctx.fillStyle = '#efe9dc'; ctx.font = '600 12px Lexend, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(String(k + 1), f.x, sol + 22);
      });
      if (temps != null && temps < tmax) {
        var d = x0 + v * temps;
        D.coureur(ctx, { x: d * m, sol: sol, m: m, phase: d / D.LONG_CYCLE(0.8), allure: 0.8, couleur: '#ffffff' });
      }
    };
    var prochaine = 0.2;
    if (M.reduit) {
      for (var k = 0; k < 9; k++) { var d0 = x0 + v * (0.2 + k * 0.25); fantomes.push({ x: d0 * m, ph: d0 / D.LONG_CYCLE(0.8), b: { x: d0 * m, y: sol - 60 } }); }
      t.dessiner(null);
      return;
    }
    M.boucle(function (dt, total) {
      var cycle = total % (tmax + 1.6);
      if (cycle < dt * 1.5) { fantomes = []; prochaine = 0.2; }
      if (cycle >= prochaine && cycle < tmax) {
        var d = x0 + v * prochaine;
        var info = D.coureur(document.createElement('canvas').getContext('2d'), { x: d * m, sol: sol, m: m, phase: d / D.LONG_CYCLE(0.8), allure: 0.8 });
        fantomes.push({ x: d * m, ph: d / D.LONG_CYCLE(0.8), b: info.bassin });
        prochaine += 0.25;
      }
      t.dessiner(cycle);
    }, t.canvas);
  })();

  function ouvrirActivite() {
    var etat = M.etat();
    $('#identite').hidden = true;
    $('#reprise').hidden = true;
    M.majPiste(); M.majCarnet(); M.afficherStatut();
    for (var n = 1; n <= etat.debloque; n++) M.montrerEtape(n, false);
  }
  // lancé quand tous les scripts sont chargés (les étapes 6 à 9 sont dans etapes2.js)
  document.addEventListener('DOMContentLoaded', function identite() {
    var etat = M.etat();
    var form = $('#identite');
    if (etat.eleve.prenom) {
      form.hidden = true;
      $('#reprise').hidden = false;
      $('#reprise-nom').textContent = etat.eleve.prenom + ' (' + etat.eleve.classe + ')';
      M.majPiste(); M.majCarnet(); M.afficherStatut();
      for (var n = 1; n <= etat.debloque; n++) M.montrerEtape(n, false);
      $('#reprise').hidden = false;
    } else {
      M.majPiste(); M.majCarnet();
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var p = $('#in-prenom').value.trim(), c = $('#in-classe').value.trim().toUpperCase().replace(/\s/g, '');
      if (!p || !c) return;
      etat.eleve.prenom = p; etat.eleve.classe = c;
      if (etat.debloque < 1) etat.debloque = 1;
      M.trace('APP', 'ouverture', '', { prenom_saisi: true });
      M.sauver();
      ouvrirActivite();
      M.montrerEtape(1, true);
    });
    $('#btn-continuer').addEventListener('click', function (e) {
      e.preventDefault();
      M.trace('APP', 'reprise_navigateur');
      $('#reprise').hidden = true;
      var dernier = Math.max(1, etat.debloque);
      M.montrerEtape(dernier, true);
    });
    $('#btn-pas-moi').addEventListener('click', function () {
      if (!confirm('Effacer le travail enregistré dans ce navigateur et commencer une nouvelle activité ?')) return;
      M.reinitialiser();
      location.hash = '';
      location.reload();
    });
    $('#btn-reprendre').addEventListener('click', M.ouvrirFichier);
    $('#btn-sauver-pied').addEventListener('click', M.telecharger);
    $('#btn-pdf-pied').addEventListener('click', function () { M.traceEcrite(false); });
    $('#btn-pdf16-pied').addEventListener('click', function () { M.traceEcrite(true); });
  });

  // ==================================================================== ÉTAPE 1 : ça bouge ?
  // Deux « photos » du même stade à 2 s d'écart. 4 objets ont bougé, 4 non.
  M.INIT[1] = function () {
    var st = M.etape(1);
    st.choix = st.choix || [];
    var W = 640, H = 380, sol = 300, m = 26;
    var OBJ = [
      { id: 'coureuse', nom: 'la coureuse', bouge: true },
      { id: 'cycliste', nom: 'le cycliste', bouge: true },
      { id: 'ballon', nom: 'le ballon', bouge: true },
      { id: 'oiseau', nom: 'l\'oiseau', bouge: true },
      { id: 'arbre', nom: 'l\'arbre', bouge: false },
      { id: 'panneau', nom: 'le panneau d\'arrivée', bouge: false },
      { id: 'banc', nom: 'le banc', bouge: false },
      { id: 'plot', nom: 'le plot', bouge: false }
    ];
    // positions (en px) en fonction du temps t (0 à 2 s) ; vitesses réalistes
    function etatScene(tps) {
      return {
        coureuse: { x: 70 + 6.5 * m * tps, ph: 6.5 * tps / D.LONG_CYCLE(0.85) },
        cycliste: { x: 330 + 4.2 * m * tps, d: 4.2 * tps },
        ballon: { x: 390 - 1.6 * m * tps, rot: -1.6 * tps / 0.11 },
        oiseau: { x: 120 + 5 * m * tps, y: 70 - 6 * tps, ph: tps * 3.2 }
      };
    }
    var boites = {}; // zones cliquables calculées à t = 2 s
    function scene(t, tps, choix, montrerCorr) {
      var ctx = t.ctx, s = etatScene(tps);
      var ciel = ctx.createLinearGradient(0, 0, 0, sol);
      ciel.addColorStop(0, '#bfd9ea'); ciel.addColorStop(1, '#e9f1ef');
      ctx.fillStyle = ciel; ctx.fillRect(0, 0, W, H);
      // tribune au fond
      ctx.fillStyle = '#9aa6b2'; ctx.fillRect(0, 150, W, 70);
      ctx.fillStyle = '#7d8995';
      for (var r = 0; r < 4; r++) ctx.fillRect(0, 158 + r * 16, W, 4);
      ctx.fillStyle = '#6f9e5b'; ctx.fillRect(0, 220, W, 50);
      // piste
      ctx.fillStyle = '#c9583a'; ctx.fillRect(0, 262, W, 70);
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      [262, 286, 310, 332].forEach(function (y) { ctx.fillRect(0, y, W, 2); });
      ctx.fillStyle = '#6f9e5b'; ctx.fillRect(0, 334, W, 46);
      // objets fixes
      D.arbre(ctx, 560, 226, 26, 4.2, '#3d7448'); boites.arbre = [505, 70, 110, 160];
      ctx.fillStyle = '#ddd'; ctx.fillRect(468, 190, 6, 80); ctx.fillRect(612, 190, 6, 80);
      ctx.fillStyle = '#1f3f63'; ctx.fillRect(462, 180, 162, 34);
      ctx.fillStyle = '#fff'; ctx.font = '700 18px Overpass, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ARRIVÉE', 543, 203);
      boites.panneau = [458, 175, 170, 98];
      ctx.fillStyle = '#7a5434'; ctx.fillRect(40, 352, 120, 8); ctx.fillRect(48, 360, 6, 14); ctx.fillRect(146, 360, 6, 14);
      boites.banc = [32, 340, 136, 38];
      ctx.fillStyle = '#f28c28';
      ctx.beginPath(); ctx.moveTo(250, 372); ctx.lineTo(262, 338); ctx.lineTo(274, 372); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(254, 356, 16, 4);
      boites.plot = [240, 330, 44, 46];
      // objets mobiles
      D.oiseau(ctx, s.oiseau.x, s.oiseau.y, 13, s.oiseau.ph, '#2d3540');
      boites.oiseau = [s.oiseau.x - 22, s.oiseau.y - 22, 44, 40];
      D.ballon(ctx, s.ballon.x, 352, 9, s.ballon.rot);
      boites.ballon = [s.ballon.x - 18, 336, 36, 34];
      D.cycliste(ctx, { x: s.cycliste.x, sol: 284, m: m * 1.25, dist: s.cycliste.d, couleur: '#2e86ab', velo: '#333', peau: '#c68b62', peauLoin: '#a87250' });
      boites.cycliste = [s.cycliste.x - 15, 205, 70, 82];
      D.coureur(ctx, { x: s.coureuse.x, sol: 306, m: m * 1.35, phase: s.coureuse.ph, allure: 0.85, couleur: '#5b3a29', couleurLoin: '#4a2f21', dossard: '#f4f4f4', ombre: 'rgba(0,0,0,.15)' });
      boites.coureuse = [s.coureuse.x - 30, 225, 62, 86];
      // sélection
      if (choix) {
        choix.forEach(function (id) {
          var b = boites[id];
          var o = OBJ.filter(function (x) { return x.id === id; })[0];
          ctx.lineWidth = 3;
          ctx.strokeStyle = montrerCorr ? (o.bouge ? '#2e9e5b' : '#d43d2a') : '#e4572e';
          ctx.setLineDash(montrerCorr ? [] : [6, 4]);
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(b[0], b[1], b[2], b[3], 10) : ctx.rect(b[0], b[1], b[2], b[3]); ctx.stroke();
          ctx.setLineDash([]);
        });
      }
      if (montrerCorr) {
        OBJ.forEach(function (o) {
          if (o.bouge && choix.indexOf(o.id) < 0) {
            var b = boites[o.id];
            ctx.strokeStyle = '#2e9e5b'; ctx.lineWidth = 3; ctx.setLineDash([3, 4]);
            ctx.strokeRect(b[0], b[1], b[2], b[3]); ctx.setLineDash([]);
          }
        });
      }
    }
    var t1 = M.toile($('#cv-stade1'), W, H), t2 = M.toile($('#cv-stade2'), W, H);
    var corrige = !!st.verifie && st.reussi;
    function dessiner() {
      scene(t1, 0, null, false);
      scene(t2, 2, st.choix, corrige);
    }
    t1.dessiner = t2.dessiner = dessiner;
    dessiner();
    function majCompteur() {
      var n = st.choix.length;
      $('#e1-compteur').textContent = n + (n > 1 ? ' objets sélectionnés' : ' objet sélectionné');
    }
    majCompteur();
    t2.canvas.addEventListener('click', function (e) {
      if (corrige) return;
      var p = t2.pos(e);
      // le plus petit cadre qui contient le clic (objets qui se chevauchent)
      var trouve = null, aire = Infinity;
      Object.keys(boites).forEach(function (id) {
        var b = boites[id];
        if (p.x >= b[0] && p.x <= b[0] + b[2] && p.y >= b[1] && p.y <= b[1] + b[3] && b[2] * b[3] < aire) { trouve = id; aire = b[2] * b[3]; }
      });
      if (!trouve) return;
      var i = st.choix.indexOf(trouve);
      if (i >= 0) st.choix.splice(i, 1); else st.choix.push(trouve);
      M.trace('E1-photo', 'clic', trouve);
      majCompteur();
      dessiner();
    });
    function rejouer() {
      M.trace('E1-photo', 'rejouer');
      var debut = null;
      M.boucle(function (dt, total) {
        var tps = Math.min(2, total);
        scene(t2, tps, null, false);
        t2.ctx.fillStyle = 'rgba(23,24,28,.75)'; t2.ctx.fillRect(W - 92, 10, 80, 30);
        t2.ctx.fillStyle = '#fff'; t2.ctx.font = '600 16px Lexend, sans-serif'; t2.ctx.textAlign = 'center';
        t2.ctx.fillText(M.nombreFr(tps, 1) + ' s', W - 52, 31);
        if (tps >= 2) { setTimeout(dessiner, 900); return false; }
      }, t2.canvas);
    }
    $('#e1-rejouer').addEventListener('click', rejouer);
    function finVerif() {
      corrige = true;
      dessiner();
      $('#e1-verifier').hidden = true;
      $('#e1-rejouer').hidden = false;
      $('#e1-retour').className = 'retour ok';
      $('#e1-retour').innerHTML = 'Bravo. La coureuse, le cycliste, le ballon et l\'oiseau ont <strong>changé de position</strong> entre les deux photos&nbsp;: ils sont <strong>en mouvement</strong>. L\'arbre, le panneau, le banc et le plot sont restés au même endroit&nbsp;: ils sont <strong>immobiles</strong> par rapport au stade. Clique sur «&nbsp;Voir les 2 secondes&nbsp;» pour voir ce qui s\'est passé entre les deux photos.';
      $('#e1-suite').hidden = false;
    }
    $('#e1-verifier').addEventListener('click', function () {
      st.essais = (st.essais || 0) + 1;
      var manques = OBJ.filter(function (o) { return o.bouge && st.choix.indexOf(o.id) < 0; });
      var intrus = OBJ.filter(function (o) { return !o.bouge && st.choix.indexOf(o.id) >= 0; });
      var juste = !manques.length && !intrus.length;
      if (st.premierOk == null) st.premierOk = juste;
      M.trace('E1-photo', 'verification', juste ? 'juste' : 'faux', { manques: manques.length, intrus: intrus.length });
      if (juste) { st.verifie = true; st.reussi = true; M.sauver(); finVerif(); return; }
      M.sauver();
      var msg = [];
      if (intrus.length) msg.push(intrus.length === 1 ? 'Un objet sélectionné est au même endroit sur les deux photos. Compare bien sa place.' : intrus.length + ' objets sélectionnés sont au même endroit sur les deux photos.');
      if (manques.length) msg.push(manques.length === 1 ? 'Il manque un objet qui a changé de place. Regarde aussi le ciel et le sol.' : 'Il manque ' + manques.length + ' objets qui ont changé de place. Regarde aussi le ciel et le sol.');
      $('#e1-retour').className = 'retour ko apparait';
      $('#e1-retour').innerHTML = msg.join(' ');
    });
    if (corrige) finVerif();
    var def = $('#e1-def');
    def.value = st.definition || '';
    function montrerDef() {
      $('#e1-valider-def').hidden = true;
      def.readOnly = true;
      M.decouvrir('d1', $('#e1-dec'));
      M.terminer(1);
    }
    $('#e1-valider-def').addEventListener('click', function () {
      var v = def.value.trim();
      if (v.length < 15) { M.toast('Écris au moins une phrase, avec un exemple.'); def.focus(); return; }
      st.definition = v;
      M.trace('E1-definition', 'saisie', '', { longueur: v.length });
      M.sauver();
      montrerDef();
    });
    if (st.fini) montrerDef();
  };

  // ==================================================================== ÉTAPE 2 : le train
  M.INIT[2] = function () {
    var st = M.etape(2);
    st.vus = st.vus || {};
    st.tab = st.tab || { 1: {}, 2: {} };
    var W = 960, H = 430, m = 95, solTrain = 368, plancher = 330;
    var V = 3; // vitesse du train en m/s (train qui roule doucement)
    var cas = 1, anim = null, trace = [];
    var t = M.toile($('#cv-train'), W, H), ctx = t.ctx;
    var HAUT = 1.25; // hauteur de la main au-dessus du plancher, en mètres
    // simulation : temps de -0,8 s (le garçon tient la balle) à 2,2 s
    var sim = { temps: -0.8, lachee: false, by: HAUT, vy: 0, rebonds: 0, posee: false };
    function remise() { sim = { temps: -0.8, lachee: false, by: HAUT, vy: 0, rebonds: 0, posee: false }; trace = []; }
    function avancer(dt) {
      sim.temps += dt;
      if (sim.temps >= 0 && !sim.posee) {
        sim.lachee = true;
        sim.vy -= 9.81 * dt;
        sim.by += sim.vy * dt;
        if (sim.by <= 0.06) {
          sim.by = 0.06;
          sim.vy = -sim.vy * 0.55;
          sim.rebonds++;
          if (sim.vy < 0.35) { sim.vy = 0; sim.posee = true; }
        }
      }
    }
    // position du train (avant du garçon) dans le repère du sol, en mètres
    function xTrainSol(tps) { return V * tps; }
    function dessiner() {
      // caméra : cas 1 suit le train, cas 2 est fixe au sol
      var xg = xTrainSol(sim.temps); // position du garçon par rapport au sol
      var camX = cas === 1 ? xg - 4.6 : -2.6; // en mètres, bord gauche de l'image
      var ecran = function (xm) { return (xm - camX) * m; };
      // ciel
      var ciel = ctx.createLinearGradient(0, 0, 0, H);
      ciel.addColorStop(0, '#a9cde6'); ciel.addColorStop(1, '#eef3ea');
      ctx.fillStyle = ciel; ctx.fillRect(0, 0, W, H);
      // collines lointaines (parallaxe : elles semblent défiler moins vite)
      ctx.fillStyle = '#8fb58f';
      ctx.beginPath(); ctx.moveTo(0, H);
      for (var x = 0; x <= W; x += 16) {
        var xm = x / m * 1 + camX * 0.18;
        ctx.lineTo(x, 175 - 38 * Math.sin(xm * 0.55) - 18 * Math.sin(xm * 1.3 + 1));
      }
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7fa874'; ctx.fillRect(0, 232, W, H);
      // arbres et poteaux près de la voie (fixes par rapport au sol)
      for (var k = -6; k < 60; k++) {
        var xa = k * 3.4 + ((k * 7) % 3) * 0.6;
        var xe = ecran(xa);
        if (xe < -80 || xe > W + 80) continue;
        D.arbre(ctx, xe, 250, 34, 2.8 + (k % 3) * 0.4, k % 2 ? '#3b6e45' : '#4b8352');
      }
      // ballast et rails
      ctx.fillStyle = '#9a8f85'; ctx.fillRect(0, solTrain, W, H - solTrain);
      ctx.fillStyle = '#6d5b4b';
      for (var s = -10; s < 120; s++) {
        var xt = ecran(s * 0.6);
        if (xt > -20 && xt < W + 20) ctx.fillRect(xt, solTrain + 6, 18, 8);
      }
      ctx.fillStyle = '#55595f'; ctx.fillRect(0, solTrain + 2, W, 5);
      // wagon en coupe (paroi avant retirée) : plancher, toit, paroi du fond avec fenêtres
      // plusieurs wagons attelés, pour que le train remplisse toujours l'image
      var lw = 9 * m, toit = 72, rot = xg / 0.45;
      [-9.4, 0, 9.4].forEach(function (decalage) {
        var xw = ecran(xg - 4.2 + decalage);
        if (xw > W || xw + lw < 0) return;
        ctx.beginPath(); ctx.rect(xw, toit, lw, plancher - toit);
        // fenêtres découpées dans la paroi du fond : on voit le paysage à travers
        for (var f = 0; f < 4; f++) ctx.rect(xw + (0.6 + f * 2.15) * m, toit + 40, 1.5 * m, 110);
        ctx.fillStyle = '#e8e0cf'; ctx.fill('evenodd');
        ctx.strokeStyle = '#b9ad94'; ctx.lineWidth = 6;
        for (var f2 = 0; f2 < 4; f2++) ctx.strokeRect(xw + (0.6 + f2 * 2.15) * m, toit + 40, 1.5 * m, 110);
        ctx.fillStyle = '#2f5d7c'; ctx.fillRect(xw - 6, toit - 22, lw + 12, 24);
        ctx.fillStyle = '#244a63'; ctx.fillRect(xw - 6, plancher, lw + 12, 22);
        ctx.fillStyle = '#5a4b3c'; ctx.fillRect(xw, plancher - 4, lw, 6);
        ctx.fillStyle = '#1d3a4f'; ctx.fillRect(xw + lw + 6, plancher - 10, 0.4 * m - 12, 14); // attelage
        // roues (elles tournent quand le train avance)
        [0.9, 1.9, 7.1, 8.1].forEach(function (rx) {
          var cx = xw + rx * m, cy = solTrain - 14;
          ctx.fillStyle = '#2b2d31'; ctx.beginPath(); ctx.arc(cx, cy, 17, 0, TAU); ctx.fill();
          ctx.strokeStyle = '#8a8f96'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(rot) * 14, cy + Math.sin(rot) * 14); ctx.stroke();
        });
      });
      // banquette et passagère (le spectateur du cas 1)
      var xb = ecran(xg + 2.2);
      ctx.fillStyle = '#8c3b2e'; ctx.fillRect(xb - 10, plancher - 70, 22, 70); ctx.fillRect(xb - 10, plancher - 44, 80, 16);
      ctx.fillStyle = '#3b3f6b'; ctx.fillRect(xb + 22, plancher - 92, 26, 52);
      ctx.fillStyle = '#c58c63'; ctx.beginPath(); ctx.arc(xb + 34, plancher - 106, 14, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2a1d15'; ctx.beginPath(); ctx.arc(xb + 36, plancher - 112, 14, Math.PI, TAU); ctx.fill();
      ctx.strokeStyle = '#3b3f6b'; ctx.lineWidth = 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(xb + 34, plancher - 40); ctx.lineTo(xb + 64, plancher - 38); ctx.lineTo(xb + 64, plancher - 4); ctx.stroke();
      // le garçon debout, bras tendu
      var xgEc = ecran(xg);
      ctx.strokeStyle = '#26507a'; ctx.lineWidth = 15;
      ctx.beginPath(); ctx.moveTo(xgEc - 6, plancher - 4); ctx.lineTo(xgEc - 4, plancher - 78); ctx.moveTo(xgEc + 8, plancher - 4); ctx.lineTo(xgEc + 4, plancher - 78); ctx.stroke();
      ctx.strokeStyle = '#e07a2f'; ctx.lineWidth = 30;
      ctx.beginPath(); ctx.moveTo(xgEc, plancher - 80); ctx.lineTo(xgEc - 2, plancher - 130); ctx.stroke();
      ctx.fillStyle = '#8a5a3c'; ctx.beginPath(); ctx.arc(xgEc - 2, plancher - 154, 15, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1b1410'; ctx.beginPath(); ctx.arc(xgEc - 4, plancher - 160, 15, Math.PI * 0.95, TAU * 1.02); ctx.fill();
      ctx.strokeStyle = '#8a5a3c'; ctx.lineWidth = 9;
      var main = { x: xgEc + 0.45 * m, y: plancher - HAUT * m - 8 };
      ctx.beginPath(); ctx.moveTo(xgEc + 4, plancher - 126); ctx.lineTo(main.x - 6, main.y + 4); ctx.stroke();
      // la balle : x = celui de la main (elle garde la vitesse du train), y calculé
      var bx = ecran(xg + 0.45), by = plancher - sim.by * m - 8;
      if (sim.lachee && (trace.length === 0 || sim.temps - trace[trace.length - 1].tps >= 0.08)) {
        trace.push({ tps: sim.temps, xs: xg + 0.45, y: sim.by });
      }
      if ($('#e2-trace').checked) {
        trace.forEach(function (p) {
          // les points gardent leur position dans le repère de l'observateur choisi
          var xpe = cas === 1 ? ecran(p.xs + (xg - (p.tps * V))) : ecran(p.xs);
          ctx.fillStyle = 'rgba(228,87,46,.9)';
          ctx.beginPath(); ctx.arc(xpe, plancher - p.y * m - 8, 4, 0, TAU); ctx.fill();
        });
      }
      ctx.fillStyle = '#e4572e';
      ctx.beginPath(); ctx.arc(bx, by, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(bx - 3, by - 3, 3, 0, TAU); ctx.fill();
      // cas 2 : la personne dans l'herbe, au premier plan
      if (cas === 2) {
        var xp = 70;
        ctx.fillStyle = '#5e8f53'; ctx.fillRect(0, H - 26, W, 26);
        ctx.fillStyle = '#2b4a6f'; ctx.beginPath(); ctx.ellipse(xp, H - 36, 26, 30, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#6b4a32'; ctx.beginPath(); ctx.arc(xp, H - 78, 16, 0, TAU); ctx.fill();
        ctx.fillStyle = '#d8b04a'; ctx.beginPath(); ctx.arc(xp, H - 84, 17, Math.PI, TAU); ctx.fill();
      }
      // légende
      ctx.fillStyle = 'rgba(23,24,28,.78)'; ctx.fillRect(W - 374, H - 46, 360, 34);
      ctx.fillStyle = '#fff'; ctx.font = '600 15px Lexend, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(cas === 1 ? 'Ce que voit la passagère assise dans le train' : 'Ce que voit la personne assise dans l\'herbe', W - 362, H - 24);
    }
    t.dessiner = dessiner;
    dessiner();
    function lancer() {
      if (anim) anim.stop();
      remise();
      st.vus[cas] = true;
      M.trace('E2-train', 'lacher', 'cas' + cas, { ralenti: $('#e2-ralenti').checked, trace: $('#e2-trace').checked });
      M.sauver();
      majTableaux();
      anim = M.boucle(function (dt) {
        var k = $('#e2-ralenti').checked ? 0.3 : 1;
        avancer(dt * k);
        dessiner();
        if (sim.temps > 1.9) { anim = null; return false; }
      }, t.canvas);
    }
    $('#e2-lacher').addEventListener('click', lancer);
    $('#e2-trace').addEventListener('change', dessiner);
    $$('#e2 .onglet').forEach(function (b) {
      b.addEventListener('click', function () {
        cas = parseInt(b.dataset.cas, 10);
        $$('#e2 .onglet').forEach(function (x) { x.classList.toggle('actif', x === b); x.setAttribute('aria-selected', x === b); });
        if (anim) { anim.stop(); anim = null; }
        remise();
        dessiner();
      });
    });

    // tableaux à remplir
    var OBJETS = [['arbres', 'Les arbres et les collines'], ['train', 'Le train'], ['garcon', 'Le garçon'], ['balle', 'La balle']];
    var BONNES = { 1: { arbres: 'mvt', train: 'imm', garcon: 'imm', balle: 'mvt' }, 2: { arbres: 'imm', train: 'mvt', garcon: 'mvt', balle: 'mvt' } };
    var EXPL = {
      1: 'Pour la passagère assise dans le train, le train et le garçon <strong>gardent la même position</strong> : ils sont immobiles. Les arbres et les collines défilent derrière les fenêtres et la balle tombe : ils sont en mouvement.',
      2: 'Pour la personne assise dans l\'herbe, les arbres ne bougent pas. Le train et le garçon <strong>avancent</strong>. La balle avance avec le train tout en tombant : elle est en mouvement.'
    };
    function tableau(c) {
      var r = st.tab[c];
      var fait = st.q['tab' + c] && st.q['tab' + c].ok;
      var html = '<h3>Cas ' + c + ' · ' + (c === 1 ? 'assise dans le train' : 'assise dans l\'herbe') + '</h3>';
      if (!st.vus[c] && !fait) html += '<p class="attente">Regarde d\'abord la scène du cas ' + c + ' (onglet au-dessus, puis «&nbsp;Lâcher la balle&nbsp;»).</p>';
      else {
        html += '<div class="tab-lignes">' + OBJETS.map(function (o) {
          return '<div class="tab-ligne"><span>' + o[1] + '</span><div class="seg" data-obj="' + o[0] + '">' +
            '<button type="button" data-v="imm" class="' + (r[o[0]] === 'imm' ? 'choisi' : '') + '"' + (fait ? ' disabled' : '') + '>immobile</button>' +
            '<button type="button" data-v="mvt" class="' + (r[o[0]] === 'mvt' ? 'choisi' : '') + '"' + (fait ? ' disabled' : '') + '>en mouvement</button></div></div>';
        }).join('') + '</div>';
        if (!fait) html += '<button type="button" class="btn btn-plein verif">Vérifier le cas ' + c + '</button>';
        html += '<div class="retour' + (fait ? ' ok' : '') + '" role="status">' + (fait ? EXPL[c] : '') + '</div>';
      }
      var zone = $('#e2-tab' + c);
      zone.innerHTML = html;
      zone.classList.toggle('reussi', !!fait);
      $$('.seg', zone).forEach(function (seg) {
        seg.addEventListener('click', function (e) {
          var b = e.target.closest('button');
          if (!b || b.disabled) return;
          r[seg.dataset.obj] = b.dataset.v;
          $$('button', seg).forEach(function (x) { x.classList.toggle('choisi', x === b); });
          M.sauver();
        });
      });
      var v = $('.verif', zone);
      if (v) v.addEventListener('click', function () {
        var q = st.q['tab' + c] || (st.q['tab' + c] = { essais: 0, ok: false, premierOk: null });
        var manque = OBJETS.some(function (o) { return !r[o[0]]; });
        if (manque) { M.toast('Choisis une réponse pour chaque ligne.'); return; }
        var faux = OBJETS.filter(function (o) { return r[o[0]] !== BONNES[c][o[0]]; });
        q.essais++;
        if (q.premierOk === null) q.premierOk = !faux.length;
        M.trace('E2-tab' + c, 'verification', faux.length ? 'faux' : 'juste', { erreurs: faux.length });
        if (!faux.length) { q.ok = true; M.sauver(); majTableaux(); verifierFin(); return; }
        M.sauver();
        var ret = $('.retour', zone);
        ret.className = 'retour ko apparait';
        ret.innerHTML = (faux.length === 1 ? 'Une ligne est fausse' : faux.length + ' lignes sont fausses') + ' : ' + faux.map(function (o) { return o[1].toLowerCase(); }).join(', ') + '. Rejoue la scène en te mettant à la place de cet observateur : l\'objet change-t-il de place <strong>sur l\'écran</strong>&nbsp;?';
      });
    }
    function majTableaux() { tableau(1); tableau(2); }
    majTableaux();
    function verifierFin() {
      if (!(st.q.tab1 && st.q.tab1.ok && st.q.tab2 && st.q.tab2.ok)) return;
      var zone = $('#e2-dec');
      if (!zone.querySelector('.question')) {
        M.enchainer(zone, 2, [{
          id: 'conclusion',
          q: 'Le garçon est immobile pour la passagère, mais en mouvement pour la personne dans l\'herbe. Qu\'en conclus-tu&nbsp;?',
          opts: [['obs', 'Le mouvement d\'un objet dépend de l\'observateur.'], ['err', 'L\'une des deux personnes se trompe.'], ['vite', 'Le garçon bouge seulement quand le train accélère.']],
          bonne: 'obs',
          ok: 'Exactement : il n\'y a pas d\'erreur, chacun a raison <strong>de son point de vue</strong>. Pour décrire un mouvement, il faut toujours dire <strong>par rapport à quoi</strong>.',
          ko: { err: 'Les deux ont raison ! Chacun décrit ce qu\'il voit depuis sa place.', vite: 'Le train roule ici à vitesse constante. Le garçon est pourtant vu différemment par les deux personnes.' }
        }], function () {
          M.decouvrir('d2', zone);
          M.terminer(2);
        });
      }
    }
    verifierFin();
  };

  // ==================================================================== ÉTAPE 3 : trajectoire
  M.INIT[3] = function () {
    var st = M.etape(3);
    var W = 900, H = 460;
    var t = M.toile($('#cv-ski'), W, H), ctx = t.ctx;
    // tracés des deux skieuses : départ (450, 40) → arrivée (450, 410)
    function chemin(amp, n, phase) {
      var pts = [];
      for (var i = 0; i <= 400; i++) {
        var u = i / 400;
        var env = Math.sin(Math.PI * u); // virages plus larges au milieu
        pts.push({ x: 450 + amp * env * Math.sin(TAU * n * u + phase), y: 40 + 370 * u });
      }
      return pts;
    }
    var chemins = [chemin(190, 2.5, 0), chemin(70, 4, Math.PI)];
    var couleurs = ['#d4492f', '#2a7ab0'];
    // vitesse le long du chemin : plus vite quand la skieuse pointe vers le bas de la pente
    function progression(pts, duree) {
      var lng = [0];
      for (var i = 1; i < pts.length; i++) lng.push(lng[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
      var tps = [0];
      for (var j = 1; j < pts.length; j++) {
        var dx = pts[j].x - pts[j - 1].x, dy = pts[j].y - pts[j - 1].y, d = Math.hypot(dx, dy);
        var pente = dy / (d || 1); // 1 = droit dans la pente
        var v = 60 + 130 * pente * pente + 40 * Math.min(1, j / 60);
        tps.push(tps[j - 1] + d / v);
      }
      var k = duree / tps[tps.length - 1];
      return tps.map(function (x) { return x * k; });
    }
    var horaires = [progression(chemins[0], 6.2), progression(chemins[1], 5.6)];
    function indice(h, tps) { for (var i = 0; i < h.length; i++) if (h[i] > tps) return i; return h.length - 1; }
    function decor() {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#f4f8fb'); g.addColorStop(1, '#e3ecf3');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(160,185,205,.25)';
      for (var i = 0; i < 14; i++) { ctx.beginPath(); ctx.ellipse((i * 137) % W, (i * 89) % H, 90, 14, -0.2, 0, TAU); ctx.fill(); }
      // sapins vus de dessus sur les bords
      [[40, 80], [80, 200], [30, 330], [860, 110], [830, 260], [870, 380], [120, 420], [790, 40]].forEach(function (p) {
        ctx.fillStyle = '#2f5d46'; ctx.beginPath(); ctx.arc(p[0], p[1], 20, 0, TAU); ctx.fill();
        ctx.fillStyle = '#3f7a5a'; ctx.beginPath(); ctx.arc(p[0] - 4, p[1] - 4, 11, 0, TAU); ctx.fill();
      });
      // départ et chalet
      ctx.fillStyle = '#e4572e'; ctx.fillRect(448, 14, 3, 30);
      ctx.beginPath(); ctx.moveTo(451, 14); ctx.lineTo(470, 20); ctx.lineTo(451, 26); ctx.fill();
      ctx.fillStyle = '#6b4a2f'; ctx.fillRect(420, 418, 60, 34);
      ctx.fillStyle = '#9c3b2a'; ctx.beginPath(); ctx.moveTo(412, 420); ctx.lineTo(450, 400); ctx.lineTo(488, 420); ctx.fill();
      ctx.fillStyle = '#5a6570'; ctx.font = '600 13px Lexend, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('Départ', 476, 30); ctx.fillText('Chalet', 492, 440);
      ctx.fillText('sens de la pente ↓', 20, 24);
    }
    function traceSki(pts, jusqua) {
      // deux sillons parallèles (les skis)
      [-4, 4].forEach(function (dec) {
        ctx.strokeStyle = 'rgba(120,145,170,.75)'; ctx.lineWidth = 2;
        ctx.beginPath();
        for (var i = 1; i <= jusqua; i++) {
          var a = pts[i - 1], b = pts[i];
          var nx = -(b.y - a.y), ny = b.x - a.x, l = Math.hypot(nx, ny) || 1;
          var x = b.x + nx / l * dec, y = b.y + ny / l * dec;
          if (i === 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    }
    function dessiner(tps) {
      decor();
      [0, 1].forEach(function (k) {
        var i = tps == null ? chemins[k].length - 1 : indice(horaires[k], tps);
        traceSki(chemins[k], i);
        if (tps != null) {
          var a = chemins[k][Math.max(0, i - 1)], b = chemins[k][i];
          D.skieuse(ctx, b.x, b.y, Math.atan2(b.y - a.y, b.x - a.x), 18, couleurs[k]);
        }
      });
      if (tps == null) {
        ctx.font = '600 14px Lexend, sans-serif';
        ctx.fillStyle = couleurs[0]; ctx.fillText('Léa', 655, 170);
        ctx.fillStyle = couleurs[1]; ctx.fillText('Inès', 395, 120);
      }
    }
    t.dessiner = function () { dessiner(st.lance ? null : 0); };
    t.dessiner();
    var anim = null;
    $('#e3-lancer').addEventListener('click', function () {
      if (anim) anim.stop();
      M.trace('E3-ski', 'lancer');
      anim = M.boucle(function (dt, total) {
        dessiner(total);
        if (total > 6.4) { dessiner(null); anim = null; if (!st.lance) { st.lance = true; M.sauver(); poser(); } return false; }
      }, t.canvas);
    });
    function poser() {
      if ($('#e3-q1').childNodes.length) return;
      M.enchainer($('#e3-q1'), 3, [
        {
          id: 'meme', q: 'Léa et Inès sont parties du même endroit et sont arrivées au même endroit. Ont-elles fait le même chemin&nbsp;?',
          opts: [['non', 'Non'], ['oui', 'Oui']], bonne: 'non', melanger: false,
          ok: 'Non : leurs traces dans la neige sont différentes. Même départ, même arrivée, mais pas le même chemin.',
          ko: { oui: 'Regarde les traces laissées dans la neige : se superposent-elles&nbsp;?' }
        },
        {
          id: 'trace', q: 'La trace laissée dans la neige, c\'est&hellip;',
          opts: [['toutes', 'l\'ensemble de toutes les positions occupées par la skieuse pendant la descente'], ['arrivee', 'la position de la skieuse à l\'arrivée'], ['vitesse', 'la vitesse de la skieuse']],
          bonne: 'toutes',
          ok: 'Oui. Cette ligne formée par toutes les positions successives porte un nom&nbsp;: la <strong>trajectoire</strong>.',
          ko: { arrivee: 'L\'arrivée n\'est qu\'un point. La trace est une ligne qui part du départ.', vitesse: 'La trace ne dit pas à quelle vitesse la skieuse allait : elle montre seulement par où elle est passée.' }
        }
      ], function () { $('#e3-types').hidden = false; trio(); M.defiler($('#e3-types')); });
    }

    // --- les trois familles de mouvements selon la forme de la trajectoire
    var trioLance = false;
    function trio() {
      if (trioLance) return;
      trioLance = true;
      var figs = $$('#e3-trio .mini');
      st.trio = st.trio || {};
      figs.forEach(function (fig, k) {
        var tm = M.toile($('canvas', fig), 280, 190);
        var c = tm.ctx;
        var dessinsMini = [
          function (u) { // palet : glisse en ligne droite (frottement faible)
            c.fillStyle = '#e8f2f8'; c.fillRect(0, 0, 280, 190);
            c.strokeStyle = 'rgba(200,60,60,.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(140, 0); c.lineTo(140, 190); c.stroke();
            var x = 25 + 230 * (1 - Math.pow(1 - u, 1.6)), y = 150 - 110 * (1 - Math.pow(1 - u, 1.6));
            c.strokeStyle = '#e4572e'; c.lineWidth = 3; c.setLineDash([2, 6]); c.beginPath(); c.moveTo(25, 150); c.lineTo(x, y); c.stroke(); c.setLineDash([]);
            c.fillStyle = '#111'; c.beginPath(); c.ellipse(x, y, 11, 8, 0, 0, TAU); c.fill();
          },
          function (u) { // tête du marteau qui tourne autour du lanceur
            c.fillStyle = '#d9d4c7'; c.fillRect(0, 0, 280, 190);
            c.strokeStyle = '#aaa'; c.lineWidth = 2; c.beginPath(); c.arc(140, 95, 34, 0, TAU); c.stroke();
            var a = u * TAU * 1.5 - Math.PI / 2;
            var x = 140 + 70 * Math.cos(a), y = 95 + 70 * Math.sin(a);
            c.strokeStyle = '#e4572e'; c.lineWidth = 3; c.setLineDash([2, 6]); c.beginPath(); c.arc(140, 95, 70, -Math.PI / 2, a); c.stroke(); c.setLineDash([]);
            c.strokeStyle = '#555'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(140, 95); c.lineTo(x, y); c.stroke();
            c.fillStyle = '#26507a'; c.beginPath(); c.ellipse(140, 95, 13, 17, a, 0, TAU); c.fill();
            c.fillStyle = '#222'; c.beginPath(); c.arc(140, 95, 8, 0, TAU); c.fill();
            c.fillStyle = '#444'; c.beginPath(); c.arc(x, y, 8, 0, TAU); c.fill();
          },
          function (u) { // lancer franc : parabole
            c.fillStyle = '#f1e3c8'; c.fillRect(0, 0, 280, 190);
            c.fillStyle = '#c99a5b'; c.fillRect(0, 172, 280, 18);
            c.strokeStyle = '#777'; c.lineWidth = 4; c.beginPath(); c.moveTo(262, 190); c.lineTo(262, 40); c.stroke();
            c.fillStyle = '#fff'; c.fillRect(250, 30, 8, 50);
            c.strokeStyle = '#e4572e'; c.lineWidth = 3; c.beginPath(); c.moveTo(222, 66); c.lineTo(250, 66); c.stroke();
            function pos(v) { return { x: 30 + 206 * v, y: 110 - 44 * v - 280 * v * (1 - v) }; }
            c.strokeStyle = '#e4572e'; c.lineWidth = 3; c.setLineDash([2, 6]); c.beginPath();
            for (var i = 0; i <= 40; i++) { var p = pos(u * i / 40); if (!i) c.moveTo(p.x, p.y); else c.lineTo(p.x, p.y); }
            c.stroke(); c.setLineDash([]);
            var q = pos(u);
            c.fillStyle = '#e07b24'; c.beginPath(); c.arc(q.x, q.y, 9, 0, TAU); c.fill();
            c.strokeStyle = '#6b3a12'; c.lineWidth = 1; c.beginPath(); c.arc(q.x, q.y, 9, 0, TAU); c.moveTo(q.x - 9, q.y); c.lineTo(q.x + 9, q.y); c.stroke();
          }
        ];
        var dur = [2.2, 2.6, 1.6];
        tm.dessiner = function () { dessinsMini[k](1); };
        if (M.reduit) dessinsMini[k](1);
        else M.boucle(function (dt, total) {
          var cyc = total % (dur[k] + 1.2);
          dessinsMini[k](Math.min(1, cyc / dur[k]));
        }, tm.canvas);
        if (st.trio[fig.dataset.bon]) { fig.classList.add('ok'); $('.mini-nom', fig).textContent = 'mouvement ' + fig.dataset.bon; }
      });
      var choisie = null;
      $('#e3-etiquettes').addEventListener('click', function (e) {
        var b = e.target.closest('.etiquette');
        if (!b || b.disabled) return;
        choisie = b.dataset.nom;
        $$('#e3-etiquettes .etiquette').forEach(function (x) { x.classList.toggle('active', x === b); });
      });
      $$('.etiquette').forEach(function (b) { if (st.trio[b.dataset.nom]) b.disabled = true; });
      figs.forEach(function (fig) {
        fig.addEventListener('click', function () {
          if (fig.classList.contains('ok')) return;
          if (!choisie) { M.toast('Clique d\'abord sur un nom.'); return; }
          var juste = choisie === fig.dataset.bon;
          var q = st.q['trio-' + fig.dataset.bon] || (st.q['trio-' + fig.dataset.bon] = { essais: 0, ok: false, premierOk: null });
          q.essais++;
          if (q.premierOk === null) q.premierOk = juste;
          M.trace('E3-trio', 'association', juste ? 'juste' : 'faux', { nom: choisie, animation: fig.dataset.bon });
          var ret = $('#e3-retour');
          if (juste) {
            q.ok = true; st.trio[choisie] = true;
            fig.classList.add('ok'); $('.mini-nom', fig).textContent = 'mouvement ' + choisie;
            var et = $('#e3-etiquettes [data-nom="' + choisie + '"]'); et.disabled = true; et.classList.remove('active');
            choisie = null;
            ret.className = 'retour ok apparait';
            ret.innerHTML = { rectiligne: 'La trajectoire est une <strong>droite</strong> : le mouvement est <strong>rectiligne</strong>.', circulaire: 'La trajectoire est un <strong>cercle</strong> (ou un morceau de cercle) : le mouvement est <strong>circulaire</strong>.', curviligne: 'La trajectoire est une <strong>courbe</strong> qui n\'est pas un cercle : le mouvement est <strong>curviligne</strong>.' }[fig.dataset.bon];
          } else {
            fig.classList.remove('secoue'); void fig.offsetWidth; fig.classList.add('secoue');
            ret.className = 'retour ko apparait';
            ret.innerHTML = 'Pas celle-là. Regarde la forme de la ligne pointillée laissée par l\'objet.';
          }
          M.sauver();
          if (Object.keys(st.trio).length === 3) fin();
        });
      });
      if (Object.keys(st.trio).length === 3) fin();
    }
    function fin() {
      M.decouvrir('d3', $('#e3-dec'));
      M.terminer(3);
    }
    if (st.lance) { dessiner(null); poser(); } // en dernier : trio() doit être défini
  };

  // ==================================================================== ÉTAPE 4 : tri des mouvements (rectiligne, circulaire, curviligne)
  M.INIT[4] = function () {
    var st = M.etape(4);
    st.rep = st.rep || {};
    var g = 9.81;
    // chaque situation : fond, trajectoire (fonction de u ∈ [0,1] → point en px), objet, réponse, explication
    var S = [
      { id: 'fleche', titre: 'La flèche d\'un tir à l\'arc', fond: 'ciel', bon: 'rectiligne',
        p: function (u) { return { x: 20 + 245 * u, y: 92 + 6 * u * u }; }, objet: 'fleche',
        expl: 'La flèche va si vite que, sur la distance de la cible, sa trajectoire est pratiquement une droite : mouvement rectiligne.' },
      { id: 'saut', titre: 'Le saut d\'un skieur', fond: 'neige', bon: 'curviligne',
        p: function (u) { var x = 30 + 230 * u; return { x: x, y: 70 - 150 * u + 210 * u * u }; }, objet: 'point',
        expl: 'La trajectoire est une arche (une parabole) : c\'est une courbe, mais pas un cercle. Mouvement curviligne.' },
      { id: 'rugby', titre: 'Le ballon lors d\'une chandelle au rugby', fond: 'herbe', bon: 'curviligne',
        p: function (u) { return { x: 30 + 220 * u, y: 150 - 4 * 120 * u * (1 - u) }; }, objet: 'ovale',
        expl: 'Le ballon monte puis redescend, sa trajectoire est une arche : mouvement curviligne.' },
      { id: 'marteau', titre: 'La tête du marteau, avant le lâcher, par rapport au sol', fond: 'cercle', bon: 'circulaire',
        p: function (u) { var a = u * TAU * 2 - Math.PI / 2; return { x: 140 + 62 * Math.cos(a), y: 92 + 62 * Math.sin(a) }; }, objet: 'boule',
        expl: 'Tant que l\'athlète tourne, la tête du marteau reste à la même distance de lui. Sa trajectoire est un cercle : mouvement circulaire.' },
      { id: 'nageuse', titre: 'Une nageuse, par rapport au bord du bassin', fond: 'piscine', bon: 'rectiligne',
        p: function (u) { return { x: 22 + 236 * u, y: 96 }; }, objet: 'nageuse',
        expl: 'La nageuse suit sa ligne d\'eau, sa trajectoire est une droite : mouvement rectiligne.' },
      { id: 'foot', titre: 'Un footballeur pendant un match', fond: 'terrain', bon: 'curviligne',
        p: function (u) { return { x: 30 + 215 * u + 14 * Math.sin(u * 5), y: 100 + 45 * Math.sin(u * 3.6 + 0.4) - 16 * Math.sin(u * 7 + 1) }; }, objet: 'point',
        expl: 'Il change sans arrêt de direction : sa trajectoire est une courbe quelconque. Mouvement curviligne.' },
      { id: 'velo', titre: 'Des cyclistes sur une route droite', fond: 'route', bon: 'rectiligne',
        p: function (u) { return { x: 22 + 236 * u, y: 120 }; }, objet: 'velo',
        expl: 'La route est droite, la trajectoire est une droite : mouvement rectiligne.' },
      { id: 'panier', titre: 'Le ballon lors d\'un tir au panier', fond: 'salle', bon: 'curviligne',
        p: function (u) { return { x: 40 + 200 * u, y: 120 - 4 * 85 * u * (1 - u) - 50 * u }; }, objet: 'basket',
        expl: 'La trajectoire du ballon est une arche, pas un morceau de cercle : mouvement curviligne.' },
      { id: 'sprint', titre: 'Un coureur du 100 m', fond: 'piste', bon: 'rectiligne',
        p: function (u) { return { x: 22 + 236 * u, y: 110 }; }, objet: 'point',
        expl: 'Le 100 m se court en ligne droite, dans son couloir. La trajectoire est une droite : mouvement rectiligne.' },
      { id: 'roue', titre: 'Une nacelle de grande roue, par rapport au sol', fond: 'roue', bon: 'circulaire',
        p: function (u) { var a = u * TAU - Math.PI / 2; return { x: 140 + 66 * Math.cos(a), y: 98 + 66 * Math.sin(a) }; }, objet: 'nacelle',
        expl: 'La nacelle tourne autour de l\'axe de la roue, toujours à la même distance. Sa trajectoire est un cercle : mouvement circulaire.' }
    ];
    void g;
    var FONDS = {
      ciel: function (c) { c.fillStyle = '#dcecf5'; c.fillRect(0, 0, 280, 190); c.fillStyle = '#86b36f'; c.fillRect(0, 150, 280, 40); c.fillStyle = '#c33'; c.beginPath(); c.arc(266, 98, 16, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(266, 98, 10, 0, TAU); c.fill(); c.fillStyle = '#c33'; c.beginPath(); c.arc(266, 98, 4, 0, TAU); c.fill(); },
      neige: function (c) { c.fillStyle = '#dbe9f4'; c.fillRect(0, 0, 280, 190); c.fillStyle = '#f7fbfe'; c.beginPath(); c.moveTo(0, 190); c.lineTo(0, 90); c.lineTo(40, 82); c.lineTo(40, 190); c.fill(); c.beginPath(); c.moveTo(200, 150); c.lineTo(280, 190); c.lineTo(200, 190); c.fill(); },
      herbe: function (c) { c.fillStyle = '#dfeef5'; c.fillRect(0, 0, 280, 190); c.fillStyle = '#5f9a4e'; c.fillRect(0, 158, 280, 32); },
      cercle: function (c) { c.fillStyle = '#d9d4c7'; c.fillRect(0, 0, 280, 190); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(140, 92, 24, 0, TAU); c.stroke(); c.fillStyle = '#26507a'; c.beginPath(); c.arc(140, 92, 11, 0, TAU); c.fill(); c.fillStyle = '#5a6570'; c.font = '500 11px Lexend, sans-serif'; c.fillText('vue de dessus', 8, 182); },
      piscine: function (c) { c.fillStyle = '#5bb3d6'; c.fillRect(0, 0, 280, 190); c.fillStyle = '#e9e2d2'; c.fillRect(0, 0, 14, 190); c.fillRect(266, 0, 14, 190); c.strokeStyle = '#f2f2f2'; c.lineWidth = 3; c.setLineDash([8, 6]); [48, 144].forEach(function (y) { c.beginPath(); c.moveTo(14, y); c.lineTo(266, y); c.stroke(); }); c.setLineDash([]); c.fillStyle = '#2b5f7a'; c.fillRect(14, 94, 252, 4); c.fillStyle = '#1d4a60'; c.font = '500 11px Lexend, sans-serif'; c.fillText('vue de dessus', 20, 182); },
      terrain: function (c) { c.fillStyle = '#4f9a4c'; c.fillRect(0, 0, 280, 190); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.strokeRect(8, 8, 264, 174); c.beginPath(); c.moveTo(140, 8); c.lineTo(140, 182); c.stroke(); c.beginPath(); c.arc(140, 95, 26, 0, TAU); c.stroke(); },
      route: function (c) { c.fillStyle = '#dfeef5'; c.fillRect(0, 0, 280, 190); c.fillStyle = '#6f9e5b'; c.fillRect(0, 140, 280, 50); c.fillStyle = '#4a4d52'; c.fillRect(0, 126, 280, 22); c.fillStyle = '#fff'; for (var i = 0; i < 10; i++) c.fillRect(i * 30, 136, 16, 2); },
      salle: function (c) { c.fillStyle = '#f1e3c8'; c.fillRect(0, 0, 280, 190); c.fillStyle = '#c99a5b'; c.fillRect(0, 172, 280, 18); c.strokeStyle = '#777'; c.lineWidth = 4; c.beginPath(); c.moveTo(268, 190); c.lineTo(268, 40); c.stroke(); c.fillStyle = '#fff'; c.fillRect(256, 28, 8, 46); c.strokeStyle = '#e4572e'; c.lineWidth = 3; c.beginPath(); c.moveTo(232, 72); c.lineTo(256, 72); c.stroke(); },
      piste: function (c) { c.fillStyle = '#c9583a'; c.fillRect(0, 0, 280, 190); c.fillStyle = '#fff'; [70, 150].forEach(function (y) { c.fillRect(0, y, 280, 2); }); c.fillRect(258, 70, 4, 82); c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '500 11px Lexend, sans-serif'; c.fillText('vue de dessus', 8, 182); },
      roue: function (c) { c.fillStyle = '#e6eef5'; c.fillRect(0, 0, 280, 190); c.strokeStyle = '#8b95a1'; c.lineWidth = 2; c.beginPath(); c.arc(140, 98, 66, 0, TAU); c.stroke(); for (var i = 0; i < 8; i++) { var a = i * TAU / 8; c.beginPath(); c.moveTo(140, 98); c.lineTo(140 + 66 * Math.cos(a), 98 + 66 * Math.sin(a)); c.stroke(); } c.beginPath(); c.moveTo(140, 98); c.lineTo(110, 188); c.moveTo(140, 98); c.lineTo(170, 188); c.stroke(); }
    };
    function objet(c, type, p, avant) {
      var ang = Math.atan2(p.y - avant.y, p.x - avant.x);
      c.save(); c.translate(p.x, p.y);
      if (type === 'fleche') { c.rotate(ang); c.strokeStyle = '#5a3d22'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-26, 0); c.lineTo(8, 0); c.stroke(); c.fillStyle = '#444'; c.beginPath(); c.moveTo(12, 0); c.lineTo(4, -4); c.lineTo(4, 4); c.fill(); c.fillStyle = '#e4572e'; c.fillRect(-28, -4, 8, 3); c.fillRect(-28, 1, 8, 3); }
      else if (type === 'ovale') { c.rotate(ang * 2); c.fillStyle = '#f2efe6'; c.beginPath(); c.ellipse(0, 0, 11, 7, 0, 0, TAU); c.fill(); c.strokeStyle = '#a33'; c.lineWidth = 1.5; c.stroke(); }
      else if (type === 'boule') { c.fillStyle = '#333'; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fill(); }
      else if (type === 'nageuse') { c.fillStyle = '#f2c230'; c.beginPath(); c.arc(6, 0, 6, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-12, 0, 12, 5, 0, 0, TAU); c.fill(); }
      else if (type === 'velo') { c.fillStyle = '#2e86ab'; c.beginPath(); c.arc(0, -18, 7, 0, TAU); c.fill(); c.strokeStyle = '#222'; c.lineWidth = 2; c.beginPath(); c.arc(-10, 0, 7, 0, TAU); c.arc(12, 0, 7, 0, TAU); c.stroke(); }
      else if (type === 'basket') { c.fillStyle = '#e07b24'; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fill(); c.strokeStyle = '#6b3a12'; c.lineWidth = 1; c.stroke(); }
      else if (type === 'nacelle') { c.fillStyle = '#e4572e'; c.fillRect(-8, -2, 16, 12); c.strokeStyle = '#555'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -2); c.lineTo(0, -8); c.stroke(); }
      else { c.fillStyle = '#17181c'; c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
      c.restore();
    }
    var ordre = st.ordre && st.ordre.length === S.length ? st.ordre : M.melanger(S.map(function (s) { return s.id; }));
    st.ordre = ordre;
    var grille = $('#e4-cartes');
    grille.innerHTML = ordre.map(function (id, k) {
      var s = S.filter(function (x) { return x.id === id; })[0];
      return '<article class="carte-traj" data-id="' + id + '"><canvas aria-label="' + M.esc(s.titre) + '"></canvas><h3>' + (k + 1) + '. ' + s.titre + '</h3>' +
        '<p class="defi-nom">Mouvement</p><div class="seg seg3">' + ['rectiligne', 'circulaire', 'curviligne'].map(function (n) { return '<button type="button" data-v="' + n + '">' + n + '</button>'; }).join('') + '</div><p class="expl"></p></article>';
    }).join('');
    $$('.carte-traj', grille).forEach(function (carte) {
      var s = S.filter(function (x) { return x.id === carte.dataset.id; })[0];
      var tm = M.toile($('canvas', carte), 280, 190), c = tm.ctx;
      var duree = s.id === 'marteau' ? 2.4 : s.id === 'roue' ? 4.5 : s.id === 'foot' ? 4 : 2.2;
      function dessin(u) {
        FONDS[s.fond](c);
        c.strokeStyle = '#e4572e'; c.lineWidth = 3; c.setLineDash([2, 6]); c.lineCap = 'round';
        c.beginPath();
        var n = Math.max(2, Math.round(80 * u));
        for (var i = 0; i <= n; i++) { var q = s.p(u * i / n); if (!i) c.moveTo(q.x, q.y); else c.lineTo(q.x, q.y); }
        c.stroke(); c.setLineDash([]);
        objet(c, s.objet, s.p(u), s.p(Math.max(0, u - 0.01)));
      }
      tm.dessiner = function () { dessin(1); };
      if (M.reduit) dessin(1);
      else M.boucle(function (dt, total) { dessin(Math.min(1, (total % (duree + 1.3)) / duree)); }, tm.canvas);
      var r = st.rep[s.id];
      function montrer() {
        carte.classList.add('reussi');
        $$('button', carte).forEach(function (b) { b.disabled = true; b.classList.toggle('choisi', b.dataset.v === s.bon); });
        $('.expl', carte).textContent = s.expl;
      }
      if (r && r.ok) montrer();
      $('.seg', carte).addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b || b.disabled) return;
        var rep = st.rep[s.id] || (st.rep[s.id] = { essais: 0, ok: false, premierOk: null });
        var juste = b.dataset.v === s.bon;
        rep.essais++;
        if (rep.premierOk === null) rep.premierOk = juste;
        M.trace('E4-' + s.id, 'reponse', juste ? 'juste' : 'faux', { choix: b.dataset.v });
        if (juste) { rep.ok = true; montrer(); }
        else {
          b.disabled = true; b.classList.add('ko');
          carte.classList.remove('secoue'); void carte.offsetWidth; carte.classList.add('secoue');
          $('.expl', carte).textContent = b.dataset.v === 'circulaire' ? 'Un cercle reste à la même distance d\'un centre. Est-ce le cas ici ?' : 'Observe la forme de la ligne pointillée jusqu\'au bout.';
        }
        M.sauver();
        compter();
      });
    });
    function compter() {
      var ok = S.filter(function (s) { return st.rep[s.id] && st.rep[s.id].ok; }).length;
      $('#e4-compteur').textContent = ok + ' situation' + (ok > 1 ? 's' : '') + ' sur ' + S.length;
      if (ok === S.length) { M.decouvrir('d4', $('#e4-dec')); M.terminer(4); }
    }
    compter();
  };

  // ==================================================================== ÉTAPE 5 : vitesse
  M.INIT[5] = function () {
    var st = M.etape(5);
    var W = 960, H = 250;
    var t = M.toile($('#cv-course'), W, H), ctx = t.ctx;
    var x0 = 70, px = 8.2; // 100 m = 820 px
    var VA = 10, VB = 9.8;
    function dessiner(tps) {
      ctx.fillStyle = '#5f9a4e'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#c9583a'; ctx.fillRect(0, 50, W, 150);
      ctx.fillStyle = '#fff';
      [50, 125, 200].forEach(function (y) { ctx.fillRect(0, y - 1, W, 2); });
      for (var d = 0; d <= 100; d += 10) {
        var x = x0 + d * px;
        ctx.fillStyle = d === 0 || d === 100 ? '#fff' : 'rgba(255,255,255,.35)';
        ctx.fillRect(x - (d % 50 ? 1 : 2), 50, d % 50 ? 2 : 4, 150);
        ctx.fillStyle = '#fff'; ctx.font = '600 13px Lexend, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(d + ' m', x, 40);
      }
      ctx.textAlign = 'left'; ctx.font = '600 14px Lexend, sans-serif';
      var dA = VA * tps, dB = VB * tps;
      ctx.fillStyle = '#fff'; ctx.fillText('Ama · 10 m/s', 12, 92); ctx.fillText('Bilal · 9,8 m/s', 12, 167);
      D.athleteDessus(ctx, x0 + dA * px, 88, 30, dA / 4.2, '#f2c230', '#6b4330');
      D.athleteDessus(ctx, x0 + dB * px, 163, 30, dB / 4.1, '#2e86ab', '#a8734f');
      if (tps >= 10) {
        var xb = x0 + VB * 10 * px, xa = x0 + 100 * px;
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(xb, 206); ctx.lineTo(xb, 222); ctx.moveTo(xa, 206); ctx.lineTo(xa, 222); ctx.moveTo(xb, 214); ctx.lineTo(xa, 214); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.font = '700 14px Lexend, sans-serif';
        ctx.fillText(st.q.ou && st.q.ou.ok ? 'écart : 2 m' : 'écart : ?', xb - 8, 240);
      }
    }
    var fini = !!st.vu;
    t.dessiner = function () { dessiner(fini ? 10 : 0); };
    t.dessiner();
    var anim = null;
    $('#e5-lancer').addEventListener('click', function () {
      if (anim) anim.stop();
      M.trace('E5-course', 'lancer');
      anim = M.boucle(function (dt, total) {
        var tps = Math.min(10, total);
        $('#e5-chrono').textContent = M.nombreFr(tps, 2) + ' s';
        dessiner(tps);
        if (tps >= 10) {
          anim = null;
          if (!st.vu) { st.vu = true; fini = true; M.sauver(); questions(); }
          return false;
        }
      }, t.canvas);
    });
    function questions() {
      var z = $('#e5-questions');
      if (z.childNodes.length) return;
      M.enchainer(z, 5, [
        {
          id: 'traj', q: 'Ama et Bilal ont-ils la même forme de trajectoire&nbsp;?',
          opts: [['oui', 'Oui, une droite pour tous les deux'], ['non', 'Non, leurs trajectoires sont différentes']], bonne: 'oui', melanger: false,
          ok: 'Oui : chacun court tout droit dans son couloir. Les deux trajectoires sont des droites, les deux mouvements sont rectilignes.',
          ko: { non: 'Regarde la forme du chemin de chacun : ligne droite, cercle ou courbe&nbsp;?' }
        },
        {
          id: 'diff', q: 'Pourtant leurs mouvements sont différents. Qu\'est-ce qui les différencie&nbsp;?',
          opts: [['vit', 'Leur vitesse'], ['traj', 'Leur trajectoire'], ['obs', 'L\'observateur']], bonne: 'vit',
          ok: 'Oui : Ama va <strong>plus vite</strong>. Deux mouvements peuvent avoir la même trajectoire et des vitesses différentes.',
          ko: { traj: 'Nous venons de voir que leurs trajectoires ont la même forme.', obs: 'Nous les regardons tous les deux depuis la tribune : même observateur.' }
        },
        {
          id: 'sens', q: 'Que signifie «&nbsp;Bilal court à 9,8 m/s&nbsp;»&nbsp;?',
          opts: [['m', 'Il parcourt 9,8 mètres chaque seconde.'], ['s', 'Il met 9,8 secondes pour faire un mètre.'], ['t', 'Il met 9,8 secondes pour faire le 100 m.']], bonne: 'm',
          ok: 'C\'est cela : m/s se lit «&nbsp;mètres par seconde&nbsp;». La vitesse est la <strong>distance parcourue pendant une unité de temps</strong>.',
          ko: { s: 'Ce serait très lent ! m/s se lit «&nbsp;mètres par seconde&nbsp;».', t: 'Regarde l\'unité : m/s, des mètres par seconde.' }
        }
      ], calcul);
    }
    function calcul() {
      var z = $('#e5-questions');
      var q = st.q.ou || (st.q.ou = { essais: 0, ok: false, premierOk: null });
      var bloc = document.createElement('div');
      bloc.className = 'question';
      bloc.innerHTML = '<p class="q-texte">Ama franchit la ligne d\'arrivée au bout de 10 s. Bilal parcourt 9,8 m chaque seconde. <strong>À combien de mètres de la ligne de départ est-il à ce moment-là&nbsp;?</strong></p>' +
        '<div class="saisie"><input id="e5-ou" inputmode="decimal" autocomplete="off" aria-label="Distance en mètres"><span>m</span><button type="button" class="btn btn-plein" id="e5-ou-ok">Valider</button></div><div class="retour" role="status"></div>';
      z.appendChild(bloc);
      var ret = $('.retour', bloc);
      function reussi() {
        $('#e5-ou').value = '98'; $('#e5-ou').disabled = true; $('#e5-ou-ok').hidden = true;
        ret.className = 'retour ok';
        ret.innerHTML = '9,8 m × 10 s = <strong>98 m</strong>. Bilal arrive 2 m derrière Ama. On retrouve la formule de la vitesse&nbsp;: <strong>v = d / t</strong>, donc d = v × t.';
        t.dessiner();
        M.decouvrir('d5', $('#e5-dec'));
        var pb = $('#e5-dec .problematique');
        if (!pb) $('#e5-dec').insertAdjacentHTML('beforeend', '<div class="problematique"><p class="surtitre">La question du coach</p><p>Un mouvement se caractérise par sa <strong>trajectoire</strong> et sa <strong>vitesse</strong>. Mais comment la trajectoire et la vitesse modifient-elles la nature du mouvement d\'un sportif&nbsp;? Pour le savoir, il faut pouvoir <strong>voir la vitesse changer</strong>. En 1880, un savant a trouvé comment.</p></div>');
        M.terminer(5);
      }
      if (q.ok) { reussi(); return; }
      M.defiler(bloc);
      function valider() {
        var v = M.lireNombre($('#e5-ou').value);
        if (isNaN(v)) { M.toast('Écris un nombre.'); return; }
        q.essais++;
        var juste = Math.abs(v - 98) < 0.01;
        if (q.premierOk === null) q.premierOk = juste;
        M.trace('E5-ou', 'reponse', juste ? 'juste' : 'faux', { valeur: v });
        if (juste) { q.ok = true; M.sauver(); reussi(); return; }
        M.sauver();
        ret.className = 'retour ko apparait';
        ret.innerHTML = v === 100 ? 'C\'est Ama qui est à 100 m. Bilal est un peu moins rapide.' : (v === 9.8 ? 'Ça, c\'est la distance parcourue en 1 seconde. Combien en 10 secondes&nbsp;?' : 'Pas encore. En 1 s, Bilal parcourt 9,8 m. En 10 s, il parcourt 10 fois plus.');
      }
      $('#e5-ou-ok').addEventListener('click', valider);
      $('#e5-ou').addEventListener('keydown', function (e) { if (e.key === 'Enter') valider(); });
    }
    if (st.vu) questions();
  };
})();
