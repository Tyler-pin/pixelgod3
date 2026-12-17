/* ============================================================
   PixelGod — Barre d'outils divine (dock du bas, refonte)
   Interface en cartes illustrées : chaque outil, terrain ou
   espèce est représenté par un dessin pixel généré en code
   (game/moteur/icones.js) à côté de son nom.
   Onglets : Monde, Royaumes, Créatures, Désastres, Destruction,
   Temps. Chaque outil est appliqué par PG.appliquerOutil(x, y).
   ============================================================ */
window.PG = window.PG || {};

PG.taillePinceau = 4;
PG.quantite = 10;
PG.outilActif = null;          /* {id, ...} */
PG.modeInspecteur = false;
PG.selection = null;           /* {type, ref} pour l'inspecteur */
PG._fusionMemo = null;         /* premier royaume cliqué pour la fusion */
PG._ongletActif = 'monde';

/* ---------- Définition des outils ----------
   icône : id dans PG.ICONES · desc : info-bulle · type : sélecteur */
PG.OUTILS = {
  monde: [
    { id: 'terrain', nom: 'Pinceau de terrain', icone: 'pinceau', type: 'select_terrains', desc: 'Peignez le terrain choisi (voir les tuiles ci-dessous)' },
    { id: 'elever', nom: 'Élever', icone: 'monter', desc: 'Monte le terrain (eau → terre, terre → montagne)' },
    { id: 'abaisser', nom: 'Abaisser', icone: 'descendre', desc: 'Creuse (terre → eau)' },
    { id: 'arbre', nom: 'Graine d\u2019arbre', icone: 'arbre', type: 'plante', terrain: 'foret', desc: 'Plante une forêt sur les terres fertiles' },
    { id: 'lac', nom: 'Lac', icone: 'goutte', type: 'creuse', desc: 'Creuse un plan d\u2019eau' },
    { id: 'riviere', nom: 'Rivière', icone: 'riviere', desc: 'Trace une rivière qui coule vers le bas' },
    { id: 'volcan', nom: 'Volcan', icone: 'volcan', type: 'volcan', desc: 'Dresse un volcan crachant la lave' }
  ],
  royaumes: [
    { id: 'village', nom: 'Poser un village', icone: 'hutte', type: 'select_especes_civ', desc: 'Fonde un village de l\u2019espèce choisie' },
    { id: 'royaume_edit', nom: 'Éditer un royaume', icone: 'crayon', desc: 'Clic sur un territoire : nom, bannière, couleur…' },
    { id: 'fusion', nom: 'Fusionner', icone: 'fusion', desc: 'Clic sur deux royaumes pour les réunir' },
    { id: 'diviser', nom: 'Diviser', icone: 'ciseaux', desc: 'Clic sur un royaume : une partie fait sécession' }
  ],
  desastres: [
    { id: 'foudre', nom: 'Foudre', icone: 'foudre', desastre: 'foudre', desc: 'Un éclair dévastateur' },
    { id: 'meteorite', nom: 'Météorite', icone: 'meteorite', desastre: 'meteorite', desc: 'Une roche enflammée tombe du ciel' },
    { id: 'tremblement', nom: 'Tremblement', icone: 'fissure', desastre: 'tremblement', desc: 'Le sol se fissure' },
    { id: 'eruption', nom: 'Éruption', icone: 'volcan', desastre: 'eruption', desc: 'Un volcan jaillit de la terre' },
    { id: 'tsunami', nom: 'Tsunami', icone: 'tsunami', desastre: 'tsunami', desc: 'Une vague géante dévaste les côtes' },
    { id: 'tempete_feu', nom: 'Tempête de feu', icone: 'flamme', desastre: 'tempete_feu', desc: 'Les flammes se propagent' },
    { id: 'pluie_acide', nom: 'Pluie acide', icone: 'acide', desastre: 'pluie_acide', desc: 'Une pluie corrosive ronge tout' },
    { id: 'peste', nom: 'Peste', icone: 'crane', desastre: 'peste', desc: 'Une épidémie se déclare' },
    { id: 'canicule', nom: 'Canicule', icone: 'soleil', global: 'canicule', desc: 'Chaleur extrême sur tout le monde' },
    { id: 'ere_glaciaire', nom: 'Ère glaciaire', icone: 'flocon', global: 'ere_glaciaire', desc: 'Le gel s\u2019installe partout' }
  ],
  destruction: [
    { id: 'bombe', nom: 'Bombe', icone: 'bombe', bombe: 'bombe', desc: 'Explosion classique : tout est détruit' },
    { id: 'bombe_plasma', nom: 'Bombe au plasma', icone: 'plasma', bombe: 'bombe_plasma', desc: 'Brûle les créatures sans détruire le sol' },
    { id: 'bombe_annihilation', nom: 'Annihilation', icone: 'trou', bombe: 'bombe_annihilation', desc: 'Efface sol et eau : le néant' },
    { id: 'tnt', nom: 'TNT', icone: 'tnt', bombe: 'tnt', desc: 'Explose au contact du feu' },
    { id: 'tnt_marine', nom: 'TNT marine', icone: 'bombe_marine', bombe: 'tnt_marine', desc: 'Explose au contact de l\u2019eau' }
  ]
};

