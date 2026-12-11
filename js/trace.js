// Trace écrite imprimable en PDF : reprend le travail de l'élève (définition, tableaux, pointage,
// mesures, graphique, défi) et les « À retenir ». Deux versions : standard (11 pt) et adaptée
// pour les élèves à besoins particuliers (police 16, une colonne, pas d'italique, carte en liste).
// Le PDF passe par la fenêtre d'impression du navigateur (destination « Enregistrer au format PDF ») :
// la mise en page reste propre (vraie typographie HTML) et aucune bibliothèque n'est nécessaire.
(function () {
  'use strict';
  var M = window.MVT, $ = M.$, esc = M.esc;
  var PX_PAR_CM = 600 / 15.9;
  var REF_BASSINS = [[24, 195], [73, 196], [124, 197], [177, 197], [233, 195], [300, 193], [372, 195], [460, 194], [557, 194]];

  var SITUATIONS = [
    ['La flèche d\'un tir à l\'arc', 'rectiligne'], ['Le saut d\'un skieur', 'curviligne'],
    ['Le ballon lors d\'une chandelle au rugby', 'curviligne'], ['La tête du marteau, avant le lâcher', 'circulaire'],
    ['Une nageuse, par rapport au bord du bassin', 'rectiligne'], ['Un footballeur pendant un match', 'curviligne'],
    ['Des cyclistes sur une route droite', 'rectiligne'], ['Le ballon lors d\'un tir au panier', 'curviligne'],
    ['Un coureur du 100 m', 'rectiligne'], ['Une nacelle de grande roue, par rapport au sol', 'circulaire']
  ];
  var DEFI = [
    ['Le départ d\'un 100 m', 'rectiligne', 'accéléré'], ['La tête du marteau qui tourne régulièrement', 'circulaire', 'uniforme'],
    ['Une skieuse qui freine dans un virage', 'curviligne', 'ralenti'], ['Un nageur à allure régulière', 'rectiligne', 'uniforme']
  ];

  function fini(n) { var s = M.etat().e['e' + n]; return !!(s && s.fini); }
  function retenir(ids) {
    var D = M.DECOUVERTES;
    return ids.filter(function (id) { return M.etat().decouvertes.indexOf(id) >= 0; }).map(function (id) {
      return '<div class="tr-retenir"><p class="tr-retenir-titre">À retenir · ' + D[id].titre + '</p><p>' + D[id].texte + '</p><p class="tr-ex">' + D[id].ex + '</p></div>';
    }).join('');
  }
  function section(num, titre, corps) {
    return '<section class="tr-section"><h2><span class="tr-num">' + num + '</span>' + titre + '</h2>' + corps + '</section>';
  }
  function schemaTraj() {
    return '<svg class="tr-schema" viewBox="0 0 300 84" aria-hidden="true">' +
      '<path d="M15 36 H85" class="s-trait"/><text x="50" y="64" text-anchor="middle">mouvement</text><text x="50" y="80" text-anchor="middle">rectiligne</text>' +
      '<circle cx="150" cy="30" r="20" class="s-trait"/><text x="150" y="64" text-anchor="middle">mouvement</text><text x="150" y="80" text-anchor="middle">circulaire</text>' +
      '<path d="M215 46 C235 5, 255 56, 285 16" class="s-trait"/><text x="250" y="64" text-anchor="middle">mouvement</text><text x="250" y="80" text-anchor="middle">curviligne</text></svg>';
  }
  function schemaVit() {
    var l = function (y, xs) { return xs.map(function (x) { return '<circle cx="' + x + '" cy="' + y + '" r="4.5" class="s-point"/>'; }).join(''); };
    return '<svg class="tr-schema" viewBox="0 0 300 96" aria-hidden="true">' +
      l(14, [20, 52, 84, 116, 148]) + '<text x="172" y="19">uniforme</text>' +
      l(48, [20, 30, 48, 76, 116]) + '<text x="172" y="53">accéléré</text>' +
      l(82, [20, 60, 92, 112, 120]) + '<text x="172" y="87">ralenti</text></svg>';
  }
  function photoPointee(points) {
    var pts = (points || []).map(function (p, i) {
      return '<circle cx="' + p.x + '" cy="' + p.y + '" r="5" class="tr-pt"/><text x="' + p.x + '" y="' + (p.y - 12) + '" class="tr-pt-num">' + (i + 1) + '</text>';
    }).join('');
    return '<div class="tr-photo"><img src="img/marey-coureur-1880.png" alt="Chronophotographie de Marey"><svg viewBox="0 0 600 344" aria-hidden="true">' + pts + '</svg></div>' +
      '<p class="tr-legende">Étienne-Jules Marey, chronophotographie d\'un coureur, années 1880 (image universcience). Une image toutes les 0,5 s' + (points && points.length ? ' ; mes points sur le bassin.' : '.') + '</p>';
  }
  function graphe(vals, adapte) {
    var max = 3, x0 = 64, y0 = 220, hMax = 185, lb = 54, ecart = 70;
    var fs = adapte ? 19 : 13;
    var h = '<svg class="tr-graphe" viewBox="0 0 640 ' + (adapte ? 262 : 250) + '" role="img" aria-label="Graphique des distances">';
    for (var k = 0; k <= 3; k++) {
      var y = y0 - k / max * hMax;
      h += '<line x1="' + (x0 - 6) + '" y1="' + y + '" x2="625" y2="' + y + '" stroke="#cfc6b6" stroke-width="1"/><text x="' + (x0 - 12) + '" y="' + (y + 5) + '" font-size="' + fs + '" text-anchor="end" fill="#4a4f5e">' + k + ' cm</text>';
    }
    vals.forEach(function (v, i) {
      var hb = Math.max(0, v) / max * hMax, x = x0 + 10 + i * ecart;
      h += '<rect x="' + x + '" y="' + (y0 - hb) + '" width="' + lb + '" height="' + hb + '" rx="4" fill="' + (i < 3 ? '#4f7fa8' : '#d9553a') + '"/>' +
        '<text x="' + (x + lb / 2) + '" y="' + (y0 - hb - 6) + '" font-size="' + fs + '" font-weight="600" text-anchor="middle" fill="#1f2433">' + M.nombreFr(v, 1) + '</text>' +
        '<text x="' + (x + lb / 2) + '" y="' + (y0 + (adapte ? 26 : 18)) + '" font-size="' + fs + '" text-anchor="middle" fill="#4a4f5e">' + (i + 1) + '→' + (i + 2) + '</text>';
    });
    return h + '</svg>';
  }
  // Carte mentale en liste (version police 16 : le texte d'un schéma serait trop petit)
  function carteEnListe() {
    return '<ul class="tr-carte-liste"><li><strong>Le mouvement</strong> : changement de position au cours du temps<ul>' +
      '<li><strong>Relatif</strong> : il dépend de l\'observateur (référentiel). Immobile pour l\'un, en mouvement pour l\'autre.</li>' +
      '<li><strong>Trajectoire</strong> : ligne des positions successives<ul><li>une droite : mouvement rectiligne</li><li>un cercle : mouvement circulaire</li><li>une autre courbe : mouvement curviligne</li></ul></li>' +
      '<li><strong>Vitesse</strong> : v = d / t (en m/s ou km/h)<ul><li>constante : mouvement uniforme</li><li>qui augmente : mouvement accéléré</li><li>qui diminue : mouvement ralenti</li></ul></li>' +
      '<li><strong>Chronophotographie</strong> (Marey, années 1880)<ul><li>photos prises à intervalles de temps égaux</li><li>on suit le centre du corps ; écart grand = vitesse grande</li></ul></li>' +
      '</ul></li></ul>';
  }

  function construire(adapte) {
    var etat = M.etat();
    var e = function (n) { return M.etape(n); };
    var date = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    var h = '<header class="tr-tete"><div><p class="tr-sur">5e · Activité 7 · Les caractéristiques d\'un mouvement</p><h1>En mouvement ! Ma trace écrite</h1></div>' +
      '<p class="tr-eleve"><strong>' + esc(etat.eleve.prenom || '') + '</strong> · ' + esc(etat.eleve.classe || '') + '<br>' + date + '</p></header>';
    h += '<div class="tr-problematique"><strong>Question du coach :</strong> comment la trajectoire et la vitesse modifient-elles la nature du mouvement d\'un sportif ?</div>';
    var n = 0;
    if (!fini(9)) h += '<p class="tr-avert">Activité pas encore terminée : cette trace contient seulement les étapes faites.</p>';

    if (fini(1)) {
      var def = (e(1).definition || '').trim();
      h += section(++n, 'Qu\'est-ce qu\'un mouvement ?',
        '<p>Sur deux photos d\'un stade prises à 2 s d\'écart, la coureuse, le cycliste, le ballon et l\'oiseau ont changé de place ; l\'arbre, le panneau, le banc et le plot non.</p>' +
        (def ? '<p class="tr-moi"><strong>Ma définition au début :</strong> « ' + esc(def) + ' »</p>' : '') + retenir(['d1']));
    }
    if (fini(2)) {
      var lignes = [['Les arbres et les collines', 'en mouvement', 'immobiles'], ['Le train', 'immobile', 'en mouvement'], ['Le garçon', 'immobile', 'en mouvement'], ['La balle', 'en mouvement', 'en mouvement']];
      h += section(++n, 'Le mouvement dépend de l\'observateur',
        '<p>Dans un train qui roule, un garçon lâche une balle.</p><table class="tr-table"><thead><tr><th></th><th>Pour la passagère assise dans le train</th><th>Pour la personne assise dans l\'herbe</th></tr></thead><tbody>' +
        lignes.map(function (l) { return '<tr><th scope="row">' + l[0] + '</th><td>' + l[1] + '</td><td>' + l[2] + '</td></tr>'; }).join('') + '</tbody></table>' + retenir(['d2']));
    }
    if (fini(3) || fini(4)) {
      var corps = '<p>Deux skieuses parties du même drapeau arrivent au même chalet, mais leurs traces sont différentes : elles n\'ont pas suivi la même trajectoire.</p>' + schemaTraj() + retenir(['d3']);
      if (fini(4)) {
        corps += '<table class="tr-table tr-table-2"><thead><tr><th>Situation</th><th>Mouvement</th></tr></thead><tbody>' +
          SITUATIONS.map(function (s) { return '<tr><td>' + s[0] + '</td><td><strong>' + s[1] + '</strong></td></tr>'; }).join('') + '</tbody></table>' + retenir(['d4']);
      }
      h += section(++n, 'La trajectoire donne son nom au mouvement', corps);
    }
    if (fini(5)) {
      h += section(++n, 'La vitesse',
        '<p>Ama court à 10 m/s et Bilal à 9,8 m/s : même forme de trajectoire (une droite), donc deux mouvements rectilignes, mais pas la même vitesse : ce n\'est pas le même mouvement.</p>' +
        '<p class="tr-calcul">Quand Ama arrive (10 s), Bilal a parcouru <strong>d = v × t = 9,8 × 10 = 98 m</strong> : il a 2 m de retard.</p>' + retenir(['d5']));
    }
    if (fini(6)) {
      var photos = (e(6).photos || []).length;
      h += section(++n, 'La chronophotographie de Marey',
        '<p>Sur la photographie de Marey, on voit 9 fois le même homme : il marche, puis se met à courir.</p>' +
        '<p><strong>Son appareil (1882), le chronophotographe à plaque fixe :</strong></p><ul class="tr-liste">' +
        '<li>une seule plaque de verre sensible à la lumière, qui ne bouge pas ;</li>' +
        '<li>devant l\'objectif, un disque percé d\'une fente tourne à vitesse constante : à chaque tour, une image s\'ajoute, toujours après la même durée ;</li>' +
        '<li>l\'homme est habillé en blanc devant un hangar noir : le noir n\'impressionne pas la plaque, seules les images de l\'homme s\'y ajoutent.</li></ul>' +
        (photos ? '<p>J\'ai pris ' + photos + ' chronophotographie' + (photos > 1 ? 's' : '') + ' avec le simulateur.</p>' : '') +
        '<p class="tr-frise"><strong>1878</strong> Muybridge et sa rangée d\'appareils · <strong>1882</strong> plaque fixe de Marey · <strong>1888</strong> film qui défile · <strong>1895</strong> cinéma des frères Lumière</p>' +
        retenir(['d6']));
    }
    if (fini(7)) {
      var st7 = e(7);
      var vals = [];
      for (var i = 0; i < 8; i++) {
        var v = M.lireNombre(st7.mesures && st7.mesures[i]);
        if (isNaN(v) && st7.points && st7.points.length === 9) v = (st7.points[i + 1].x - st7.points[i].x) / PX_PAR_CM;
        vals.push(isNaN(v) ? 0 : v);
      }
      h += section(++n, 'Mon pointage et mes mesures',
        photoPointee(st7.points && st7.points.length ? st7.points : REF_BASSINS.map(function (r) { return { x: r[0], y: r[1] }; })) +
        '<table class="tr-table tr-mesures"><thead><tr><th>Positions</th>' + vals.map(function (x, k) { return '<th>' + (k + 1) + '→' + (k + 2) + '</th>'; }).join('') + '</tr></thead>' +
        '<tbody><tr><th scope="row">Distance (cm)</th>' + vals.map(function (x) { return '<td>' + M.nombreFr(x, 1) + '</td>'; }).join('') + '</tr></tbody></table>' +
        '<div class="tr-garde">' + graphe(vals, adapte) + '</div>' +
        '<ul class="tr-liste"><li>Entre deux images, il s\'écoule toujours 0,5 s : plus l\'écart est grand, plus la vitesse est grande.</li>' +
        '<li>Positions 1 à 4 : écarts presque égaux, vitesse constante : mouvement <strong>uniforme</strong>.</li>' +
        '<li>Positions 4 à 9 : écarts de plus en plus grands, la vitesse augmente : mouvement <strong>accéléré</strong>.</li></ul>' + retenir(['d7']));
    }
    if (fini(8)) {
      var defi = e(8).defi || {};
      var ids = ['c100', 'cmarteau', 'cski', 'cnage'];
      h += section(++n, 'Uniforme, accéléré, ralenti',
        schemaVit() +
        '<p>Mes chronophotographies du studio : la sprinteuse au départ a un mouvement <strong>accéléré</strong>, le cycliste en contre-la-montre un mouvement <strong>uniforme</strong>, le coureur après la ligne d\'arrivée un mouvement <strong>ralenti</strong>.</p>' +
        retenir(['d8']) +
        '<table class="tr-table tr-table-2"><thead><tr><th>Situation</th><th>Nom complet du mouvement</th></tr></thead><tbody>' +
        DEFI.map(function (d, k) {
          var r = defi[ids[k]] || {};
          return '<tr><td>' + d[0] + '</td><td><strong>mouvement ' + (r.traj || d[1]) + ' ' + (r.vit || d[2]) + '</strong></td></tr>';
        }).join('') + '</tbody></table>' + retenir(['d9']));
    }
    // La carte de l'élève ; la correction seulement s'il l'a réussie ou demandée (pas de réponse avant).
    var carte = M.carteEleve();
    if (carte) {
      var boite = function (c) { return '<div class="tr-carte">' + c + '</div>'; };
      h += section(++n, 'Ma carte mentale',
        (adapte && carte.corrigee ? carteEnListe() : boite(carte.html)) +
        (carte.juste || !carte.corrigee || adapte ? '' : '<div class="tr-garde"><p><strong>La correction :</strong></p>' + boite(M.carteCorrigee()) + '</div>'));
    }
    h += '<footer class="tr-pied">En mouvement ! · activité 7 · trace écrite de ' + esc(etat.eleve.prenom || '') + ' (' + esc(etat.eleve.classe || '') + ')' + (adapte ? ' · version police 16' : '') + '</footer>';
    var z = $('#trace-ecrite');
    z.innerHTML = h;
    z.classList.toggle('adapte', !!adapte);
    return z;
  }

  var titreAvant = null;
  function preparer(adapte) {
    construire(adapte);
    document.body.classList.add('mode-trace');
    var et = M.etat();
    if (titreAvant === null) titreAvant = document.title;
    // Chrome propose le titre de la page comme nom du fichier PDF
    document.title = 'Trace-ecrite_En-mouvement_' + (et.eleve.prenom || 'eleve').replace(/[^\wÀ-ÿ-]+/g, '-') + '_' + (et.eleve.classe || '') + (adapte ? '_police-16' : '');
  }
  function nettoyer() {
    document.body.classList.remove('mode-trace');
    if (titreAvant !== null) { document.title = titreAvant; titreAvant = null; }
  }
  M.construireTrace = construire;
  M.traceEcrite = function (adapte) {
    preparer(adapte);
    M.trace('APP', 'trace_pdf', adapte ? 'police16' : 'standard');
    M.sauver();
    M.toast('Dans la fenêtre qui s\'ouvre, choisis la destination « Enregistrer au format PDF », puis Enregistrer.');
    var img = $('#trace-ecrite img');
    var lancer = function () { setTimeout(function () { window.print(); }, 60); };
    if (img && !img.complete) { img.addEventListener('load', lancer, { once: true }); img.addEventListener('error', lancer, { once: true }); }
    else lancer();
  };
  // Ctrl + P donne aussi la trace écrite (version standard)
  window.addEventListener('beforeprint', function () { if (!document.body.classList.contains('mode-trace')) preparer(false); });
  window.addEventListener('afterprint', nettoyer);
})();
