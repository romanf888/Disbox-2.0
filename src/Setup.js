import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box,
    Container,
    Typography,
    Card,
    CardContent,
    TextField,
    Button,
    List,
    ListItem,
    ListItemIcon,
    ListItemText,
    Alert
} from '@mui/material';
import './App.css';
import NavigationBar from './NavigationBar';
import { FaDiscord, FaKey, FaShieldAlt, FaArrowRight, FaCheckCircle } from 'react-icons/fa';

export default function Setup() {
    const navigate = useNavigate();
    const [webhookUrl, setWebhookUrl] = useState('');
    const [error, setError] = useState('');

    const onContinue = (event) => {
        event.preventDefault();
        const trimmed = webhookUrl.trim();
        if (!trimmed) {
            setError('Veuillez entrer une URL de Webhook Discord valide.');
            return;
        }
        if (!trimmed.includes('discord.com/api/webhooks') && !trimmed.includes('discordapp.com/api/webhooks')) {
            setError('L\'URL fournie ne semble pas être un Webhook Discord valide (format attendu : https://discord.com/api/webhooks/...)');
            return;
        }

        // Enregistrement dans localStorage et dans la liste des drives
        localStorage.setItem("webhookUrl", trimmed);
        const storedDrives = localStorage.getItem("disbox_drives");
        let drives = [];
        if (storedDrives) {
            try {
                drives = JSON.parse(storedDrives);
            } catch (e) {}
        }
        if (!drives.some(d => d.url === trimmed)) {
            drives.push({ name: 'Drive Principal', url: trimmed });
            localStorage.setItem("disbox_drives", JSON.stringify(drives));
        }

        navigate("/");
    };

    const steps = [
        {
            title: "Créez ou connectez-vous à Discord",
            desc: "Rendez-vous sur discord.com si vous n'avez pas encore de compte."
        },
        {
            title: "Créez un nouveau serveur privé",
            desc: "Créez un serveur dédié à votre stockage et ne le partagez avec personne pour garder vos fichiers confidentiels."
        },
        {
            title: "Générez un Webhook",
            desc: "Allez dans Paramètres du serveur > Intégrations > Webhooks, puis cliquez sur 'Nouveau Webhook'."
        },
        {
            title: "Copiez l'URL du Webhook",
            desc: "Cliquez sur 'Copier l'URL du Webhook'. Cette URL sert de clé d'accès unique à votre espace de stockage."
        }
    ];

    return (
        <Box sx={{ minHeight: '100vh', bgcolor: '#0f111a', color: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
            <NavigationBar />

            <Container maxWidth="md" sx={{ py: { xs: 5, md: 8 }, my: 'auto' }}>
                <Card sx={{
                    bgcolor: '#161926',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 4,
                    boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
                    p: { xs: 2.5, md: 4 }
                }}>
                    <CardContent>
                        <Box sx={{ textAlign: 'center', mb: 4 }}>
                            <Box sx={{
                                width: 56,
                                height: 56,
                                borderRadius: 3,
                                bgcolor: 'rgba(99, 102, 241, 0.12)',
                                color: '#6366f1',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                mx: 'auto',
                                mb: 2
                            }}>
                                <FaDiscord size={32} />
                            </Box>
                            <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: -0.5, mb: 1 }}>
                                Configuration de votre Drive
                            </Typography>
                            <Typography variant="body1" sx={{ color: '#94a3b8', maxWidth: 480, mx: 'auto' }}>
                                En quelques clics, connectez votre salon Discord pour commencer à stocker vos données gratuitement.
                            </Typography>
                        </Box>

                        {/* Liste des étapes */}
                        <Box sx={{ mb: 4, bgcolor: 'rgba(255, 255, 255, 0.02)', p: 2.5, borderRadius: 3, border: '1px solid rgba(255, 255, 255, 0.04)' }}>
                            <List disablePadding>
                                {steps.map((st, i) => (
                                    <ListItem key={i} sx={{ px: 1, py: 1.2 }}>
                                        <ListItemIcon sx={{ minWidth: 38 }}>
                                            <FaCheckCircle color="#6366f1" size={18} />
                                        </ListItemIcon>
                                        <ListItemText
                                            primary={<Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#f1f5f9' }}>{`${i + 1}. ${st.title}`}</Typography>}
                                            secondary={<Typography variant="body2" sx={{ color: '#94a3b8' }}>{st.desc}</Typography>}
                                        />
                                    </ListItem>
                                ))}
                            </List>
                        </Box>

                        {/* Formulaire Webhook */}
                        <form onSubmit={onContinue}>
                            {error && (
                                <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }} onClose={() => setError('')}>
                                    {error}
                                </Alert>
                            )}

                            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                                <FaKey size={14} color="#6366f1" />
                                <span>Collez l'URL de votre Webhook Discord :</span>
                            </Typography>

                            <TextField
                                fullWidth
                                variant="outlined"
                                type="password"
                                placeholder="https://discord.com/api/webhooks/..."
                                value={webhookUrl}
                                onChange={(e) => setWebhookUrl(e.target.value)}
                                sx={{
                                    mb: 3,
                                    '& .MuiOutlinedInput-root': {
                                        bgcolor: '#0f111a',
                                        borderRadius: 2.5,
                                        '& fieldset': {
                                            borderColor: 'rgba(255, 255, 255, 0.12)',
                                        },
                                        '&:hover fieldset': {
                                            borderColor: '#6366f1',
                                        },
                                    },
                                    '& .MuiInputBase-input': {
                                        color: '#fff',
                                        py: 1.6,
                                        px: 2
                                    }
                                }}
                            />

                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3, color: '#64748b', fontSize: '0.85rem' }}>
                                <FaShieldAlt size={14} color="#10b981" />
                                <span>Votre URL de webhook n'est stockée que dans votre navigateur et n'est jamais divulguée.</span>
                            </Box>

                            <button
                                type="submit"
                                className="btn-modern-primary"
                                style={{
                                    width: '100%',
                                    padding: '0.9rem',
                                    fontSize: '1.05rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 10
                                }}
                            >
                                <span>Accéder à mon Drive</span>
                                <FaArrowRight size={14} />
                            </button>
                        </form>
                    </CardContent>
                </Card>
            </Container>

            {/* Footer */}
            <Box sx={{ mt: 'auto', py: 3, textAlign: 'center', borderTop: '1px solid rgba(255, 255, 255, 0.05)', color: '#64748b', fontSize: '0.85rem' }}>
                Disbox &bull; Client Web open-source pour Discord &bull; 2026
            </Box>
        </Box>
    );
}
