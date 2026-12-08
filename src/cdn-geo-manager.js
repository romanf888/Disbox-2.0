// Module de Géo-localisation & Gestion du CDN Multi-Régions Disbox

export const REGIONS = {
    EU: { id: 'EU', name: 'Europe (Frankfurt / Paris)', flag: '🇪🇺', basePing: 15, speedMultiplier: 1.0 },
    US: { id: 'US', name: 'Amérique du Nord (N. Virginia)', flag: '🇺🇸', basePing: 95, speedMultiplier: 0.8 },
    ASIA: { id: 'ASIA', name: 'Asie (Tokyo / Singapore)', flag: '🇯🇵', basePing: 220, speedMultiplier: 0.5 },
    OCEANIA: { id: 'OCEANIA', name: 'Océanie (Sydney)', flag: '🇦🇺', basePing: 320, speedMultiplier: 0.3 }
};

/**
 * Détecte automatiquement la région du visiteur via son fuseau horaire
 */
export function detectUserRegion() {
    try {
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        if (timeZone.startsWith('Europe/') || timeZone.startsWith('Africa/')) {
            return REGIONS.EU;
        }
        if (timeZone.startsWith('America/') || timeZone.startsWith('US/') || timeZone.startsWith('Canada/')) {
            return REGIONS.US;
        }
        if (timeZone.startsWith('Australia/') || timeZone.startsWith('Pacific/')) {
            return REGIONS.OCEANIA;
        }
        if (timeZone.startsWith('Asia/')) {
            return REGIONS.ASIA;
        }
    } catch (e) {}
    return REGIONS.EU;
}

/**
 * Récupère la configuration des webhooks régionaux
 */
export function getRegionalWebhooks() {
    const raw = localStorage.getItem("disbox_regional_webhooks");
    if (raw) {
        try {
            return JSON.parse(raw);
        } catch (e) {}
    }
    const defaultWebhook = localStorage.getItem("webhookUrl") || "";
    return {
        EU: defaultWebhook,
        US: "",
        ASIA: "",
        OCEANIA: ""
    };
}

export function saveRegionalWebhooks(webhooksMap) {
    localStorage.setItem("disbox_regional_webhooks", JSON.stringify(webhooksMap));
}

/**
 * Calcule la latence et le débit simulé entre la région utilisateur et la région cible
 */
export function calculateNetworkConditions(userRegionId, targetRegionId) {
    if (userRegionId === targetRegionId) {
        return { pingMs: 15, speedFactor: 1.0, label: 'Optimal (Local)' };
    }
    // Matrices de distance
    const distances = {
        'EU-US': { ping: 110, factor: 0.75 },
        'EU-ASIA': { ping: 240, factor: 0.45 },
        'EU-OCEANIA': { ping: 340, factor: 0.25 },
        'US-ASIA': { ping: 180, factor: 0.55 },
        'US-OCEANIA': { ping: 220, factor: 0.40 },
        'ASIA-OCEANIA': { ping: 140, factor: 0.65 }
    };

    const key = `${userRegionId}-${targetRegionId}`;
    const reverseKey = `${targetRegionId}-${userRegionId}`;
    const cond = distances[key] || distances[reverseKey] || { ping: 200, factor: 0.5 };

    return {
        pingMs: cond.ping,
        speedFactor: cond.factor,
        label: cond.factor < 0.4 ? 'Débit Restreint (Lointain)' : 'Moyen'
    };
}

export async function throttleChunkDownload(bytesCount, speedFactor, pingMs) {
    // Simule la latence initiale
    if (pingMs > 0) {
        await new Promise(r => setTimeout(r, Math.min(pingMs, 400)));
    }
    // Si la vitesse est réduite, on ajoute un délai proportionnel
    if (speedFactor < 1.0) {
        const delayMs = Math.round((bytesCount / 1024 / 1024) * ((1.0 - speedFactor) * 800));
        await new Promise(r => setTimeout(r, Math.min(delayMs, 2500)));
    }
}
