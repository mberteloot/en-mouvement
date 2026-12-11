// Étape 9 : atelier « Ma carte mentale ». L'élève pose des contenants, y range des libellés et les
// relie par des traits. La vérification porte sur la structure (qui va avec qui), jamais sur la
// position : chaque carte peut avoir sa propre disposition.
(function () {
  'use strict';
  var M = window.MVT, $ = M.$, $$ = M.$$, esc = M.esc;
  var L = 1000, H = 600; // taille logique du plan de travail
  var VERIFS_AVANT_CORRECTION = 3;

  // ------------------------------------------------------------------ la carte attendue
  // Un groupe = un contenant de la carte juste. parents : groupes auxquels il peut être relié.
  var GROUPES = {
    centre: { type: 'centre', x: 485, y: 300, parents: [] },
    obs: { type: 'idee', x: 330, y: 120, parents: ['centre'] },
    traj: { type: 'idee', x: 640, y: 120, parents: ['centre'] },
    chr: { type: 'idee', x: 330, y: 480, parents: ['centre'] },
    vit: { type: 'idee', x: 640, y: 480, parents: ['centre'] },
    dobs: { type: 'detail', x: 110, y: 120, parents: ['obs'] },
    ddroite: { type: 'detail', x: 880, y: 48, parents: ['traj'] },
    dcercle: { type: 'detail', x: 880, y: 138, parents: ['traj'] },
    dcourbe: { type: 'detail', x: 880, y: 228, parents: ['traj'] },
    dconst: { type: 'detail', x: 880, y: 372, parents: ['vit'] },
    daugm: { type: 'detail', x: 880, y: 462, parents: ['vit'] },
    ddim: { type: 'detail', x: 880, y: 552, parents: ['vit'] },
    dmarey: { type: 'detail', x: 110, y: 425, parents: ['chr'] },
    decart: { type: 'detail', x: 110, y: 535, parents: ['chr', 'vit'] } // les deux se défendent
  };
  function points(xs) { return '<svg viewBox="0 0 56 10" aria-hidden="true">' + xs.map(function (x) { return '<circle cx="' + (x + 4) + '" cy="5" r="3.4"/>'; }).join('') + '</svg>'; }
  function ligne(d) { return '<svg viewBox="0 0 56 22" aria-hidden="true" class="t">' + d + '</svg>'; }
  // Libellés : t = texte ; g = groupe ; p = libellé principal du contenant ; i = premier indice (question)
  var FORME = 'Est-ce la forme d\'une ligne, ou une façon d\'aller vite ?';
  var LIB = {
    mvt: { t: 'Le mouvement', g: 'centre', p: 1, i: 'C\'est le sujet de toute l\'activité. Où met-on le sujet, sur une carte mentale ?' },
    chgt: { t: 'changement de position au cours du temps', g: 'centre', i: 'C\'est une définition, celle de ta découverte 1. Qu\'est-ce qu\'on définit ainsi ?' },
    obs: { t: 'L\'observateur', g: 'obs', p: 1, i: 'Le train de l\'étape 2 : tout dépend de lui. C\'est une des quatre grandes idées.' },
    ref: { t: 'le référentiel', g: 'obs', i: 'C\'est l\'autre nom d\'une grande idée : celle d\'où l\'on regarde. Relis ta découverte 2.' },
    relatif: { t: 'immobile pour l\'un, en mouvement pour l\'autre', g: 'dobs', p: 1, i: 'Pense au garçon dans le train. De quoi dépend la réponse « immobile » ou « en mouvement » ?' },
    traj: { t: 'La trajectoire', g: 'traj', p: 1, i: 'La trace des skieuses de l\'étape 3 : c\'est une des quatre grandes idées.' },
    ligne: { t: 'ligne des positions successives', g: 'traj', i: 'C\'est la définition de la trace laissée par les skieuses.' },
    droite: { t: 'une droite', g: 'ddroite', p: 1, ico: ligne('<path d="M4 11H52"/>'), i: FORME },
    rect: { t: 'mouvement rectiligne', g: 'ddroite', i: 'Le coureur du 100 m : quelle est la forme de sa trajectoire ?' },
    cercle: { t: 'un cercle', g: 'dcercle', p: 1, ico: ligne('<circle cx="28" cy="11" r="8.5"/>'), i: FORME },
    circ: { t: 'mouvement circulaire', g: 'dcercle', i: 'La nacelle de la grande roue : quelle est la forme de sa trajectoire ?' },
    courbe: { t: 'une autre courbe', g: 'dcourbe', p: 1, ico: ligne('<path d="M4 16C16 -4 30 26 52 4"/>'), i: FORME },
    curv: { t: 'mouvement curviligne', g: 'dcourbe', i: 'Le ballon lancé vers le panier : quelle est la forme de sa trajectoire ?' },
    vit: { t: 'La vitesse', g: 'vit', p: 1, i: 'Ama et Bilal, étape 5 : c\'est une des quatre grandes idées.' },
    vdt: { t: 'v = d / t', g: 'vit', i: 'C\'est une formule de calcul : une distance divisée par une durée.' },
    const: { t: 'constante', g: 'dconst', p: 1, ico: points([0, 12, 24, 36, 48]), i: 'Qu\'est-ce qui peut rester constant : une forme, ou un nombre de mètres par seconde ?' },
    unif: { t: 'mouvement uniforme', g: 'dconst', i: 'Le cycliste du studio : que faisait sa vitesse ?' },
    augm: { t: 'qui augmente', g: 'daugm', p: 1, ico: points([0, 7, 16, 29, 48]), i: 'Qu\'est-ce qui peut augmenter : une forme, ou un nombre de mètres par seconde ?' },
    acc: { t: 'mouvement accéléré', g: 'daugm', i: 'La sprinteuse au départ : que faisait sa vitesse ?' },
    dim: { t: 'qui diminue', g: 'ddim', p: 1, ico: points([0, 19, 32, 41, 48]), i: 'Qu\'est-ce qui peut diminuer : une forme, ou un nombre de mètres par seconde ?' },
    ral: { t: 'mouvement ralenti', g: 'ddim', i: 'Le coureur après l\'arrivée : que faisait sa vitesse ?' },
    chr: { t: 'La chronophotographie', g: 'chr', p: 1, i: 'L\'image spéciale de l\'étape 6 : c\'est une des quatre grandes idées.' },
    inter: { t: 'photos à intervalles de temps égaux', g: 'chr', i: 'C\'est la définition d\'une sorte d\'image. Relis ta découverte 6.' },
    marey: { t: 'Marey, années 1880', g: 'dmarey', p: 1, i: 'Qu\'a mis au point ce savant ?' },
    ecart: { t: 'points écartés = grande vitesse', g: 'decart', p: 1, i: 'Sur quelle sorte d\'image voit-on ces points ?' }
  };
  var IDS = Object.keys(LIB), NB_TRAITS = Object.keys(GROUPES).length - 1;
  var NOM_TYPE = { centre: 'contenant noir (le sujet)', idee: 'grand contenant de couleur (une grande idée)', detail: 'petit contenant (un détail)' };
  var PLACES = { centre: [], idee: [], detail: [] };
  Object.keys(GROUPES).forEach(function (g) { PLACES[GROUPES[g].type].push([GROUPES[g].x, GROUPES[g].y]); });
  var PRINCIPAL = {};
  IDS.forEach(function (id) { if (LIB[id].p) PRINCIPAL[LIB[id].g] = id; });

  function cite(id) { return '« ' + LIB[id].t + ' »'; }
  function pere(g) { return PRINCIPAL[GROUPES[g].parents[0]]; }

  // ------------------------------------------------------------------ dessin (atelier, correction, PDF)
  // carte = { n: [{ id, t: type, c: couleur, x, y, l: [libellés] }], k: [[id, id]] }
  function dessiner(carte, opt) {
    opt = opt || {};
    var par = {};
    carte.n.forEach(function (n) { par[n.id] = n; });
    function couleur(n) { // un détail prend la couleur de la grande idée à laquelle il est relié
      if (n.t !== 'detail') return n.c;
      for (var i = 0; i < carte.k.length; i++) {
        var k = carte.k[i], autre = k[0] === n.id ? par[k[1]] : k[1] === n.id ? par[k[0]] : null;
        if (autre && autre.t === 'idee') return autre.c;
      }
      return 0;
    }
    function faux(l) { return !!opt.lFaux && opt.lFaux.indexOf(l) >= 0; }
    var h = '<svg class="cx-traits" viewBox="0 0 ' + L + ' ' + H + '" aria-hidden="true">';
    carte.k.forEach(function (k, i) {
      var a = par[k[0]], b = par[k[1]];
      var c = a.t === 'idee' ? a.c : b.t === 'idee' ? b.c : 0;
      h += '<line data-k="' + i + '" class="cx-trait c' + c + (a.t === 'detail' || b.t === 'detail' ? ' fin' : '') + (opt.kFaux && opt.kFaux.indexOf(i) >= 0 ? ' faux' : '') +
        '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>';
    });
    h += '<line class="cx-apercu" x1="0" y1="0" x2="0" y2="0" visibility="hidden"/></svg>';
    carte.n.forEach(function (n) {
      var ls = n.l.slice().sort(function (a, b) { return (LIB[b].p || 0) - (LIB[a].p || 0); });
      var cls = 'cx-n ' + n.t + ' c' + couleur(n) + (opt.lFaux && ls.length && !ls.some(faux) ? ' juste' : '') + (opt.actif === n.id ? ' actif' : '');
      h += '<div class="' + cls + '" data-id="' + n.id + '" style="left:' + (n.x / L * 100) + '%;top:' + (n.y / H * 100) + '%"' +
        (opt.edition ? ' tabindex="0" role="button" aria-label="' + esc(NOM_TYPE[n.t] + ' : ' + (ls.map(function (l) { return LIB[l].t; }).join(', ') || 'vide')) + '"' : '') + '>';
      ls.forEach(function (l) {
        var x = LIB[l];
        h += '<span class="cx-l' + (x.p ? ' titre' : '') + (faux(l) ? ' faux' : '') + '" data-l="' + l + '">' + (x.ico || '') + '<span>' + esc(x.t) + '</span>' +
          (opt.edition ? '<button type="button" class="cx-oter" data-oter="' + l + '" title="Remettre dans la réserve" aria-label="Remettre ' + esc(x.t) + ' dans la réserve">×</button>' : '') + '</span>';
      });
      if (!ls.length) h += '<span class="cx-attente">libellé ?</span>';
      if (opt.edition) h += '<button type="button" class="cx-suppr" data-suppr="' + n.id + '" title="Enlever ce contenant" aria-label="Enlever ce contenant">×</button>';
      h += '</div>';
    });
    if (opt.edition && opt.traitActif) carte.k.forEach(function (k, i) {
      var a = par[k[0]], b = par[k[1]];
      h += '<button type="button" class="cx-couper" data-couper="' + i + '" title="Effacer ce trait" aria-label="Effacer ce trait" style="left:' + ((a.x + b.x) / 2 / L * 100) + '%;top:' + ((a.y + b.y) / 2 / H * 100) + '%">×</button>';
    });
    return '<div class="cx-plan' + (opt.traitActif ? ' mode-trait' : '') + '">' + h + '</div>';
  }
  function modele() {
    var c = 0, carte = { n: [], k: [] };
    Object.keys(GROUPES).forEach(function (g) {
      var G = GROUPES[g];
      carte.n.push({ id: g, t: G.type, c: G.type === 'idee' ? ++c : 0, x: G.x, y: G.y, l: IDS.filter(function (l) { return LIB[l].g === g; }) });
      if (G.parents.length) carte.k.push([G.parents[0], g]);
    });
    return carte;
  }

  // ------------------------------------------------------------------ vérification
  function analyser(carte) {
    var porteur = {}, noeudDe = {}, groupe = {}, lFaux = [], lOk = [], kFaux = [], relie = {};
    carte.n.forEach(function (n) {
      if (!n.l.length) return;
      n.l.forEach(function (l) { noeudDe[l] = n; });
      var pr = n.l.filter(function (l) { return LIB[l].p; })[0] || n.l[0];
      groupe[n.id] = LIB[pr].g; // le libellé principal dit de quel contenant il s'agit
      if (LIB[pr].p) porteur[LIB[pr].g] = n.id;
    });
    carte.n.forEach(function (n) {
      var g = groupe[n.id];
      n.l.forEach(function (l) {
        var juste = LIB[l].g === g && GROUPES[g].type === n.t && (!porteur[g] || porteur[g] === n.id);
        (juste ? lOk : lFaux).push(l);
      });
    });
    function valable(id) { var g = groupe[id]; return g && (!porteur[g] || porteur[g] === id) ? g : null; }
    carte.k.forEach(function (k, i) {
      var a = valable(k[0]), b = valable(k[1]), enfant = null;
      if (a && b) enfant = GROUPES[a].parents.indexOf(b) >= 0 ? a : GROUPES[b].parents.indexOf(a) >= 0 ? b : null;
      if (enfant) relie[enfant] = true; else kFaux.push(i);
    });
    var manquent = Object.keys(GROUPES).filter(function (g) { return GROUPES[g].parents.length && !relie[g]; });
    var absents = IDS.filter(function (l) { return !noeudDe[l]; });
    return {
      lOk: lOk, lFaux: lFaux, absents: absents, kFaux: kFaux, manquent: manquent, noeudDe: noeudDe, groupe: groupe,
      reliesOk: NB_TRAITS - manquent.length,
      complet: !absents.length && carte.k.length >= NB_TRAITS,
      reussi: lOk.length === IDS.length && !manquent.length && !kFaux.length
    };
  }

  // ------------------------------------------------------------------ atelier
  M.atelierCarte = function (zone, quandTermine) {
    var st = M.etape(9);
    if (!st.carte) st.carte = { n: [], k: [], ordre: M.melanger(IDS), num: 0, verifs: 0, indices: {}, nbIndices: 0, reussie: false, correction: false, derniere: '' };
    var C = st.carte;
    var marques = null; // analyse affichée (rouge / vert), effacée dès que la carte change
    var libChoisi = null, traitActif = false, depart = null;

    zone.innerHTML =
      '<div class="cx-atelier"><div class="cx-reserve" aria-label="Réserve">' +
      '<p class="cx-titre">1. Les contenants</p><div class="cx-tuiles"></div>' +
      '<p class="cx-titre">2. Les traits</p><button type="button" class="cx-outil-trait" aria-pressed="false"><svg viewBox="0 0 44 16" aria-hidden="true"><path d="M5 12 39 4"/><circle cx="5" cy="12" r="3"/><circle cx="39" cy="4" r="3"/></svg><span></span></button>' +
      '<p class="cx-titre">3. Les libellés <span class="cx-nl"></span></p><div class="cx-chips"></div></div>' +
      '<div class="cx-droite"><p class="cx-guide" role="status"></p><div class="cx-cadre"></div>' +
      '<div class="rangee cx-actions"><button class="btn btn-plein" type="button" data-a="verifier">Vérifier ma carte</button><button class="btn" type="button" data-a="indice">Un indice</button>' +
      '<button class="btn" type="button" data-a="correction" hidden>Voir la correction</button><button class="btn" type="button" data-a="vider">Tout recommencer</button></div>' +
      '<div class="retour" role="status"></div></div></div>' +
      '<div class="cx-correction" hidden><h3 class="sous-titre">La correction</h3><p class="consigne">Ta carte peut avoir une autre disposition : ce qui compte, c\'est ce qui va ensemble et ce qui est relié.</p><div class="cx-ecarts"></div><div class="cx-cadre carte-mentale"></div></div>';
    var cadre = $('.cx-droite .cx-cadre', zone), chips = $('.cx-chips', zone), tuiles = $('.cx-tuiles', zone), retour = $('.cx-droite > .retour', zone), outil = $('.cx-outil-trait', zone);

    function borne(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function noeud(id) { return C.n.filter(function (n) { return n.id === id; })[0]; }
    function reste(type) { return PLACES[type].length - C.n.filter(function (n) { return n.t === type; }).length; }
    function place(l) { return C.n.some(function (n) { return n.l.indexOf(l) >= 0; }); }

    function rendre() {
      var foc = document.activeElement && cadre.contains(document.activeElement) ? document.activeElement.dataset.id : null;
      cadre.innerHTML = dessiner(C, { edition: true, traitActif: traitActif, actif: depart, lFaux: marques && marques.lFaux, kFaux: marques && marques.kFaux });
      if (!C.n.length) $('.cx-plan', cadre).insertAdjacentHTML('beforeend', '<p class="cx-vide">Fais glisser un contenant ici</p>');
      var prises = C.n.filter(function (n) { return n.t === 'idee'; }).map(function (n) { return n.c; });
      var h = '<button type="button" class="cx-tuile centre" data-t="centre"' + (reste('centre') ? '' : ' disabled') + '>le sujet</button>';
      for (var c = 1; c <= 4; c++) h += '<button type="button" class="cx-tuile idee c' + c + '" data-t="idee" data-c="' + c + '"' + (prises.indexOf(c) >= 0 ? ' disabled' : '') + '>grande idée</button>';
      h += '<button type="button" class="cx-tuile detail c0" data-t="detail"' + (reste('detail') ? '' : ' disabled') + '>détail <b>(encore ' + reste('detail') + ')</b></button>';
      tuiles.innerHTML = h;
      var libres = C.ordre.filter(function (l) { return LIB[l] && !place(l); });
      chips.innerHTML = libres.map(function (l) { return '<button type="button" class="cx-chip' + (libChoisi === l ? ' choisi' : '') + '" data-l="' + l + '">' + esc(LIB[l].t) + '</button>'; }).join('') || '<p class="cx-fini">Tous les libellés sont placés.</p>';
      $('.cx-nl', zone).textContent = libres.length ? '(encore ' + libres.length + ')' : '';
      outil.classList.toggle('actif', traitActif);
      outil.setAttribute('aria-pressed', traitActif ? 'true' : 'false');
      $('span', outil).textContent = traitActif ? 'Arrêter de tracer' : 'Tracer (' + C.k.length + ' sur ' + NB_TRAITS + ')';
      $('.cx-guide', zone).textContent = traitActif ? (depart ? 'Clique maintenant sur le deuxième contenant.' : 'Clique sur un contenant, puis sur celui à relier. La croix au milieu d\'un trait l\'efface.')
        : libChoisi ? 'Clique sur le contenant où ranger ' + cite(libChoisi) + '.'
          : !C.n.length ? 'Commence par le contenant noir : c\'est le sujet, au centre de la carte.'
            : 'Fais glisser les éléments. Un contenant peut recevoir un ou deux libellés.';
      $('[data-a="correction"]', zone).hidden = !(C.verifs >= VERIFS_AVANT_CORRECTION || C.reussie) || C.correction;
      if (foc) { var f = $('.cx-n[data-id="' + foc + '"]', cadre); if (f) f.focus({ preventScroll: true }); }
    }
    function change() { marques = null; retour.className = 'retour'; retour.innerHTML = ''; M.sauver(); rendre(); }
    function dire(classe, html) { retour.className = 'retour ' + classe + ' apparait'; retour.innerHTML = html; retour.scrollIntoView({ block: 'nearest', behavior: M.RAPIDE ? 'instant' : 'smooth' }); }

    // --- actions
    function ajouter(type, c, x, y) {
      if (!reste(type)) return;
      if (x == null) { // clic sans glisser : première place libre
        var lib = PLACES[type].filter(function (p) { return !C.n.some(function (n) { return Math.abs(n.x - p[0]) < 90 && Math.abs(n.y - p[1]) < 50; }); })[0] || [500, 300];
        x = lib[0]; y = lib[1];
      }
      C.n.push({ id: 'n' + (++C.num), t: type, c: c || 0, x: borne(x, 95, L - 95), y: borne(y, 42, H - 42), l: [] });
      M.trace('E9-carte', 'contenant', type);
      change();
    }
    function ranger(l, id) {
      var n = noeud(id);
      if (!n || place(l)) return;
      if (n.l.length >= 2) { M.toast('Ce contenant est plein : deux libellés au maximum.'); return; }
      n.l.push(l);
      libChoisi = null;
      M.trace('E9-carte', 'libelle', l);
      change();
    }
    function relier(a, b) {
      depart = null;
      if (a === b) { rendre(); return; }
      if (C.k.some(function (k) { return (k[0] === a && k[1] === b) || (k[0] === b && k[1] === a); })) M.toast('Ces deux contenants sont déjà reliés.');
      else if (C.k.length >= NB_TRAITS) M.toast('Tu as utilisé les ' + NB_TRAITS + ' traits. Efface un trait pour en tracer un autre.');
      else {
        C.k.push([a, b]);
        if (C.k.length === NB_TRAITS) traitActif = false;
        M.trace('E9-carte', 'trait');
        change();
        return;
      }
      rendre();
    }
    function toucher(id) { // clic (ou Entrée) sur un contenant
      if (traitActif) { if (depart) relier(depart, id); else { depart = id; rendre(); } }
      else if (libChoisi) ranger(libChoisi, id);
    }
    function chipChoisie(l) { libChoisi = libChoisi === l ? null : l; traitActif = false; depart = null; rendre(); }
    function basculerTrait() { traitActif = !traitActif; depart = null; libChoisi = null; rendre(); }

    // --- glisser
    function pos(e) {
      var r = $('.cx-plan', cadre).getBoundingClientRect(), v = cadre.getBoundingClientRect();
      return { x: (e.clientX - r.left) * L / r.width, y: (e.clientY - r.top) * H / r.height, dedans: e.clientX >= v.left && e.clientX <= v.right && e.clientY >= v.top && e.clientY <= v.bottom };
    }
    function sous(e) {
      var x = document.elementFromPoint(e.clientX, e.clientY);
      x = x && x.closest('.cx-n');
      return x && cadre.contains(x) ? x.dataset.id : null;
    }
    // Suit le pointeur : bouge(e) pendant le glissement, puis fin(e, a glissé ?) ; fin(null) si annulé.
    function suivre(e0, bouge, fin) {
      var glisse = false;
      function m(e) {
        if (e.pointerId !== e0.pointerId) return;
        if (!glisse && Math.hypot(e.clientX - e0.clientX, e.clientY - e0.clientY) < 6) return;
        glisse = true; bouge(e);
      }
      function stop(e) {
        if (e.pointerId !== e0.pointerId) return;
        window.removeEventListener('pointermove', m); window.removeEventListener('pointerup', stop); window.removeEventListener('pointercancel', stop);
        fin(e.type === 'pointercancel' ? null : e, glisse);
      }
      window.addEventListener('pointermove', m); window.addEventListener('pointerup', stop); window.addEventListener('pointercancel', stop);
    }
    function fantome(el) {
      var f = null;
      return {
        bouge: function (e) {
          if (!f) { f = el.cloneNode(true); f.classList.add('cx-fantome'); f.style.width = el.offsetWidth + 'px'; document.body.appendChild(f); }
          f.style.left = e.clientX + 'px'; f.style.top = e.clientY + 'px';
          var id = sous(e);
          $$('.cx-n', cadre).forEach(function (n) { n.classList.toggle('cible', !el.dataset.t && n.dataset.id === id); });
        },
        fin: function () { if (f) f.remove(); $$('.cx-n.cible', cadre).forEach(function (n) { n.classList.remove('cible'); }); }
      };
    }
    $('.cx-reserve', zone).addEventListener('pointerdown', function (e) {
      if (e.button) return;
      var el = e.target.closest('.cx-chip, .cx-tuile, .cx-outil-trait');
      if (!el || el.disabled) return;
      var f = fantome(el);
      suivre(e, f.bouge, function (ev, glisse) {
        f.fin();
        if (!ev) return;
        if (el.dataset.l) {
          if (!glisse) { chipChoisie(el.dataset.l); return; }
          var id = sous(ev);
          if (id) ranger(el.dataset.l, id); else if (pos(ev).dedans) M.toast('Dépose le libellé sur un contenant.');
        } else if (el.dataset.t) {
          if (!glisse) { ajouter(el.dataset.t, +el.dataset.c); return; }
          var p = pos(ev);
          if (p.dedans) ajouter(el.dataset.t, +el.dataset.c, p.x, p.y);
        } else if (!glisse) basculerTrait();
        else { traitActif = true; libChoisi = null; depart = sous(ev); rendre(); } // trait lâché sur un contenant : point de départ
      });
    });
    // clavier (les clics de souris sont traités ci-dessus)
    $('.cx-reserve', zone).addEventListener('click', function (e) {
      if (e.detail !== 0) return;
      var el = e.target.closest('.cx-chip, .cx-tuile, .cx-outil-trait');
      if (!el || el.disabled) return;
      if (el.dataset.l) chipChoisie(el.dataset.l); else if (el.dataset.t) ajouter(el.dataset.t, +el.dataset.c); else basculerTrait();
    });

    function bougerTraits(n) {
      C.k.forEach(function (k, i) {
        var t = $('line[data-k="' + i + '"]', cadre);
        if (k[0] === n.id) { t.setAttribute('x1', n.x); t.setAttribute('y1', n.y); }
        if (k[1] === n.id) { t.setAttribute('x2', n.x); t.setAttribute('y2', n.y); }
      });
    }
    cadre.addEventListener('pointerdown', function (e) {
      if (e.button || e.target.closest('button')) return;
      var el = e.target.closest('.cx-n');
      if (!el) return;
      var n = noeud(el.dataset.id), p0 = pos(e), dx = n.x - p0.x, dy = n.y - p0.y, ap = $('.cx-apercu', cadre);
      suivre(e, function (ev) {
        var p = pos(ev);
        if (traitActif) { // aperçu du trait
          ap.setAttribute('visibility', 'visible');
          [['x1', n.x], ['y1', n.y], ['x2', p.x], ['y2', p.y]].forEach(function (a) { ap.setAttribute(a[0], a[1]); });
          return;
        }
        n.x = borne(p.x + dx, 95, L - 95); n.y = borne(p.y + dy, 42, H - 42);
        el.style.left = n.x / L * 100 + '%'; el.style.top = n.y / H * 100 + '%';
        bougerTraits(n);
      }, function (ev, glisse) {
        if (!ev) { rendre(); return; }
        if (!glisse) { toucher(n.id); return; }
        if (traitActif) { var id = sous(ev); if (id && id !== n.id) relier(n.id, id); else rendre(); }
        else { M.sauver(); rendre(); }
      });
    });
    cadre.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.oter) C.n.forEach(function (n) { n.l = n.l.filter(function (l) { return l !== b.dataset.oter; }); });
      else if (b.dataset.suppr) {
        var id = b.dataset.suppr;
        C.n = C.n.filter(function (n) { return n.id !== id; });
        C.k = C.k.filter(function (k) { return k[0] !== id && k[1] !== id; });
        if (depart === id) depart = null;
      } else if (b.dataset.couper) C.k.splice(+b.dataset.couper, 1);
      else return;
      change();
    });
    cadre.addEventListener('keydown', function (e) {
      if (!e.target.classList.contains('cx-n')) return;
      var n = noeud(e.target.dataset.id);
      var d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
      if (d) { e.preventDefault(); n.x = borne(n.x + d[0], 95, L - 95); n.y = borne(n.y + d[1], 42, H - 42); M.sauver(); rendre(); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toucher(n.id); }
      else if (e.key === 'Delete') $('.cx-suppr', e.target).click();
    });

    // --- vérifier
    function verifier() {
      var a = analyser(C);
      var forme = JSON.stringify([C.n.map(function (n) { return [n.id, n.l]; }), C.k]);
      if (a.complet && forme !== C.derniere) { C.verifs++; C.derniere = forme; } // seule une carte complète et modifiée compte
      M.trace('E9-carte', 'verification', a.reussi ? 'juste' : 'faux', { libelles: a.lOk.length, traits: a.reliesOk, essai: C.verifs, indices: C.nbIndices });
      libChoisi = null; traitActif = false; depart = null;
      if (a.reussi) {
        C.reussie = true; marques = null;
        M.sauver(); rendre();
        dire('ok', 'Bravo, ta carte mentale est juste&nbsp;! Elle est gardée dans ta trace écrite. Tu peux encore déplacer les contenants pour la rendre plus claire.');
        quandTermine();
        return;
      }
      marques = a.complet && C.verifs >= 2 ? a : null;
      M.sauver(); rendre();
      var s = function (n) { return n > 1 ? 's' : ''; };
      var bilan = '<ul class="cx-bilan"><li><b>' + a.lOk.length + ' sur ' + IDS.length + '</b> libellés bien placés</li><li><b>' + a.reliesOk + ' sur ' + NB_TRAITS + '</b> liaisons trouvées' +
        (a.kFaux.length ? ', ' + a.kFaux.length + ' trait' + s(a.kFaux.length) + ' à revoir' : '') + '</li></ul>';
      var suite;
      if (!a.complet) suite = 'Ta carte n\'est pas finie&nbsp;: ' + (a.absents.length ? 'il reste ' + a.absents.length + ' libellé' + s(a.absents.length) + ' à placer.' : 'il manque des traits.') + ' Bloqué&nbsp;? Demande un indice.';
      else if (C.verifs < 2) suite = 'Relis ta carte branche par branche, ouvre «&nbsp;Mes découvertes&nbsp;» si besoin, puis vérifie encore. À la prochaine vérification, les erreurs seront montrées.';
      else suite = 'Les erreurs sont en rouge, en pointillés. ' + (C.verifs >= VERIFS_AVANT_CORRECTION ? 'Essaie encore, ou regarde la correction.' : 'Corrige-les, puis vérifie&nbsp;: ensuite tu pourras voir la correction.');
      dire('ko', bilan + suite);
    }

    // --- indices : d'abord une question, puis la réponse si on redemande le même
    function indice() {
      var a = analyser(C), cle, t1, t2, montre = [];
      var fort = function (t) { return '<strong>' + esc(t) + '</strong>'; };
      if (!C.n.some(function (n) { return n.t === 'centre'; })) { cle = 'centre'; t1 = t2 = 'Pose d\'abord le contenant noir au milieu&nbsp;: c\'est la place du sujet.'; }
      else if (a.lFaux.length || a.absents.length) {
        var mal = a.lFaux.length > 0, l = mal ? a.lFaux[0] : a.absents[0], g = LIB[l].g, type = GROUPES[g].type, pr = PRINCIPAL[g];
        cle = 'l-' + l;
        t1 = fort(cite(l)) + (mal ? ' n\'est pas au bon endroit. ' : '&nbsp;: ') + esc(LIB[l].i);
        if (pr !== l) { t2 = fort(cite(l)) + ' va dans le même contenant que ' + fort(cite(pr)) + '.'; if (a.noeudDe[pr]) montre = [a.noeudDe[pr].id]; }
        else if (type === 'detail') t2 = fort(cite(l)) + ' est un détail de ' + fort(cite(pere(g))) + '&nbsp;: range-le dans un petit contenant, sans y mettre un autre détail.';
        else t2 = fort(cite(l)) + ' se range dans un ' + NOM_TYPE[type] + '.';
        if (mal && !montre.length) montre = [a.noeudDe[l].id];
      } else if (a.kFaux.length) {
        var k = C.k[a.kFaux[0]], noms = k.map(function (id) { return a.groupe[id] ? fort(cite(PRINCIPAL[a.groupe[id]])) : 'un contenant vide'; });
        cle = 'k-' + k.join(); montre = k;
        t1 = 'Un trait relie ' + noms[0] + ' et ' + noms[1] + '. Ces deux-là vont-ils vraiment ensemble&nbsp;?';
        t2 = 'Efface le trait entre ' + noms[0] + ' et ' + noms[1] + '&nbsp;: clique sur «&nbsp;Tracer&nbsp;», puis sur la croix au milieu du trait.';
      } else if (a.manquent.length) {
        var moi = PRINCIPAL[a.manquent[0]];
        cle = 'm-' + a.manquent[0]; montre = [a.noeudDe[moi].id];
        t1 = 'Il manque un trait. À quoi faut-il relier ' + fort(cite(moi)) + '&nbsp;?';
        t2 = 'Relie ' + fort(cite(moi)) + ' à ' + fort(cite(pere(a.manquent[0]))) + '.';
      } else { dire('ok', 'Tout semble en place. Vérifie ta carte&nbsp;!'); return; }
      var deja = C.indices[cle] || 0;
      C.indices[cle] = deja + 1; C.nbIndices++;
      M.trace('E9-carte', 'indice', deja ? 'reponse' : 'question', { sur: cle });
      M.sauver();
      dire('aide', '<strong>Indice.</strong> ' + (deja ? t2 : t1 + (t2 !== t1 ? ' <span class="cx-encore">Pas trouvé&nbsp;? Redemande un indice.</span>' : '')));
      montre.forEach(function (id) {
        var n = $('.cx-n[data-id="' + id + '"]', cadre);
        if (n) { n.classList.remove('clin'); void n.offsetWidth; n.classList.add('clin'); }
      });
    }

    // --- correction
    function correction(defiler) {
      var a = analyser(C), z = $('.cx-correction', zone), e = [];
      if (!C.correction) {
        C.correction = true;
        M.trace('E9-carte', 'correction', C.reussie ? 'apres_reussite' : 'apres_erreurs', { libelles: a.lOk.length, traits: a.reliesOk });
        M.sauver();
      }
      if (!C.reussie) {
        a.lFaux.concat(a.absents).forEach(function (l) {
          var g = LIB[l].g, pr = PRINCIPAL[g];
          e.push(pr !== l ? cite(l) + ' va avec ' + cite(pr) + '.' : GROUPES[g].type === 'detail' ? cite(l) + ' est un détail de ' + cite(pere(g)) + '.' : cite(l) + ' se range dans un ' + NOM_TYPE[GROUPES[g].type] + '.');
        });
        a.manquent.forEach(function (g) { if (a.lOk.indexOf(PRINCIPAL[g]) >= 0) e.push(cite(PRINCIPAL[g]) + ' se relie à ' + cite(pere(g)) + '.'); });
      }
      $('.cx-ecarts', z).innerHTML = e.length ? '<p><strong>À revoir dans ta carte&nbsp;:</strong></p><ul>' + e.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '';
      $('.cx-cadre', z).innerHTML = dessiner(modele());
      z.hidden = false;
      if (!C.reussie && a.complet) marques = a;
      rendre();
      quandTermine();
      if (defiler) M.defiler(z);
    }

    zone.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]');
      if (!b) return;
      if (b.dataset.a === 'verifier') verifier();
      else if (b.dataset.a === 'indice') indice();
      else if (b.dataset.a === 'correction') correction(true);
      else if (confirm('Enlever tous les contenants, libellés et traits de ta carte ?')) {
        C.n = []; C.k = []; traitActif = false; depart = null; libChoisi = null;
        M.trace('E9-carte', 'recommence');
        change();
      }
    });

    rendre();
    if (C.correction) correction(false);
    else if (C.reussie) quandTermine();
  };

  // ------------------------------------------------------------------ trace écrite
  M.carteEleve = function () { // null tant que l'élève n'a rien posé
    var C = M.etape(9).carte;
    if (!C || !C.n.length) return null;
    return { html: dessiner(C), juste: analyser(C).reussi, corrigee: !!(C.reussie || C.correction) };
  };
  M.carteCorrigee = function () { return dessiner(modele()); };
})();
