// En mouvement ! Activité 5e sur les caractéristiques d'un mouvement.
// HTML + CSS + JS sans bibliothèque : marche aussi en ouvrant index.html depuis le disque.
// Rien n'est envoyé sur Internet : travail dans localStorage + fichier de sauvegarde téléchargé.
// Ce fichier : état, enregistrement, traces, outils communs (questions, toiles, animations).
(function () {
  'use strict';

  var APP_ID = 'mouvement-chronophoto-5e';
  var CLE = 'mouvement-chronophoto-5e';
  var RAPIDE = !!window.MVT_RAPIDE; // tests automatiques : animations accélérées
  var NB_ETAPES = 9;

  function $(sel, racine) { return (racine || document).querySelector(sel); }
  function $$(sel, racine) { return Array.prototype.slice.call((racine || document).querySelectorAll(sel)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function maintenant() { return new Date().toISOString(); }
  function nombreFr(x, dec) { return x.toFixed(dec == null ? 1 : dec).replace('.', ','); }
  function lireNombre(txt) {
    var t = String(txt || '').trim().replace(/\s/g, '').replace(',', '.').replace(/cm$|m$/i, '');
    if (!/^-?\d+(\.\d+)?$/.test(t)) return NaN;
    return parseFloat(t);
  }
  function melanger(tab) {
    var a = tab.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }

  // ------------------------------------------------------------------ état
  function etatVide() {
    return {
      app: APP_ID, version: 1, cree: maintenant(), maj: null, dernierEvt: null,
      eleve: { prenom: '', classe: '' },
      debloque: 0,
      decouvertes: [],
      e: {},       // une entrée par étape : { fini, q: {…}, … }
      traces: []
    };
  }
  function charger() {
    try {
      var t = localStorage.getItem(CLE);
      if (!t) return null;
      var o = JSON.parse(t);
      if (!o || o.app !== APP_ID) return null;
      return valider(o);
    } catch (e) { return null; }
  }
  function valider(o) {
    var v = etatVide();
    Object.keys(v).forEach(function (k) { if (o[k] === undefined || o[k] === null) o[k] = v[k]; });
    if (!Array.isArray(o.traces)) o.traces = [];
    if (!Array.isArray(o.decouvertes)) o.decouvertes = [];
    if (typeof o.e !== 'object') o.e = {};
    o.debloque = Math.max(0, Math.min(NB_ETAPES, parseInt(o.debloque, 10) || 0));
    return o;
  }
  var etat = charger() || etatVide();
  var stockageOk = true;

  function sauver() {
    etat.maj = maintenant();
    try { localStorage.setItem(CLE, JSON.stringify(etat)); stockageOk = true; } catch (e) { stockageOk = false; }
    afficherStatut();
  }
  function afficherStatut() {
    var s = $('#statut');
    if (!s) return;
    if (!stockageOk) { s.className = 'statut ko'; s.textContent = 'Pas d\'enregistrement automatique : télécharge ta sauvegarde'; return; }
    if (!etat.maj) { s.textContent = ''; return; }
    var d = new Date(etat.maj);
    s.className = 'statut ok';
    s.textContent = 'Enregistré à ' + pad(d.getHours()) + ' h ' + pad(d.getMinutes());
  }
  function etape(n) {
    var k = 'e' + n;
    if (!etat.e[k]) etat.e[k] = { fini: false, q: {}, debut: maintenant() };
    if (!etat.e[k].q) etat.e[k].q = {};
    return etat.e[k];
  }

  // Journal d'événements au format commun (décision « traces d'apprentissage », wiki 2026-10-15)
  function trace(element, evenement, resultat, detail) {
    var t = Date.now();
    var duree = etat.dernierEvt ? Math.max(0, Math.round((t - etat.dernierEvt) / 1000)) : 0;
    etat.dernierEvt = t;
    etat.traces.push({
      horodatage: new Date(t).toISOString(), classe: etat.eleve.classe, activite_id: APP_ID,
      element_id: element, evenement: evenement, resultat: resultat == null ? '' : String(resultat),
      duree_s: Math.min(duree, 3600), detail: detail ? JSON.stringify(detail) : ''
    });
    if (etat.traces.length > 3000) etat.traces.splice(0, etat.traces.length - 3000);
  }

  // ------------------------------------------------------------------ sauvegarde fichier
  function slug(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);
  }
  function telecharger() {
    trace('APP', 'sauvegarde_fichier');
    sauver();
    var nom = 'en-mouvement_' + (slug(etat.eleve.prenom) || 'eleve') + (etat.eleve.classe ? '_' + slug(etat.eleve.classe) : '') + '.json';
    try {
      var blob = new Blob([JSON.stringify(etat, null, 1)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = nom;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
      toast('Sauvegarde téléchargée : ' + nom + '. Range-la dans ton Drive.');
    } catch (e) { toast('Téléchargement impossible sur cet ordinateur.', true); }
  }
  var inputFichier = $('#fichier');
  inputFichier.addEventListener('change', function () {
    var f = inputFichier.files && inputFichier.files[0];
    inputFichier.value = '';
    if (!f) return;
    var lecteur = new FileReader();
    lecteur.onload = function () {
      try {
        var o = JSON.parse(lecteur.result);
        if (!o || o.app !== APP_ID) throw new Error('mauvais fichier');
        if (etat.debloque > 0 && !confirm('Remplacer le travail de ce navigateur par celui du fichier ?')) return;
        etat = valider(o);
        trace('APP', 'reprise_fichier');
        sauver();
        location.hash = '';
        location.reload();
      } catch (e) { toast('Ce fichier n\'est pas une sauvegarde de cette activité.', true); }
    };
    lecteur.onerror = function () { toast('Impossible de lire ce fichier.', true); };
    lecteur.readAsText(f);
  });

  var toastMinuteur = null;
  function toast(txt, erreur) {
    var t = $('#toast');
    t.textContent = txt;
    t.className = 'toast visible' + (erreur ? ' ko' : '');
    clearTimeout(toastMinuteur);
    toastMinuteur = setTimeout(function () { t.className = 'toast'; }, 5000);
  }

  // ------------------------------------------------------------------ découvertes
  // Chaque étape réussie ajoute une ou deux cartes au carnet ; elles forment le rappel final.
  var DECOUVERTES = {
    d1: { titre: 'Qu\'est-ce qu\'un mouvement ?', texte: 'Un objet est <strong>en mouvement</strong> quand sa <strong>position change au cours du temps</strong>. S\'il garde la même position, il est <strong>immobile</strong>.', ex: 'Exemples : une voiture qui roule, une personne qui marche, la Terre qui tourne autour du Soleil.' },
    d2: { titre: 'Le mouvement dépend de l\'observateur', texte: 'Un même objet peut être immobile pour un observateur et en mouvement pour un autre. On décrit donc toujours un mouvement <strong>par rapport à un observateur</strong>, appelé <strong>référentiel</strong>.', ex: 'Pour la passagère, le garçon est immobile. Pour la personne assise dans l\'herbe, il avance avec le train. Un avion avance en ligne droite vu du sol, mais en arc de cercle autour de la Terre vu de l\'espace.' },
    d3: { titre: 'La trajectoire', texte: 'La <strong>trajectoire</strong> est la ligne formée par <strong>toutes les positions successives</strong> d\'un objet pendant son mouvement. Selon la forme de cette ligne, on donne un nom au <strong>mouvement</strong>.', ex: 'La trajectoire est une droite : <strong>mouvement rectiligne</strong>. La trajectoire est un cercle : <strong>mouvement circulaire</strong>. La trajectoire est une autre courbe : <strong>mouvement curviligne</strong>.', schema: 'traj' },
    d4: { titre: 'Bien nommer un mouvement', texte: 'La trajectoire d\'un ballon lancé est une arche (une parabole) : ce n\'est pas un cercle, donc son mouvement est <strong>curviligne</strong>. Un mouvement n\'est <strong>circulaire</strong> que si l\'objet tourne autour d\'un centre, toujours à la même distance.', ex: 'La tête du marteau tourne autour du lanceur : mouvement circulaire. Le footballeur zigzague : mouvement curviligne.' },
    d5: { titre: 'La vitesse', texte: 'La <strong>vitesse</strong> indique la <strong>distance parcourue pendant une unité de temps</strong>. On la calcule avec <strong>v = d / t</strong>, en mètres par seconde (m/s) ou en kilomètres par heure (km/h).', ex: 'Même forme de trajectoire, vitesses différentes : mouvements différents. Un mouvement se caractérise par sa <strong>trajectoire</strong> et sa <strong>vitesse</strong>.' },
    d6: { titre: 'La chronophotographie', texte: 'Une <strong>chronophotographie</strong> réunit sur une seule image plusieurs photos d\'un objet en mouvement, prises à <strong>intervalles de temps égaux</strong>.', ex: 'Marey, 1882 : un disque à fente qui tourne à vitesse constante devant une seule plaque de verre, un sujet blanc devant un fond noir.' },
    d7: { titre: 'Lire une chronophotographie', texte: 'On suit toujours <strong>le même point</strong>, celui qui représente le mieux tout le corps : <strong>le centre du corps</strong>. Comme la durée entre deux images est toujours la même, <strong>plus les points sont écartés, plus la vitesse est grande</strong>.', ex: 'Coureur de Marey : écarts égaux puis de plus en plus grands, il marche régulièrement puis accélère.' },
    d8: { titre: 'Uniforme, accéléré, ralenti', texte: 'Vitesse <strong>constante</strong> : mouvement <strong>uniforme</strong>. Vitesse qui <strong>augmente</strong> : mouvement <strong>accéléré</strong>. Vitesse qui <strong>diminue</strong> : mouvement <strong>ralenti</strong>.', ex: 'Sur une chronophotographie : points également espacés, de plus en plus écartés, de plus en plus serrés.', schema: 'vit' },
    d9: { titre: 'Le nom complet d\'un mouvement', texte: 'Pour décrire complètement un mouvement, on dit d\'abord s\'il est rectiligne, circulaire ou curviligne (<strong>forme de la trajectoire</strong>), puis s\'il est uniforme, accéléré ou ralenti (<strong>évolution de la vitesse</strong>).', ex: 'Sprinteuse au départ : mouvement rectiligne accéléré. Tête du marteau qui tourne régulièrement : mouvement circulaire uniforme.' }
  };
  var ORDRE_DEC = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9'];

  function schemaDecouverte(type) {
    if (type === 'traj') {
      return '<svg class="schema" viewBox="0 0 300 86" aria-hidden="true">' +
        '<path d="M15 40 H85" class="s-trait"/><text x="50" y="68" text-anchor="middle">mouvement</text><text x="50" y="82" text-anchor="middle">rectiligne</text>' +
        '<circle cx="150" cy="30" r="22" class="s-trait"/><text x="150" y="68" text-anchor="middle">mouvement</text><text x="150" y="82" text-anchor="middle">circulaire</text>' +
        '<path d="M215 50 C235 5, 255 60, 285 18" class="s-trait"/><text x="250" y="68" text-anchor="middle">mouvement</text><text x="250" y="82" text-anchor="middle">curviligne</text></svg>';
    }
    if (type === 'vit') {
      var l = function (y, xs) { return xs.map(function (x) { return '<circle cx="' + x + '" cy="' + y + '" r="4" class="s-point"/>'; }).join(''); };
      return '<svg class="schema" viewBox="0 0 300 92" aria-hidden="true">' +
        l(14, [20, 52, 84, 116, 148]) + '<text x="170" y="18" text-anchor="start">uniforme</text>' +
        l(46, [20, 30, 48, 76, 116]) + '<text x="170" y="50" text-anchor="start">accéléré</text>' +
        l(78, [20, 60, 92, 112, 120]) + '<text x="170" y="82" text-anchor="start">ralenti</text></svg>';
    }
    return '';
  }
  function carteDecouverte(id) {
    var d = DECOUVERTES[id];
    return '<article class="decouverte" data-id="' + id + '"><p class="dec-tag">Découverte ' + (ORDRE_DEC.indexOf(id) + 1) + '</p>' +
      '<h3>' + d.titre + '</h3><p>' + d.texte + '</p>' + (d.schema ? schemaDecouverte(d.schema) : '') +
      '<p class="dec-ex">' + d.ex + '</p></article>';
  }
  function decouvrir(id, zone) {
    if (etat.decouvertes.indexOf(id) < 0) {
      etat.decouvertes.push(id);
      trace(id, 'decouverte');
      sauver();
      var b = $('#btn-carnet');
      b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
    }
    if (zone && !zone.querySelector('[data-id="' + id + '"]')) zone.insertAdjacentHTML('beforeend', carteDecouverte(id));
    majCarnet();
  }
  function majCarnet() {
    $('#nb-decouvertes').textContent = etat.decouvertes.length;
    var tries = ORDRE_DEC.filter(function (id) { return etat.decouvertes.indexOf(id) >= 0; });
    $('#carnet-liste').innerHTML = tries.length ? tries.map(carteDecouverte).join('') : '<p class="vide">Tes découvertes apparaîtront ici au fil des étapes.</p>';
  }
  $('#btn-carnet').addEventListener('click', function () {
    var c = $('#carnet');
    c.hidden = !c.hidden;
    if (!c.hidden) { trace('APP', 'carnet_ouvert'); $('#carnet-fermer').focus(); }
  });
  $('#carnet-fermer').addEventListener('click', function () { $('#carnet').hidden = true; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('#carnet').hidden = true; });

  // ------------------------------------------------------------------ questions à choix
  // def : { id, q, opts: [[valeur, libellé], …], bonne, ok: 'explication', ko: { valeur: 'indice' }, koDefaut }
  // Une erreur se corrige sur place (nouvel essai) ; le premier essai est gardé pour l'enseignant.
  function question(conteneur, n, def, fini) {
    var st = etape(n);
    var r = st.q[def.id] || (st.q[def.id] = { essais: 0, ok: false, premierOk: null, choix: null });
    var bloc = document.createElement('div');
    bloc.className = 'question';
    bloc.innerHTML = '<p class="q-texte">' + def.q + '</p><div class="q-opts" role="group"></div><div class="retour" role="status"></div>';
    conteneur.appendChild(bloc);
    var opts = $('.q-opts', bloc), ret = $('.retour', bloc);
    var liste = def.melanger === false ? def.opts : melanger(def.opts);
    liste.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'opt'; b.dataset.v = o[0]; b.innerHTML = o[1];
      opts.appendChild(b);
    });
    function montrerOk(anime) {
      $$('.opt', bloc).forEach(function (b) {
        b.disabled = true;
        if (b.dataset.v === String(def.bonne)) b.classList.add('ok');
      });
      ret.className = 'retour ok' + (anime ? ' apparait' : '');
      ret.innerHTML = def.ok;
    }
    if (r.ok) { montrerOk(false); return bloc; }
    opts.addEventListener('click', function (e) {
      var b = e.target.closest('.opt');
      if (!b || b.disabled) return;
      r.essais++;
      r.choix = b.dataset.v;
      var juste = b.dataset.v === String(def.bonne);
      if (r.premierOk === null) r.premierOk = juste;
      trace('E' + n + '-' + def.id, 'reponse', juste ? 'juste' : 'faux', { choix: b.dataset.v, essai: r.essais });
      if (juste) {
        r.ok = true;
        sauver();
        montrerOk(true);
        derniereReussie = { bloc: bloc, quand: Date.now() };
        if (fini) setTimeout(fini, RAPIDE ? 0 : 500);
      } else {
        b.classList.add('ko'); b.disabled = true;
        ret.className = 'retour ko apparait';
        ret.innerHTML = (def.ko && def.ko[b.dataset.v]) || def.koDefaut || 'Pas tout à fait. Relis la question et réessaie.';
        sauver();
      }
    });
    return bloc;
  }
  // Pose les questions l'une après l'autre (la suivante apparaît quand la précédente est réussie).
  function enchainer(conteneur, n, defs, fin) {
    var i = 0;
    function suivante() {
      if (i >= defs.length) { if (fin) fin(); return; }
      var def = defs[i++];
      var bloc = question(conteneur, n, def, suivante);
      if (etape(n).q[def.id].ok) suivante();
      else if (i > 1) defiler(bloc);
    }
    suivante();
  }
  // Descend vers el. Si l'élève vient de répondre à une question, la page s'arrête avant que cette
  // question et son explication ne passent sous l'en-tête : il doit pouvoir les lire.
  var derniereReussie = null; // { bloc, quand }
  function defiler(el) {
    if (!el || RAPIDE) return;
    var garde = derniereReussie && Date.now() - derniereReussie.quand < 3000 ? derniereReussie.bloc : null;
    setTimeout(function () {
      var r = el.getBoundingClientRect();
      var haut = $('.barre').getBoundingClientRect().height + 20, bas = window.innerHeight - 20;
      var delta = r.top < haut ? r.top - haut : Math.max(0, Math.min(r.bottom - bas, r.top - haut));
      if (garde && garde !== el) {
        var g = garde.getBoundingClientRect();
        // question plus haute que l'écran : on garde au moins l'explication
        if (g.height > bas - haut) g = $('.retour', garde).getBoundingClientRect();
        delta = Math.min(delta, g.top - haut);
      }
      if (Math.abs(delta) > 4) window.scrollBy({ top: delta, behavior: 'smooth' });
    }, 120);
  }

  // ------------------------------------------------------------------ toiles et animations
  // Toile de taille logique fixe (w × h) mise à l'échelle de l'écran (net sur écran haute densité).
  function toile(canvas, w, h) {
    var ctx = canvas.getContext('2d');
    var t = { canvas: canvas, ctx: ctx, w: w, h: h };
    canvas.style.aspectRatio = w + ' / ' + h;
    t.redim = function () {
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var largeur = canvas.clientWidth || w;
      var k = largeur / w * dpr;
      var cw = Math.round(w * k), ch = Math.round(h * k);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      t.k = k;
      ctx.setTransform(k, 0, 0, k, 0, 0);
    };
    t.pos = function (e) {
      var r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * w / r.width, y: (e.clientY - r.top) * h / r.height };
    };
    t.redim();
    window.addEventListener('resize', function () { t.redim(); if (t.dessiner) t.dessiner(); });
    return t;
  }
  // Boucle d'animation : fn(dt en s, temps total) ; s'arrête quand fn renvoie false.
  // En pause si la toile n'est pas visible (économie de batterie sur Chromebook).
  function boucle(fn, element) {
    var dernier = null, total = 0, actif = true, visible = true, io = null;
    if (element && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(function (ent) { visible = ent[0].isIntersecting; }, { threshold: 0 });
      io.observe(element);
    }
    function pas(ts) {
      if (!actif) return;
      if (dernier === null) dernier = ts;
      var dt = Math.min(0.05, (ts - dernier) / 1000);
      dernier = ts;
      if (RAPIDE) dt *= 8;
      if (visible || RAPIDE) {
        total += dt;
        if (fn(dt, total) === false) { actif = false; if (io) io.disconnect(); return; }
      }
      requestAnimationFrame(pas);
    }
    requestAnimationFrame(pas);
    return { stop: function () { actif = false; if (io) io.disconnect(); } };
  }
  // Animations : actives par défaut, même si l'ordinateur demande de « réduire les animations ».
  // Sur les PC des établissements, ce réglage Windows est souvent coupé par l'administrateur
  // (ou par la session à distance) : Chrome signale alors prefers-reduced-motion et tout se figeait,
  // alors que les animations font partie de l'activité. L'élève choisit avec le bouton de la barre.
  var CLE_ANIM = CLE + '-animations';
  var reduit = false;
  try { reduit = localStorage.getItem(CLE_ANIM) === 'non'; } catch (e) { /* rien */ }
  document.documentElement.classList.toggle('sans-anim', reduit);
  (function () {
    var b = $('#btn-anim');
    if (!b) return;
    function maj() {
      b.setAttribute('aria-pressed', String(!reduit));
      b.title = reduit ? 'Les animations sont arrêtées : clique pour les remettre' : 'Clique pour arrêter les animations';
      $('span', b).textContent = reduit ? 'Animations : non' : 'Animations : oui';
    }
    maj();
    b.addEventListener('click', function () {
      try { localStorage.setItem(CLE_ANIM, reduit ? 'oui' : 'non'); } catch (e) { /* rien */ }
      location.reload(); // les toiles choisissent animé / figé au démarrage ; le travail est conservé
    });
  })();

  // ------------------------------------------------------------------ étapes et navigation
  var initialisees = {};
  var INIT = {}; // rempli par etapes.js : INIT[n] = function (section) {…}
  var TITRES = ['Accueil', 'Ça bouge ?', 'Point de vue', 'Trajectoire', 'Tri', 'Vitesse', 'Marey', 'Pointage', 'Studio', 'Rappel'];

  function montrerEtape(n, defilerVers) {
    var s = $('#e' + n);
    if (!s) return;
    s.hidden = false;
    if (!initialisees[n] && INIT[n]) {
      initialisees[n] = true;
      try { INIT[n](s); } catch (e) { console.error(e); toast('Un problème est survenu dans l\'étape ' + n + '. Recharge la page.', true); }
    }
    if (defilerVers) setTimeout(function () { s.scrollIntoView({ behavior: RAPIDE ? 'auto' : 'smooth', block: 'start' }); }, RAPIDE ? 0 : 350);
  }
  // Fin d'une étape : on enregistre et on ouvre la suivante.
  function terminer(n) {
    var st = etape(n);
    if (!st.fini) { st.fini = true; st.fin = maintenant(); trace('E' + n, 'fin_etape'); }
    var ouvrir = etat.debloque < n + 1;
    if (ouvrir) etat.debloque = n + 1;
    sauver();
    majPiste();
    if (n + 1 <= NB_ETAPES) {
      if (ouvrir) {
        var b = document.createElement('div');
        b.className = 'vers-suite';
        b.innerHTML = '<button class="btn btn-plein" type="button">Étape suivante : ' + TITRES[n + 1] + '</button>';
        $('#e' + n).appendChild(b);
        b.querySelector('button').addEventListener('click', function () { b.remove(); montrerEtape(n + 1, true); });
      } else montrerEtape(n + 1, false);
    }
  }
  function majPiste() {
    var ol = $('#piste');
    var html = '';
    for (var i = 1; i <= NB_ETAPES; i++) {
      var st = etat.e['e' + i];
      var cls = st && st.fini ? 'fait' : (i <= etat.debloque ? 'ouvert' : 'ferme');
      html += '<li class="' + cls + '"><a href="#e' + i + '" title="' + TITRES[i] + '" aria-label="Étape ' + i + ' : ' + TITRES[i] + '">' + i + '</a></li>';
    }
    ol.innerHTML = html;
    ol.style.setProperty('--avance', Math.min(1, etat.debloque / NB_ETAPES));
  }
  $('#piste').addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a) return;
    e.preventDefault();
    if (a.parentNode.classList.contains('ferme')) { toast('Termine d\'abord les étapes précédentes.'); return; }
    var n = parseInt(a.getAttribute('href').slice(2), 10);
    montrerEtape(n, true);
  });

  window.MVT = {
    $: $, $$: $$, esc: esc, nombreFr: nombreFr, lireNombre: lireNombre, melanger: melanger,
    etat: function () { return etat; }, etape: etape, sauver: sauver, trace: trace, toast: toast,
    question: question, enchainer: enchainer, defiler: defiler, decouvrir: decouvrir, carteDecouverte: carteDecouverte,
    DECOUVERTES: DECOUVERTES, ORDRE_DEC: ORDRE_DEC,
    toile: toile, boucle: boucle, reduit: reduit, RAPIDE: RAPIDE,
    INIT: INIT, terminer: terminer, montrerEtape: montrerEtape, majPiste: majPiste,
    telecharger: telecharger, ouvrirFichier: function () { inputFichier.click(); },
    reinitialiser: function () { try { localStorage.removeItem(CLE); } catch (e) { /* rien */ } etat = etatVide(); },
    majCarnet: majCarnet, afficherStatut: afficherStatut
  };
})();