/* Icône de chaque onglet du dock */
PG.ONGLETS = [
  ['monde', 'Monde', 'monde'],
  ['royaumes', 'Royaumes', 'chateau'],
  ['creatures', 'Créatures', 'patte'],
  ['desastres', 'Désastres', 'tempete'],
  ['destruction', 'Destruction', 'boom'],
  ['temps', 'Temps', 'sablier']
];

/* Construit le dock : rangée d'onglets + zone de contenu */
PG.construireBarreOutils = function (conteneur) {
  conteneur.innerHTML = '';
  const onglets = document.createElement('div');
  onglets.className = 'onglets';
  for (const [id, nom, icone] of PG.ONGLETS) {
    const b = document.createElement('button');
    b.className = 'onglet';
    b.dataset.onglet = id;
    b.title = nom;
    b.appendChild(PG.imgDepuisURL(PG.iconeURL(icone, 20), 20, nom));
    const span = document.createElement('span');
    span.textContent = nom;
    b.appendChild(span);
    b.onclick = () => PG.ouvrirOnglet(id);
    onglets.appendChild(b);
  }
  conteneur.appendChild(onglets);
  const grille = document.createElement('div');
  grille.id = 'outils-grille';
  grille.className = 'outils-grille';
  conteneur.appendChild(grille);
  PG.ouvrirOnglet('monde');
};

/* ---------- Construction du contenu d'un onglet ---------- */
PG.ouvrirOnglet = function (id) {
  PG._ongletActif = id;
  document.querySelectorAll('.onglet').forEach(b =>
    b.classList.toggle('actif', b.dataset.onglet === id));
  const barre = document.getElementById('outils-grille');
  barre.innerHTML = '';
  if (id === 'temps') { PG.construireOngletTemps(barre); PG.afficherOptions(); return; }
  if (id === 'creatures') {
    /* Onglet spécial : une carte d'outils + la grille de TOUTES les espèces */
    const outil = { id: 'creature', nom: 'Créature', icone: 'patte', type: 'select_especes', espece: 'humain' };
    PG.OUTILS.creatures = [outil];
    PG.ajouterCarteOutil(barre, outil, id);
    PG.ajouterGrilleEspeces(barre, outil, id, PG.DATA.especes);
    PG.afficherOptions();
    return;
  }
  for (const o of PG.OUTILS[id]) {
    if (o.type === 'select_terrains') {
      /* Carte + grille des terrains à peindre */
      PG.ajouterCarteOutil(barre, o, id);
      PG.ajouterGrilleTerrains(barre, o, id);
    } else if (o.type === 'select_especes_civ') {
      /* Carte + grille des espèces civilisées */
      PG.ajouterCarteOutil(barre, o, id);
      PG.ajouterGrilleEspeces(barre, o, id);
    } else {
      PG.ajouterCarteOutil(barre, o, id);
    }
  }
  PG.afficherOptions();
};

