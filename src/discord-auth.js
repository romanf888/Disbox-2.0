// Service de gestion du compte Discord (OAuth2) & Synchronisation Cloud des Drives
import { sha256 } from 'js-sha256';

const SERVER_URL = 'https://disbox-server.fly.dev';

// Client ID de votre application Discord
export const DISCORD_CLIENT_ID = "1570363310379896862";

export function getDiscordAuthUrl() {
    // Redirection vers /web/auth-callback
    const redirectUri = encodeURIComponent(`${window.location.origin}/web/auth-callback`);
    const scope = encodeURIComponent("identify email");
    return `https://discord.com/api/oauth2/authorize?client_id=${DISCORD_CLIENT_ID}&redirect_uri=${redirectUri}&response_type=token&scope=${scope}`;
}

export function getCurrentDiscordUser() {
    const raw = localStorage.getItem("discord_user");
    if (!raw) return null;
    try {
        return JSON.parse(raw);
    } catch (e) {
        return null;
    }
}

export function saveDiscordUser(user, token) {
    localStorage.setItem("discord_user", JSON.stringify(user));
    if (token) {
        localStorage.setItem("discord_token", token);
    }
}

export function logoutDiscord() {
    localStorage.removeItem("discord_user");
    localStorage.removeItem("discord_token");
}

/**
 * Sauvegarde la liste des drives sur le serveur synchronisé avec le compte Discord
 */
export async function syncDrivesToCloud(drivesList) {
    const user = getCurrentDiscordUser();
    if (!user || !user.id) return false;

    try {
        const userHash = sha256(`discord_user_${user.id}`);
        const payload = {
            userId: user.id,
            username: user.username,
            avatar: user.avatar,
            drives: drivesList,
            updated_at: new Date().toISOString()
        };

        await fetch(`${SERVER_URL}/sync/save/${userHash}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        }).catch(() => {});

        localStorage.setItem(`cloud_backup_${user.id}`, JSON.stringify(drivesList));
        return true;
    } catch (e) {
        console.error("Échec de la synchronisation cloud :", e);
        return false;
    }
}

/**
 * Récupère les drives synchronisés depuis le Cloud pour l'utilisateur Discord connecté
 */
export async function fetchDrivesFromCloud() {
    const user = getCurrentDiscordUser();
    if (!user || !user.id) return null;

    try {
        const userHash = sha256(`discord_user_${user.id}`);
        const res = await fetch(`${SERVER_URL}/sync/get/${userHash}`).catch(() => null);
        if (res && res.status === 200) {
            const data = await res.json();
            if (data && Array.isArray(data.drives)) {
                return data.drives;
            }
        }

        const localCloud = localStorage.getItem(`cloud_backup_${user.id}`);
        if (localCloud) {
            return JSON.parse(localCloud);
        }
    } catch (e) {
        console.error("Erreur récupération drives cloud :", e);
    }
    return null;
}
