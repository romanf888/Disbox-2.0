import React, { useState, useEffect } from 'react';
import { 
    Dialog, 
    DialogTitle, 
    DialogContent, 
    DialogActions, 
    Button, 
    TextField, 
    Typography, 
    Box, 
    Card, 
    CardContent,
    Chip,
    Alert
} from '@mui/material';
import { FaGlobeAmericas, FaServer, FaCheckCircle, FaSignal } from 'react-icons/fa';
import { REGIONS, detectUserRegion, getRegionalWebhooks, saveRegionalWebhooks, calculateNetworkConditions } from './cdn-geo-manager';

export default function RegionalCDNModal({ open, onClose, selectedServerRegion, onSelectServerRegion }) {
    const [userRegion, setUserRegion] = useState(REGIONS.EU);
    const [webhooks, setWebhooks] = useState(getRegionalWebhooks());
    const [savedNotice, setSavedNotice] = useState(false);

    useEffect(() => {
        setUserRegion(detectUserRegion());
        setWebhooks(getRegionalWebhooks());
    }, [open]);

    const handleSave = () => {
        saveRegionalWebhooks(webhooks);
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 3000);
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <FaGlobeAmericas color="#6366f1" size={22} />
                    <span>Réseau CDN Multi-Régions & Miroirs</span>
                </Box>
                <Chip
                    label={`Votre position : ${userRegion.flag} ${userRegion.id}`}
                    color="primary"
                    variant="outlined"
                    size="small"
                />
            </DialogTitle>

            <DialogContent dividers>
                <Alert severity="info" sx={{ mb: 3 }}>
                    Chaque salon Discord représente un centre de données régional. Les fichiers envoyés sont répliqués dans tous les salons actifs.
                    La vitesse de téléchargement s'adapte en fonction de la distance géographique.
                </Alert>

                {savedNotice && (
                    <Alert severity="success" sx={{ mb: 2 }}>
                        Configuration des salons régionaux enregistrée !
                    </Alert>
                )}

                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2 }}>
                    Salons Discord Régionaux (Webhooks par continent) :
                </Typography>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {Object.values(REGIONS).map((reg) => {
                        const conditions = calculateNetworkConditions(userRegion.id, reg.id);
                        const isCurrentMiroir = selectedServerRegion === reg.id;

                        return (
                            <Card
                                key={reg.id}
                                sx={{
                                    bgcolor: isCurrentMiroir ? 'rgba(99, 102, 241, 0.08)' : 'background.paper',
                                    border: isCurrentMiroir ? '1.5px solid #6366f1' : '1px solid rgba(255,255,255,0.08)',
                                    borderRadius: 3,
                                    p: 1.5
                                }}
                            >
                                <CardContent sx={{ p: '8px !important' }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                            <Typography variant="h6" sx={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <span>{reg.flag}</span>
                                                <span>{reg.name}</span>
                                            </Typography>
                                            <Chip
                                                size="small"
                                                icon={<FaSignal />}
                                                label={`Ping: ~${conditions.pingMs}ms (${conditions.label})`}
                                                color={conditions.speedFactor >= 0.8 ? 'success' : conditions.speedFactor >= 0.4 ? 'warning' : 'error'}
                                                sx={{ fontSize: '0.75rem' }}
                                            />
                                        </Box>

                                        <Button
                                            size="small"
                                            variant={isCurrentMiroir ? "contained" : "outlined"}
                                            color="primary"
                                            onClick={() => onSelectServerRegion(reg.id)}
                                            startIcon={isCurrentMiroir ? <FaCheckCircle /> : <FaServer />}
                                        >
                                            {isCurrentMiroir ? "Miroir Actif" : "Choisir ce Miroir"}
                                        </Button>
                                    </Box>

                                    <TextField
                                        size="small"
                                        fullWidth
                                        placeholder={`Webhook Discord pour #${reg.id.toLowerCase()}-cdn (ex: https://discord.com/api/webhooks/...)`}
                                        value={webhooks[reg.id] || ''}
                                        onChange={(e) => setWebhooks({ ...webhooks, [reg.id]: e.target.value })}
                                        sx={{
                                            '& .MuiInputBase-input': { fontSize: '0.82rem' }
                                        }}
                                    />
                                </CardContent>
                            </Card>
                        );
                    })}
                </Box>
            </DialogContent>

            <DialogActions sx={{ p: 2 }}>
                <Button onClick={onClose}>Fermer</Button>
                <Button variant="contained" className="btn-modern-primary" onClick={handleSave}>
                    Sauvegarder les Salons
                </Button>
            </DialogActions>
        </Dialog>
    );
}