/* Une carte d'outil : icône + nom + info-bulle */
PG.ajouterCarteOutil = function (barre, o, onglet) {
  const b = document.createElement('button');
  b.className = 'outil';
  b.dataset.outilId = o.id;
  b.title = o.desc || o.nom;
  b.appendChild(PG.imgDepuisURL(PG.iconeURL(o.icone || 'pinceau', 26), 26, o.nom));
  const span = document.createElement('span');
  span.textContent = o.nom;
  b.appendChild(span);
  b.onclick = () => PG.choisirOutil(o, onglet, b);
  barre.appendChild(b);
  return b;
};

/* Grille des terrains : chaque tuile colorée peint ce terrain */
PG.ajouterGrilleTerrains = function (barre, outil) {
  const g = document.createElement('div');
  g.className = 'sous-grille grille-terrains';
  for (const t of PG.TERRAINS) {
    const b = document.createElement('button');
    b.className = 'carte-terrain';
    b.title = t.nom;
    b.dataset.terrain = t.id;
    b.appendChild(PG.imgDepuisURL(PG.iconeTerrainURL(t, 26), 26, t.nom));
    const span = document.createElement('span');
    span.textContent = t.nom;
    b.appendChild(span);
    b.onclick = () => {
      outil.terrain = t.id;
      PG.choisirOutil({ ...outil, nom: 'Pinceau : ' + t.nom, icone: 'pinceau', terrain: t.id }, 'monde', null);
      g.querySelectorAll('.carte-terrain').forEach(x => x.classList.toggle('actif', x === b));
    };
    g.appendChild(b);
  }
  barre.appendChild(g);
};

/* Grille des espèces : chaque carte montre le sprite de la créature */
PG.ajouterGrilleEspeces = function (barre, outil, onglet, liste) {
  const especes = liste || PG.DATA.especes.filter(e =>
    outil.type === 'select_especes_civ' ? e.type === 'civilise' : true);
  const g = document.createElement('div');
  g.className = 'sous-grille grille-especes';
  for (const e of especes) {
    const b = document.createElement('button');
    b.className = 'carte-espece';
    b.title = `${e.nom} — PV ${e.pv} · ATQ ${e.atk} · ${e.regime}`;
    b.dataset.espece = e.id;
    b.appendChild(PG.imgDepuisURL(PG.iconeEspeceURL(e.id, 30), 30, e.nom));
    const span = document.createElement('span');
    span.textContent = e.nom;
    b.appendChild(span);
    b.onclick = () => {
      outil.espece = e.id;
      const o = { ...outil, nom: outil.id === 'village' ? 'Village : ' + e.nom : 'Créature : ' + e.nom, espece: e.id };
      PG.choisirOutil(o, onglet, null);
      g.querySelectorAll('.carte-espece').forEach(x => x.classList.toggle('actif', x === b));
    };
    g.appendChild(b);
  }
  barre.appendChild(g);
};

