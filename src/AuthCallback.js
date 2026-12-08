import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { saveDiscordUser, fetchDrivesFromCloud } from './discord-auth';

export default function AuthCallback() {
    const navigate = useNavigate();
    const [status, setStatus] = useState("Authentification auprès de Discord en cours...");
    const [error, setError] = useState(null);

    useEffect(() => {
        let isMounted = true;

        async function handleAuth() {
            try {
                const hash = window.location.hash ? window.location.hash.substring(1) : "";
                const params = new URLSearchParams(hash);
                const accessToken = params.get('access_token');

                if (!accessToken) {
                    if (isMounted) setError("Aucun token d'accès Discord n'a été reçu dans l'URL.");
                    return;
                }

                // Récupération du profil Discord
                const res = await fetch("https://discord.com/api/users/@me", {
                    headers: {
                        Authorization: `Bearer ${accessToken}`
                    }
                });

                if (!res.ok) {
                    throw new Error(`Erreur Discord (${res.status}) : impossible de récupérer votre profil.`);
                }

                const user = await res.json();
                saveDiscordUser(user, accessToken);

                if (isMounted) {
                    setStatus(`Bienvenue ${user.username} ! Synchronisation de vos Drives...`);
                }

                // Récupération automatique des Drives du Cloud
                try {
                    const cloudDrives = await fetchDrivesFromCloud();
                    if (cloudDrives && cloudDrives.length > 0) {
                        localStorage.setItem("disbox_drives", JSON.stringify(cloudDrives));
                        if (!localStorage.getItem("webhookUrl") && cloudDrives[0].url) {
                            localStorage.setItem("webhookUrl", cloudDrives[0].url);
                        }
                    }
                } catch (syncErr) {
                    console.warn("Synchro cloud ignorée :", syncErr);
                }

                setTimeout(() => {
                    if (isMounted) {
                        window.location.href = "/web/";
                    }
                }, 1000);

            } catch (err) {
                console.error("Erreur AuthCallback :", err);
                if (isMounted) {
                    setError(err.message || "Erreur lors de la connexion à Discord.");
                }
            }
        }

        handleAuth();

        return () => {
            isMounted = false;
        };
    }, [navigate]);

    return (
        <div style={{
            minHeight: '100vh',
            backgroundColor: '#0f111a',
            color: '#f8fafc',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            textAlign: 'center',
            fontFamily: "'Plus Jakarta Sans', sans-serif"
        }}>
            {error ? (
                <div style={{
                    maxWidth: '450px',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    borderRadius: '12px',
                    padding: '20px',
                    color: '#fca5a5'
                }}>
                    <h3 style={{ margin: '0 0 10px 0', color: '#ef4444' }}>Erreur de connexion</h3>
                    <p style={{ margin: '0 0 16px 0', fontSize: '0.95rem' }}>{error}</p>
                    <button
                        onClick={() => navigate("/")}
                        style={{
                            backgroundColor: '#6366f1',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '8px',
                            padding: '10px 20px',
                            cursor: 'pointer',
                            fontWeight: 600
                        }}
                    >
                        Retour à l'accueil
                    </button>
                </div>
            ) : (
                <div>
                    <div style={{
                        width: '48px',
                        height: '48px',
                        border: '4px solid rgba(99, 102, 241, 0.2)',
                        borderTop: '4px solid #6366f1',
                        borderRadius: '50%',
                        margin: '0 auto 20px auto',
                        animation: 'spin 1s linear infinite'
                    }} />
                    <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
                    <h2 style={{ fontWeight: 700, marginBottom: '8px' }}>Connexion Discord</h2>
                    <p style={{ color: '#94a3b8', fontSize: '0.95rem' }}>{status}</p>
                </div>
            )}
        </div>
    );
}
