// Exercices d'application (exercices.html) : trois exercices de difficulté croissante
// pour vérifier ce qui a été vu sur le mini-site. Rien n'est enregistré ni envoyé :
// le bilan compte les réponses justes au premier essai.
(function () {
  'use strict';
  var D = window.DESSINS, TAU = D.TAU, lerp = D.lerp, clamp = D.clamp;

  function $(sel, racine) { return (racine || document).querySelector(sel); }
  function $$(sel, racine) { return Array.prototype.slice.call((racine || document).querySelectorAll(sel)); }
  function melanger(tab) {
    var a = tab.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }
  // « 40 », « 40 m », « 8,0 m/s » → nombre ; NaN si rien de lisible.
  function lireNombre(txt) {
    var m = String(txt || '').replace(/\s/g, '').match(/^-?\d+(?:[.,]\d+)?/);
    return m ? parseFloat(m[0].replace(',', '.')) : NaN;
  }

  // ------------------------------------------------------------------ suivi des réponses
  var EXOS = { 1: 'Les bons mots', 2: 'Trois chronophotographies', 3: 'Le coach chronomètre' };
  var items = {}; // id → { ex, ok, premier, revoir }
  function declarer(id, ex, revoir) { items[id] = { ex: ex, ok: false, premier: null, revoir: revoir }; }
  function noter(id, juste) {
    var it = items[id];
    if (it.premier === null) it.premier = juste;
    if (juste) it.ok = true;
    majBilan();
  }

  // ------------------------------------------------------------------ toiles et animations
  function toile(canvas, w, h) {
    var ctx = canvas.getContext('2d');
    var t = { canvas: canvas, ctx: ctx, w: w, h: h };
    canvas.style.aspectRatio = w + ' / ' + h;
    t.redim = function () {
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var k = (canvas.clientWidth || w) / w * dpr;
      var cw = Math.round(w * k), ch = Math.round(h * k);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      ctx.setTransform(k, 0, 0, k, 0, 0);
    };
    t.redim();
    window.addEventListener('resize', function () { t.redim(); if (t.dessiner) t.dessiner(); });
    return t;
  }
  // Chronophotographie qui se construit : l'objet se déplace et laisse une image à chaque instant
  // de prise de vue, puis la photo complète reste affichée un moment avant de recommencer.
  // scene : { T (durée réelle, s), instants [s], vitesse (accélère ou ralentit l'animation),
  //           fond(ctx), objet(ctx, t, fantome, numero) }
  function chronophoto(t, scene) {
    var PAUSE = 2.4, visible = true, total = 0, dernier = null;
    function dessiner(tc) {
      var ctx = t.ctx;
      ctx.save(); scene.fond(ctx); ctx.restore();
      scene.instants.forEach(function (ti, k) {
        if (ti <= tc + 1e-6) { ctx.save(); scene.objet(ctx, ti, true, k); ctx.restore(); }
      });
      if (tc < scene.T) { ctx.save(); scene.objet(ctx, tc, false); ctx.restore(); }
    }
    t.dessiner = function () { dessiner(scene.T + 1); };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }, { threshold: 0 }).observe(t.canvas);
    }
    function pas(ts) {
      if (dernier === null) dernier = ts;
      var dt = Math.min(0.05, (ts - dernier) / 1000);
      dernier = ts;
      if (visible) {
        total += dt;
        var cycle = total % (scene.T / scene.vitesse + PAUSE);
        dessiner(Math.min(scene.T + 1, cycle * scene.vitesse));
      }
      requestAnimationFrame(pas);
    }
    dessiner(scene.T + 1);
    requestAnimationFrame(pas);
  }
  function point(ctx, x, y, r, coul) { ctx.fillStyle = coul; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function numero(ctx, txt, x, y, coul) {
    ctx.fillStyle = coul || '#efe9dc'; ctx.font = '600 12px Lexend, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(txt, x, y);
  }
  var PLAQUE = '#17181c', GHOST = '#efe9dc', ROUGE = '#e4572e';
  function fondPlaque(ctx, w, h) {
    ctx.fillStyle = PLAQUE; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#24252b';
    for (var i = 0; i < w; i += 40) ctx.fillRect(i, 0, 1, h);
  }

  // ------------------------------------------------------------------ questions à choix
  function qcm(conteneur, def) {
    declarer(def.id, def.ex, def.revoir);
    var bloc = document.createElement('div');
    bloc.className = 'question';
    bloc.innerHTML = '<p class="q-texte">' + (def.num ? '<span class="q-num">' + def.num + '</span>' : '') + def.q + '</p>' +
      '<div class="q-opts" role="group"></div><div class="retour" role="status"></div>';
    conteneur.appendChild(bloc);
    var opts = $('.q-opts', bloc), ret = $('.retour', bloc);
    (def.melanger === false ? def.opts : melanger(def.opts)).forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'opt'; b.dataset.v = o[0]; b.innerHTML = o[1];
      opts.appendChild(b);
    });
    opts.addEventListener('click', function (e) {
      var b = e.target.closest('.opt');
      if (!b || b.disabled) return;
      var juste = b.dataset.v === def.bonne;
      noter(def.id, juste);
      if (juste) {
        $$('.opt', bloc).forEach(function (x) { x.disabled = true; });
        b.classList.add('ok');
        bloc.classList.add('reussie');
        ret.className = 'retour ok apparait'; ret.innerHTML = def.ok;
      } else {
        b.classList.add('ko'); b.disabled = true;
        ret.className = 'retour ko apparait';
        ret.innerHTML = (def.ko && def.ko[b.dataset.v]) || def.koDefaut || 'Pas tout à fait. Relis la question et réessaie.';
      }
    });
    return bloc;
  }

  // ------------------------------------------------------------------ questions à réponse chiffrée
  function nombre(conteneur, def) {
    declarer(def.id, def.ex, def.revoir);
    var bloc = document.createElement('div');
    bloc.className = 'question';
    bloc.innerHTML = '<p class="q-texte">' + (def.num ? '<span class="q-num">' + def.num + '</span>' : '') + def.q + '</p>' +
      '<div class="saisie"><input type="text" inputmode="decimal" autocomplete="off" aria-label="Ta réponse"> <span class="unite">' + def.unite + '</span>' +
      '<button class="btn btn-plein" type="button">Vérifier</button></div><div class="retour" role="status"></div>';
    conteneur.appendChild(bloc);
    var inp = $('input', bloc), btn = $('button', bloc), ret = $('.retour', bloc);
    function verifier() {
      if (btn.disabled) return;
      var v = lireNombre(inp.value);
      if (isNaN(v)) { ret.className = 'retour ko apparait'; ret.innerHTML = 'Écris un nombre (par exemple 12 ou 3,5).'; return; }
      var juste = Math.abs(v - def.bonne) <= (def.tol || 0.001);
      noter(def.id, juste);
      if (juste) {
        inp.readOnly = true; btn.disabled = true;
        bloc.classList.add('reussie');
        ret.className = 'retour ok apparait'; ret.innerHTML = def.ok;
        if (def.fini) def.fini();
      } else {
        ret.className = 'retour ko apparait';
        ret.innerHTML = (def.ko && def.ko(v)) || 'Pas encore. Vérifie ton calcul et réessaie.';
        inp.classList.remove('secoue'); void inp.offsetWidth; inp.classList.add('secoue');
      }
    }
    btn.addEventListener('click', verifier);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') verifier(); });
    return bloc;
  }

  // ==================================================================== EXERCICE 1
  (function () {
    var zone = $('#ex1-q');
    var Q = [
      { id: 'e1-cheval', revoir: 'l\'observateur (étape 2)',
        q: 'Léa est assise sur un cheval de bois, dans un manège qui tourne. <strong>Par rapport à son cheval de bois</strong>, Léa est&hellip;',
        opts: [['immobile', 'immobile'], ['mouvement', 'en mouvement']], bonne: 'immobile', melanger: false,
        ok: 'Oui&nbsp;: Léa reste toujours à la même place sur son cheval. Par rapport à lui, elle est <strong>immobile</strong>.',
        ko: { mouvement: 'Le cheval tourne avec Léa. Est-ce que la distance entre Léa et son cheval change&nbsp;?' } },
      { id: 'e1-parents', revoir: 'l\'observateur et la trajectoire (étapes 2 et 3)',
        q: 'Ses parents la regardent, debout à côté du manège. <strong>Par rapport à ses parents</strong>, Léa est&hellip;',
        opts: [['immobile', 'immobile'], ['rect', 'en mouvement rectiligne'], ['circ', 'en mouvement circulaire'], ['curv', 'en mouvement curviligne']],
        bonne: 'circ', melanger: false,
        ok: 'Exact&nbsp;: pour ses parents, Léa tourne autour du centre du manège en restant à la même distance. Sa trajectoire est un cercle&nbsp;: <strong>mouvement circulaire</strong>. Un même objet peut être immobile pour un observateur et en mouvement pour un autre.',
        ko: { immobile: 'Ses parents restent au sol : voient-ils Léa changer de place&nbsp;?',
          rect: 'La trajectoire d\'un manège est-elle une droite&nbsp;?',
          curv: 'C\'est bien une courbe, mais une courbe très particulière : Léa reste toujours à la même distance du centre.' } },
      { id: 'e1-ascenseur', revoir: 'la trajectoire (étapes 3 et 4)',
        q: 'Un ascenseur monte du rez-de-chaussée au 5<sup>e</sup>&nbsp;étage. Par rapport à l\'immeuble, le mouvement d\'un passager est&hellip;',
        opts: [['rect', 'rectiligne'], ['circ', 'circulaire'], ['curv', 'curviligne']], bonne: 'rect', melanger: false,
        ok: 'Oui&nbsp;: l\'ascenseur monte tout droit, sa trajectoire est une droite&nbsp;: <strong>mouvement rectiligne</strong>.',
        koDefaut: 'Imagine la ligne que suit le passager quand l\'ascenseur monte. Quelle est sa forme&nbsp;?' },
      { id: 'e1-vitesse', revoir: 'la vitesse (étape 5)',
        q: 'Un cycliste roule à <strong>6&nbsp;m/s</strong>. Cela signifie que&hellip;',
        opts: [['bonne', 'il parcourt 6 mètres en 1 seconde'], ['inv', 'il met 6 secondes pour parcourir 1 mètre'], ['total', 'il a parcouru 6 mètres en tout'], ['minute', 'il parcourt 6 mètres en 1 minute']],
        bonne: 'bonne',
        ok: 'C\'est cela&nbsp;: m/s se lit «&nbsp;mètres par seconde&nbsp;». La vitesse est la <strong>distance parcourue pendant une unité de temps</strong>.',
        ko: { inv: 'Ce serait très lent ! Lis l\'unité : des mètres <em>par</em> seconde.', total: 'La vitesse ne donne pas la distance totale, mais la distance parcourue pendant une unité de temps.', minute: 'Regarde l\'unité : m/s. Le «&nbsp;s&nbsp;» veut dire seconde.' } },
      { id: 'e1-skate', revoir: 'la chronophotographie et la vitesse (étapes 7 et 8)',
        q: 'Sur une chronophotographie, les images sont prises à intervalles de temps égaux. Les positions d\'un skateur sont <strong>de plus en plus serrées</strong>. Son mouvement est&hellip;',
        opts: [['acc', 'accéléré'], ['unif', 'uniforme'], ['ral', 'ralenti']], bonne: 'ral', melanger: false,
        ok: 'Oui&nbsp;: pendant la même durée, il parcourt de moins en moins de distance. Sa vitesse diminue&nbsp;: <strong>mouvement ralenti</strong>.',
        ko: { acc: 'Des positions serrées, c\'est peu de distance pendant la même durée. Va-t-il plus vite ou moins vite&nbsp;?', unif: 'Uniforme voudrait dire des écarts tous égaux. Est-ce le cas ici&nbsp;?' } }
    ];
    Q.forEach(function (d, i) { d.ex = 1; d.num = i + 1; qcm(zone, d); });
  })();

  // ==================================================================== EXERCICE 2
  (function () {
    var W = 360, H = 230;
    var SCENES = [
      { id: 'e2-sprint', titre: 'A · Le départ d\'un sprint', info: 'Vu de côté · une image toutes les 0,3 s',
        traj: 'rect', vit: 'acc',
        aide: { traj: 'Le bassin de la sprinteuse (point rouge) reste à la même hauteur et avance tout droit.', vit: 'Compare les écarts entre les points rouges : le premier et le dernier.' },
        scene: (function () {
          var sol = 200, m = 28, x0 = 22;
          function d(t) { return 1.5 * t + 2.5 * t * t; } // mètres : déjà lancée, puis accélère
          return {
            T: 1.8, vitesse: 0.45, instants: [0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8],
            fond: function (c) { fondPlaque(c, W, H); c.fillStyle = '#d9d2c3'; c.fillRect(0, sol + 4, W, 3); },
            objet: function (c, t, fantome, k) {
              var x = x0 + d(t) * m, allure = clamp(0.3 + (1.5 + 5 * t) / 12, 0, 1);
              if (fantome) c.globalAlpha = 0.5;
              var info = D.coureur(c, { x: x, sol: sol, m: m, phase: d(t) / D.LONG_CYCLE(allure), allure: allure, couleur: fantome ? GHOST : '#ffffff' });
              c.globalAlpha = 1;
              if (fantome) { point(c, info.bassin.x, info.bassin.y, 3.5, ROUGE); numero(c, String(k + 1), x, sol + 22); }
            }
          };
        })() },
      { id: 'e2-roue', titre: 'B · Une nacelle de grande roue', info: 'Vue de face · une image toutes les 2 s',
        traj: 'circ', vit: 'unif',
        aide: { traj: 'La nacelle reste toujours à la même distance de l\'axe de la roue.', vit: 'Mesure les écarts entre deux positions qui se suivent : changent-ils&nbsp;?' },
        scene: (function () {
          var cx = 180, cy = 108, R = 82;
          function ang(t) { return -Math.PI / 2 + t * TAU / 36; } // un tour en 36 s
          return {
            T: 14, vitesse: 4, instants: [0, 2, 4, 6, 8, 10, 12, 14],
            fond: function (c) {
              fondPlaque(c, W, H);
              c.strokeStyle = '#3a3c44'; c.lineWidth = 3;
              c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx - 55, H - 8); c.moveTo(cx, cy); c.lineTo(cx + 55, H - 8); c.stroke();
              c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
              for (var i = 0; i < 12; i++) { var a = i * TAU / 12; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); c.stroke(); }
              point(c, cx, cy, 5, '#5b5e68');
            },
            objet: function (c, t, fantome, k) {
              var a = ang(t), x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
              c.globalAlpha = fantome ? 0.55 : 1;
              c.strokeStyle = fantome ? GHOST : '#ffffff'; c.lineWidth = 2;
              c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 9); c.stroke();
              c.fillStyle = fantome ? GHOST : '#ffffff';
              c.beginPath(); c.roundRect ? c.roundRect(x - 9, y + 9, 18, 13, 3) : c.rect(x - 9, y + 9, 18, 13); c.fill();
              c.globalAlpha = 1;
              if (fantome) {
                point(c, x, y, 3.5, ROUGE);
                var ex = cx + (R + 16) * Math.cos(a), ey = cy + (R + 16) * Math.sin(a);
                if (Math.sin(a) > 0.2) ex += 14 * Math.sign(Math.cos(a) || 1);
                numero(c, String(k + 1), ex, ey + 4);
              }
            }
          };
        })() },
      { id: 'e2-golf', titre: 'C · Une balle de golf sur le green', info: 'Vue de dessus · une image toutes les 0,5 s',
        traj: 'curv', vit: 'ral',
        aide: { traj: 'Le chemin de la balle est courbé, mais il ne fait pas le tour d\'un centre en restant à la même distance.', vit: 'Regarde comment évoluent les écarts entre les balles jusqu\'au trou.' },
        scene: (function () {
          var P = [{ x: 30, y: 195 }, { x: 110, y: 40 }, { x: 270, y: 20 }, { x: 318, y: 150 }];
          function bez(u) {
            var v = 1 - u;
            return { x: v * v * v * P[0].x + 3 * v * v * u * P[1].x + 3 * v * u * u * P[2].x + u * u * u * P[3].x,
              y: v * v * v * P[0].y + 3 * v * v * u * P[1].y + 3 * v * u * u * P[2].y + u * u * u * P[3].y };
          }
          var tab = [{ u: 0, s: 0 }], prec = bez(0);
          for (var i = 1; i <= 400; i++) { var q = bez(i / 400); tab.push({ u: i / 400, s: tab[i - 1].s + Math.hypot(q.x - prec.x, q.y - prec.y) }); prec = q; }
          var L = tab[tab.length - 1].s, T = 3.5;
          function surCourbe(s) {
            for (var j = 1; j < tab.length; j++) if (tab[j].s >= s) {
              var f = (s - tab[j - 1].s) / (tab[j].s - tab[j - 1].s || 1);
              return bez(lerp(tab[j - 1].u, tab[j].u, f));
            }
            return bez(1);
          }
          function s(t) { var r = 1 - clamp(t / T, 0, 1); return L * (1 - r * r); } // vitesse qui diminue régulièrement
          return {
            T: T, vitesse: 1, instants: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5],
            fond: function (c) {
              c.fillStyle = '#1d3325'; c.fillRect(0, 0, W, H);
              c.fillStyle = '#244030'; c.beginPath(); c.ellipse(190, 120, 175, 110, -0.2, 0, TAU); c.fill();
              var trou = bez(1);
              point(c, trou.x, trou.y, 8, '#0c120e');
              c.strokeStyle = '#e8e0cf'; c.lineWidth = 2; c.beginPath(); c.moveTo(trou.x, trou.y); c.lineTo(trou.x + 2, trou.y - 44); c.stroke();
              c.fillStyle = ROUGE; c.beginPath(); c.moveTo(trou.x + 2, trou.y - 44); c.lineTo(trou.x + 24, trou.y - 37); c.lineTo(trou.x + 2, trou.y - 30); c.fill();
            },
            objet: function (c, t, fantome, k) {
              var p = surCourbe(s(t));
              c.globalAlpha = fantome ? 0.6 : 1;
              point(c, p.x, p.y, 6.5, fantome ? GHOST : '#ffffff');
              c.globalAlpha = 1;
              if (fantome) { point(c, p.x, p.y, 2.5, ROUGE); if (k < 6) numero(c, String(k + 1), p.x - 4, p.y + 21); }
            }
          };
        })() }
    ];
    var TRAJ = [['rect', 'rectiligne'], ['circ', 'circulaire'], ['curv', 'curviligne']];
    var VIT = [['unif', 'uniforme'], ['acc', 'accéléré'], ['ral', 'ralenti']];
    var NOMS = { rect: 'rectiligne', circ: 'circulaire', curv: 'curviligne', unif: 'uniforme', acc: 'accéléré', ral: 'ralenti' };
    function seg(nom, opts) {
      return '<p class="etiq">' + nom + '</p><div class="seg seg3" role="group" aria-label="' + nom + '">' +
        opts.map(function (o) { return '<button type="button" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>';
    }
    var zone = $('#ex2-cartes');
    SCENES.forEach(function (sc) {
      declarer(sc.id, 2, 'le nom complet d\'un mouvement (étape 8)');
      var carte = document.createElement('article');
      carte.className = 'carte-chrono';
      carte.innerHTML = '<h3>' + sc.titre + '</h3><canvas aria-label="Chronophotographie : ' + sc.titre.slice(4) + '"></canvas>' +
        '<p class="info">' + sc.info + '</p>' + seg('Trajectoire', TRAJ) + seg('Vitesse', VIT) +
        '<button class="btn btn-plein" type="button">Vérifier</button><div class="retour" role="status"></div>';
      zone.appendChild(carte);
      chronophoto(toile($('canvas', carte), W, H), sc.scene);
      var choix = {}, groupes = $$('.seg', carte), ret = $('.retour', carte), btn = $('.btn', carte);
      groupes.forEach(function (g, i) {
        g.addEventListener('click', function (e) {
          var b = e.target.closest('button');
          if (!b || b.disabled) return;
          $$('button', g).forEach(function (x) { x.classList.toggle('choisi', x === b); x.classList.remove('ko'); });
          choix[i ? 'vit' : 'traj'] = b.dataset.v;
          carte.classList.remove('ko');
        });
      });
      btn.addEventListener('click', function () {
        if (!choix.traj || !choix.vit) { ret.className = 'retour ko apparait'; ret.innerHTML = 'Choisis une trajectoire <strong>et</strong> une évolution de la vitesse.'; return; }
        var bonTraj = choix.traj === sc.traj, bonVit = choix.vit === sc.vit;
        noter(sc.id, bonTraj && bonVit);
        if (bonTraj && bonVit) {
          carte.classList.remove('ko'); carte.classList.add('reussi');
          $$('.seg button', carte).forEach(function (b) { b.disabled = true; });
          btn.disabled = true;
          ret.className = 'retour ok apparait';
          ret.innerHTML = 'Bravo&nbsp;: <strong>mouvement ' + NOMS[sc.traj] + ' ' + NOMS[sc.vit] + '</strong>.';
        } else {
          carte.classList.add('ko');
          var msg = [];
          if (!bonTraj) { $$('button.choisi', groupes[0]).forEach(function (b) { b.classList.add('ko'); }); msg.push('<strong>Trajectoire</strong>&nbsp;: ' + sc.aide.traj); }
          if (!bonVit) { $$('button.choisi', groupes[1]).forEach(function (b) { b.classList.add('ko'); }); msg.push('<strong>Vitesse</strong>&nbsp;: ' + sc.aide.vit); }
          ret.className = 'retour ko apparait';
          ret.innerHTML = msg.join('<br>');
        }
      });
    });
  })();

  // ==================================================================== EXERCICE 3
  (function () {
    var W = 680, H = 250, O = 40, ECH = 12;  // règle : x = O + ECH × (mètres)
    var SOL = 156, M_CORPS = 44, V = 8, X0 = 5;  // Inès : 8 m/s, part de 5 m
    function px(metres) { return O + ECH * metres; }
    var t = toile($('#cv-ex3'), W, H);
    chronophoto(t, {
      T: 5, vitesse: 1, instants: [0, 1, 2, 3, 4, 5],
      fond: function (c) {
        fondPlaque(c, W, H);
        c.fillStyle = '#b4502f'; c.fillRect(0, SOL + 4, W, 10);
        c.fillStyle = '#e8e0cf'; c.fillRect(0, SOL + 4, W, 1.5);
        // règle graduée
        var y = 196;
        c.fillStyle = '#efe9dc'; c.fillRect(px(0) - 10, y - 4, ECH * 50 + 34, 36);
        c.strokeStyle = '#1b1c22'; c.fillStyle = '#1b1c22'; c.lineWidth = 1;
        c.font = '600 11px Lexend, sans-serif'; c.textAlign = 'center';
        for (var i = 0; i <= 50; i++) {
          var x = px(i) + 0.5, l = i % 10 === 0 ? 12 : (i % 5 === 0 ? 9 : 5);
          c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x, y - 4 + l); c.stroke();
          if (i % 5 === 0) c.fillText(String(i), x, y + 25);
        }
        c.textAlign = 'left'; c.fillText('m', px(50) + 12, y + 25);
      },
      objet: function (c, tt, fantome, k) {
        var d = X0 + V * tt, x = px(d);
        c.globalAlpha = fantome ? 0.55 : 1;
        var info = D.coureur(c, { x: x, sol: SOL, m: M_CORPS, phase: d / D.LONG_CYCLE(0.75), allure: 0.75, couleur: fantome ? GHOST : '#ffffff' });
        c.globalAlpha = 1;
        if (fantome) {
          c.strokeStyle = ROUGE; c.lineWidth = 1.2; c.setLineDash([3, 4]);
          c.beginPath(); c.moveTo(x, info.bassin.y); c.lineTo(x, 192); c.stroke(); c.setLineDash([]);
          point(c, info.bassin.x, info.bassin.y, 4, ROUGE);
          numero(c, k + ' s', x, 34, '#f2b9a6');
        }
      }
    });

    var zone = $('#ex3-q');
    var Q = [
      { type: 'nombre', id: 'e3-d', unite: 'm', bonne: 40, revoir: 'le pointage et la mesure (étape 7)',
        q: 'Quelle <strong>distance</strong> Inès a-t-elle parcourue entre la 1<sup>re</sup> et la 6<sup>e</sup>&nbsp;image&nbsp;?',
        ok: 'Oui&nbsp;: elle passe de 5&nbsp;m à 45&nbsp;m, donc d&nbsp;=&nbsp;45&nbsp;−&nbsp;5&nbsp;=&nbsp;<strong>40&nbsp;m</strong>.',
        ko: function (v) {
          if (v === 45) return '45&nbsp;m, c\'est sa position sur la dernière image. Mais elle n\'est pas partie de 0&nbsp;: lis la position du premier point.';
          if (v === 50) return '50&nbsp;m, c\'est la longueur de la règle. Lis la position du premier et du dernier point rouge.';
          return 'Lis la position du premier point rouge, puis du dernier, sur la règle. La distance parcourue est la différence.';
        } },
      { type: 'nombre', id: 'e3-t', unite: 's', bonne: 5, revoir: 'la chronophotographie (étapes 6 et 7)',
        q: 'Combien de <strong>temps</strong> s\'est-il écoulé entre la 1<sup>re</sup> et la 6<sup>e</sup>&nbsp;image&nbsp;?',
        ok: 'Exact&nbsp;: 6&nbsp;images, mais seulement <strong>5&nbsp;intervalles</strong> d\'une seconde entre elles. t&nbsp;=&nbsp;<strong>5&nbsp;s</strong>.',
        ko: function (v) {
          if (v === 6) return 'Piège classique&nbsp;! Il y a 6 images, mais combien de «&nbsp;sauts&nbsp;» d\'une seconde entre la première et la dernière&nbsp;? Regarde les temps écrits en haut.';
          return 'Une image par seconde, et la première est prise à 0&nbsp;s. Lis le temps écrit au-dessus de la dernière image.';
        } },
      { type: 'nombre', id: 'e3-v', unite: 'm/s', bonne: 8, revoir: 'le calcul de la vitesse (étape 5)',
        q: 'Calcule la <strong>vitesse</strong> d\'Inès avec la formule <strong>v&nbsp;=&nbsp;d&nbsp;/&nbsp;t</strong>.',
        ok: 'Bravo&nbsp;: v&nbsp;=&nbsp;40&nbsp;m&nbsp;/&nbsp;5&nbsp;s&nbsp;=&nbsp;<strong>8&nbsp;m/s</strong>. Inès parcourt 8&nbsp;mètres à chaque seconde.',
        ko: function (v) {
          if (Math.abs(v - 0.125) < 0.01) return 'Tu as calculé t&nbsp;/&nbsp;d. Dans la formule, c\'est la <strong>distance</strong> qu\'on divise par la <strong>durée</strong>.';
          if (v === 9) return 'Tu as pris 45&nbsp;m : c\'est la position finale. Utilise la distance parcourue (question 1).';
          if (Math.abs(v - 40 / 6) < 0.05) return 'Tu as divisé par 6 : combien de secondes se sont vraiment écoulées (question 2)&nbsp;?';
          if (v === 200) return 'Tu as multiplié. Pour une vitesse, on <strong>divise</strong> la distance par la durée.';
          return 'Reprends tes réponses aux questions 1 et 2, puis divise la distance par la durée.';
        } },
      { type: 'qcm', id: 'e3-nom', revoir: 'le nom complet d\'un mouvement (étape 8)',
        q: 'Quel est le nom complet du mouvement d\'Inès par rapport à la piste, <strong>et pourquoi</strong>&nbsp;?',
        opts: [
          ['bonne', 'Rectiligne uniforme, car son bassin suit une ligne droite et les écarts entre les points sont tous égaux (8&nbsp;m chaque seconde).'],
          ['piste', 'Rectiligne uniforme, car elle court sur une piste d\'athlétisme.'],
          ['acc', 'Rectiligne accéléré, car sa position sur la règle augmente à chaque image.'],
          ['curv', 'Curviligne uniforme, car ses jambes et ses bras font des courbes.']],
        bonne: 'bonne',
        ok: 'Parfait&nbsp;: la forme de la trajectoire donne «&nbsp;rectiligne&nbsp;», les écarts égaux pendant des durées égales donnent «&nbsp;uniforme&nbsp;».',
        ko: { piste: 'Le nom est juste, mais la justification ne prouve rien : on peut courir sur une piste en accélérant. Que montrent les écarts entre les points&nbsp;?',
          acc: 'Sa position augmente toujours, puisqu\'elle avance&nbsp;! Pour savoir si la vitesse change, il faut comparer les <strong>écarts</strong> entre deux points qui se suivent.',
          curv: 'On étudie le mouvement d\'<strong>un seul point</strong> du corps, le bassin, pas celui des bras ou des jambes.' } },
      { type: 'qcm', id: 'e3-camera', revoir: 'l\'observateur (étape 2)',
        q: 'Un caméraman installé sur un chariot roule à côté d\'Inès, <strong>exactement à la même vitesse</strong> qu\'elle. Pour le caméraman, le bassin d\'Inès est&hellip;',
        opts: [['immobile', 'immobile'], ['unif', 'en mouvement rectiligne uniforme'], ['acc', 'en mouvement rectiligne accéléré']],
        bonne: 'immobile', melanger: false,
        ok: 'Oui&nbsp;! Le caméraman et Inès avancent ensemble&nbsp;: la distance entre eux ne change pas. Pour lui, le bassin d\'Inès est <strong>immobile</strong> (seuls ses bras et ses jambes bougent). Le mouvement dépend toujours de l\'<strong>observateur</strong>.',
        ko: { unif: 'C\'est vrai pour le coach resté au bord de la piste. Mais le caméraman avance avec Inès : la voit-il s\'éloigner ou se rapprocher&nbsp;?',
          acc: 'Rien n\'accélère ici. Demande-toi si la distance entre le caméraman et Inès change.' } },
      { type: 'nombre', id: 'e3-100', unite: 'm', bonne: 100, revoir: 'le calcul de la vitesse (étape 5)',
        q: 'Défi&nbsp;: si Inès garde cette vitesse, quelle distance parcourt-elle en <strong>12,5&nbsp;s</strong>&nbsp;?',
        ok: 'Excellent&nbsp;: d&nbsp;=&nbsp;v&nbsp;×&nbsp;t&nbsp;=&nbsp;8&nbsp;×&nbsp;12,5&nbsp;=&nbsp;<strong>100&nbsp;m</strong>. Inès court le 100&nbsp;m en 12,5&nbsp;s.',
        ko: function (v) {
          if (Math.abs(v - 1.5625) < 0.01 || Math.abs(v - 0.64) < 0.01) return 'On cherche une <strong>distance</strong>&nbsp;: à partir de v&nbsp;=&nbsp;d&nbsp;/&nbsp;t, on obtient d&nbsp;=&nbsp;v&nbsp;×&nbsp;t.';
          return 'En 1&nbsp;s, Inès parcourt 8&nbsp;m. En 12,5&nbsp;s, elle parcourt 12,5 fois plus&nbsp;: d&nbsp;=&nbsp;v&nbsp;×&nbsp;t.';
        } }
    ];
    Q.forEach(function (d, i) { d.ex = 3; d.num = i + 1; if (d.type === 'qcm') qcm(zone, d); else nombre(zone, d); });
  })();

  // ==================================================================== BILAN
  function majBilan() {
    var html = '<div class="bilan-lignes">', tot = 0, premiers = 0, termines = 0, revoir = [];
    [1, 2, 3].forEach(function (ex) {
      var liste = Object.keys(items).map(function (k) { return items[k]; }).filter(function (it) { return it.ex === ex; });
      var p = liste.filter(function (it) { return it.premier === true; }).length;
      var fini = liste.every(function (it) { return it.ok; });
      tot += liste.length; premiers += p; termines += liste.filter(function (it) { return it.ok; }).length;
      liste.forEach(function (it) { if (it.premier === false && revoir.indexOf(it.revoir) < 0) revoir.push(it.revoir); });
      var lien = $('.niveaux-nav a[href="#ex' + ex + '"]');
      if (lien) lien.classList.toggle('fait', fini);
      html += '<div class="bilan-ligne"><span>Exercice ' + ex + ' · ' + EXOS[ex] + '</span>' +
        '<span class="bilan-barre"><span style="width:' + Math.round(100 * p / liste.length) + '%"></span></span>' +
        '<b>' + p + ' / ' + liste.length + '</b></div>';
    });
    html += '</div>';
    var msg;
    if (termines < tot) msg = 'Réponds à toutes les questions pour obtenir ton bilan complet (' + termines + ' sur ' + tot + ' pour l\'instant). La barre compte les réponses justes <strong>du premier coup</strong>.';
    else if (premiers / tot >= 0.85) msg = '<strong>Bravo, tu maîtrises le sujet&nbsp;!</strong> Tu sais décrire un mouvement par rapport à un observateur, nommer sa trajectoire, analyser l\'évolution de sa vitesse et la calculer.';
    else if (premiers / tot >= 0.6) msg = '<strong>Bien joué, l\'essentiel est acquis.</strong> Quelques points sont encore fragiles.';
    else msg = '<strong>Tu as tout terminé, c\'est déjà bien.</strong> Mais plusieurs notions sont encore fragiles&nbsp;: reprends le mini-site avant de recommencer.';
    if (termines === tot && revoir.length) msg += '<br>À revoir sur le mini-site&nbsp;: ' + revoir.join(' ; ') + '.';
    $('#bilan-contenu').innerHTML = html + '<p class="bilan-message">' + msg + '</p>';
  }
  majBilan();
  $('#btn-recommencer').addEventListener('click', function () { window.scrollTo(0, 0); location.reload(); });
})();
