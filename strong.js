// Les modèles gratuits et puissants proposés d'office : Google, Groq et OpenRouter. Le même fichier sert sur le PC et sur le téléphone.
// Chaque service a sa clé, gratuite. Les trois parlent le même langage (chat/completions).
const strong = (() => {
  const OPEN = (typeof EDITION !== 'undefined' ? EDITION : typeof require === 'function' ? require('./edition.js') : {}).public; // Google réserve son offre gratuite à un usage personnel en Europe
  const VIA = {
    gemini: { name: 'Google', what: 'Gemini 4, le meilleur gratuit', url: 'https://generativelanguage.googleapis.com/v1beta/openai', key: /^(?:AIza[\w-]{30,60}|AQ\.[\w.-]{20,200})$/, test: '/models', site: 'https://aistudio.google.com/apikey' },
    openrouter: { name: 'OpenRouter', what: 'GLM 5.3, Gemma 4, Flint, et les payants', url: 'https://openrouter.ai/api/v1', key: /^sk-or-[\w-]{20,200}$/, test: '/key', site: 'https://openrouter.ai/keys' },
    groq: { name: 'Groq', what: 'GPT-OSS, très rapide', url: 'https://api.groq.com/openai/v1', key: /^gsk_[\w-]{20,200}$/, test: '/models', site: 'https://console.groq.com/keys' },
  };
  if (OPEN) delete VIA.gemini;
  const EVERY = [
    { id: 'gemini/gemini-4-hydrogen', name: 'Gemini 4', about: 'Le plus fort, environ 20 par jour', eyes: true },
    { id: 'gemini/gemini-3.5-flash-lite', name: 'Gemini Flash-Lite', about: 'Rapide, jusqu’à 500 par jour', eyes: true },
    { id: 'z-ai/glm-5.3:free', name: 'GLM 5.3', about: 'Très fort, code compris' },
    { id: 'groq/openai/gpt-oss-120b', name: 'GPT-OSS', about: 'Très rapide, messages courts' },
    { id: 'google/gemma-4-31b-it:free', name: 'Gemma 4', about: 'Fiable, lit les images', eyes: true },
    { id: 'recursive/flint-v1.1:free', name: 'Flint 1.1', about: 'Pour le code, en secours' },
  ];
  const LIST = EVERY.filter((m) => !OPEN || !m.id.startsWith('gemini/'));
  const via = (id) => /^(gemini|groq)\//.exec(id)?.[1] || 'openrouter', raw = (id) => id.replace(/^(?:gemini|groq)\//, ''), full = (id) => (via(id) === 'openrouter' ? 'openrouter/' + id : id), get = (id) => LIST.find((m) => m.id === id), has = (id) => !!get(id), bare = (id) => String(id || '').replace(/:free$/, ''), keyOf = (k) => Object.keys(VIA).find((v) => VIA[v].key.test(k)) || '';
  // Le corps de la demande, selon le service. Sur OpenRouter, un modèle gratuit saturé passe la main aux autres d'OpenRouter.
  function body(id, { pictured, code, fast, max = 8000 } = {}) {
    const v = via(id), model = raw(id); if (v === 'gemini') return { model, max_tokens: max, ...(fast && { reasoning_effort: 'low' }) }; if (v === 'groq') return { model, max_tokens: Math.min(max, 2000), ...(fast && { reasoning_effort: 'low' }) };
    const mine = LIST.map((m) => m.id).filter((x) => via(x) === 'openrouter' && x !== id); return { model, ...(has(id) && !pictured && { models: [id, ...(code ? mine.reverse() : mine)] }), usage: { include: true }, max_tokens: max };
  }
  // Groq n'accepte que de petites demandes : on garde les consignes et la fin de la discussion
  function fit(id, list) { if (via(id) !== 'groq') return list; const size = (m) => (typeof m.content === 'string' ? m.content.length : 0), head = list.filter((m) => m.role === 'system').map((m) => ({ ...m, content: m.content.slice(0, 9000) })), out = []; let left = 15000 - head.reduce((n, m) => n + size(m), 0); for (const m of list.filter((x) => x.role !== 'system').reverse()) { if (out.length && size(m) > left) break; out.unshift(size(m) > left ? { ...m, content: m.content.slice(-Math.max(1000, left)) } : m); left -= size(m); } return [...head, ...out]; }
  const real = (id, used) => (via(id) === 'openrouter' && has(id) && used && !bare(used).startsWith(bare(id)) ? LIST.find((m) => via(m.id) === 'openrouter' && bare(used).startsWith(bare(m.id)))?.id || '' : ''); // celui qui a vraiment répondu, si ce n'est pas celui demandé
  // Un message clair, et jusqu'à quand laisser ce modèle tranquille
  function trouble(status, text, id) {
    const v = via(id), V = VIA[v].name, now = Date.now(), t = String(text || ''), day = /per.?day|daily|PerDay|RPD|TPD|tokens per day/i.test(t), next = new Date(now); next.setUTCHours(v === 'gemini' ? 8 : 24, 5, 0, 0); if (next <= now) next.setUTCDate(next.getUTCDate() + 1);
    if (v === 'openrouter' && /data policy|privacy|training/i.test(t)) return { text: 'Ton compte OpenRouter bloque les modèles gratuits. Autorise-les sur openrouter.ai/settings/privacy, puis réessaie.', until: now + 12e4, all: true };
    if (status === 429 && day) return { text: `Tu as utilisé tes demandes gratuites d’aujourd’hui chez ${V}${v === 'gemini' ? ' pour ce modèle' : ''}. Ça repart demain.`, until: +next, all: v === 'openrouter' };
    if (status === 429) return { text: `${V} demande d’attendre une minute.`, until: now + 6e4 }; if (status === 401 || /API key not valid|API_KEY_INVALID|invalid api key/i.test(t)) return { text: `${V} refuse ta clé. Remets-la dans la fenêtre Modèles.`, until: now + 12e4, all: true };
    if (status === 413) return { text: 'Ce message est trop long pour ce modèle.', until: 0 }; if (status === 404) return { text: 'Ce modèle n’est plus disponible.', until: now + 36e5 }; if (status === 0 || status >= 500) return { text: `${V} ne répond pas.`, until: now + 6e4 }; return null;
  }
  const rest = new Map(), tire = (id, t) => { if (t?.until) for (const m of LIST) if (m.id === id || (t.all && via(m.id) === via(id))) rest.set(m.id, t.until); }, awake = (id) => !(rest.get(id) > Date.now()), wake = () => rest.clear();
  // ---------- choix automatique ----------
  // 'code', 'dur' (réfléchir, rédiger, comparer, calculer…) ou 'simple' (bavardage, question courte). before : le message d'avant, pour « continue » ou « plus court ».
  const flat = (t) => String(t || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim();
  const CODE = /\b(?:codes?|coder|scripts?|fonctions?|bugs?|debug\w*|python|javascript|typescript|html|css|php|sql|regex|java|react|node|lua|c\+\+|c#|powershell|batch|bash|json|api|algorithmes?|programmer|compil\w+)\b/, NOTCODE = /\b(?:apprendre|apprends|appris|apprenne|sais|sait|savoir) (?:a )?(?:coder|programmer)\b|\bscripts? (?:de |d |pour )(?:une? |ma |mes |la )?(?:videos?|tiktok|youtube|pub|film|podcast|sketch|theatre)\b|\bcodes? (?:promo|postal|de la route|barres?|wifi|pin|secret|penal|civil|du travail|de reduction|cadeau)\b/g;
  const HARD = /\b(?:expliqu\w+|pourquoi|compar\w+|analys\w+|avantages?|inconvenients?|differences?|calcul\w*|resou\w+|exercices?|problemes?|demontr\w+|equations?|redig\w+|ecri[st]|ecrire|lettres?|mails?|dissertation|resum\w+|tradui\w+|traduction|organis\w+|planifi\w+|planning|programme|itineraire|conseil\w*|strateg\w+|idees?|meilleur\w*|choisir|vaut mieux|comment (?:faire|ca marche|fonctionne|on|je|se)|argument\w*|corrig\w+|reformul\w+|amelior\w+|detaill\w+|en detail|tableau|liste[rz]?|etapes?|fonctionne\w*|consequences?|causes?|prix|tarifs?|abonnement|loi|droits?|visa|budget)\b/, FOLLOW = /^(?:et |mais |non |ok |oui )*(?:continue|encore|plus (?:court|long|simple|de detail|detaille)|moins|refais|recommence|corrige|reformule|developpe|precise|en (?:anglais|francais|espagnol|allemand|italien)|la suite|donne (?:un|des) exemples?|pourquoi)\b/;
  // « Corrige ton jeu », « ajoute une pause » : après du code, c'est encore du code.
  const AGAIN = /\b(?:corrige|repare|ajoute|rajoute|enleve|retire|supprime|change|modifie|remplace|ameliore|refais|reecris|continue|termine|optimise|simplifie|mets|met|bug|bugs|bugue|plante|erreur|(?:marche|fonctionne|demarre) (?:pas|plus)|ton (?:code|script|jeu|programme)|(?:le|la) (?:code|page|jeu|script))\b/;
  // « Fais un jeu de voiture en 3D » : un programme à écrire, même sans le mot « code »
  const VERBE = '(?:fais|fait|faire|fasses?|cree|creer|crees|code|coder|codes|fabrique|fabriquer|developpe|developper|genere|generer|programme|programmer|construis|recree|invente)', ADJ = '(?:(?:petit|petite|mini|vrai|vraie|beau|belle|nouveau|nouvelle|super|gros|grand|simple) )*';
  const JEU = '(?:mini )?jeux?\\b(?! (?:de (?:mots?\\b|societe|role|plateau|cartes a imprimer|des\\b)|concours|d argent|a faire|entre (?:potes|amis)|pour (?:l anniversaire|la soiree)))|clicker|snake|tetris|pong|morpion|pac ?man|flappy(?: bird)?|casse briques?|puissance 4|sudoku|demineur|2048|space invaders?|minecraft|gta|mario|quiz|pendu|memory\\b';
  const LOGI = 'sites?(?: web| internet)?\\b|pages? (?:web|html|internet|d accueil)|appli(?:cation)?s?\\b(?! de (?:peinture|creme))|logiciel|programme(?! (?:de |d )?(?:sport|muscu\\w*|entrainement|revisions?|regime|repas|la semaine|la journee|cours|vacances|voyage))|bot\\b|extension|calculatrice|calculateur|convertisseur|chronometre|minuteur en|todo ?list\\w*|script(?! (?:de |d |pour )(?:une? |ma |mes |la )?(?:videos?|tiktok|youtube|pub|film|podcast|sketch|theatre))';
  const BUILD = new RegExp(`^(?!comment|pourquoi|quel).*\\b${VERBE}(?: (?:moi|nous))? (?:un|une|le|la|mon|ma|l)? ?${ADJ}(?:(?:${JEU}|${LOGI})|(?:scene|monde|labyrinthe|simulateur|course|circuit|parcours|animation)\\b.*\\b(?:3d|three ?js|web|html)\\b)|^(?:(?:ok|oryon|stp|et|bon) )*(?:je (?:veux|voudrais)|j aimerais|il me faut|j ai besoin d) ?(?:un|une) ${ADJ}(?:jeu (?!ps\\d|switch|xbox|video|pc\\b|steam)(?:de|en|ou|avec)\\b(?! (?:societe|cartes|role|mots?\\b))|site (?:web|internet|pour|qui)|script|bot |page web|appli qui|programme qui)`);
  function kind(text, { code, before, spoken, last } = {}) {
    if (code || (/```/.test(last || '') && AGAIN.test(flat(text)))) return 'code'; const n = flat(text), words = n.split(' ').length; if (before && words <= 7 && FOLLOW.test(n)) return kind(before); if (/```/.test(text) || BUILD.test(n) || CODE.test(n.replace(NOTCODE, ' '))) return 'code';
    if (n.length > (spoken ? 200 : 160)) return 'dur'; return HARD.test(n) && words > (spoken ? 5 : 2) ? 'dur' : 'simple';
  }
  // Les modèles à essayer, du meilleur au moins bon. ok : ceux dont on a la clé et qui sont encore gratuits.
  const ORDER = { code: [0, 2, 5, 3, 4, 1], dur: [0, 2, 3, 4, 1, 5], image: [0, 1, 4], simple: [1, 4, 3, 2] }, line = (k, ok = has) => ORDER[k].map((i) => EVERY[i].id).filter((id) => has(id) && ok(id) && awake(id));
  return { VIA, LIST, kind, line, has, get, via, raw, full, keyOf, body, fit, real, trouble, tire, wake };
})();
if (typeof module !== 'undefined') module.exports = strong;