/* ---------- Options sous la grille : pinceau + quantité ---------- */
PG.afficherOptions = function () {
  const o = document.getElementById('options-outil');
  o.innerHTML = '';
  if (!PG.outilActif) {
    o.innerHTML = '<span class="indice">Mode inspecteur : cliquez une tuile, une créature, un village ou un royaume.</span>';
    return;
  }
  const etiq = document.createElement('span');
  etiq.className = 'outil-nom';
  etiq.textContent = PG.outilActif.nom;
  o.appendChild(etiq);
  /* Pinceau (inutile pour les désastres globaux) */
  if (!PG.outilActif.global) {
    const lab = document.createElement('span');
    lab.className = 'indice';
    lab.textContent = 'Pinceau';
    const inp = document.createElement('input');
    inp.type = 'range'; inp.min = 1; inp.max = 100; inp.value = PG.taillePinceau;
    const val = document.createElement('span');
    val.className = 'val-pinceau';
    val.textContent = PG.taillePinceau;
    inp.oninput = () => { PG.taillePinceau = +inp.value; val.textContent = inp.value; };
    o.appendChild(lab); o.appendChild(inp); o.appendChild(val);
  }
  /* Quantité pour l'apparition de créatures */
  if (PG.outilActif.id === 'creature') {
    const lab = document.createElement('span');
    lab.className = 'indice';
    lab.textContent = 'Quantité';
    const g = document.createElement('span');
    g.className = 'groupe-quantite';
    for (const q of [1, 10, 100]) {
      const b = document.createElement('button');
      b.textContent = '×' + q;
      b.className = 'btn-quantite' + (PG.quantite === q ? ' actif' : '');
      b.onclick = () => {
        PG.quantite = q;
        g.querySelectorAll('.btn-quantite').forEach(x => x.classList.toggle('actif', x === b));
      };
      g.appendChild(b);
    }
    o.appendChild(lab); o.appendChild(g);
  }
};

PG.choisirOutil = function (outil, onglet, bouton) {
  document.querySelectorAll('.outil').forEach(b => b.classList.remove('actif'));
  if (bouton) bouton.classList.add('actif');
  /* désélectionne les cartes espèces/terrains des autres grilles */
  document.querySelectorAll('.carte-espece, .carte-terrain').forEach(b => {
    const garde = outil.espece && b.dataset.espece === outil.espece;
    const gardeT = outil.terrain && b.dataset.terrain === outil.terrain && outil.id === 'terrain';
    b.classList.toggle('actif', !!(garde || gardeT));
  });
  PG.outilActif = { ...outil, onglet };
  PG.modeInspecteur = false;
  PG.majBoutons();
  PG.afficherOptions();
};

