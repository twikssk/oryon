// L'accueil de ceux qui ouvrent le lien pour la première fois : ce qu'est Oryon, comment l'installer, puis la clé une fois l'appli installée.
globalThis.accueil = (() => {
  const $ = (id) => document.getElementById(id), U = navigator.userAgent, phone = /iPhone|iPad|iPod/.test(U), droid = /Android/.test(U), installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const lit = (k) => { try { return localStorage[k]; } catch { return undefined; } }, garde = (k) => { try { localStorage[k] = 'vu'; } catch { /* non gardé */ } };
  // Le navigateur intégré d'Instagram, TikTok et compagnie ne sait pas installer une appli.
  const dedans = /Instagram|FBAN|FBAV|TikTok|musical_ly|Bytedance|Snapchat|; wv\)/i.test(U) || (phone && !/Safari\//.test(U)), boite = $('install'); let demande = null;
  if (droid) document.body.classList.add('droid'); if (dedans) boite.classList.add('dedans');
  function page(n) { boite.dataset.page = n; for (const p of boite.querySelectorAll('[data-p]')) p.hidden = p.dataset.p !== n; boite.hidden = false; boite.scrollTop = 0; }
  const ferme = () => { boite.hidden = true; };
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); demande = e; });
  $('aGo').onclick = async () => { if (!demande) return page('etapes'); const d = demande; demande = null; d.prompt(); const r = await d.userChoice.catch(() => null); page(r?.outcome === 'accepted' ? 'fait' : 'etapes'); };
  $('aRetour').onclick = () => page('accueil');
  $('skip').onclick = () => { garde('accueil'); ferme(); };
  $('aCopie').onclick = async () => { const u = location.origin + location.pathname; let ok = false; try { await navigator.clipboard.writeText(u); ok = true; } catch { /* le lien reste affiché */ } $('aCopie').textContent = ok ? 'Lien copié' : u; };
  $('aCle').onclick = () => { ferme(); openModels(); }; $('aTard').onclick = ferme;
  const r = $('sInstalle'); if (r) { r.hidden = installed || !(phone || droid); $('sInstalleVoir').onclick = () => { $('settings').close(); page('accueil'); }; }
  if ((phone || droid) && !installed && lit('accueil') !== 'vu') page('accueil');
  // Première ouverture de l'appli installée, sans clé : on dit quoi faire. Rend « vrai » si la page s'affiche ou si l'accueil est déjà là.
  return { page, cle() { if (!boite.hidden) return true; if (!installed || lit('accueil-cle') === 'vu') return false; garde('accueil-cle'); page('cle'); return true; } };
})();
