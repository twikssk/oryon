// Les modèles gratuits et puissants d'OpenRouter, proposés d'office. Le même fichier sert sur le PC et sur le téléphone.
// Un gratuit est parfois saturé : la demande passe alors au suivant de la liste.
const strong = (() => {
  const LIST = [
    { id: 'z-ai/glm-5.3:free', name: 'GLM 5.3', about: 'Le meilleur : questions difficiles et code' },
    { id: 'google/gemma-4-31b-it:free', name: 'Gemma 4', about: 'Fiable, lit les images', eyes: true },
    { id: 'recursive/flint-v1.1:free', name: 'Flint 1.1', about: 'Pour le code, en secours' },
  ];
  const has = (id) => LIST.some((m) => m.id === id), eyes = LIST.find((m) => m.eyes).id, bare = (id) => String(id || '').replace(/:free$/, '');
  const ask = (id, pictured, code) => (has(id) && !pictured ? { model: id, models: [id, ...(code ? [...LIST].reverse() : LIST).map((m) => m.id).filter((x) => x !== id)] } : { model: id });
  const real = (id, used) => (has(id) && used && !bare(used).startsWith(bare(id)) ? LIST.find((m) => bare(used).startsWith(bare(m.id)))?.id || '' : ''); // celui qui a vraiment répondu, si ce n'est pas celui demandé
  const why = (text) => (/data policy|privacy|training/i.test(text) ? 'Ton compte OpenRouter bloque les modèles gratuits. Autorise-les sur openrouter.ai/settings/privacy, puis réessaie.' : /per.?day|daily/i.test(text) ? 'Tu as utilisé toutes tes demandes gratuites d’aujourd’hui sur OpenRouter. Ça repart cette nuit.' : '');
  // ---------- choix automatique ----------
  // 'code', 'dur' (réfléchir, rédiger, comparer, calculer…) ou 'simple' (bavardage, question courte). before : le message d'avant, pour « continue » ou « plus court ».
  const flat = (t) => String(t || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim();
  const CODE = /\b(?:codes?|coder|scripts?|fonctions?|bugs?|debug\w*|python|javascript|typescript|html|css|php|sql|regex|java|react|node|lua|c\+\+|c#|powershell|batch|bash|json|api|algorithmes?|programmer|compil\w+)\b/, NOTCODE = /\bcodes? (?:promo|postal|de la route|barres?|wifi|pin|secret|penal|civil|du travail|de reduction|cadeau)\b/g;
  const HARD = /\b(?:expliqu\w+|pourquoi|compar\w+|analys\w+|avantages?|inconvenients?|differences?|calcul\w*|resou\w+|exercices?|problemes?|demontr\w+|equations?|redig\w+|ecri[st]|ecrire|lettres?|mails?|dissertation|resum\w+|tradui\w+|traduction|organis\w+|planifi\w+|planning|programme|itineraire|conseil\w*|strateg\w+|idees?|meilleur\w*|choisir|vaut mieux|comment (?:faire|ca marche|fonctionne|on|je|se)|argument\w*|corrig\w+|reformul\w+|amelior\w+|detaill\w+|en detail|tableau|liste[rz]?|etapes?|fonctionne\w*|consequences?|causes?|prix|tarifs?|abonnement|loi|droits?|visa|budget)\b/, FOLLOW = /^(?:et |mais |non |ok |oui )*(?:continue|encore|plus (?:court|long|simple|de detail|detaille)|moins|refais|recommence|corrige|reformule|developpe|precise|en (?:anglais|francais|espagnol|allemand|italien)|la suite|donne (?:un|des) exemples?|pourquoi)\b/;
  function kind(text, { code, before, spoken } = {}) {
    if (code) return 'code'; const n = flat(text), words = n.split(' ').length; if (before && words <= 7 && FOLLOW.test(n)) return kind(before); if (/```/.test(text) || CODE.test(n.replace(NOTCODE, ' '))) return 'code';
    if (n.length > (spoken ? 200 : 160)) return 'dur'; return HARD.test(n) && words > (spoken ? 5 : 2) ? 'dur' : 'simple';
  }
  const best = (k, ok = has) => { const l = { code: [0, 2, 1], dur: [0, 1, 2], image: [1], simple: [1, 0, 2] }[k].map((i) => LIST[i].id).filter(ok); return l[0] || ''; };
  return { LIST, kind, best, has, eyes, ask, real, why };
})();
if (typeof module !== 'undefined') module.exports = strong;