/* ---------- Application des outils ---------- */
PG.appliquerOutil = function (x, y, alt) {
  const o = PG.outilActif;
  const m = PG.monde;
  if (!o || !m || !m.carte) return;
  const r = Math.max(0, (PG.taillePinceau / 2) | 0);
  const carte = m.carte;

  switch (o.id) {
    case 'terrain': {
      const t = PG.TERRAIN_PAR_ID[o.terrain || 'plaine'];
      if (r === 0) carte.peindre(x, y, t);
      else carte.peindreDisque(x, y, r, t);
      break;
    }
    case 'elever': case 'abaisser': {
      const pas = o.id === 'elever' ? 0.08 : -0.08;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r || !carte.dans(x + dx, y + dy)) continue;
        const i = carte.idx(x + dx, y + dy);
        const a = PG.clamp(carte.altitude[i] / 255 + pas, 0, 1);
        carte.altitude[i] = Math.round(a * 255);
        const def = PG.TERRAINS[carte.terrain[i]];
        if (def.eau && a > 0.42) carte.peindre(x + dx, y + dy, PG.T.sable);
        else if (!def.eau && a < 0.4) carte.peindre(x + dx, y + dy, PG.T.eau);
        else if (!def.eau && a > 0.88) carte.peindre(x + dx, y + dy, PG.T.montagne);
        carte.marquerSale(x + dx, y + dy);
      }
      break;
    }
    case 'arbre': {
      const t = PG.TERRAIN_PAR_ID[o.terrain || 'foret'];
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++)
        if (dx * dx + dy * dy <= r * r && carte.dans(x + dx, y + dy)) {
          const i = carte.idx(x + dx, y + dy);
          const cur = PG.TERRAINS[carte.terrain[i]];
          if (cur.fertile > 0.3) carte.peindre(x + dx, y + dy, t);
        }
      break;
    }
    case 'lac': {
      carte.peindreDisque(x, y, Math.max(1, r), PG.T.eau);
      break;
    }
    case 'riviere': {
      PG.tracerRiviereDepuis(m, x, y);
      break;
    }
    case 'volcan': {
      PG.DESASTRES.eruption.fonction(m, x, y, Math.max(2, r / 2));
      break;
    }
    case 'village': {
      if (PG.especeParId(o.espece || 'humain').type === 'civilise') {
        PG.poserVillageDivin(m, o.espece || 'humain', x, y, o._divin || {});
        PG.notifier(o._divin ? 'Un peuple est né.' : 'Un village est fondé.');
      }
      break;
    }
    case 'royaume_edit': {
      const id = carte.claim(x, y);
      if (id >= 0) PG.inspecterRoyaume(m.royaume(id));
      break;
    }
    case 'fusion': {
      const id = carte.claim(x, y);
      if (id < 0) break;
      if (PG._fusionMemo === null) { PG._fusionMemo = id; PG.notifier('Fusion : choisissez le second royaume.'); }
      else if (PG._fusionMemo !== id) {
        const a = m.royaume(PG._fusionMemo), b = m.royaume(id);
        if (a && b) { PG.fusionnerRoyaumes(m, a, b); PG.notifier(`${b.nom} a fusionné avec ${a.nom}.`); }
        PG._fusionMemo = null;
        PG.Rendu._claimsSale = true;
      }
      break;
    }
    case 'diviser': {
      const id = carte.claim(x, y);
      if (id >= 0) {
        const nouveau = PG.diviserRoyaume(m, m.royaume(id));
        if (nouveau) PG.notifier(`${nouveau.nom} a fait sécession.`);
        PG.Rendu._claimsSale = true;
      }
      break;
    }
    case 'creature': {
      const esp = o.espece || 'humain';
      /* ne jamais faire apparaître sur l'eau : cherche une tuile marchable */
      const spot = PG.trouverTuileMarchable(m, x, y, Math.max(1, r) + 4);
      if (!spot) { PG.notifier('Pas de terre ferme ici — cliquez près d\u2019une côte.'); break; }
      for (let i = 0; i < PG.quantite; i++) {
        const rx = spot.x + PG.rng.int(-Math.max(1, r), Math.max(1, r));
        const ry = spot.y + PG.rng.int(-Math.max(1, r), Math.max(1, r));
        const px = PG.trouverTuileMarchable(m, PG.clamp(rx, 0, carte.l - 1), PG.clamp(ry, 0, carte.h - 1), 3);
        PG.creerCreature(m, esp, px ? px.x : spot.x, px ? px.y : spot.y);
      }
      break;
    }
    default: {
      if (o.desastre) {
        const d = PG.DESASTRES[o.desastre];
        d.fonction(m, x, y, Math.max(3, r));
        m.stats.catastrophes++;
      } else if (o.bombe) {
        PG.BOMBES[o.bombe].fonction(m, x, y, Math.max(2, r / 2));
      } else if (o.global) {
        PG.DESASTRES[o.global].fonction(m);
      }
    }
  }
};

/* Cherche la tuile marchable la plus proche (spirale carrée) */
PG.trouverTuileMarchable = function (m, x, y, rayonMax = 8) {
  const carte = m.carte;
  if (!carte.dans(x, y)) return null;
  if (PG.TERRAINS[carte.terrain[carte.idx(x, y)]].marchable) return { x, y };
  for (let r = 1; r <= rayonMax; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = x + dx, ny = y + dy;
        if (carte.dans(nx, ny) && PG.TERRAINS[carte.terrain[carte.idx(nx, ny)]].marchable)
          return { x: nx, y: ny };
      }
    }
  }
  return null;
};

