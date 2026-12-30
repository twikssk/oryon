// « Signaler un problème » : un petit rapport à copier et à envoyer. Rien ne part tout seul, et la personne voit tout avant.
// Dedans : version, appareil, réglages techniques, dernières erreurs. Jamais : discussions, fichiers, clés, noms, recherches.
globalThis.signale = (() => {
  const l = [], MAX = 40;
  // On efface tout ce qui pourrait être privé : textes entre guillemets, adresses web détaillées, mails, clés, chemins de l'utilisateur, longues suites
  const propre = (t) => String(t ?? '').replace(/\r/g, '').replace(/https?:\/\/([^\s/?#)"']+)[^\s)"']*/gi, (_, h) => 'https://' + h.replace(/^.*@/, '') + '/…').replace(/«[^»\n]*(?:»|$)/gm, '« … »').replace(/“[^”\n]*(?:”|$)/gm, '“…”').replace(/"[^"\n]{3,}(?:"|$)/gm, '"…"').replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[mail]').replace(/file:\/\/\S*[\\/]/gi, '').replace(/(?:[a-z]:)?[\\/]+(?:Users|home|Utilisateurs)[\\/]+[^\\/\n]+/gi, '~').replace(/\b(?:gh[pousr]_|github_pat_|sk-|gsk_|AIza|hf_|xox[a-z]-|ORYON1\.)[\w.-]+/g, '[clé]').replace(/\b(?=[\w-]*\d)(?=[\w-]*[a-z])[\w-]{24,}\b/gi, '[code]').replace(/[ \t]+/g, ' ').trim().slice(0, 400);
  const note = (o, t) => { const s = propre(t); if (!s) return; const d = l.at(-1); if (d?.t === s) { d.n++; d.at = Date.now(); return; } l.push({ at: Date.now(), o, t: s, n: 1 }); if (l.length > MAX) l.shift(); };
  const dire = (a) => a.map((x) => (x instanceof Error || x?.stack ? `${x.name || 'Erreur'}: ${x.message} ${String(x.stack || '').split('\n').slice(1, 3).map((s) => s.trim()).join(' < ')}` : typeof x === 'string' ? x : typeof x === 'number' ? String(x) : `[${typeof x}]`)).join(' ');
  if (typeof addEventListener === 'function' && typeof document !== 'undefined') {
    const vrai = console.error.bind(console); console.error = (...a) => { note('écran', dire(a)); vrai(...a); };
    addEventListener('error', (e) => { if (e.message) note('écran', `${e.message} (${String(e.filename || '').split('/').pop()}:${e.lineno || 0})`); }); addEventListener('unhandledrejection', (e) => note('écran', dire([e.reason])));
  }
  const heure = (t) => new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  function carte() { try { const g = document.createElement('canvas').getContext('webgl2'), x = g?.getExtension('WEBGL_debug_renderer_info'), n = g ? String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)) : 'absente'; g?.getExtension('WEBGL_lose_context')?.loseContext(); return n.slice(0, 120); } catch { return 'inconnue'; } }
  async function rapport(infos = {}, mot = '') {
    const tous = [...l, ...(infos.journal || [])].sort((a, b) => a.at - b.at).slice(-MAX), lignes = Object.entries({ Version: infos.version, Appareil: infos.appareil || navigator.userAgent.slice(0, 160), Mémoire: infos.memoire, 'Carte graphique': carte(), Fenêtre: `${innerWidth} × ${innerHeight}`, Modèle: infos.modele, Ollama: infos.ollama, 'Mise à jour': infos.maj }).filter(([, v]) => v).map(([k, v]) => `${k} : ${propre(v)}`);
    return ['RAPPORT ORYON', heure(Date.now()), '', ...(mot.trim() ? ['Ce qui s’est passé : ' + mot.trim().slice(0, 1000), ''] : []), ...lignes, '', tous.length ? `Dernières erreurs (${tous.length}) :` : 'Aucune erreur notée.', ...tous.map((e) => `${heure(e.at)} [${e.o}] ${e.t}${e.n > 1 ? ` (${e.n} fois)` : ''}`)].join('\n');
  }
  // La fenêtre, la même sur PC et téléphone. lire : ce que l'appli sait de l'appareil
  function ouvre(lire) {
    const E = (t, x = '', c = '') => { const n = document.createElement(t); n.textContent = x; if (c) n.className = c; return n; }, d = E('dialog'), mot = E('textarea'), vue = E('pre'), msg = E('p', '', 'credit'), bas = E('div', '', 'row'), copie = E('button', 'Copier le rapport', 'primary'), ferme = E('button', 'Fermer'); let infos = {}, seq = 0;
    d.id = 'signale'; d.setAttribute('aria-label', 'Signaler un problème'); mot.maxLength = 1000; mot.rows = 3; mot.placeholder = 'Ce que tu faisais, et ce qui n’a pas marché'; mot.ariaLabel = 'Ce qui s’est passé'; copie.type = ferme.type = 'button'; vue.tabIndex = 0; msg.role = 'status'; msg.textContent = 'Rien n’est envoyé tout seul. Tes discussions, tes fichiers et tes clés n’y sont pas.';
    const refait = async () => { const k = ++seq, t = await rapport(infos, mot.value); if (k === seq) vue.textContent = t; }; mot.oninput = refait; ferme.onclick = () => d.close(); d.onclose = () => d.remove();
    copie.onclick = async () => { await refait(); try { await navigator.clipboard.writeText(vue.textContent); msg.textContent = 'C’est copié. Colle-le dans ton message.'; } catch { const r = document.createRange(); r.selectNodeContents(vue); getSelection().removeAllRanges(); getSelection().addRange(r); msg.textContent = 'Sélectionné : copie-le à la main.'; } };
    bas.append(ferme, copie); d.append(E('h2', 'Signaler un problème'), mot, vue, msg, bas); document.body.append(d); d.showModal(); refait(); Promise.resolve(lire()).then((i) => { infos = i || {}; refait(); }).catch(() => {});
  }
  return { note, propre, rapport, ouvre, dire, get liste() { return l; } };
})();
if (typeof module !== 'undefined') module.exports = globalThis.signale;
