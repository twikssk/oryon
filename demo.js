// « Lance la démo » : visite guidée, racontée à voix haute. Rien n'est enregistré ni envoyé à un modèle, et ça marche sans clé.
globalThis.demo = (() => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), box = $('demo'); let run = 0;
  const EXAMPLE = { ask: 'Comment on dit « est-ce que la chambre est encore libre ? » en anglais ?', text: '> Hi, is the room still available?\n\nEt si on te dit oui, réponds : **Great, can I come and see it today?**' };
  const home = () => { current = null; draw(); }, go_ = (t) => () => scene.apply(scene.order(t));
  async function chat(mine) { current = { id: 'demo', title: 'Démo', at: 0, messages: [{ role: 'user', content: EXAMPLE.ask }, { role: 'assistant', content: '' }] }; draw(); const m = current.messages[1], n = $('messages').lastElementChild; fill(n, m, true); await wait(900); for (let i = 0; i <= EXAMPLE.text.length && mine === run; i += 3) { m.content = EXAMPLE.text.slice(0, i); fill(n, m, true); down(); await wait(28); } if (mine === run) { m.content = EXAMPLE.text; fill(n, m); down(); } }
  const STEPS = [
    { say: () => `Salut, moi c’est ${settings.name}. Installe-toi, je te montre ce que je sais faire.`, min: 4000 },
    { say: 'Tu me parles ou tu m’écris, et j’affiche ce que tu veux. Par exemple, la Terre.', do: go_('fais apparaître la terre'), min: 8000 },
    { say: 'Je peux survoler un pays, avec ses grandes villes. Ici, la Nouvelle-Zélande.', do: go_('montre-moi les villes de Nouvelle-Zélande'), min: 8500 },
    { say: 'Il y a aussi tout le système solaire. Tourne les planètes au doigt, et pince pour zoomer.', do: go_('montre-moi Saturne'), min: 8000 },
    { say: 'Je réponds à tes questions, je traduis, et je lis tes photos.', do: async () => { await scene.go(''); await wait(600); chat(run); }, min: 9500 },
    { say: 'Tes discussions sont rangées ici. Tu cherches, tu épingles, tu supprimes.', do: () => { home(); drawer(true); }, min: 6500, end: () => drawer(false) },
    { say: 'J’ai aussi un espace pour coder. Tu demandes un script, et tu copies le résultat.', do: () => go('code'), min: 7000 },
    { say: 'Et là, tu décris une image, et je la crée.', do: () => go('image'), min: 6000 },
    { say: 'Voilà pour la visite. Maintenant, à toi de jouer. Demande-moi ce que tu veux !', do: () => go('chat'), min: 5000 },
  ];
  async function voice(text) { const t = performance.now(); try { speak(text); } catch (e) { console.error(e); } while (speaking && performance.now() - t < 14000) await wait(120); if (speaking) hush(); }
  async function start() {
    if (busy || painting || moving || !box.hidden) return; const mine = ++run; document.querySelectorAll('dialog[open]').forEach((d) => d.close()); drawer(false); if (at !== 'chat') await go('chat'); home(); hint(''); document.activeElement?.blur(); document.body.classList.add('demo'); box.hidden = false; $('demoBar').replaceChildren(...STEPS.map(() => el('i')));
    let awake = null; try { awake = await navigator.wakeLock?.request('screen'); } catch { /* sans importance */ }
    for (const [i, s] of STEPS.entries()) { const text = typeof s.say === 'function' ? s.say() : s.say; $('demoText').textContent = text; [...$('demoBar').children].forEach((b, k) => { b.className = k < i ? 'done' : k === i ? 'now' : ''; }); Promise.resolve().then(() => s.do?.()).catch((e) => console.error('démo', e)); await Promise.all([voice(text), wait(s.min)]); if (mine !== run) break; await s.end?.(); await wait(350); if (mine !== run) break; }
    awake?.release?.().catch?.(() => {}); if (mine === run) finish();
  }
  async function finish(cut) { if (box.hidden) return; run++; box.hidden = true; document.body.classList.remove('demo'); hush(); drawer(false); while (moving) await wait(100); if (current?.id === 'demo') home(); if (at !== 'chat') await go('chat'); if (orb.body) await scene.go(''); if (cut) hint('Démo arrêtée.', 2500); }
  $('demoStop').onclick = () => finish(true); return { start, stop: () => finish(true), get on() { return !box.hidden; } };
})();