/* Rivière posée par le dieu : part du point cliqué */
PG.tracerRiviereDepuis = function (m, x, y) {
  let cx = x, cy = y;
  const carte = m.carte;
  for (let pas = 0; pas < carte.l; pas++) {
    if (PG.TERRAINS[carte.terrain[carte.idx(cx, cy)]].eau) break;
    carte.peindre(cx, cy, PG.T.eau, 0.38, carte.temp[carte.idx(cx, cy)] / 255, 0.9);
    let bx = cx, by = cy, ba = carte.alt(cx, cy);
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (!carte.dans(nx, ny)) continue;
      if (carte.alt(nx, ny) < ba) { ba = carte.alt(nx, ny); bx = nx; by = ny; }
    }
    if (bx === cx && by === cy) break;
    cx = bx; cy = by;
  }
};

/* ---------- Onglet Temps ---------- */
PG.construireOngletTemps = function (barre) {
  const vitesses = [0, 1, 2, 5, 50];
  for (const v of vitesses) {
    const b = document.createElement('button');
    b.className = 'outil btn-vitesse' + (PG.parametres.vitesse === v ? ' actif' : '');
    b.dataset.vitesse = v;
    b.title = v === 0 ? 'Mettre la simulation en pause' : 'Vitesse ×' + v;
    const icone = v === 0 ? 'pause' : 'lecture';
    b.appendChild(PG.imgDepuisURL(PG.iconeURL(icone, 18), 18, 'v'));
    const span = document.createElement('span');
    span.textContent = v === 0 ? 'Pause' : '×' + v;
    b.appendChild(span);
    b.onclick = () => { PG.parametres.vitesse = v; PG.majBoutons(); };
    barre.appendChild(b);
  }
  const sep = document.createElement('span');
  sep.className = 'indice separateur';
  sep.textContent = 'Année du monde :';
  barre.appendChild(sep);
  const moins = document.createElement('button');
  moins.className = 'outil';
  moins.title = 'Reculer le calendrier de 10 ans';
  moins.textContent = '◀ −10 ans';
  moins.onclick = () => { PG.monde.anneeDepart -= 10; PG.notifier('Le calendrier recule…'); };
  barre.appendChild(moins);
  const plus = document.createElement('button');
  plus.className = 'outil';
  plus.title = 'Avancer le calendrier de 10 ans';
  plus.textContent = '+10 ans ▶';
  plus.onclick = () => { PG.monde.anneeDepart += 10; PG.notifier('Le calendrier avance…'); };
  barre.appendChild(plus);
  const eres = document.createElement('div');
  eres.className = 'liste-eres';
  eres.innerHTML = '<b>Historique des ères</b><br>' +
    PG.monde.eres.map(e => `An ${e.annee} : ${e.nom}`).join('<br>');
  barre.appendChild(eres);
};

/* ---------- Boutons d'état (pause, inspecteur…) ---------- */
PG.majBoutons = function () {
  const btnPause = document.getElementById('btn-pause');
  if (btnPause) {
    const enPause = PG.parametres.vitesse === 0;
    /* on ne touche qu'au libellé et à l'icône : la structure du bouton reste intacte */
    const txt = btnPause.querySelector('.txt');
    if (txt) txt.textContent = enPause ? 'Reprendre' : 'Pause';
    btnPause.classList.toggle('actif', enPause);
    const img = btnPause.querySelector('img.ico-img');
    if (img) {
      img.src = PG.iconeURL(enPause ? 'lecture' : 'pause', 16);
      img.alt = enPause ? 'lecture' : 'pause';
    }
  }
  const btnInsp = document.getElementById('btn-inspecteur');
  if (btnInsp) btnInsp.classList.toggle('actif', PG.modeInspecteur);
  document.querySelectorAll('.btn-vitesse').forEach(b =>
    b.classList.toggle('actif', +b.dataset.vitesse === PG.parametres.vitesse));
};

PG.basculerPause = function () {
  PG.parametres.vitesse = PG.parametres.vitesse === 0 ? 1 : 0;
  PG.majBoutons();
};

PG.vitesseSuivante = function (sens) {
  const v = [0, 1, 2, 5, 50];
  let i = v.indexOf(PG.parametres.vitesse);
  if (i < 0) i = 1;
  i = PG.clamp(i + sens, 0, v.length - 1);
  return v[i];
};
