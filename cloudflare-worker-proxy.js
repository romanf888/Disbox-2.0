// Script Cloudflare Worker pour Proxy CORS privé et ultra-rapide
// Déploiement gratuit sur https://workers.cloudflare.com/
// 1. Créez un nouveau Worker et collez ce code.
// 2. Dans Disbox, exécutez dans la console ou ajoutez votre URL :
//    localStorage.setItem('disbox_custom_proxy', 'https://votre-worker.workers.dev/?url=')

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const targetUrl = url.searchParams.get('url');

    if (!targetUrl) {
      return new Response('Paramètre ?url= manquant', { status: 400 });
    }

    // Autoriser uniquement les domaines Discord CDN par sécurité
    if (!targetUrl.startsWith('https://cdn.discordapp.com/') && !targetUrl.startsWith('https://media.discordapp.net/')) {
      return new Response('Domaine non autorisé', { status: 403 });
    }

    const response = await fetch(targetUrl);
    const newHeaders = new Headers(response.headers);
    newHeaders.set('Access-Control-Allow-Origin', '*');
    newHeaders.set('Access-Control-Allow-Methods', 'GET, OPTIONS');

    return new Response(response.body, {
      status: response.status,
      headers: newHeaders
    });
  }
};
