// Les modèles gratuits et puissants d'OpenRouter, proposés d'office. Le même fichier sert sur le PC et sur le téléphone.
// Un gratuit est parfois saturé : la demande passe alors au suivant de la liste.
const strong = (() => {
  const LIST = [
    { id: 'z-ai/glm-5.3:free', name: 'GLM 5.3', about: 'Pour tout, le plus costaud' },
    { id: 'nvidia/nemotron-3.5-super-vl:free', name: 'Nemotron 3.5', about: 'Rapide, lit les images', eyes: true },
    { id: 'recursive/flint-v1.1:free', name: 'Flint 1.1', about: 'Pour le code' },
  ];
  const has = (id) => LIST.some((m) => m.id === id), eyes = LIST.find((m) => m.eyes).id, bare = (id) => String(id || '').replace(/:free$/, '');
  const ask = (id, pictured) => (has(id) && !pictured ? { model: id, models: [id, ...LIST.map((m) => m.id).filter((x) => x !== id)] } : { model: id });
  const real = (id, used) => (has(id) && used && !bare(used).startsWith(bare(id)) ? LIST.find((m) => bare(used).startsWith(bare(m.id)))?.id || '' : ''); // celui qui a vraiment répondu, si ce n'est pas celui demandé
  const why = (text) => (/data policy|privacy|training/i.test(text) ? 'Ton compte OpenRouter bloque les modèles gratuits. Autorise-les sur openrouter.ai/settings/privacy, puis réessaie.' : /per.?day|daily/i.test(text) ? 'Tu as utilisé toutes tes demandes gratuites d’aujourd’hui sur OpenRouter. Ça repart cette nuit.' : '');
  return { LIST, has, eyes, ask, real, why };
})();
if (typeof module !== 'undefined') module.exports = strong;
