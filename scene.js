// Module repris du PC. Ce que le téléphone n'a pas est remplacé par des versions vides.
window.api = { texture: async (n) => { const r = await fetch(`astres/${n}.jpg`); if (!r.ok) throw new Error('image absente'); return r.arrayBuffer(); }, places: async () => (await fetch('astres/lieux.json')).json() };
const monuments = { list: [], near: () => [] }, tune = { order: () => null }, city = { at: null, leave() {}, warm() {}, move() {} };
// Ordres qui changent l'écran : « fais apparaître la Terre », « montre-moi Saturne », « fais défiler les planètes »…
// Exécutés tout de suite, sans attendre le modèle.
const scene = (() => {
  const flat = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const WORDS = { terre: 'terre', earth: 'terre', 'globe terrestre': 'terre', lune: 'lune', moon: 'lune', soleil: 'soleil', sun: 'soleil', mercure: 'mercure', mercury: 'mercure', venus: 'venus', mars: 'mars', jupiter: 'jupiter', saturne: 'saturne', saturn: 'saturne', uranus: 'uranus', neptune: 'neptune' };
  const LABEL = { terre: 'la Terre', lune: 'la Lune', soleil: 'le Soleil', mercure: 'Mercure', venus: 'Vénus', mars: 'Mars', jupiter: 'Jupiter', saturne: 'Saturne', uranus: 'Uranus', neptune: 'Neptune' };
  const TOUR = ['soleil', 'mercure', 'venus', 'terre', 'mars', 'jupiter', 'saturne', 'uranus', 'neptune'];
  const PRE = '(?:(?:moi|toi|nous|voir|la|le|les|une|en|l|the|planete|planet|globe|boule|sphere|terrestre|sur|a|vers|to|astre) )*';
  const BODY = `${PRE}(${Object.keys(WORDS).sort((a, b) => b.length - a.length).join('|')})\\b(?! (?:battue|cuite|promise|ferme|mere|sainte|entiere d|\\d))`;
  const ALL = '(?:(?:moi|nous|voir|toutes|tous|tout|les|le|la|autres|entier|defiler|tour|du|des|de|the|all) )*(?:systeme solaire|solar system|planetes|planets)\\b';
  const DO = '(?:(?:fai[ts]?|faire) (?:a )?(?:apparai?t?re|apparait|paraitre|venir|voir)|affiche[rsz]?|montre[rsz]?|transforme[rsz]?(?: toi| te)?|devien(?:s|t)|devenir|met[ts]?(?: toi)?|remet[ts]?|invoque[rsz]?|passe[rsz]?|va|aller|allons|on va|emmene|direction|change(?:[rsz])?(?: pour)?|show(?: me)?|display|turn into|become|go)';
  const SHOW = new RegExp(`\\b${DO} ${BODY}(.*)`);
  const SYSTEM = new RegExp(`\\b${DO} ${ALL}(.*)`);
  const RUN = new RegExp(`\\b(?:(?:fai[ts]?|faire) (?:moi )?(?:defiler|passer|le tour|un tour|visiter)|defile[rsz]?|visite[rsz]?|montre[rsz]? (?:moi |nous )?(?:toutes|une par une|chaque)|show (?:me )?(?:all|every)) ?${ALL}(.*)`);
  const HIDE = new RegExp(`\\b(?:(?:fai[ts]?|faire) (?:disparaitre|partir)|enleve[rsz]?|retire[rsz]?|cache[rsz]?|supprime[rsz]?|arrete(?: avec)?|hide|remove) (?:${BODY}|${ALL})(.*)`);
  const BACK = /^(?:(?:ok|bon|allez|maintenant|vas y) )*(?:redevien[st]?|redevenir|revien[st]|revenir|repasse[rsz]?|remet[st]?) (?:(?:toi|en|a|au|le|la|comme|ton) )*(?:normale?|avant|noyau|sphere|boule d energie|apparence normale)\b(.*)/;
  const NEXT = /^(?:(?:ok|et|la|maintenant|passe|va|a|planete|montre|moi) )*(suivante|prochaine|precedente|d avant|next|previous)(?: (?:planete|planet|stp|s il te plait))*$/;
  const BARE = new RegExp(`^(?:(?:et|ok|maintenant|plutot|ou|puis|now|and) )*${BODY}(?: (?:maintenant|stp|s il te plait|please))*$`);
  const NOISE = /^(?:(?:stp|svp|s il te plait|please|merci|maintenant|la|ici|au milieu|au centre|a l ecran|de l ecran|sur l ecran|avec les autres planetes|avec les planetes autour|qui tourne|qui tourne sur elle meme|tout de suite|une par une|oryon|orion|terre) ?)*$/;
  const LEAD = /^(?:(?:ok|hey|bon|alors|allez|et|non|maintenant|oryon|orion|tu peux|peux tu|est ce que tu peux|vas y|je veux que tu|j aimerais que tu|tu|te|me|on|can you|please) ?)*$/;
  let tour = null;

  // ---------- lieux sur la Terre ----------
  let places = [], names = {}, caps = {}, conts = {}, wanted = '';
  const load = (d) => { places = d.places; names = d.names; towns_ = places.filter((p) => p.c).sort((a, b) => (b.p || 0) - (a.p || 0)); caps = d.caps; conts = d.conts;
    for (const m of monuments.list) { // les monuments se demandent par leur nom, comme les villes
      const i = places.push({ n: m.n, s: m.s, x: m.x, y: m.y, w: 3, c: 1, mon: m }) - 1; for (const k of [m.n, ...m.k.split('|')]) { const q = flat(k), old = places[names[q]]; if (q && !(old && (old.r || (old.p || 0) > 60))) names[q] = i; }
    }
  };
  if (typeof window !== 'undefined') setTimeout(() => window.api.places().then(load, console.error), 1500);
  const GO = /\b(?:montre[rsz]?|affiche[rsz]?|(?:fai[ts]?|faire) (?:a )?(?:apparai?t?re|apparait|paraitre|voir)|zoome[rsz]?|survole[rsz]?|localise[rsz]?|situe[rsz]?|show(?: me)?|ou est|ou sont|ou se (?:trouve(?:nt)?|situe(?:nt)?)|where is|va|vas|aller|allons|emmene[rsz]?|direction)\b/g;
  const LIGHT = /^(?:va|vas|aller|allons|emmene|direction|ou|where)/; // verbes trop courants : seulement si la phrase ne dit rien d'autre
  const SMALL = new Set('moi nous voir ou est sont se trouve trouvent situe a au aux en sur dans vers la le les l du de des d carte pays ville region continent ile the to in on of map'.split(' '));
  const ARTICLE = new Set('la le les l du des'.split(' '));
  const ON_MAP = /^(?:(?:sur|la|le|une|un|terre|globe|carte|planete|mappemonde|du|monde|on|the|map|earth|stp|svp|s|il|te|plait|please|merci|maintenant|oryon|orion|ici) ?)*$/;
  // Cherche un lieu au début de « words », après les petits mots. Renvoie [lieu, mots restants].
  function find(words, land) { // land : pays et régions seulement
    for (let s = 0; s < words.length; s++) {
      for (let k = Math.min(6, words.length - s); k > 0; k--) {
        if (k === 1 && SMALL.has(words[s])) continue;
        const p = places[names[words.slice(s, s + k).join(' ')]];
        if (p && !(land && p.c) && !(p.c && !p.mon && ARTICLE.has(words[s - 1]))) return [p, words.slice(s + k).join(' ')];
      }
      if (!SMALL.has(words[s])) return null;
    }
    return null;
  }
  // Le pays qui contient un point, pour tracer ses frontières autour d'une ville
  function countryAt(px, py, whole) {
    for (const p of places) for (const r of p.r || []) {
      let x = 0, y = 0, a, b, inside = false;
      for (let i = 0; i < r.length; i += 2) { a = x; b = y; x += r[i]; y += r[i + 1]; if (i && (y > py * 100) !== (b > py * 100) && px * 100 < ((a - x) * (py * 100 - y)) / (b - y) + x) inside = !inside; }
      if (inside) return whole ? p : p.r;
    }
    return null;
  }
  // « du Japon », « de la France », « des États-Unis »
  const of = (p) => { const s = p.s || p.n; return s.startsWith('le ') ? 'du ' + s.slice(3) : s.startsWith('les ') ? 'des ' + s.slice(4) : /^(?:la |l’)/.test(s) ? 'de ' + s : /^[AEIOUYÉÈÎÔ]/i.test(s) ? 'd’' + s : 'de ' + s; };
  const inside = (p) => of(p).replace(/^de la /, 'de ').replace(/^de l’/, 'd’'); // « les villes de France », « d'Italie »
  const countryOf = (p) => (p?.r ? p : p?.k ? places.find((q) => q.r && q.k === p.k) : null);
  const WORLD = { n: 'le monde', y: 24, x: 14, w: 100 };
  const near = (p, q, deg) => { const c = Math.PI / 180, d = Math.sin(p.y * c) * Math.sin(q.y * c) + Math.cos(p.y * c) * Math.cos(q.y * c) * Math.cos((p.x - q.x) * c); return Math.acos(Math.min(1, d)) / c < deg; };
  const codes = (p) => (p === WORLD ? Object.values(conts).flat() : p.z ? conts[p.z] : p.r ? [p.k] : Object.keys(caps).filter((k) => near(p, caps[k], p.w * 0.55)));
  const capital = (k, main) => caps[k] && { ...caps[k], n: caps[k].n.replace(/^la C/, 'C'), main };
  // Points à poser : la capitale, les capitales, ou les plus grandes villes bien réparties
  function marksFor(what, p) {
    if (!p) return [];
    if (what === 'capitales') return codes(p).map((k) => capital(k, p.r)).filter(Boolean).sort((a, b) => b.p - a.p);
    if (what === 'villes') {
      const main = p.r ? capital(p.k, true) : null, most = p.r ? 18 : 30, list = main ? [main] : [], gap = Math.min(p.w, 90) * 0.055, zone = p.r ? null : new Set(p.z || p === WORLD ? codes(p) : []);
      const all = places.filter((c) => c.c && (p.r ? c.k === p.k : zone.size ? zone.has(c.k) : near(p, c, p.w * 0.5))).sort((a, b) => (b.p || 0) - (a.p || 0));
      for (const c of all) { if (list.length >= most) break; if (!list.some((q) => near(q, c, gap))) list.push({ n: c.n, y: c.y, x: c.x, p: c.p }); }
      return list;
    }
    return p.c ? [{ n: p.n, y: p.y, x: p.x, main: true }] : [];
  }
  // « montre-moi la capitale du Japon », « les capitales d'Europe », « les villes »
  const TOWNS = /\b(?:(?:la |sa |quelle est la |c est quoi la )?(capitale)|(?:toutes |tous )?(?:les |ses |des )?(?:principales |grandes |plus grandes |autres )?(capitales|villes|cites))\b/;
  function towns(n) {
    const m = n.match(TOWNS); if (!m) return null;
    const before = n.slice(0, m.index).trim(), after = n.slice(m.index + m[0].length).trim().split(' ').filter(Boolean), what = m[1] ? 'capitale' : m[2] === 'capitales' ? 'capitales' : 'villes';
    if (/\b(?:enleve[rsz]?|cache[rsz]?|retire[rsz]?|efface[rsz]?|(?:fai[ts]?|faire) disparaitre|sans)$/.test(before)) return orb.place ? { towns: '', alone: !after.length || ON_MAP.test(after.join(' ')) } : null;
    const ask = /^(?:quelle est la|c est quoi la)/.test(m[0]) || /\bquelle est$|\bc est quoi$/.test(before), show = [...before.matchAll(GO)].at(-1), lead = show ? before.slice(0, show.index).trim() : before;
    if (!ask && !show && !(orb.place && LEAD.test(before))) return null;
    if (show && before.slice(show.index + show[0].length).trim().split(' ').some((w) => w && !SMALL.has(w))) return null;
    let where = null, rest = after.join(' ');
    if (/^(?:du monde|de la terre|mondiales|de tous les pays|in the world)\b/.test(rest)) { where = WORLD; rest = rest.replace(/^(?:du monde|de la terre|mondiales|de tous les pays|in the world)/, '').trim(); }
    else { const hit = find(after, true); if (hit) [where, rest] = hit; }
    if (!where && rest && !ON_MAP.test(rest) && !/^(?:de ce pays|du pays|la|et )/.test(rest)) return null; // « les villes jumelées… »
    const here = orb.place;
    if (!where) where = what === 'capitales' ? (here && !here.c && !here.r ? here : WORLD) : what === 'capitale' ? countryOf(here) : here && here.c ? countryOf(here) : here;
    if (what === 'capitale') where = countryOf(where);
    if (!where) return null;
    return { body: 'terre', towns: what === 'capitale' ? 'capitales' : what, one: what === 'capitale', place: where, alone: (ask || LEAD.test(lead)) && (!rest || ON_MAP.test(rest) || /^(?:de ce pays|du pays|la)$/.test(rest)) };
  }
  function whereTo(n) {
    for (const m of n.matchAll(GO)) {
      const hit = find(n.slice(m.index + m[0].length).trim().split(' ')); if (!hit) continue;
      const alone = LEAD.test(n.slice(0, m.index).trim()) && ON_MAP.test(hit[1]); if (!alone && LIGHT.test(m[0])) continue;
      return hit[0].mon ? { body: 'terre', dive: hit[0], alone } : { body: 'terre', place: hit[0], alone };
    }
    if (orb.place) { // déjà au-dessus d'un pays : « et l'Italie ? », « maintenant Tokyo »
      if (/^(?:(?:ok|et|maintenant) )*(?:de ?zoo?me?[rsz]?|des zoo?ms?|recule[rsz]?|eloigne[rsz]?|vue d ensemble|zoom out|p?rend[st]? du recul)\b/.test(n)) return { body: 'terre', alone: true };
      const hit = find(n.replace(/^(?:(?:et|ok|maintenant|plutot|puis|now|and|non) )*/, '').split(' ')); if (hit && ON_MAP.test(hit[1])) return { body: 'terre', [hit[0].mon ? 'dive' : 'place']: hit[0], alone: true };
    }
    return null;
  }

  // ---------- voitures ----------
  const RIDES = { citadine: 'une citadine', compacte: 'une compacte', berline: 'une berline', break: 'un break', suv: 'un SUV', '4x4': 'un 4x4', coupe: 'un coupé', sportive: 'une sportive', supercar: 'une supercar', muscle: 'une muscle car', cabriolet: 'un cabriolet', pickup: 'un pick-up', monospace: 'un monospace', van: 'un van', limousine: 'une limousine', retro: 'une voiture rétro', futuriste: 'une voiture futuriste', monoplace: 'une monoplace de course' };
  const FLEET = Object.keys(RIDES), HUES = { rouge: 'rouge rouges red', orange: 'orange', jaune: 'jaune jaunes yellow', vert: 'vert verte vertes green', bleu: 'bleu bleue bleues blue', turquoise: 'turquoise', violet: 'violet violette violettes mauve purple', rose: 'rose roses pink', noir: 'noir noire noires black', blanc: 'blanc blanche blanches white', gris: 'gris grise grises grey gray', argent: 'argent argente argentee silver', or: 'or dore doree gold', marron: 'marron brun brune brown', sable: 'sable beige' };
  const SAID = { argent: 'argenté', or: 'doré', sable: 'beige' }, list = (o) => Object.fromEntries(Object.entries(o).flatMap(([k, v]) => v.split(/ ?\| ?/).map((w) => [w, k]))), HUE = Object.fromEntries(Object.entries(HUES).flatMap(([k, v]) => v.split(' ').map((w) => [w, k])));
  const TYPE = list({ citadine: 'citadine|citadines|petite voiture|voiture de ville|city car', compacte: 'compacte|compactes|hatchback', berline: 'berline|berlines|sedan|voiture familiale', break: 'break|breaks|station wagon', suv: 'suv|suvs|crossover|grosse voiture', '4x4': '4x4|4 x 4|4 4|quatre quatre|4 par 4|tout terrain|voiture tout terrain|off road', coupe: 'coupe|coupes', sportive: 'sportive|sportives|voiture de sport|voiture sportive|voitures de sport|sports car', supercar: 'supercar|supercars|super car|hypercar|hypercars|super voiture|voiture de luxe', muscle: 'muscle car|muscle cars|voiture americaine', cabriolet: 'cabriolet|cabriolets|decapotable|decapotables|voiture decapotable|convertible', pickup: 'pick up|pickup|pick ups|pickups', monospace: 'monospace|monospaces|minivan', van: 'van|vans|camionnette|fourgon|fourgonnette|utilitaire', limousine: 'limousine|limousines|limo', retro: 'voiture retro|vieille voiture|voiture ancienne|ancienne voiture|voiture de collection|voiture vintage|vieilles voitures|voitures anciennes|voitures de collection|retro|old car', futuriste: 'voiture futuriste|voiture du futur|voiture electrique|concept car|futuriste', monoplace: 'monoplace|monoplaces|formule 1|formule un|f1|voiture de course|voitures de course|race car|racing car' });
  // Une marque ou un modèle connu donne une voiture originale du même genre, pas une copie
  const BRAND = list({ supercar: 'ferrari|lamborghini|lambo|bugatti|mclaren|mc laren|pagani|koenigsegg|bugatti chiron', sportive: 'porsche|911|corvette|alpine|lotus|maserati|aston martin|nissan gtr|gtr|gt r|skyline|supra', muscle: 'mustang|ford mustang|dodge|challenger|charger|camaro|chevrolet', berline: 'mercedes|mercedes benz|bmw|audi|lexus|volvo|jaguar|alfa romeo|skoda|cadillac', limousine: 'rolls royce|rolls|bentley', futuriste: 'tesla|byd|polestar', compacte: 'volkswagen|golf|megane|renault|peugeot|308|honda|civic|seat|leon|cupra|opel|astra|ford|focus|toyota|corolla|mazda|kia|hyundai|a3|classe a', citadine: 'polo|volkswagen polo|clio|renault clio|twingo|208|peugeot 208|206|207|c3|citroen|fiat|fiat 500|smart|mini|mini cooper|yaris|corsa|fiesta|micra|suzuki', suv: 'range rover|qashqai|3008|2008|captur|duster|dacia|cayenne|tiguan|nissan|mitsubishi', '4x4': 'jeep|land rover|defender|hummer|classe g', pickup: 'hilux|ranger|raptor|ford raptor', monospace: 'scenic|espace|touran', van: 'kangoo|berlingo|trafic|vito|sprinter', retro: '2cv|deux chevaux|coccinelle|4l|ds' });
  const ANY = new Set('voiture voitures auto autos automobile automobiles bagnole bagnoles caisse caisses vehicule vehicules car cars'.split(' ')), OTHER = new Set('autre autres suivante suivant prochaine nouvelle nouveau another next change'.split(' '));
  const FILL = new Set('moi toi te nous voir en une un le la les l des de du d a an the me my ma ton ta et ou est belle beau jolie grande gros grosse petite petit marque modele modeles genre type style couleur sphere boule noyau au milieu centre s il te plait stp svp please maintenant ici alors ok of into please oryon orion plutot monde entier'.split(' '));
  const CAR_DO = /\b(?:(?:fai[ts]?|faire) (?:a )?(?:apparai?t?re|apparait|paraitre|venir|voir|defiler)|affiche[rsz]?|montre[rsz]?|transforme[rsz]?|devien(?:s|t)|devenir|je (?:veux|voudrais) voir|show(?: me)?|display|turn into|become)\b/;
  const built = {};
  const phrase = (words, i, map) => { for (let k = Math.min(3, words.length - i); k > 0; k--) { const w = words.slice(i, i + k).join(' '); if (Object.hasOwn(map, w)) return [map[w], k, w]; } return null; };
  function carOf(n) {
    const up = orb.vehicle, cut = n.search(/ (?:et|puis) (?=(?:dis|raconte|explique|parle|donne|quel|combien|c est|qu |pourquoi|comment)\b)/), alone = cut < 0, q = alone ? n : n.slice(0, cut);
    if (/^(?:(?:ok|bon|allez|tu peux) )*(?:enleve|retire|cache|supprime|gare|range|(?:fai[ts]?|faire) disparaitre)[rsz]? (?:la |les |cette |ma )?(?:voitures?|bagnole|caisse|auto|vehicule)(?: (?:stp|s il te plait|maintenant))*$/.test(q)) return up ? { body: '', alone: true, parked: true } : null;
    const show = q.match(CAR_DO); let rest = q;
    if (show) { if (!LEAD.test(q.slice(0, show.index).trim())) return null; rest = q.slice(show.index + show[0].length).trim(); }
    else if (!up) return null; else rest = q.replace(/^(?:(?:mets?|remets?|passe|change|peins|colorie|repeins)(?: (?:la|le|moi|de))* ?)/, '').trim();
    const words = rest.split(' ').filter(Boolean); if (!words.length || words.length > 14) return null;
    let kind, color, brand, noun = false, other = /^change/.test(q), all = /defiler/.test(show?.[0] || ''), article = false;
    for (let i = 0; i < words.length;) {
      const w = words[i], t = phrase(words, i, TYPE) || phrase(words, i, BRAND);
      if (t) { const named = Object.hasOwn(BRAND, t[2]); if (!article && !up && !noun && Object.hasOwn(names, t[2])) return null; if (/^(?:golf|mini|smart|seat|focus|espace|leon|ds|trafic|ranger|charger|challenger|alpine|corsa|break|coupe|retro|\d+|4 4)$/.test(t[2]) && !/^(?:une|la|un|le|des|les|en|a)$/.test(words[i - 1] || '') && !noun) return null; if (!kind || !named) kind = t[0]; brand ||= named; i += t[1]; continue; }
      if (ANY.has(w)) noun = true; else if (HUE[w]) color = HUE[w]; else if (OTHER.has(w)) other = true; else if (w === 'toutes' || w === 'tous' || w === 'all') all = true; else if (!FILL.has(w)) return null;
      if (/^(?:une|un|la|le|les|des|l|ma|ta|en|a|the)$/.test(w)) article = true; i++;
    }
    if (!kind && !noun && !(up && (color || other || (/^change/.test(q) && /couleur/.test(q))))) return null;
    if (!show && !kind && !color && !other) return null;
    if (all && (noun || kind)) return { car: { all: true, kind: kind || FLEET[0] }, alone };
    if (up && !kind && !color && /couleur/.test(q)) { const c = Object.keys(HUES); return { car: { kind: up.kind, seed: up.seed, color: c[(c.indexOf(up.color) + 1) % c.length], paint: true }, alone }; }
    if (up && !kind && color && !other) return { car: { kind: up.kind, seed: up.seed, color, paint: true }, alone };
    return { car: { kind: kind || null, color, brand, fresh: other }, alone };
  }
  // Les objets 3D que l'utilisateur a ajoutés se demandent par leur nom, ou un morceau : « montre-moi la Ferrari »
  let mine = []; const things = (list) => { mine = list.map((o) => ({ o, w: flat(o.name).split(' ').filter(Boolean) })); };
  function thingOf(n) {
    if (!mine.length) return null; const up = orb.vehicle, cut = n.search(/ (?:et|puis) (?=(?:dis|raconte|explique|parle|donne|quel|combien|c est|qu |pourquoi|comment)\b)/), alone = cut < 0, q = alone ? n : n.slice(0, cut), show = q.match(CAR_DO); if (show ? !LEAD.test(q.slice(0, show.index).trim()) : !up) return null;
    const rest = show ? q.slice(show.index + show[0].length).trim() : q; if (show && /^(?:(?:moi|nous|toutes|tous|voir) )*(?:mes|les) (?:objets|modeles)(?: 3 ?d| en 3 ?d)?$/.test(rest)) return { car: { things: true }, alone };
    const words = rest.split(' ').filter(Boolean); let best = null;
    for (const { o, w } of mine) {
      let color, hit = 0, bad = false, named = false;
      for (const k of words) { if (w.includes(k)) { hit++; if (k.length > 2 && !/^\d+$/.test(k) && !FILL.has(k) && !ANY.has(k) && !Object.hasOwn(TYPE, k)) named = true; } else if (HUE[k]) color = HUE[k]; else if (!FILL.has(k) && !ANY.has(k) && k !== 'mon' && k !== 'mes' && k !== 'objet' && k !== 'modele' && k !== '3d') { bad = true; break; } }
      if (!bad && (named || hit === w.length) && (!best || hit > best.hit)) best = { hit, car: { thing: o, color } };
    }
    return best && { car: best.car, alone };
  }
  const display = (o, again) => { diving++; city.leave(); wanted = ''; orb.marks([]); return park({ thing: o, again }); };
  let lastRide = -1;
  async function park(c) {
    if (c.doors != null) return orb.doors(c.doors) ? (c.doors ? 'C’est ouvert.' : 'C’est fermé.') : orb.vehicle.kind === 'monoplace' ? 'Une monoplace n’a pas de portes.' : 'Sur ce modèle, les portes ne sont pas des pièces séparées : je ne peux pas les ouvrir.';
    if (c.thing) { stop(); const o = c.thing; if (!(await orb.car({ kind: 'objet', seed: o.id, color: c.color, again: c.again }))) return `Je n’arrive pas à ouvrir ${o.name}.`; return c.color && !orb.paintable ? `Voilà ${o.name}, mais je ne sais pas quelle partie repeindre.` : `Voilà ${o.name}.`; }
    if (c.things) { stop(); let i = 0; const go = () => orb.car({ kind: 'objet', seed: mine[i].o.id }); await go(); if (mine.length > 1) tour = setInterval(() => { if (!orb.vehicle || ++i >= mine.length) return stop(); go(); }, 10000); return mine.length > 1 ? 'Voilà tes objets, l’un après l’autre.' : `Voilà ${mine[0].o.name}.`; }
    if (c.keep) { stop(); return 'Je la garde.'; }
    if (c.all) { stop(); let i = 0; const at = FLEET.indexOf(c.kind), go = () => orb.car(spec({ kind: FLEET[(at + i) % FLEET.length] })); if (!(await go())) return NOCAR; tour = setInterval(() => { if (!orb.vehicle || ++i >= FLEET.length) return stop(); go(); }, 8000); return 'C’est parti, je te fais défiler toutes les voitures du garage.'; }
    stop(); const s = c.paint ? c : spec(c); if (!(await orb.car({ kind: s.kind, color: s.color, seed: s.seed }))) return NOCAR;
    if (c.paint) return orb.paintable ? 'Et voilà.' : 'Je ne sais pas quelle partie repeindre sur cet objet.'; const say = `${RIDES[s.kind]}${c.color ? `, en ${SAID[c.color] || c.color}` : ''}`;
    return c.brand ? `Je ne copie pas les modèles de marque, mais voilà ${say}, dessinée pour toi.`.replace(/dessinée(?= pour toi)/, /^une/.test(say) ? 'dessinée' : 'dessiné') : `Voilà ${say}.`;
  }
  // La première de chaque type est le modèle de base, les suivantes sont des variantes, chaque fois différentes
  function spec(c) { const kind = c.kind || FLEET[lastRide = lastRide < 0 ? FLEET.indexOf('supercar') : (lastRide + 1) % FLEET.length], seed = built[kind] = (built[kind] ?? -1) + 1, hues = Object.keys(HUES); lastRide = FLEET.indexOf(kind); return { kind, seed, color: c.color || (seed ? hues[(seed * 5 + lastRide * 3) % hues.length] : cars.KINDS[kind].color) }; }
  const NOCAR = 'Je n’arrive pas à afficher les voitures sur ce téléphone.';

  // « dessine-moi un dragon », « crée une image de… » : dans l'espace Images. Le texte d'origine est gardé, avec ses accents.
  const PICTURE = 'images?|photos?|illustrations?|dessins?|peintures?|affiches?|posters?|logos?|fonds? d.[ée]crans?|pictures?|drawings?';
  const DRAW = new RegExp(`^(?:(?:ok|bon|allez|oryon|orion|stp|s.il te pla[iî]t|tu peux|peux[- ]tu|est[- ]ce que tu peux|je veux que tu|can you|please)[ ,]+)*(?:(?:me |m.)?(?:dessine[rsz]?|peins|peindre|draw)(?:[- ](?:moi|nous|me))? (?:${PICTURE}[ ,:]+(?:de |d.|du |des |of )?)?|(?:me )?(?:g[ée]n[èée]re[rsz]?|cr[ée]{1,2}[rsz]?|fai[ts]|faire|fabrique[rsz]?|imagine[rsz]?|generate|create|make)(?:[- ](?:moi|nous|me))? (?:une?|des|an?|the)? ?(?:nouvelle |belle |petite )?(?:${PICTURE})(?: (?:de |d.|du |des |avec |of |with )|[ ,:]+(?:de |d.)?))(.{2,})$`, 'i');
  function imageOf(text) {
    const t = text.trim().replace(/[’`]/g, "'").replace(/\s+/g, ' '), m = t.match(DRAW), n = flat(text);
    if (m && !/\b(?:tableau|sch[ée]ma|diagramme|graphique|plan|code|script|fonction)\b/i.test(m[1].slice(0, 25)) && !/^(?:(?:mieux|bien|pas|plus|comment|quoi|ça)\b|\W)/i.test(m[1])) { const kind = t.slice(0, t.length - m[1].length).match(new RegExp(`(${PICTURE})[ ,:]+(?:de |d.|du |des |avec |of |with )?$`, 'i')), lead = kind && !/^(?:image|picture)/i.test(kind[1]) ? kind[0].replace(/[ ,:]+$/, ' ') : ''; return { body: '', image: (lead + m[1]).replace(/[ ,]*(?:s'il te pla[iî]t|stp|please)?[ .!?]*$/i, '').trim(), alone: true }; }
    if (/^(?:(?:ok|bon|allez|maintenant|oryon|orion|tu peux) )*(?:ouvre[rsz]?|ouvrir|passe[rsz]?|va|affiche[rsz]?|montre[rsz]?|open)(?: (?:moi|toi|en|dans|sur|a|la|le|l))* ?(?:partie|mode|espace|page|onglet) (?:des |d |de )?(?:images?|dessins?)(?: (?:stp|maintenant))*$/.test(n)) return { body: '', image: '', alone: true };
    return null;
  }

  // { body } : astre à mettre au centre, '' pour revenir au noyau. alone : rien d'autre n'est demandé dans la phrase.
  function order(text) {
    const n = flat(text), up = orb.body, ride = orb.vehicle; let m;
    // « lance la démo », « montre-moi une démonstration de tout ce que tu sais faire »
    if ((m = n.match(/^(?:(?:ok|bon|allez|vas y|oryon|orion|stp|tu peux|peux tu|est ce que tu peux) )*(?:(?:relance|lance|demarre|commence|joue|affiche|montre|fai[st]?|faire|start|play|show|arrete|stop|stoppe|coupe|quitte)[rsz]? )?(?:(?:moi|nous|me|toi|en|la|le|une|ta|the|a) )*(?:demo|demonstration|visite guidee)(?: (?:complete|generale|de tout|de l ia|de l appli|de l application|de toute l ia|de toi|d oryon|de tout ce que tu (?:sais|peux) faire|de ce que tu (?:sais|peux) faire|stp|s il te plait|maintenant|please))*$/))) return { body: '', demo: !/\b(?:arrete|stop|stoppe|coupe|quitte)[rsz]?\b/.test(n), alone: true };
    const plug = globalThis.plugins?.order(text); if (plug) return { body: '', ...plug };
    const pic = imageOf(text); if (pic) return pic;
    const song = tune.order(text); if (song && !((up || ride) && /^volume/.test(song.music.do) && /^(?:monte|descend)/.test(n) && !/son|volume|musique/.test(n))) return song;
    if (/^(?:(?:ok|bon|allez|maintenant|oryon|orion|tu peux) )*(?:ouvre[rsz]?|ouvrir|passe[rsz]?|va|affiche[rsz]?|montre[rsz]?|lance[rsz]?|active[rsz]?|open|met[st]?(?: toi)?)(?: (?:moi|toi|en|dans|sur|a|la|le|l))* ?(?:partie|mode|espace|page|onglet)? ?(?:code|codage|coder)(?: (?:stp|s il te plait|maintenant))*$/.test(n) && /partie|mode|espace|page|onglet|coder|^(?:passe|va|open)/.test(n)) return { body: '', code: true, alone: true };
    if (n.length > 300 || /\bne (?:me )?(?:fai|montre|affiche|passe|va)/.test(n)) return null;
    const alone = (m) => LEAD.test(n.slice(0, m.index).trim()) && NOISE.test((m.at(-1) || '').trim());
    if ((m = n.match(HIDE)) || ((up || ride) && (m = n.match(BACK)))) return { body: '', named: WORDS[m.length > 2 && m[1]], alone: alone(m) };
    if ((m = n.match(RUN))) return { body: 'soleil', tour: true, alone: alone(m) };
    if ((m = n.match(SYSTEM)) && alone(m)) return { body: 'soleil', system: true, alone: true };
    if ((m = n.match(SHOW)) && (alone(m) || !/\b(?:passe[rsz]?|va|aller|allons|direction|change[rsz]?|go|met[ts]?|devien[st]|devenir)\b/.test(m[0].split(' ')[0]))) return { body: WORDS[m[1]], alone: alone(m) };
    if (city.at && /^(?:(?:ok|et|maintenant|bon|allez) )*(?:reviens|revenir|retour|sors|sortir|remonte|quitte|p?rend[st]? du recul|vue d ensemble|retourne|montre moi la terre|ferme)\b/.test(n)) return { body: 'terre', back: true, alone: true };
    const doors = ride && n.match(/^(?:(?:ok|et|maintenant|tu peux|vas y|allez|oryon|orion|please) )*(ouvre[rsz]?|ouvrir|ouvres|open|referme[rsz]?|ferme[rsz]?|close)(?: (?:moi|lui|toutes?|les|la|ses|sa|l|the|her|its|voiture|de))* (?:portes?|portieres?|doors?)(?: (?:de|la|voiture|stp|s|il|te|plait|maintenant|du|bolide))*$/); if (doors) return { car: { doors: /^(?:ouv|open)/.test(doors[1]) }, alone: true };
    const step = (up || ride) && moves(n, ride); if (step) return step;
    if (tour && ride && /^(?:(?:ok|oui|attends) )*(?:stop|pause|arrete(?: toi| la)?|(?:garde|reste sur|j aime bien|je veux) (?:celle|celui|la|cette voiture)(?: (?:ci|la))?)$/.test(n)) return { car: { keep: true }, alone: true };
    const auto = thingOf(n) || carOf(n); if (auto) return auto;
    const deep = up || IN3D.test(n) || ENTER.test(n) ? into(n) : null; if (deep) return deep;
    const sights = tourOf(n); if (sights) return sights;
    const spot = towns(n) || whereTo(n); if (spot) return spot;
    if (up && (m = n.match(NEXT))) { const i = TOUR.indexOf(up === 'lune' ? 'terre' : up), back = /prec|avant|prev/.test(m[1]); return { body: TOUR[(i + (back ? TOUR.length - 1 : 1)) % TOUR.length], alone: true }; }
    if (up && (m = n.match(BARE))) return { body: WORDS[m[1]], alone: true };
    return null;
  }
  const stop = () => { clearInterval(tour); tour = null; };
  async function apply(o) {
    if (o.code) { views.go('code'); return ''; }
    if (o.music) return tune.run(o.music); 
    if (o.image != null) { views.go('image').then(() => o.image && painter.create(o.image)); return ''; }
    if (o.sights) return visitAll(o.sights);
    if (o.dive) return (await dive(o.dive)) ? `Voilà ${o.dive.s || o.dive.n}${o.dive.mon ? '' : ' en 3D'}.` : OFFLINE;
    if (o.back) { city.leave(); return ''; }
    if (o.move && city.at) { city.move(o.move); return ''; }
    if (o.place?.c && city.at && !o.towns) { const p = o.place; return (await dive(p)) ? `Voilà ${p.s || p.n}.` : OFFLINE; } // déjà en 3D : on change de ville
    diving++; city.leave();
    if (o.move) { if (o.move === 'in' || o.move === 'out') orb.zoom(o.move === 'in' ? 1.8 : 1 / 1.8); else orb.fling(o.move[0] * 700, o.move[1] * 700); return ''; }
    if (o.car) { wanted = ''; orb.marks([]); return park(o.car); }
    stop(); const was = orb.body || orb.vehicle, over = orb.place;
    if (o.towns === '') { wanted = ''; orb.marks([]); return 'C’est fait.'; }
    if (o.place) {
      const p = o.place; if (!(await orb.show(p.r ? (o.towns === 'villes' || (!o.towns && over && !p.c && wanted === 'villes') ? { ...p, w: p.w * 0.66, near: 11 } : o.one && over?.n === p.n ? over : p) : { ...p, inside: p.w <= 7 ? countryAt(p.x, p.y) : null }))) return 'Je n’arrive pas à afficher la Terre sur ce téléphone.';
      wanted = o.towns || (over && !p.c ? wanted : ''); orb.marks(marksFor(wanted, p)); // en passant d'un pays à l'autre, on garde les villes affichées
      if (!o.towns) return `Voilà ${p.s || p.n}.`;
      const cap = o.one && caps[p.k]; if (o.one) return cap ? cap.say || `La capitale ${of(p)}, c’est ${cap.n}.` : `Je ne connais pas la capitale ${of(p)}.`;
      return p === WORLD ? `Voilà les ${o.towns} du monde.` : o.towns === 'villes' ? `Voilà les grandes villes ${inside(p)}.` : p.r ? `Voilà la capitale ${of(p)}.` : `Voilà les capitales ${inside(p)}.`;
    }
    wanted = ''; orb.marks([]);
    if (!(await orb.planet(o.body))) return 'Je n’arrive pas à afficher les planètes sur ce téléphone.';
    if (!o.body) return was ? 'C’est fait.' : 'Aucune planète n’est affichée.';
    if (o.tour) { let i = 0; tour = setInterval(() => { if (++i >= TOUR.length) { stop(); orb.planet('terre'); } else orb.planet(TOUR[i]); }, 9000); return 'C’est parti pour le tour du système solaire.'; }
    if (o.system) return 'Voilà le système solaire.';
    return was === o.body && !over ? `On y est déjà : ${LABEL[o.body]}.` : `Voilà ${LABEL[o.body]}.`;
  }
  // À la souris : choisir une planète autour, ou un pays sur la Terre
  async function go(body) { stop(); diving++; wanted = ''; orb.marks([]); await orb.planet(body); }
  async function visit(lat, lon) {
    const p = countryAt(lon, lat, true); if (!p || (orb.place?.n === p.n && !orb.place.moved)) return; stop();
    if (await orb.show(wanted === 'villes' ? { ...p, w: p.w * 0.66, near: 11 } : p)) orb.marks(wanted ? marksFor(wanted, p) : [{ n: p.n, y: p.y, x: p.x, title: true }]);
  }
  // ---------- villes ----------
  let towns_ = [], diving = 0, seen = null;
  function closest(lat, lon) { // la ville connue la plus proche, sinon l'endroit visé
    let best = null, d = 1; const c = Math.cos(lat * Math.PI / 180);
    const away = (p) => Math.hypot(p.y - lat, (p.x - lon) * c);
    for (const [least, reach] of [[100, 0.5], [20, 0.4], [0, 0.3]]) { d = reach; for (const p of towns_) if ((p.p || 0) >= least && away(p) < d) { d = away(p); best = p; } if (best) break; } // une grande ville si possible
    return best || { n: 'cet endroit', y: lat, x: lon };
  }
  // Descend dans une ville en 3D, en passant par le globe. Renvoie faux si la carte ne se charge pas.
  async function dive(p) {
    const mine = ++diving; stop(); city.warm();
    if (!city.at) {
      const full = { n: p.n, y: p.y, x: p.x, w: 3, c: 1, near: 13.5, k: p.k }; if (!(await orb.show({ ...full, inside: countryAt(p.x, p.y) }))) return false;
      orb.marks([{ n: p.n, y: p.y, x: p.x, main: true }]);
      const t = performance.now(); while (!orb.settled && performance.now() - t < 5500) await new Promise((r) => setTimeout(r, 100)); if (mine !== diving) return true;
    }
    else { orb.show({ n: p.n, y: p.y, x: p.x, w: 3, c: 1, near: 13.5, k: p.k, inside: countryAt(p.x, p.y) }); orb.marks([{ n: p.n, y: p.y, x: p.x, main: true }]); } // le globe suit, pour le retour
    if (await city.enter(p)) return true;
    const h = document.getElementById('hint'), before = h.textContent; h.textContent = OFFLINE; setTimeout(() => { if (h.textContent === OFFLINE) h.textContent = before === OFFLINE ? '' : before; }, 6000); return false;
  }
  const OFFLINE = 'Impossible de charger la ville en 3D. Vérifie ta connexion Internet.';
  // Plus on s'approche de la Terre, plus il y a de villes
  function reveal() {
    if (typeof document === 'undefined' || document.hidden || city.at) return; const v = orb.view;
    if (!v || v.size < 3 || wanted) { if (seen && !wanted) orb.marks([]); seen = null; return; }
    if (v.busy) { if (seen) seen.size = 0; return; }
    const reach = Math.min(60, 110 / v.size), here = { y: v.lat, x: v.lon };
    if (seen && Math.abs(Math.log(v.size / seen.size)) < 0.1 && near(here, seen, reach * 0.12)) return;
    const o = orb.place, main = o?.c ? { n: o.n, y: o.y, x: o.x, main: true } : null, list = main ? [main] : [], gap = reach * 0.055, own = o?.r && !o.moved ? o.k : countryAt(v.lon, v.lat, true)?.k;
    if (own && !main) { const top = capital(own); if (top && near(here, top, reach)) list.push(top); }
    // Le pays qu'on regarde d'abord, bien rempli, puis quelques grandes villes autour
    for (const [mine, most, space] of [[true, 24, gap], [false, 32, gap * 2.4]]) for (const c of towns_) { if (list.length >= most) break; if ((c.k === own) === mine && near(here, c, reach) && !list.some((q) => near(q, c, space))) list.push({ n: c.n, y: c.y, x: c.x, k: c.k }); }
    seen = { ...here, size: v.size }; orb.marks(list);
  }
  if (typeof window !== 'undefined') setInterval(reveal, 350);
  // « montre-moi Paris en 3D », « entre dans la ville », « visite Lyon », « montre les immeubles »
  const IN3D = /\b(?:en|in|version|vue)? ?(?:3 ?d|trois d|trois dimensions|relief)\b/, ENTER = /^(?:(?:ok|et|maintenant|tu peux|vas y) )*(?:entre[rsz]?|visite[rsz]?|descend[sr]?e?|plonge[rsz]?|survole[rsz]?|promene[rsz]?(?: moi| toi)?|balade[rsz]?(?: moi| toi)?|(?:montre[rsz]?|affiche[rsz]?|voir)(?: moi)? (?:les |ses |des )?(?:immeubles|batiments|buildings|rues|maisons))\b(.*)/;
  function into(n) {
    const flat3 = n.replace(IN3D, ' ').replace(/ +/g, ' ').trim(), m = n.match(ENTER), here = city.at || orb.place;
    if (flat3 === n && !m) return null; if (m && flat3 === n && /descend|plonge/.test(m[0].split(' ')[0]) && !/^ (?:dans|sur|a|vers|en)\b/.test(m[1])) return null;
    let rest = m ? m[1].trim() : flat3.replace(GO, ' ').replace(/ +/g, ' ').trim(); rest = rest.replace(IN3D, ' ').trim();
    const words = rest.split(' ').filter(Boolean), hit = words.length && find(words); let p = hit && (ON_MAP.test(hit[1]) || !m && /^(?:et|puis) /.test(hit[1])) ? hit[0] : null;
    if (!p && here && (!rest || /^(?:(?:dans|la|le|les|ville|cette|dedans|de|du|a|au|y|ici|ca|stp|s|il|te|plait) ?)*$/.test(rest))) p = here;
    if (!p) return null; if (p.r || p.z) { const k = caps[p.k]; if (!k) return null; p = { ...k, n: k.n.replace(/^la C/, 'C'), c: 1, k: p.k }; } // un pays : sa capitale
    return { body: 'terre', dive: p, alone: !hit || ON_MAP.test(hit[1]) };
  }
  // « montre-moi les monuments (de Paris) » : la visite, l'un après l'autre
  function tourOf(n) {
    const m = n.match(/\bmonuments\b(.*)/); if (!m) return null; const before = n.slice(0, m.index).trim(); if (!before.match(GO) && !ENTER.test(n) && !/^(?:(?:et|les|visite|voir|ses|des) ?)*$/.test(before)) return null;
    const words = m[1].trim().split(' ').filter(Boolean), hit = words.length ? find(words) : null; if (words.length && !(hit && ON_MAP.test(hit[1])) && !/^(?:(?:en|3d|de|la|cette|ville|ici|d|stp) ?)*$/.test(m[1].trim())) return null;
    let p = hit ? hit[0] : city.at || orb.place; if (!p) return null; if (p.r) { const k = caps[p.k]; if (!k) return null; p = { ...k, c: 1, k: p.k }; }
    return { body: 'terre', sights: p, alone: true };
  }
  async function visitAll(p) {
    const list = monuments.near(p.x, p.y, 18); if (!list.length) return `Je n’ai pas encore de monument modélisé ici.`; const as = (m) => ({ n: m.n, s: m.s, x: m.x, y: m.y, w: 3, c: 1, mon: m });
    if (!(await dive(as(list[0])))) return OFFLINE; const mine = diving; let i = 0;
    if (list.length > 1) tour = setInterval(() => { if (mine !== diving || !city.at || ++i >= list.length) return stop(); city.enter(as(list[i])); }, 13000);
    return list.length > 1 ? `Voilà les monuments ${/^[AEIOUYÉÈÎÔ]/i.test(p.n) ? 'd’' : 'de '}${p.mon ? 'la ville' : p.n}.` : `Voilà ${list[0].s || list[0].n}.`;
  }
  // « zoome », « dézoome », « tourne à gauche », « plus au nord »
  const MOVES = { gauche: [1, 0], ouest: [1, 0], left: [1, 0], droite: [-1, 0], est: [-1, 0], right: [-1, 0], haut: [0, 1], nord: [0, 1], up: [0, 1], monte: [0, 1], bas: [0, -1], sud: [0, -1], down: [0, -1], descend: [0, -1], descends: [0, -1] };
  const MORE = '(?: (?:encore|plus|un|peu|beaucoup|toi|la|dessus|fort|stp|s il te plait|maintenant|fois|autre|planete))*';
  const IN = new RegExp(`^(?:(?:ok|et|encore|vas y|re) )*(?:re ?)?(?:zoome[rsz]?|zoom|zoom in|rapproche[rsz]?|approche[rsz]?|plus pres|agrandi[st]?|grossi[st]?)${MORE}$`);
  const OUT = new RegExp(`^(?:(?:ok|et|encore|vas y|re) )*(?:de ?zoo?me?[rsz]?|zoom out|recule[rsz]?|eloigne[rsz]?|plus loin)${MORE}$`);
  const SIDE = /^(?:(?:ok|et|encore|vas y|maintenant|un peu|plus) )*(?:(?:tourne[rsz]?|va|vas|bouge[rsz]?|deplace[rsz]?|glisse[rsz]?|go|turn|move)(?: toi| la| planete| terre| un| peu| plus| encore)* )?(?:(?:a|au|vers|en|plus|la|le|l|to|the) )*(gauche|ouest|left|droite|est|right|haut|nord|up|bas|sud|down|monte|descends?)(?: (?:encore|un|peu|plus|stp))*$/;
  function moves(n, ride) {
    if (IN.test(n)) return { move: 'in', alone: true }; if (OUT.test(n) && (ride || !orb.place || city.at)) return { move: 'out', alone: true };
    const m = n.match(SIDE); return m ? { move: MOVES[m[1]], alone: true } : null;
  }
  // Applique l'ordre et renvoie ce qu'il faut en dire, ou null si la phrase n'en contient pas.
  async function run(text) { const o = order(text); return o && { say: await apply(o) }; }
  const note = (o) => (o.music ? 'La demande de musique vient d’être faite.' : o.image != null ? 'L’espace Images vient de s’ouvrir.' : o.code ? 'L’espace Coder vient de s’ouvrir.' : o.car?.thing || o.car?.things ? `L’écran affiche maintenant ${o.car.thing ? `l’objet 3D « ${o.car.thing.name} »` : 'les objets 3D'} de l’utilisateur. C’est déjà fait : réponds au reste de la demande.` : o.car ? `L’écran affiche maintenant ${o.car.all ? 'des voitures, l’une après l’autre' : 'une voiture en 3D'}, un dessin original et non un modèle de marque. C’est déjà fait : réponds au reste de la demande.` : o.sights ? 'L’écran fait visiter les monuments de la ville en 3D. C’est déjà fait : réponds au reste de la demande.' : o.dive ? `L’écran affiche maintenant ${o.dive.s || o.dive.n} en 3D, avec ses immeubles. C’est déjà fait : réponds au reste de la demande.` : o.back ? 'La vue est revenue au globe.' : o.move ? 'La vue vient de bouger comme demandé.' : o.towns === '' ? 'Les villes viennent d’être retirées du globe. C’est déjà fait : réponds au reste de la demande.' : o.towns ? `L’écran affiche maintenant ${o.towns === 'villes' ? 'les grandes villes' : o.one ? 'la capitale' : 'les capitales'} ${o.place === WORLD ? 'du monde' : of(o.place)} sur le globe terrestre${o.one && caps[o.place.k] ? ` (${caps[o.place.k].say || caps[o.place.k].n})` : ''}. C’est déjà fait : réponds au reste de la demande.` : o.place ? `L’écran survole maintenant ${o.place.s || o.place.n} sur le globe terrestre. C’est déjà fait : réponds au reste de la demande.` : o.body ? `L’écran vient d’afficher ${o.tour || o.system ? 'le système solaire' : LABEL[o.body] + ', avec les planètes du système solaire en orbite autour'}. C’est déjà fait : réponds au reste de la demande.` : 'Les planètes viennent de disparaître de l’écran, la sphère d’énergie est revenue. C’est déjà fait : réponds au reste de la demande.');
  return { apply, FLEET, things, display, order, run, note, load, go, visit, dive, closest };
})();
if (typeof module !== 'undefined') module.exports = scene;
