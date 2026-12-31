// Les jeux et scènes 3D : three.js est fourni avec Oryon et posé à côté de la page. Le jeu marche donc sans Internet, et la bulle peut l'essayer.
globalThis.troisd = (() => {
const NODE = typeof module !== 'undefined', fs = NODE && require('fs'), path = NODE && require('path'), FILE = NODE && path.join(__dirname, 'vendor', 'three.js'), TAG = '<script src="three.js"></script>';
let list = null; const charge = (t) => { list = new Set([...t.matchAll(/([\w$]+):\(\)=>/g)].map((m) => m[1])); }, names = () => { if (!list) charge(fs.readFileSync(FILE, 'utf8')); return list; };
const lib = () => fs.readFileSync(FILE), local = (t) => /<script\b[^>]*\bsrc\s*=\s*["']?(?:\.\/)?three\.js["'\s>]/i.test(t), blanks = (t) => t.replace(/[^\n]/g, '');
const FROM = /^three$|^three\/|(?:^|\/)three(?:@[\w.-]+)?\/|(?:^|\/)three(?:\.\w+)*\.js$/i, CORE = /(?:^|\/)three(?:\.(?:module|core|min|cjs))*\.js(?:\?.*)?$/i, EXTRA = /\/examples\/jsm?\/|three\/addons\//i;
const HELP = /^(?:CopyShader|ShaderPass|Pass|MaskPass|LuminosityHighPassShader|OutputShader)$/; // déjà dans le paquet, sans nom à eux
// La page demande three.js n'importe comment (vieux CDN, importmap, modules) : on la remet sur le three.js fourni. Dans le doute, on n'y touche pas.
function tidy(text) {
  if (!/\bTHREE\b|\bO3D\b|\bfrom\s*['"][^'"]*three|three(?:\.\w+)*\.js/.test(text) || !/<script\b/i.test(text)) return text; const has = names(); let ok = true, put = false, out = text;
  out = out.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi, (all, attrs, body) => {
    const src = attrs.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i)?.slice(1).find((x) => x != null);
    if (/type\s*=\s*["']?importmap/i.test(attrs)) { let j; try { j = JSON.parse(body); } catch { ok = false; return all; } for (const k in j.imports || {}) if (FROM.test(k) || FROM.test(j.imports[k])) delete j.imports[k]; return Object.keys(j.imports || {}).length ? all.replace(body, () => JSON.stringify(j)) : blanks(all); }
    if (src) { if (CORE.test(src)) { if (put) return blanks(all); put = true; return TAG + blanks(all); } if (EXTRA.test(src)) { const n = src.split('/').pop().split('.')[0]; if (!has.has(n) && !HELP.test(n)) ok = false; return blanks(all); } return all; }
    const now = body.replace(/\bimport\s+([\w$*{][^'";]*?)\s*from\s*(['"])([^'"]+)\2\s*;?/g, (one, what, _q, from) => {
      if (!FROM.test(from)) return one; let s = ''; const star = what.match(/\*\s*as\s+([\w$]+)/) || what.match(/^([\w$]+)\s*(?:,|$)/); if (star && star[1] !== 'THREE') s += `const ${star[1]} = THREE; `;
      const l = what.match(/\{([\s\S]*)\}/); if (l) { const w = l[1].split(',').map((x) => x.trim()).filter(Boolean).map((x) => x.split(/\s+as\s+/)); if (w.some(([n]) => !has.has(n))) ok = false; s += `const { ${w.map(([a, b]) => (b ? `${a}: ${b}` : a)).join(', ')} } = THREE;`; } return s.trim() + blanks(one);
    }).replace(/(?:await\s+)?\bimport\s*\(\s*(['"])([^'"]+)\1\s*\)/g, (one, _q, from) => (FROM.test(from) ? (/^await/.test(one) ? 'THREE' : 'Promise.resolve(THREE)') : one));
    return now === body ? all : `<script${attrs}>${now}</script>`;
  });
  if (!ok) return text; if (!put && !local(out)) { const m = out.match(/<script\b/i); out = out.slice(0, m.index) + TAG + out.slice(m.index); }
  // Les anciens noms que les modèles écrivent encore
  return out.replace(/\boutputEncoding(\s*=\s*)THREE\.sRGBEncoding\b/g, 'outputColorSpace$1THREE.SRGBColorSpace').replace(/\.encoding(\s*=\s*)THREE\.sRGBEncoding\b/g, '.colorSpace$1THREE.SRGBColorSpace').replace(/\bTHREE\.CubeGeometry\b/g, 'THREE.BoxGeometry').replace(/\bTHREE\.(\w+)BufferGeometry\b/g, (a, n) => (has.has(n + 'Geometry') ? `THREE.${n}Geometry` : a)).replace(/\bTHREE\.Math\./g, 'THREE.MathUtils.');
}
// Des noms de three.js qui n'existent pas (ou plus)
const GONE = { Geometry: 'utilise THREE.BufferGeometry, ou une forme toute faite comme THREE.BoxGeometry', Face3: 'utilise THREE.BufferGeometry', FontLoader: 'écris le texte en HTML par-dessus le jeu', TextGeometry: 'écris le texte en HTML par-dessus le jeu', GLTFLoader: 'construis l’objet avec des formes simples' };
const KIT = new Set('monde matiere boite groupe sol route circuit conduite trafic pluie fumee voiture arbre immeuble maison rocher lampadaire barriere cone caisse piece personnage touches suis touche eclat secoue son affiche ecran modele hasard tactile'.split(' '));
function unknown(text) { const out = [], seen = new Set(), has = names(), t = text.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, blanks); for (const m of t.matchAll(/(?<![\w$.])THREE\.([A-Z][\w$]*)(?!\s*=[^=])/g)) { if (has.has(m[1]) || seen.has(m[1])) continue; seen.add(m[1]); out.push({ i: m.index, msg: `« THREE.${m[1]} » n’existe pas dans three.js r180${GONE[m[1]] ? ` : ${GONE[m[1]]}` : ''}` }); } for (const m of t.matchAll(/(?<![\w$.])O3D\.([\w$]+)/g)) if (!KIT.has(m[1]) && !seen.has('o' + m[1])) { seen.add('o' + m[1]); out.push({ i: m.index, msg: `« O3D.${m[1]} » n’existe pas. O3D contient seulement : ${[...KIT].join(', ')}` }); } return out; }
// Les voitures et objets du garage, glissés dans un jeu : modele-lexus-lc-500.js, posé à côté de la page
let garage = { list: () => [], read: async () => null }; const init = (o) => { garage = o; }, slug = (t) => String(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50), LOURD = 60 * 1024 * 1024;
const objets = () => { const vu = new Set(); return garage.list().filter((o) => !o.view && o.size < LOURD).map((o) => ({ ...o, slug: slug(o.name) })).filter((o) => o.slug && !vu.has(o.slug) && vu.add(o.slug)); }, cites = (t) => [...new Set([...String(t).matchAll(/<script\b[^>]*\bsrc\s*=\s*["'](?:\.\/)?(modele-[a-z0-9-]+\.js)["']/gi)].map((m) => m[1]))], connu = (n) => objets().find((o) => `modele-${o.slug}.js` === n);
async function enveloppe(n) { const o = connu(n); if (!o) return null; const b = await garage.read(o.id); return b && `(globalThis.O3D_MODELES ||= {})[${JSON.stringify(o.slug)}] = "${Buffer.from(b).toString('base64')}";\n/* ${String(o.name).replace(/\*\//g, '')}${o.author ? `, par ${String(o.author).replace(/\*\//g, '')}` : ''}${o.license ? `, licence ${String(o.license).replace(/\*\//g, '')}` : ''} */\n`; }
// Pose three.js à côté de la page. Un fichier à la personne n'est jamais remplacé, seulement une ancienne copie posée par Oryon.
const NOTRE = /^(?:\/\* three\.js r\d+ pour Oryon|var THREE=\(\(\)=>\{)/;
async function lay(page, text) {
  if (!/\.html?$/i.test(page)) return; text ??= await fs.promises.readFile(page, 'utf8'); if (!local(text)) return; const to = path.join(path.dirname(page), 'three.js'), b = lib();
  for (const n of cites(text)) { const f = path.join(path.dirname(page), n); if (!fs.existsSync(f)) { const t = await enveloppe(n); if (t) await fs.promises.writeFile(f, t); } }
  try { await fs.promises.writeFile(to, b, { flag: 'wx' }); } catch (e) { if (e.code !== 'EEXIST') throw e; const old = await fs.promises.readFile(to); if (!old.equals(b) && NOTRE.test(old.subarray(0, 60).toString('utf8'))) await fs.promises.writeFile(to, b); }
}

const ASK = /\b(?:3\s?-?d|trois dimensions|three\.?\s?js|webgl)\b/i, HAS = /\bnew THREE\.|\bO3D\.|<script[^>]+three\.js/;
const wants = (messages) => { const u = messages.filter((m) => m.role === 'user').slice(-3).map((m) => String(m.content || '')), all = messages.slice(-5).map((m) => String(m.content || '')).join('\n'); return HAS.test(all) || u.some((t) => ASK.test(t)); };
const GUIDE = `
Pour un jeu ou une scène 3D dans une page web : l'appli fournit un fichier three.js posé à côté de la page. Il contient THREE (r180) et O3D, une boîte à outils qui donne tout de suite un beau rendu réaliste. Mets <script src="three.js"><\/script> dans <head>, puis le jeu dans un <script> normal à la fin de <body>. Jamais de CDN, d'importmap, d'import, ni de fichier extérieur (.glb, image, son).
Sers-toi d'O3D au lieu de refaire le ciel, la lumière, les voitures ou les commandes :
- const m = O3D.monde({ ciel: 'jour' | 'matin' | 'coucher' | 'orage' | 'nuit', brume: 320, pluie: 0 }) crée le canvas, la caméra, le ciel avec nuages et montagnes, le soleil, les ombres et les reflets. Il donne m.scene, m.camera, m.pause (true fige le jeu). m.boucle((dt, t) => {...}) : à appeler UNE seule fois, c'est la boucle du jeu, elle dessine toute seule. Ne crée ni renderer, ni lumière, ni requestAnimationFrame.
- Décor (chaque fonction rend un objet à placer avec .position puis m.scene.add) : O3D.sol('herbe' | 'terre' | 'sable' | 'neige' | 'bitume' | 'beton', taille), O3D.route({ largeur: 12, voies: 2 }) le long de z, avec route.defile(distance), O3D.arbre({ type: 'sapin' | 'feuillu' | 'automne' | 'palmier' }), O3D.immeuble(), O3D.maison(), O3D.lampadaire(), O3D.rocher(taille), O3D.barriere(), O3D.cone(), O3D.caisse(taille), O3D.piece(), O3D.boite(l, h, p, couleur ou matière), O3D.matiere('bitume' | 'herbe' | 'bois' | 'brique' | 'roche' | 'beton' | 'carrelage' | 'metal' | 'verre' | 'eau' | 'peinture', { l, p, couleur }).
- Pour TOUT jeu de conduite, course, balade ou drift, prends ces trois-là, c'est de loin le plus beau et le plus réaliste :
  const c = O3D.circuit({ decor: 'campagne' | 'foret' | 'montagne' | 'neige' | 'desert' | 'automne', virages: 1, collines: 1, largeur: 9, voies: 2 }) : une route sans fin avec virages, collines, vraies textures, herbe, arbres. N'ajoute ni sol ni route. Tout s'y place avec d (mètres parcourus) et cote (écart au milieu, droite positive, de -largeur/2 à largeur/2) : c.place(objet, d, cote, { h: 1, sens: 1 }).
  const p = O3D.conduite(auto, c, { vmax: 230, puissance: 1, tenue: 1 }) : moteur, vitesses, freins, dérapage (Espace), sortie de route, fumée, sons. À chaque image p.maj(dt), puis lis p.d, p.cote, p.vitesse (m/s), p.kmh, p.derape (0 à 1), p.horsRoute, p.rapport. p.depart(0, 2.2, 14) pour (re)commencer, p.stop() à la fin. Ne déplace jamais auto toi-même.
  const t = O3D.trafic(c, { nombre: 8 }) : const r = t.maj(dt, p) donne r.choc (accident) et r.froles (voitures frôlées). t.depart(0) pour recommencer. Largeur sous 12 : circulation dans les deux sens.
  Distances entre deux choses : compare d et cote, pas position. O3D.pluie(1) mouille la route et fait des reflets, O3D.pluie(0) l'arrête. O3D.fumee(position, { couleur, taille }).
- const v = O3D.voiture({ style: 'sport' | 'berline' | 'compacte' | 'suv' | 'pickup', couleur: 0xd7263d }) ; v.roule(distance, braquage) tourne les roues, v.freine(true) allume les feux. const p = O3D.personnage({ haut, bas }) ; p.marche(vitesse, dt) l'anime. L'avant est toujours -z ; rotation.y > 0 tourne à gauche ; pour avancer : x -= Math.sin(rotation.y) * vitesse * dt et z -= Math.cos(rotation.y) * vitesse * dt.
- O3D.touches.x (-1 gauche, 1 droite), O3D.touches.y (1 avant, -1 arrière), O3D.touches.saut, O3D.touches.action, O3D.touches.appui('saut') vrai une seule fois : clavier ZQSD, flèches, Espace, E. O3D.touches.doigts({ saut: 'Saut' }) ajoute le manche tactile sur téléphone : appelle-le toujours une fois.
- O3D.suis(objet, dt, { recul: 8, hauteur: 3.2 }) : la caméra suit derrière. O3D.touche(a, b) dit si deux objets se touchent. O3D.eclat(position, { couleur }) des particules, O3D.secoue(0.5) la caméra.
- O3D.son.piece(), .saut(), .choc(), .tir(), .gagne(), .perdu(), .moteur(regime de 0 à 1) à chaque image, .moteur(null) pour couper.
- O3D.affiche({ Score: 120, Vitesse: '80 km/h' }) écrit en haut. O3D.ecran({ titre, texte, bouton, clic }) affiche l'accueil ou la fin avec son bouton.
Exemple complet, à adapter à la demande :
const m = O3D.monde({ ciel: 'coucher', brume: 480 }), { scene } = m, c = O3D.circuit({ decor: 'campagne', virages: 1.1 });
const auto = O3D.voiture({ style: 'sport' }); scene.add(auto); const p = O3D.conduite(auto, c), trafic = O3D.trafic(c, { nombre: 8 }); O3D.touches.doigts({ saut: 'Dérape' });
const pieces = Array.from({ length: 8 }, () => { const o = O3D.piece(); scene.add(o); return { o, d: 0, cote: 0 }; }), seme = (d) => pieces.forEach((x, i) => { x.d = d + i * 14; x.cote = Math.sin(d + i / 2) * 3; x.o.visible = true; });
let joue = false, score = 0;
function depart() { joue = true; score = 0; p.depart(0, 2.2, 14); trafic.depart(0); seme(110); }
function perdu() { joue = false; p.stop(); O3D.son.choc(); O3D.secoue(0.8); O3D.eclat(auto.position); O3D.ecran({ titre: 'Accident !', texte: 'Score : ' + Math.floor(score), bouton: 'Rejouer', clic: depart }); }
m.boucle((dt, t) => { if (joue) { p.maj(dt); const r = trafic.maj(dt, p); score += p.vitesse * dt * 0.4 + r.froles * 50;
  for (const x of pieces) { c.place(x.o, x.d, x.cote, { h: 1 }); x.o.rotation.y = t * 3; if (x.o.visible && Math.abs(x.d - p.d) < 2.6 && Math.abs(x.cote - p.cote) < 1.7) { x.o.visible = false; score += 25; O3D.son.piece(); } } if (pieces.at(-1).d < p.d - 15) seme(p.d + 220);
  O3D.affiche({ Score: Math.floor(score), Vitesse: p.kmh + ' km/h' }); if (r.choc) perdu(); } O3D.suis(auto, dt, { recul: 7, hauteur: 2.5 }); });
O3D.ecran({ titre: 'Route du soir', texte: 'ZQSD ou flèches pour conduire, Espace pour déraper', bouton: 'Jouer', clic: depart });
Règles : multiplie toutes les vitesses par dt, et donne des vitesses par seconde qui se sentent (avancer 20 à 50 unités, se décaler 8 à 12) ; réutilise les obstacles au lieu d'en créer sans fin ; Rejouer remet tout à zéro sans rappeler m.boucle ; varie le décor, le ciel et les couleurs selon la demande. Tu peux aussi utiliser THREE directement pour ce qu'O3D n'a pas. Quand on te demande un ajout à un jeu 3D, garde tout le reste tel quel ; un ancien jeu écrit sans O3D reste sans O3D, sauf si on demande de l'améliorer, de le rendre plus beau ou plus réaliste : réécris-le alors en entier avec O3D (O3D.circuit et O3D.conduite si on y roule), au lieu d'empiler des boîtes.`;
const guide = (messages) => {
  if (!wants(messages)) return ''; const dit = messages.filter((m) => m.role === 'user').slice(-3).map((m) => slug(m.content || '').replace(/-/g, ' ')).join(' ') + ' ' + messages.slice(-5).map((m) => cites(m.content).join(' ')).join(' '), tous = objets(), l = /\b(?:garage|mes voitures|ma voiture|mes objets|vraies? voitures?)\b/.test(slug(dit).replace(/-/g, ' ')) ? tous.slice(0, 14) : tous.filter((o) => o.slug.split('-').some((w) => w.length > 3 && !/^\d+$/.test(w) && new RegExp(`\\b${w}\\b`).test(dit))).slice(0, 6);
  return GUIDE + (l.length ? `\nLa personne a de vrais modèles 3D dans son garage : ${l.map((o) => `${o.name} (« ${o.slug} »)`).join(', ')}. Pour en utiliser un : ajoute <script src="modele-${l[0].slug}.js"></script> juste après three.js, puis O3D.modele('${l[0].slug}', { longueur: 4.6 }).then((v) => {...}) rend la voiture, déjà à la bonne taille et l'avant vers -z (option tourne: 180 si elle est à l'envers). Elle a .position, .rotation, .roule() et .freine() comme O3D.voiture. Mets d'abord une O3D.voiture() dans un THREE.Group « auto », et remplace-la par le modèle quand il est prêt : auto.clear(); auto.add(v). Un seul ou deux modèles par jeu, ils sont lourds.` : '');
};
return { charge, init, cites, connu, enveloppe, objets, tidy, unknown, lay, local, lib, names, wants, guide };
})();
if (typeof module !== 'undefined') module.exports = globalThis.troisd;
