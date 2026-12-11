// Étapes 6 à 9 : la chronophotographie de Marey et son appareil, le pointage avec la règle,
// le studio (uniforme, accéléré, ralenti), le défi du nom complet et le rappel des découvertes.
(function () {
  'use strict';
  var M = window.MVT, D = window.DESSINS, $ = M.$, $$ = M.$$;
  var TAU = D.TAU, lerp = D.lerp, clamp = D.clamp;
  var brouillon = document.createElement('canvas').getContext('2d'); // pour calculer sans dessiner

  // ==================================================================== ÉTAPE 6 : Marey et son appareil
  M.INIT[6] = function () {
    var st = M.etape(6);

    var simLance = false;
    function simulateur() {
      if (simLance) return;
      simLance = true;
      st.photos = st.photos || [];
      var W = 960, H = 460;
      var t = M.toile($('#cv-appareil'), W, H), ctx = t.ctx;
      // plaque : toile cachée, positif de l'image obtenue
      var PW = 300, PH = 150, pk = 2;
      var plaque = document.createElement('canvas'); plaque.width = PW * pk; plaque.height = PH * pk;
      var pc = plaque.getContext('2d');
      function viderPlaque() { pc.setTransform(1, 0, 0, 1, 0, 0); pc.globalCompositeOperation = 'source-over'; pc.fillStyle = '#060606'; pc.fillRect(0, 0, plaque.width, plaque.height); }
      viderPlaque();
      var SC = { x: 20, y: 20, w: 600, h: 300, m: 50, sol: 270 }; // scène vue par l'appareil
      var V = 3.4, X0 = -0.6, DUREE = 3.7;
      var sim = null, angle = 0;
      function scene(c, ox, oy, k, xm, fond, pourPlaque) {
        // fond (hangar noir ou mur clair), bande graduée au sol, coureur en blanc
        c.save();
        c.translate(ox, oy); c.scale(k, k);
        c.fillStyle = fond === 'clair' ? (pourPlaque ? '#7c776c' : '#d8d1c0') : (pourPlaque ? '#000' : '#141417');
        c.fillRect(0, 0, SC.w, SC.h);
        if (!pourPlaque && fond !== 'clair') { c.fillStyle = '#1d1d21'; for (var i = 0; i < 10; i++) c.fillRect(i * 62, 0, 2, SC.sol); }
        c.fillStyle = pourPlaque ? '#6d6d6d' : '#cfc8b6';
        c.fillRect(0, SC.sol + 6, SC.w, 8);
        if (xm != null) D.coureur(c, { x: xm * SC.m, sol: SC.sol, m: SC.m, phase: xm / D.LONG_CYCLE(0.7), allure: 0.7, couleur: pourPlaque ? '#bdbdbd' : '#f6f3ea', couleurLoin: pourPlaque ? '#9a9a9a' : '#d9d4c7' });
        c.restore();
      }
      function exposer(xm, fond) {
        pc.setTransform(pk, 0, 0, pk, 0, 0);
        pc.globalCompositeOperation = 'lighter';
        scene(pc, 0, 0, PW / SC.w, xm, fond, true);
        pc.globalCompositeOperation = 'source-over';
      }
      function dessiner(flash) {
        var fond = $('#e6-fond').value;
        ctx.fillStyle = '#f4efe4'; ctx.fillRect(0, 0, W, H);
        // la scène
        scene(ctx, SC.x, SC.y, 1, sim ? X0 + V * sim.t : null, fond, false);
        ctx.strokeStyle = '#17181c'; ctx.lineWidth = 2; ctx.strokeRect(SC.x, SC.y, SC.w, SC.h);
        ctx.fillStyle = '#17181c'; ctx.font = '600 13px Lexend, sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(fond === 'clair' ? 'Le terrain, devant un mur clair' : 'Le terrain, devant le hangar tendu de noir', SC.x, SC.y + SC.h + 22);
        // l'appareil, vu de côté, en bas
        var ax = 250, ay = 372;
        ctx.fillStyle = '#5b3a24'; ctx.fillRect(ax, ay, 150, 62);
        ctx.fillStyle = '#7a5434'; ctx.fillRect(ax + 6, ay + 6, 138, 50);
        ctx.fillStyle = '#2a2a2e'; ctx.fillRect(ax + 150, ay + 18, 30, 26);
        ctx.fillStyle = '#9bb4c4'; ctx.beginPath(); ctx.ellipse(ax + 182, ay + 31, 5, 11, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#2a2a2e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ax + 196, ay - 8); ctx.lineTo(ax + 196, ay + 70); ctx.stroke();
        ctx.fillStyle = '#e8e2d2'; ctx.fillRect(ax + 14, ay + 10, 8, 42);
        ctx.fillStyle = '#17181c'; ctx.font = '500 12px Lexend, sans-serif';
        ctx.fillText('plaque de verre', ax - 98, ay + 36);
        ctx.fillText('disque', ax + 204, ay + 2);
        ctx.fillText('objectif', ax + 150, ay + 84);
        ctx.strokeStyle = '#17181c'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ax - 4, ay + 32); ctx.lineTo(ax + 14, ay + 32); ctx.stroke();
        if (flash) {
          ctx.fillStyle = 'rgba(255,236,170,.55)';
          ctx.beginPath(); ctx.moveTo(ax + 186, ay + 31); ctx.lineTo(SC.x + SC.w * 0.45, SC.y + SC.h); ctx.lineTo(SC.x + SC.w * 0.75, SC.y + SC.h); ctx.closePath(); ctx.fill();
        }
        // le disque vu de face, à droite
        var dx = 790, dy = 118, R = 88;
        ctx.fillStyle = '#17181c'; ctx.font = '700 14px Overpass, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('LE DISQUE, VU DE FACE', dx, 18);
        ctx.fillStyle = '#2f2f35'; ctx.beginPath(); ctx.arc(dx, dy, R, 0, TAU); ctx.fill();
        ctx.fillStyle = '#4a4a52'; ctx.beginPath(); ctx.arc(dx, dy, 12, 0, TAU); ctx.fill();
        // fente qui tourne
        ctx.save(); ctx.translate(dx, dy); ctx.rotate(angle);
        ctx.fillStyle = flash ? '#ffe9a8' : '#f4efe4';
        ctx.fillRect(R * 0.55, -7, R * 0.38, 14);
        ctx.restore();
        // fenêtre de l'objectif (en haut)
        ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 3;
        ctx.strokeRect(dx - 9, dy - R * 0.95, 18, R * 0.42);
        ctx.fillStyle = '#e4572e'; ctx.font = '500 12px Lexend, sans-serif';
        ctx.fillText('objectif derrière', dx, dy + R + 18);
        // la plaque obtenue
        var px = 640, py = 268;
        ctx.fillStyle = '#17181c'; ctx.font = '700 14px Overpass, sans-serif'; ctx.textAlign = 'left';
        ctx.fillText('LA PLAQUE (TIRAGE)', px, py - 8);
        ctx.drawImage(plaque, px, py, PW, PH);
        ctx.strokeStyle = '#17181c'; ctx.lineWidth = 2; ctx.strokeRect(px, py, PW, PH);
        ctx.fillStyle = '#17181c'; ctx.font = '500 12px Lexend, sans-serif';
        var nb = sim ? sim.nb : (st.dernier ? st.dernier.nb : 0);
        ctx.fillText(nb + ' image' + (nb > 1 ? 's' : '') + ' sur la plaque', px, py + PH + 18);
      }
      t.dessiner = function () { dessiner(false); };
      dessiner(false);
      var anim = null;
      $('#e6-prendre').addEventListener('click', function () {
        if (anim) anim.stop();
        var tours = parseFloat($('#e6-tours').value), fond = $('#e6-fond').value;
        viderPlaque();
        // la fente passe devant l'objectif une fois par tour : la 1re exposition a lieu au début
        sim = { t: 0, nb: 0, tours: tours, fond: fond };
        angle = -Math.PI / 2 - 0.02;
        var flashReste = 0;
        anim = M.boucle(function (dt) {
          var ralenti = 0.45; // on montre la scène au ralenti pour voir le disque tourner
          var pas = dt * ralenti;
          var avant = angle;
          angle += TAU * tours * pas;
          sim.t += pas;
          // la fente a-t-elle croisé la fenêtre (angle -π/2 modulo 2π) pendant ce pas ?
          var cible = -Math.PI / 2;
          var nAvant = Math.floor((avant - cible) / TAU), nApres = Math.floor((angle - cible) / TAU);
          if (nApres > nAvant) {
            var xm = X0 + V * sim.t;
            if (xm > -0.3 && xm < SC.w / SC.m + 0.3) { exposer(xm, fond); sim.nb++; }
            flashReste = 0.12;
          }
          flashReste -= dt;
          dessiner(flashReste > 0);
          if (sim.t >= DUREE) {
            st.dernier = { nb: sim.nb, tours: tours, fond: fond };
            st.photos.push({ tours: tours, fond: fond, nb: sim.nb });
            M.trace('E6-appareil', 'photo', fond, { tours: tours, images: sim.nb });
            M.sauver();
            sim = null; anim = null;
            dessiner(false);
            questions();
            return false;
          }
        }, t.canvas);
      });
      $('#e6-fond').addEventListener('change', function () { if (!sim) dessiner(false); });
      if (st.photos.length) questions();
    }
    var qLancees = false;
    function questions() {
      if (qLancees) return;
      qLancees = true;
      M.enchainer($('#e6-q2'), 6, [
        {
          id: 'fond', q: 'Prends aussi une photo devant le <strong>mur clair</strong>. Pourquoi Marey photographiait-il un homme habillé en blanc devant un hangar noir&nbsp;?',
          opts: [['noir', 'Le noir n\'impressionne pas la plaque : seules les images de l\'homme s\'y ajoutent.'], ['chaud', 'Pour que l\'homme n\'ait pas trop chaud.'], ['nb', 'Parce que les photos de l\'époque étaient en noir et blanc.']],
          bonne: 'noir',
          ok: 'Exactement. Avec le mur clair, la lumière du mur s\'ajoute à chaque passage de la fente et la plaque devient toute grise&nbsp;: on ne voit plus l\'homme. Le fond noir n\'envoie presque pas de lumière, seul l\'homme en blanc laisse une trace.',
          ko: { chaud: 'Pense à ce qui arrive à la plaque à chaque passage de la fente. Essaie le mur clair.', nb: 'Toutes les photos étaient en noir et blanc, mais cela n\'explique pas le fond noir. Essaie le mur clair.' }
        },
        {
          id: 'regulier', q: 'Le disque tourne toujours à la même vitesse. Que peut-on dire de la durée entre deux images&nbsp;?',
          opts: [['meme', 'Elle est toujours la même.'], ['augm', 'Elle augmente au fil de la photo.'], ['coureur', 'Elle dépend de la vitesse du coureur.']],
          bonne: 'meme',
          ok: 'Oui : la fente repasse devant l\'objectif à chaque tour, donc à <strong>intervalles de temps égaux</strong>. C\'est ce qui rend la chronophotographie si utile aux scientifiques.',
          ko: { augm: 'Le disque ne ralentit pas : un tour prend toujours le même temps.', coureur: 'Le disque tourne sans s\'occuper du coureur.' }
        },
        {
          id: 'plusvite', q: 'Et si le disque tourne <strong>plus vite</strong>, les images sur la plaque sont&hellip;',
          opts: [['plus', 'plus nombreuses et plus rapprochées'], ['moins', 'moins nombreuses et plus écartées'], ['pareil', 'exactement pareilles']],
          bonne: 'plus',
          ok: 'Bien vu. Avec 4 tours par seconde, il y a une image tous les quarts de seconde. Sur la photo de Marey de l\'étape précédente, il y avait 0,5 s entre deux images.',
          koDefaut: 'Essaie avec 1 puis 4 tours par seconde et compare les plaques.'
        }
      ], function () {
        $('#e6-frise').hidden = false;
        M.decouvrir('d6', $('#e6-dec'));
        M.terminer(6);
      });
    }
    // questions posées en dernier : tout ce qu'elles utilisent est défini (rechargement)
    M.enchainer($('#e6-q1'), 6, [
      {
        id: 'combien', q: 'Combien de fois vois-tu le même homme sur cette photographie&nbsp;?',
        opts: [['9', '9 fois'], ['5', '5 fois'], ['12', '12 fois']], bonne: '9',
        ok: '9 fois&nbsp;! Il marche, puis se met à courir. Pourtant, c\'est <strong>une seule photographie</strong>.',
        koDefaut: 'Compte les silhouettes une par une, de la gauche vers la droite.'
      },
      {
        id: 'def', q: 'Ce type d\'image s\'appelle une <strong>chronophotographie</strong> (du grec <em>chronos</em>, le temps). D\'après toi, c\'est&hellip;',
        opts: [['ok', 'plusieurs photos d\'un objet en mouvement, prises à intervalles de temps égaux et réunies sur une seule image'], ['flou', 'une photo floue d\'un objet qui va trop vite'], ['film', 'un film projeté au cinéma']],
        bonne: 'ok',
        ok: 'Oui. Marey photographie l\'homme <strong>toujours au même rythme</strong> : ici, une image toutes les 0,5 s. Mais comment faire, en 1880, sans appareil numérique&nbsp;?',
        ko: { flou: 'Les silhouettes sont nettes, pas floues. Et il y en a plusieurs.', film: 'Un film est une suite d\'images séparées. Ici, tout est sur une seule image.' }
      }
    ], function () { $('#e6-appareil').hidden = false; simulateur(); M.defiler($('#e6-appareil')); });
  };

  // ==================================================================== ÉTAPE 7 : pointage et règle
  // Bassins des 9 silhouettes sur l'image d'origine (600 × 344 px), relevés à la main.
  var REF = [[24, 195], [73, 196], [124, 197], [177, 197], [233, 195], [300, 193], [372, 195], [460, 194], [557, 194]];
  var PX_PAR_CM = 600 / 15.9; // l'image est imprimée sur 15,9 cm dans la fiche papier

  M.INIT[7] = function () {
    var st = M.etape(7);
    st.points = st.points || [];
    st.mesures = st.mesures || {};

    // --- a. le point ou la croix ?
    (function demo() {
      var W = 960, H = 300, m = 74, sol = 262;
      var t = M.toile($('#cv-points'), W, H), ctx = t.ctx;
      var V = 3.2, marques = [], prochaine = 0;
      function dessiner(tps) {
        ctx.fillStyle = '#141417'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#cfc8b6'; ctx.fillRect(0, sol + 6, W, 6);
        var xm = -0.4 + V * tps;
        var info = D.coureur(ctx, { x: xm * m, sol: sol, m: m, phase: xm / D.LONG_CYCLE(0.75), allure: 0.75, couleur: '#f2eee4', couleurLoin: '#cfc9bb' });
        marques.forEach(function (k) {
          ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.arc(k.b.x, k.b.y, 5, 0, TAU); ctx.fill();
          ctx.strokeStyle = '#5ec2e8'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(k.p.x - 5, k.p.y - 5); ctx.lineTo(k.p.x + 5, k.p.y + 5); ctx.moveTo(k.p.x + 5, k.p.y - 5); ctx.lineTo(k.p.x - 5, k.p.y + 5); ctx.stroke();
        });
        ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.arc(info.bassin.x, info.bassin.y, 6, 0, TAU); ctx.fill();
        ctx.font = '600 13px Lexend, sans-serif'; ctx.textAlign = 'left';
        ctx.fillStyle = '#e4572e'; ctx.fillText('● bassin', 16, 24);
        ctx.fillStyle = '#5ec2e8'; ctx.fillText('✕ pied droit', 100, 24);
        return info;
      }
      var duree = (W / m + 0.8) / V;
      if (M.reduit) { for (var q = 0; q < duree; q += 0.1) { var i0 = dessiner(q); marques.push({ b: i0.bassin, p: i0.pied }); } dessiner(duree - 0.3); }
      else M.boucle(function (dt, total) {
        var tps = total % (duree + 1);
        if (tps < prochaine - 0.5) { marques = []; prochaine = 0; }
        if (tps >= prochaine && tps < duree) {
          var xm = -0.4 + V * prochaine;
          var info = D.coureur(brouillon, { x: xm * m, sol: sol, m: m, phase: xm / D.LONG_CYCLE(0.75), allure: 0.75 });
          marques.push({ b: info.bassin, p: info.pied });
          prochaine += 0.1;
        }
        dessiner(Math.min(tps, duree));
      }, t.canvas);
    })();

    // --- b. pointage sur la photo
    var svg = $('#e7-calque'), NS = 'http://www.w3.org/2000/svg';
    function el(nom, attrs, parent) {
      var e = document.createElementNS(NS, nom);
      Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
      (parent || svg).appendChild(e);
      return e;
    }
    function versSvg(e) {
      var r = svg.getBoundingClientRect();
      return { x: (e.clientX - r.left) * 600 / r.width, y: (e.clientY - r.top) * 344 / r.height };
    }
    var gPoints = el('g', { 'class': 'points' });
    function dessinerPoints() {
      gPoints.innerHTML = '';
      st.points.forEach(function (p, i) {
        el('circle', { cx: p.x, cy: p.y, r: 4.5, 'class': 'pt' }, gPoints);
        var tx = el('text', { x: p.x, y: p.y - 12, 'class': 'pt-num' }, gPoints);
        tx.textContent = String(i + 1);
      });
      var n = st.points.length;
      $('#e7-compteur').textContent = n < 9 ? 'Point ' + (n + 1) + ' sur 9' : '9 points placés';
      $('#e7-annuler').disabled = !n || st.pointageFini;
    }
    var pointageLance = false;
    function pointage() {
      if (pointageLance) return;
      pointageLance = true;
      dessinerPoints();
      svg.addEventListener('click', function (e) {
        if (st.pointageFini || reglePrise) return;
        var p = versSvg(e), i = st.points.length;
        if (i >= 9) return;
        var ret = $('#e7-retour');
        var proche = -1;
        REF.forEach(function (r, k) { if (Math.abs(p.x - r[0]) <= 15) proche = k; });
        var hauteurOk = p.y > 168 && p.y < 225;
        var juste = proche === i && hauteurOk;
        st.essaisPoints = (st.essaisPoints || 0) + 1;
        M.trace('E7-pointage', 'clic', juste ? 'juste' : 'faux', { n: i + 1, x: Math.round(p.x), y: Math.round(p.y) });
        if (!juste) {
          ret.className = 'retour ko apparait';
          ret.innerHTML = proche >= 0 && proche !== i ? 'Pointe les images dans l\'ordre, de la gauche vers la droite. Tu en es à l\'image ' + (i + 1) + '.'
            : (proche === i ? 'Vise le bassin, au milieu du corps, à la hauteur des hanches.' : 'Clique sur le bassin de l\'image ' + (i + 1) + ' (au centre du corps).');
          M.sauver();
          return;
        }
        st.points.push({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 });
        ret.className = 'retour'; ret.innerHTML = '';
        dessinerPoints();
        M.sauver();
        if (st.points.length === 9) finPointage();
      });
      $('#e7-annuler').addEventListener('click', function () {
        if (st.pointageFini || !st.points.length) return;
        st.points.pop(); M.trace('E7-pointage', 'annuler'); M.sauver(); dessinerPoints();
      });
      if (st.points.length === 9) finPointage();
    }
    function finPointage() {
      st.pointageFini = true;
      M.sauver();
      dessinerPoints();
      var ret = $('#e7-retour');
      ret.className = 'retour ok';
      ret.innerHTML = 'Les 9 positions du bassin sont pointées. Entre deux points qui se suivent, il s\'est toujours écoulé 0,5 s.';
      $('#e7-annuler').hidden = true;
      $('#e7-mesure').hidden = false;
      regle();
      tableau();
      M.defiler($('#e7-mesure'));
    }

    // --- c. la règle virtuelle (graduée en cm et mm, à l'échelle de la fiche papier)
    var reglePrise = false, gRegle = null;
    function regle() {
      if (gRegle) return;
      st.regle = st.regle || { x: 20, y: 228 };
      var L = 6; // cm
      gRegle = el('g', { 'class': 'regle', tabindex: '0', role: 'slider', 'aria-label': 'Règle graduée en centimètres, déplaçable avec les flèches', 'aria-valuetext': 'règle' });
      el('rect', { x: -8, y: 0, width: L * PX_PAR_CM + 34, height: 30, rx: 3, 'class': 'regle-corps' }, gRegle);
      for (var mm = 0; mm <= L * 10; mm++) {
        var x = mm * PX_PAR_CM / 10;
        var h = mm % 10 === 0 ? 11 : (mm % 5 === 0 ? 8 : 5);
        el('line', { x1: x, y1: 0, x2: x, y2: h, 'class': 'regle-trait' }, gRegle);
        if (mm % 10 === 0) { var tx = el('text', { x: x, y: 23, 'class': 'regle-num' }, gRegle); tx.textContent = String(mm / 10); }
      }
      var unite = el('text', { x: L * PX_PAR_CM + 9, y: 23, 'class': 'regle-unite' }, gRegle); unite.textContent = 'cm';
      function placer() { gRegle.setAttribute('transform', 'translate(' + st.regle.x + ' ' + st.regle.y + ')'); }
      placer();
      var depart = null;
      gRegle.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        reglePrise = true;
        var p = versSvg(e);
        depart = { px: p.x, py: p.y, x: st.regle.x, y: st.regle.y };
        gRegle.setPointerCapture(e.pointerId);
        gRegle.classList.add('prise');
      });
      gRegle.addEventListener('pointermove', function (e) {
        if (!depart) return;
        var p = versSvg(e);
        st.regle.x = clamp(depart.x + p.x - depart.px, -L * PX_PAR_CM + 20, 580);
        st.regle.y = clamp(depart.y + p.y - depart.py, 0, 314);
        placer();
      });
      function lacher() {
        if (!depart) return;
        depart = null;
        gRegle.classList.remove('prise');
        M.sauver();
        setTimeout(function () { reglePrise = false; }, 0);
      }
      gRegle.addEventListener('pointerup', lacher);
      gRegle.addEventListener('pointercancel', lacher);
      gRegle.addEventListener('keydown', function (e) {
        var pas = e.shiftKey ? 10 : 0.5;
        var d = { ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, -pas], ArrowDown: [0, pas] }[e.key];
        if (!d) return;
        e.preventDefault();
        st.regle.x += d[0]; st.regle.y += d[1];
        placer();
        M.sauver();
      });
    }

    function distance(i) { return (st.points[i + 1].x - st.points[i].x) / PX_PAR_CM; }
    function tableau() {
      var t = $('#e7-table');
      if (t.childNodes.length) return;
      var ent = '<tr><th scope="row">Positions</th>', lig = '<tr><th scope="row">Distance (cm)</th>';
      for (var i = 0; i < 8; i++) {
        ent += '<th scope="col">' + (i + 1) + ' → ' + (i + 2) + '</th>';
        lig += '<td><input inputmode="decimal" autocomplete="off" data-i="' + i + '" aria-label="Distance de ' + (i + 1) + ' à ' + (i + 2) + ' en cm" value="' + M.esc(st.mesures[i] || '') + '"></td>';
      }
      t.innerHTML = ent + '</tr>' + lig + '</tr>';
      $$('input', t).forEach(function (inp) {
        inp.addEventListener('input', function () { st.mesures[inp.dataset.i] = inp.value; inp.classList.remove('ok', 'ko'); M.sauver(); });
      });
      $('#e7-verifier').addEventListener('click', verifier);
      if (st.mesuresOk) mesuresReussies();
    }
    function verifier() {
      var ins = $$('#e7-table input');
      var vides = ins.filter(function (x) { return !x.value.trim(); }).length;
      if (vides) { M.toast('Il reste ' + vides + ' case' + (vides > 1 ? 's' : '') + ' à remplir.'); return; }
      var faux = 0, illisibles = 0;
      ins.forEach(function (inp) {
        var v = M.lireNombre(inp.value), i = parseInt(inp.dataset.i, 10);
        var attendu = distance(i);
        var ok = !isNaN(v) && Math.abs(v - attendu) <= 0.2;
        if (isNaN(v)) illisibles++;
        if (!ok) faux++;
        inp.classList.toggle('ok', ok); inp.classList.toggle('ko', !ok);
      });
      st.verifs = (st.verifs || 0) + 1;
      if (st.mesuresPremierOk == null) st.mesuresPremierOk = !faux;
      M.trace('E7-mesures', 'verification', faux ? 'faux' : 'juste', { erreurs: faux, valeurs: ins.map(function (x) { return x.value; }) });
      var ret = $('#e7-retour2');
      if (!faux) { st.mesuresOk = true; M.sauver(); mesuresReussies(); return; }
      M.sauver();
      ret.className = 'retour ko apparait';
      ret.innerHTML = (faux === 1 ? 'Une mesure est à reprendre' : faux + ' mesures sont à reprendre') + ' (case en rouge). ' +
        (illisibles ? 'Écris seulement un nombre, par exemple 1,4. ' : '') +
        'Place le 0 de la règle exactement sur un point, puis lis la graduation sous le point suivant. Les petits traits valent 1 mm.';
    }
    function mesuresReussies() {
      $$('#e7-table input').forEach(function (inp, i) {
        if (!inp.value.trim()) inp.value = M.nombreFr(distance(i), 1);
        inp.classList.add('ok'); inp.readOnly = true;
      });
      $('#e7-verifier').hidden = true;
      var ret = $('#e7-retour2');
      ret.className = 'retour ok';
      ret.innerHTML = 'Mesures justes, à 2 mm près. Regardons-les sous forme de graphique.';
      $('#e7-analyse').hidden = false;
      graphe();
      analyse();
    }
    function graphe() {
      var g = $('#e7-graphe');
      var vals = $$('#e7-table input').map(function (inp, i) { var v = M.lireNombre(inp.value); return isNaN(v) ? distance(i) : v; });
      var max = 3, x0 = 60, y0 = 220, hMax = 190, lb = 56, ecart = 72;
      var html = '';
      for (var k = 0; k <= 3; k++) {
        var y = y0 - k / max * hMax;
        html += '<line x1="' + (x0 - 6) + '" y1="' + y + '" x2="620" y2="' + y + '" class="g-grille"/><text x="' + (x0 - 12) + '" y="' + (y + 4) + '" class="g-axe" text-anchor="end">' + k + ' cm</text>';
      }
      vals.forEach(function (v, i) {
        var h = v / max * hMax, x = x0 + 10 + i * ecart;
        html += '<rect x="' + x + '" y="' + (y0 - h) + '" width="' + lb + '" height="' + h + '" rx="5" class="g-barre" style="--i:' + i + '"/>' +
          '<text x="' + (x + lb / 2) + '" y="' + (y0 - h - 6) + '" class="g-val" text-anchor="middle">' + M.nombreFr(v, 1) + '</text>' +
          '<text x="' + (x + lb / 2) + '" y="' + (y0 + 18) + '" class="g-axe" text-anchor="middle">' + (i + 1) + '→' + (i + 2) + '</text>';
      });
      g.innerHTML = html;
    }
    function analyse() {
      if ($('#e7-q2').childNodes.length) return;
      M.enchainer($('#e7-q2'), 7, [
        {
          id: 'lien', q: 'Entre deux images, il s\'écoule toujours 0,5 s. Si la distance entre deux points augmente, cela veut dire que&hellip;',
          opts: [['vite', 'le coureur parcourt plus de distance dans le même temps : il va plus vite'], ['lent', 'le coureur ralentit'], ['photo', 'le photographe a attendu plus longtemps']],
          bonne: 'vite',
          ok: 'C\'est la clé&nbsp;: même durée, plus de distance, donc <strong>plus de vitesse</strong>. L\'écart entre deux points montre la vitesse.',
          ko: { lent: 'Plus de distance pendant la même durée : est-ce plus lent ou plus rapide&nbsp;?', photo: 'Le disque tourne régulièrement : la durée est toujours de 0,5 s.' }
        },
        {
          id: 'v14', q: 'Entre les positions 1 et 4, la vitesse du coureur&hellip;',
          opts: [['const', 'reste constante'], ['augm', 'augmente'], ['dim', 'diminue']], bonne: 'const', melanger: false,
          ok: 'Les trois premiers écarts sont presque égaux&nbsp;: la vitesse est constante. On dit que le mouvement est <strong>uniforme</strong>.',
          koDefaut: 'Compare les trois premières barres du graphique.'
        },
        {
          id: 'v49', q: 'Entre les positions 4 et 9, la vitesse du coureur&hellip;',
          opts: [['const', 'reste constante'], ['augm', 'augmente'], ['dim', 'diminue']], bonne: 'augm', melanger: false,
          ok: 'Les écarts sont de plus en plus grands&nbsp;: la vitesse augmente. On dit que le mouvement est <strong>accéléré</strong>. Sur la photo, l\'homme passe de la marche à la course.',
          koDefaut: 'Regarde les dernières barres du graphique : elles grandissent ou rapetissent&nbsp;?'
        },
        {
          id: 'ralenti', q: 'Et si les points se rapprochaient de plus en plus, le mouvement serait&hellip;',
          opts: [['ralenti', 'ralenti'], ['acc', 'accéléré'], ['unif', 'uniforme']], bonne: 'ralenti', melanger: false,
          ok: 'Oui&nbsp;: la vitesse diminuerait, le mouvement serait <strong>ralenti</strong>.',
          koDefaut: 'Des points de plus en plus serrés : moins de distance pendant la même durée.'
        }
      ], function () {
        M.decouvrir('d7', $('#e7-dec'));
        M.terminer(7);
      });
    }
    // questions posées en dernier : tout ce qu'elles utilisent est défini (rechargement)
    M.enchainer($('#e7-q1'), 7, [{
      id: 'point', q: 'Quel repère faut-il suivre pour étudier le déplacement de <strong>tout le corps</strong>&nbsp;?',
      opts: [['bassin', 'Le point sur le bassin (centre du corps)'], ['pied', 'La croix sur le pied']], bonne: 'bassin', melanger: false,
      ok: 'Oui. Le bassin avance régulièrement avec tout le corps. Le pied, lui, s\'arrête au sol, puis fait un bond en avant en montant et en descendant&nbsp;: il ne représente pas le mouvement de l\'ensemble du corps.',
      ko: { pied: 'Regarde les croix : elles s\'empilent au même endroit quand le pied est posé, puis font de grands bonds. Est-ce ainsi qu\'avance tout le corps&nbsp;?' }
    }], function () { $('#e7-pointage').hidden = false; pointage(); M.defiler($('#e7-pointage')); });
  };

  // ==================================================================== ÉTAPE 8 : studio et défi
  M.INIT[8] = function () {
    var st = M.etape(8);
    st.photos = st.photos || {};
    var W = 960, H = 320, sol = 268;
    var t = M.toile($('#cv-studio'), W, H), ctx = t.ctx;
    // mouvements réalistes : x(t) en mètres, vitesse v(t) en m/s, sur 3,5 s au plus
    var ATH = [
      { id: 'sprint', nom: 'Sprinteuse au départ', bon: 'acc', duree: 3, L: 15,
        x: function (s) { return 1.5 * s * s; }, v: function (s) { return 3 * s; }, type: 'coureur', coul: '#f2eee4' },
      { id: 'velo', nom: 'Cycliste en contre-la-montre', bon: 'unif', duree: 3, L: 30,
        x: function (s) { return 9 * s; }, v: function () { return 9; }, type: 'velo' },
      { id: 'arret', nom: 'Coureur après la ligne d\'arrivée', bon: 'ral', duree: 3.5, L: 14,
        x: function (s) { s = Math.min(s, 3.5); return 7 * s - s * s; }, v: function (s) { return Math.max(0, 7 - 2 * s); }, type: 'coureur', coul: '#f2eee4' }
    ];
    var cour = ATH[0];
    var onglets = $('#e8-onglets');
    onglets.innerHTML = ATH.map(function (a, i) { return '<button class="onglet' + (i ? '' : ' actif') + '" type="button" data-id="' + a.id + '" role="tab">' + a.nom + '</button>'; }).join('');
    function echelle(a) { return 860 / (a.L + 2); }
    function dessinerAthlete(a, s, alpha) {
      var m = echelle(a), x = 50 + a.x(s) * m;
      ctx.globalAlpha = alpha;
      var repere;
      if (a.type === 'velo') {
        var mv = m * 2.2;
        D.cycliste(ctx, { x: x - 0.5 * mv, sol: sol, m: mv, dist: a.x(s), couleur: '#f2eee4', velo: '#bdb8ac', peau: '#e8e3d8', peauLoin: '#c9c4b8', short: '#d0cbbf', casque: '#fff' });
        repere = { x: x - 0.5 * mv + 0.32 * mv, y: sol - 0.98 * mv };
      } else {
        var mc = Math.max(m, 52);
        var allure = clamp(0.35 + a.v(s) / 10, 0.35, 1);
        var info = D.coureur(ctx, { x: x, sol: sol, m: mc, phase: a.x(s) / D.LONG_CYCLE(allure), allure: allure, couleur: a.coul, couleurLoin: '#cfc9bb' });
        repere = info.bassin;
      }
      ctx.globalAlpha = 1;
      return repere;
    }
    var ghosts = [];
    function fond() {
      ctx.fillStyle = '#141417'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1e1e23'; for (var i = 0; i < 16; i++) ctx.fillRect(i * 62, 0, 2, sol);
      ctx.fillStyle = '#cfc8b6'; ctx.fillRect(0, sol + 6, W, 6);
      ctx.fillStyle = '#f2eee4'; ctx.font = '600 13px Lexend, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(cour.nom + ' · une image toutes les 0,5 s', 16, 24);
    }
    function dessiner(s, enCours) {
      fond();
      var reperes = [];
      ghosts.forEach(function (g) { reperes.push(dessinerAthlete(cour, g, 0.5)); });
      if (enCours) dessinerAthlete(cour, s, 1);
      reperes.forEach(function (r, i) {
        ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.arc(r.x, r.y, 5, 0, TAU); ctx.fill();
        ctx.fillStyle = '#f2eee4'; ctx.font = '600 12px Lexend, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(String(i + 1), r.x, sol + 30);
      });
    }
    function photoFinie(a) {
      ghosts = [];
      for (var s = 0; s <= a.duree + 0.001; s += 0.5) ghosts.push(s);
    }
    t.dessiner = function () { if (st.photos[cour.id]) photoFinie(cour); else ghosts = []; dessiner(0, !st.photos[cour.id]); };
    t.dessiner();
    var anim = null;
    function choisir(id) {
      if (anim) { anim.stop(); anim = null; }
      cour = ATH.filter(function (a) { return a.id === id; })[0];
      $$('.onglet', onglets).forEach(function (b) { b.classList.toggle('actif', b.dataset.id === id); });
      t.dessiner();
      poser();
    }
    onglets.addEventListener('click', function (e) { var b = e.target.closest('.onglet'); if (b) choisir(b.dataset.id); });
    $('#e8-prendre').addEventListener('click', function () {
      if (anim) anim.stop();
      var a = cour;
      ghosts = [];
      var prochaine = 0;
      M.trace('E8-' + a.id, 'photo');
      anim = M.boucle(function (dt, total) {
        var s = total * 0.6; // léger ralenti
        while (prochaine <= Math.min(s, a.duree) + 1e-9) { ghosts.push(prochaine); prochaine += 0.5; }
        dessiner(Math.min(s, a.duree), s < a.duree);
        if (s >= a.duree) {
          anim = null;
          st.photos[a.id] = true; M.sauver();
          poser();
          return false;
        }
      }, t.canvas);
    });
    function poser() {
      var z = $('#e8-q');
      z.innerHTML = '';
      if (!st.photos[cour.id]) { z.innerHTML = '<p class="attente">Prends la chronophotographie de cet athlète pour répondre.</p>'; return; }
      var a = cour;
      M.question(z, 8, {
        id: 'ath-' + a.id, q: a.nom + '&nbsp;: comment évolue sa vitesse&nbsp;?',
        opts: [['unif', 'Constante : mouvement uniforme'], ['acc', 'Elle augmente : mouvement accéléré'], ['ral', 'Elle diminue : mouvement ralenti']],
        bonne: a.bon, melanger: false,
        ok: { acc: 'Les points sont de plus en plus écartés : la sprinteuse prend de la vitesse. Mouvement accéléré.', unif: 'Les points sont également espacés : le cycliste garde la même vitesse. Mouvement uniforme.', ral: 'Les points sont de plus en plus serrés : le coureur ralentit jusqu\'à s\'arrêter. Mouvement ralenti.' }[a.bon],
        koDefaut: 'Compare les écarts entre les points rouges, du premier au dernier.'
      }, function () { suite(); });
      suite();
    }
    function suite() {
      var tous = ATH.every(function (x) { return st.q['ath-' + x.id] && st.q['ath-' + x.id].ok; });
      if (!tous) {
        var reste = ATH.filter(function (x) { return !(st.q['ath-' + x.id] && st.q['ath-' + x.id].ok); });
        if (st.q['ath-' + cour.id] && st.q['ath-' + cour.id].ok && !$('#e8-q .attente')) {
          $('#e8-q').insertAdjacentHTML('beforeend', '<p class="attente">Encore ' + reste.length + ' athlète' + (reste.length > 1 ? 's' : '') + ' à étudier&nbsp;: choisis un autre onglet.</p>');
        }
        return;
      }
      M.decouvrir('d8', $('#e8-dec'));
      $('#e8-defi').hidden = false;
      defi();
    }

    // --- le défi : trajectoire + vitesse, lus sur des chronophotographies de points
    var defiLance = false;
    function defi() {
      if (defiLance) return;
      defiLance = true;
      st.defi = st.defi || {};
      var CAS = [
        { id: 'c100', titre: 'Le départ d\'un 100 m', traj: 'rectiligne', vit: 'accéléré', forme: 'droite', loi: 'acc' },
        { id: 'cmarteau', titre: 'La tête du marteau qui tourne régulièrement', traj: 'circulaire', vit: 'uniforme', forme: 'cercle', loi: 'unif' },
        { id: 'cski', titre: 'Une skieuse qui freine dans un virage', traj: 'curviligne', vit: 'ralenti', forme: 'courbe', loi: 'ral' },
        { id: 'cnage', titre: 'Un nageur à allure régulière', traj: 'rectiligne', vit: 'uniforme', forme: 'droite', loi: 'unif' }
      ];
      function chemin(forme, u) {
        if (forme === 'droite') return { x: 20 + 240 * u, y: 70 };
        if (forme === 'cercle') { var a = -Math.PI / 2 + u * TAU * 0.92; return { x: 140 + 52 * Math.cos(a), y: 72 + 52 * Math.sin(a) }; }
        return { x: 24 + 236 * u, y: 116 - 70 * Math.sin(Math.PI * u * 0.9) + 10 * u };
      }
      function svgCas(c) {
        var n = 9, pts = [];
        for (var k = 0; k < n; k++) {
          var r = k / (n - 1);
          var u = c.loi === 'unif' ? r : c.loi === 'acc' ? r * r : 1 - (1 - r) * (1 - r);
          pts.push(chemin(c.forme, u));
        }
        var guide = '';
        for (var j = 0; j <= 60; j++) { var q = chemin(c.forme, j / 60); guide += (j ? 'L' : 'M') + q.x.toFixed(1) + ' ' + q.y.toFixed(1); }
        return '<svg viewBox="0 0 280 140" aria-hidden="true"><rect width="280" height="140" rx="10" class="d-fond"/><path d="' + guide + '" class="d-guide"/>' +
          pts.map(function (p, i) { return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="5" class="d-pt" style="--i:' + i + '"/>'; }).join('') + '</svg>';
      }
      var z = $('#e8-defis');
      z.innerHTML = CAS.map(function (c) {
        var r = st.defi[c.id] || {};
        return '<article class="defi" data-id="' + c.id + '"><h3>' + c.titre + '</h3>' + svgCas(c) +
          '<p class="defi-nom">Mouvement</p>' +
          '<div class="seg seg3" data-k="traj">' + ['rectiligne', 'circulaire', 'curviligne'].map(function (v) { return '<button type="button" data-v="' + v + '" class="' + (r.traj === v ? 'choisi' : '') + '">' + v + '</button>'; }).join('') + '</div>' +
          '<div class="seg seg3" data-k="vit">' + ['uniforme', 'accéléré', 'ralenti'].map(function (v) { return '<button type="button" data-v="' + v + '" class="' + (r.vit === v ? 'choisi' : '') + '">' + v + '</button>'; }).join('') + '</div></article>';
      }).join('') + '<div class="rangee centre"><button class="btn btn-plein" id="e8-verif" type="button">Vérifier mes réponses</button></div>';
      $$('.defi', z).forEach(function (art) {
        $$('.seg', art).forEach(function (seg) {
          seg.addEventListener('click', function (e) {
            var b = e.target.closest('button');
            if (!b || b.disabled) return;
            var r = st.defi[art.dataset.id] || (st.defi[art.dataset.id] = {});
            r[seg.dataset.k] = b.dataset.v;
            $$('button', seg).forEach(function (x) { x.classList.toggle('choisi', x === b); });
            art.classList.remove('ko');
            M.sauver();
          });
        });
      });
      function reussi() {
        $$('.defi', z).forEach(function (art) { art.classList.add('reussi'); $$('button', art).forEach(function (b) { b.disabled = true; }); });
        var v = $('#e8-verif'); if (v) v.hidden = true;
        var ret = $('#e8-retour');
        ret.className = 'retour ok';
        ret.innerHTML = 'Défi réussi&nbsp;! Tu sais maintenant répondre au coach&nbsp;: <strong>la forme de la trajectoire et l\'évolution de la vitesse donnent ensemble la nature du mouvement</strong>. Un sprinteur au départ a un mouvement rectiligne accéléré&nbsp;; s\'il garde ensuite la même vitesse, son mouvement devient rectiligne uniforme.';
        M.decouvrir('d9', $('#e8-dec'));
        M.terminer(8);
      }
      $('#e8-verif').addEventListener('click', function () {
        var faux = 0, manque = 0;
        CAS.forEach(function (c) {
          var r = st.defi[c.id] || {};
          if (!r.traj || !r.vit) manque++;
          var ok = r.traj === c.traj && r.vit === c.vit;
          if (!ok) faux++;
          var art = $('.defi[data-id="' + c.id + '"]', z);
          art.classList.toggle('ko', !ok); art.classList.toggle('reussi', ok);
        });
        if (manque) { M.toast('Choisis les deux mots du nom de chaque mouvement.'); return; }
        st.defiVerifs = (st.defiVerifs || 0) + 1;
        if (st.defiPremierOk == null) st.defiPremierOk = !faux;
        M.trace('E8-defi', 'verification', faux ? 'faux' : 'juste', { erreurs: faux });
        M.sauver();
        if (!faux) { st.defiOk = true; M.sauver(); reussi(); return; }
        var ret = $('#e8-retour');
        ret.className = 'retour ko apparait';
        ret.innerHTML = (faux === 1 ? 'Un mouvement est mal nommé' : faux + ' mouvements sont mal nommés') + ' (encadré en rouge). Regarde d\'abord la forme de la ligne grise, puis l\'écart entre les points.';
      });
      if (st.defiOk) reussi();
    }
    poser();
  };

  // ==================================================================== ÉTAPE 9 : rappel des découvertes
  // Carte mentale des découvertes (aussi utilisée dans la trace écrite PDF)
  M.carteMentale = function () {
  // carte mentale : nœud central, 4 branches, feuilles ; les liens se dessinent l'un après l'autre
  var B = [
    { t: 'Relatif', s: 'dépend de l\'observateur (référentiel)', x: 200, y: 110, f: [['Immobile pour l\'un,', 'en mouvement pour l\'autre', 165, 232]] },
    { t: 'Trajectoire', s: 'ligne des positions successives', x: 890, y: 110, f: [['droite', 'mouvement rectiligne', 752, 245, 'r'], ['cercle', 'mouvement circulaire', 890, 262, 'c'], ['autre courbe', 'mouvement curviligne', 1028, 245, 'q']] },
    { t: 'Vitesse', s: 'v = d / t (m/s, km/h)', x: 890, y: 470, f: [['constante', 'mouvement uniforme', 752, 605, 'u'], ['qui augmente', 'mouvement accéléré', 890, 628, 'a'], ['qui diminue', 'mouvement ralenti', 1028, 605, 'l']] },
    { t: 'Chronophotographie', s: 'Marey, années 1880', x: 200, y: 470, f: [['Intervalles de temps égaux', 'disque à fente, fond noir', 125, 590], ['Suivre le centre du corps', 'écart grand = vitesse grande', 360, 625]] }
  ];
  var NS = 'http://www.w3.org/2000/svg';
  var cx = 510, cy = 300;
  var s = '<svg class="cm" viewBox="0 0 1100 660" role="img" aria-label="Carte mentale des découvertes sur le mouvement">';
  var k = 0;
  B.forEach(function (b) {
    s += '<path class="cm-lien" style="--k:' + (k++) + '" d="M' + cx + ' ' + cy + ' C' + ((cx + b.x) / 2) + ' ' + cy + ', ' + ((cx + b.x) / 2) + ' ' + b.y + ', ' + b.x + ' ' + b.y + '"/>';
    b.f.forEach(function (f) {
      s += '<path class="cm-lien fin" style="--k:' + (k++) + '" d="M' + b.x + ' ' + b.y + ' Q' + b.x + ' ' + (f[3] - 50) + ', ' + f[2] + ' ' + (f[3] - (f[4] ? 52 : 22)) + '"/>';
    });
  });
  s += '<g class="cm-centre"><ellipse cx="' + cx + '" cy="' + cy + '" rx="150" ry="62"/><text x="' + cx + '" y="' + (cy - 4) + '">Le mouvement</text><text class="petit" x="' + cx + '" y="' + (cy + 20) + '">changement de position au cours du temps</text></g>';
  k = 0;
  B.forEach(function (b, i) {
    s += '<g class="cm-branche b' + i + '" style="--k:' + i + '"><rect x="' + (b.x - 118) + '" y="' + (b.y - 34) + '" width="236" height="64" rx="14"/><text x="' + b.x + '" y="' + (b.y - 6) + '">' + b.t + '</text><text class="petit" x="' + b.x + '" y="' + (b.y + 16) + '">' + M.esc(b.s) + '</text></g>';
    b.f.forEach(function (f, j) {
      var ico = '';
      var fx = f[2], fy = f[3];
      if (f[4] === 'r') ico = '<path class="cm-ico" d="M' + (fx - 26) + ' ' + (fy - 30) + ' h52"/>';
      if (f[4] === 'c') ico = '<circle class="cm-ico" cx="' + fx + '" cy="' + (fy - 34) + '" r="10"/>';
      if (f[4] === 'q') ico = '<path class="cm-ico" d="M' + (fx - 26) + ' ' + (fy - 26) + ' c12 -18, 22 14, 52 -8"/>';
      if (f[4] === 'u' || f[4] === 'a' || f[4] === 'l') {
        var xs = { u: [0, 12, 24, 36, 48], a: [0, 7, 16, 29, 48], l: [0, 19, 32, 41, 48] }[f[4]];
        ico = xs.map(function (dx) { return '<circle class="cm-pt" cx="' + (fx - 24 + dx) + '" cy="' + (fy - 32) + '" r="3.2"/>'; }).join('');
      }
      s += '<g class="cm-feuille" tabindex="0" style="--k:' + (i * 3 + j) + '">' + ico + '<text x="' + fx + '" y="' + (fy - 2) + '">' + M.esc(f[0]) + '</text><text class="petit" x="' + fx + '" y="' + (fy + 16) + '">' + M.esc(f[1]) + '</text></g>';
    });
  });
  s += '</svg>';
  void NS;
    return s;
  };

  M.INIT[9] = function () {
    var etat = M.etat(), st = M.etape(9);
    $('#e9-entete').textContent = 'En mouvement ! · ' + etat.eleve.prenom + ' · ' + etat.eleve.classe + ' · ' + new Date().toLocaleDateString('fr-FR');
    $('#e9-carte').innerHTML = M.carteMentale();
    var def = (M.etape(1).definition || '').trim();
    $('#e9-avant').innerHTML = (def ? '<div class="avant"><p class="surtitre">Au début, tu as écrit</p><blockquote>' + M.esc(def) + '</blockquote></div>' : '') +
      '<div class="apres"><p class="surtitre">Ce que tu sais maintenant</p><div class="liste-dec">' +
      M.ORDRE_DEC.filter(function (id) { return etat.decouvertes.indexOf(id) >= 0; }).map(M.carteDecouverte).join('') + '</div></div>';
    $('#e9-cacher').addEventListener('click', function () {
      var c = $('#e9-carte');
      var cache = c.classList.toggle('revision');
      this.textContent = cache ? 'Montrer toute la carte' : 'Cacher la carte pour réviser';
      M.trace('E9-carte', cache ? 'revision_debut' : 'revision_fin');
    });
    $('#e9-carte').addEventListener('click', function (e) {
      var f = e.target.closest('.cm-feuille');
      if (f && $('#e9-carte').classList.contains('revision')) f.classList.toggle('vue');
    });
    $('#e9-pdf').addEventListener('click', function () { M.traceEcrite(false); });
    $('#e9-pdf16').addEventListener('click', function () { M.traceEcrite(true); });
    $('#e9-sauver').addEventListener('click', M.telecharger);
    if (!st.fini) { M.trace('E9', 'rappel_vu'); M.terminer(9); M.toast('Activité terminée. Télécharge ta sauvegarde et range-la dans ton Drive.'); }
  };
})();
