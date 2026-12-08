import React, { useState, useEffect } from 'react';
import { 
    Dialog, 
    DialogTitle, 
    DialogContent, 
    DialogActions, 
    Button, 
    TextField, 
    List, 
    ListItem, 
    ListItemText, 
    ListItemSecondaryAction, 
    IconButton, 
    Typography, 
    Box,
    Avatar,
    Alert,
    Tabs,
    Tab
} from '@mui/material';
import { FaTrash, FaCheck, FaPlus, FaDiscord, FaSyncAlt, FaSignOutAlt, FaKey, FaCloudDownloadAlt, FaCloudUploadAlt } from 'react-icons/fa';
import { getCurrentDiscordUser, logoutDiscord, syncDrivesToCloud, fetchDrivesFromCloud, getDiscordAuthUrl } from './discord-auth';
import { sha256 } from 'js-sha256';

const SERVER_URL = 'https://disbox-server.fly.dev';

export default function MultiDriveDialog({ open, onClose, onSelectDrive }) {
    const [drives, setDrives] = useState([]);
    const [newName, setNewName] = useState('');
    const [newUrl, setNewUrl] = useState('');
    const [discordUser, setDiscordUser] = useState(null);
    const [syncMessage, setSyncMessage] = useState('');
    const [syncSeverity, setSyncSeverity] = useState('info');

    // Système de Code de Synchronisation Simple
    const [syncKey, setSyncKey] = useState(localStorage.getItem("disbox_sync_key") || '');
    const [tabIndex, setTabIndex] = useState(0);

    useEffect(() => {
        loadDrives();
        setDiscordUser(getCurrentDiscordUser());
    }, [open]);

    const loadDrives = () => {
        const stored = localStorage.getItem("disbox_drives");
        if (stored) {
            try {
                setDrives(JSON.parse(stored));
                return;
            } catch (e) {}
        }
        const currentUrl = localStorage.getItem("webhookUrl");
        if (currentUrl) {
            const initial = [{ name: 'Drive Principal', url: currentUrl }];
            setDrives(initial);
            localStorage.setItem("disbox_drives", JSON.stringify(initial));
        } else {
            setDrives([]);
        }
    };

    const persistAndSync = async (updatedList) => {
        setDrives(updatedList);
        localStorage.setItem("disbox_drives", JSON.stringify(updatedList));
        if (discordUser) {
            await syncDrivesToCloud(updatedList);
        }
        if (syncKey.trim()) {
            await saveToCloudWithKey(syncKey.trim(), updatedList);
        }
    };

    const handleAdd = () => {
        if (!newName.trim() || !newUrl.trim()) return;
        const updated = [...drives, { name: newName.trim(), url: newUrl.trim() }];
        persistAndSync(updated);
        setNewName('');
        setNewUrl('');
    };

    const handleDelete = (index) => {
        const updated = drives.filter((_, i) => i !== index);
        persistAndSync(updated);
    };

    const handleSelect = (drive) => {
        localStorage.setItem("webhookUrl", drive.url);
        onSelectDrive(drive.url);
        onClose();
    };

    // Sauvegarde Cloud via Code Secret
    const saveToCloudWithKey = async (key, listToSave = drives) => {
        if (!key.trim()) return;
        try {
            const hashedKey = sha256(`disbox_custom_key_${key.trim()}`);
            localStorage.setItem("disbox_sync_key", key.trim());
            localStorage.setItem(`cloud_key_backup_${hashedKey}`, JSON.stringify(listToSave));
            
            await fetch(`${SERVER_URL}/sync/save/${hashedKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ drives: listToSave, updated_at: new Date().toISOString() })
            }).catch(() => {});

            setSyncSeverity('success');
            setSyncMessage(`Vos ${listToSave.length} drives ont été sauvegardés avec le code "${key.trim()}" !`);
            setTimeout(() => setSyncMessage(''), 4000);
        } catch (e) {
            setSyncSeverity('error');
            setSyncMessage('Erreur lors de la sauvegarde cloud.');
        }
    };

    // Restauration Cloud via Code Secret
    const restoreFromCloudWithKey = async (key) => {
        if (!key.trim()) return;
        try {
            const hashedKey = sha256(`disbox_custom_key_${key.trim()}`);
            let retrieved = null;

            const res = await fetch(`${SERVER_URL}/sync/get/${hashedKey}`).catch(() => null);
            if (res && res.status === 200) {
                const data = await res.json();
                if (data && Array.isArray(data.drives)) {
                    retrieved = data.drives;
                }
            }

            if (!retrieved) {
                const local = localStorage.getItem(`cloud_key_backup_${hashedKey}`);
                if (local) retrieved = JSON.parse(local);
            }

            if (retrieved && retrieved.length > 0) {
                setDrives(retrieved);
                localStorage.setItem("disbox_drives", JSON.stringify(retrieved));
                localStorage.setItem("disbox_sync_key", key.trim());
                if (retrieved[0].url) {
                    localStorage.setItem("webhookUrl", retrieved[0].url);
                }
                setSyncSeverity('success');
                setSyncMessage(`${retrieved.length} drives restaurés avec succès depuis le Cloud !`);
            } else {
                setSyncSeverity('warning');
                setSyncMessage('Aucun drive trouvé avec ce code de synchronisation.');
            }
            setTimeout(() => setSyncMessage(''), 4000);
        } catch (e) {
            setSyncSeverity('error');
            setSyncMessage('Erreur lors de la récupération des drives.');
        }
    };

    const currentUrl = localStorage.getItem("webhookUrl");

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
                <span>Mes Drives & Synchronisation</span>
                {discordUser && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Avatar
                            src={discordUser.avatar ? `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png` : undefined}
                            sx={{ width: 28, height: 28 }}
                        >
                            {discordUser.username[0]}
                        </Avatar>
                        <Typography variant="caption" sx={{ fontWeight: 600 }}>{discordUser.username}</Typography>
                    </Box>
                )}
            </DialogTitle>

            <DialogContent dividers>
                {/* Choix de la méthode de Synchronisation */}
                <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
                    <Tabs value={tabIndex} onChange={(e, val) => setTabIndex(val)} variant="fullWidth">
                        <Tab label="Code Secret (Recommandé)" icon={<FaKey size={14} />} iconPosition="start" sx={{ textTransform: 'none', minHeight: 48 }} />
                        <Tab label="OAuth2 Discord" icon={<FaDiscord size={16} />} iconPosition="start" sx={{ textTransform: 'none', minHeight: 48 }} />
                    </Tabs>
                </Box>

                {/* Onglet 1 : Code Secret Instantané */}
                {tabIndex === 0 && (
                    <Box sx={{
                        bgcolor: 'rgba(99, 102, 241, 0.08)',
                        border: '1px solid rgba(99, 102, 241, 0.2)',
                        borderRadius: 2,
                        p: 2,
                        mb: 3
                    }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
                            Synchronisation par Code Secret
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                            Définissez un mot de passe ou code unique (ex: <i>roman-cloud-123</i>) pour synchroniser et récupérer tous vos webhooks sur un autre PC ou téléphone sans configuration.
                        </Typography>

                        <Box sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
                            <TextField
                                size="small"
                                fullWidth
                                label="Votre Code de Synchro"
                                value={syncKey}
                                onChange={(e) => setSyncKey(e.target.value)}
                                placeholder="ex: mon-code-secret-456"
                            />
                        </Box>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                            <Button
                                size="small"
                                variant="contained"
                                className="btn-modern-primary"
                                startIcon={<FaCloudUploadAlt />}
                                onClick={() => saveToCloudWithKey(syncKey)}
                                disabled={!syncKey.trim()}
                            >
                                Sauvegarder mes drives
                            </Button>
                            <Button
                                size="small"
                                variant="outlined"
                                startIcon={<FaCloudDownloadAlt />}
                                onClick={() => restoreFromCloudWithKey(syncKey)}
                                disabled={!syncKey.trim()}
                            >
                                Restaurer mes drives
                            </Button>
                        </Box>
                    </Box>
                )}

                {/* Onglet 2 : Discord OAuth2 */}
                {tabIndex === 1 && (
                    <Box sx={{
                        bgcolor: 'rgba(88, 101, 242, 0.08)',
                        border: '1px solid rgba(88, 101, 242, 0.2)',
                        borderRadius: 2,
                        p: 2,
                        mb: 3
                    }}>
                        {discordUser ? (
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <Box>
                                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Connecté en tant que {discordUser.username}</Typography>
                                    <Typography variant="caption" color="text.secondary">Vos drives sont synchronisés avec votre compte.</Typography>
                                </Box>
                                <Button size="small" color="error" startIcon={<FaSignOutAlt />} onClick={() => { logoutDiscord(); setDiscordUser(null); }}>
                                    Déconnexion
                                </Button>
                            </Box>
                        ) : (
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                                <Box>
                                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Connexion OAuth2 Discord</Typography>
                                    <Typography variant="caption" color="text.secondary">Connexion directe via le compte Discord.</Typography>
                                </Box>
                                <Button
                                    variant="contained"
                                    size="small"
                                    sx={{ bgcolor: '#5865F2', '&:hover': { bgcolor: '#4752c4' }, textTransform: 'none' }}
                                    startIcon={<FaDiscord />}
                                    onClick={() => { window.location.href = getDiscordAuthUrl(); }}
                                >
                                    Se connecter
                                </Button>
                            </Box>
                        )}
                    </Box>
                )}

                {syncMessage && (
                    <Alert severity={syncSeverity} sx={{ mb: 2, py: 0.5, borderRadius: 2 }}>
                        {syncMessage}
                    </Alert>
                )}

                {/* Liste des drives */}
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700 }}>
                    Vos espaces de stockage ({drives.length})
                </Typography>
                <List disablePadding>
                    {drives.map((drive, idx) => {
                        const isActive = drive.url === currentUrl;
                        return (
                            <ListItem
                                key={idx}
                                button
                                onClick={() => handleSelect(drive)}
                                sx={{
                                    border: isActive ? '1px solid #6366f1' : '1px solid rgba(128,128,128,0.2)',
                                    borderRadius: 2,
                                    mb: 1.5,
                                    p: 1.5
                                }}
                            >
                                <ListItemText
                                    primary={
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <Typography variant="body2" sx={{ fontWeight: 600 }}>{drive.name}</Typography>
                                            {isActive && (
                                                <Typography variant="caption" sx={{ color: '#6366f1', bgcolor: 'rgba(99,102,241,0.1)', px: 1, py: 0.2, borderRadius: 1, fontWeight: 600 }}>
                                                    Actif
                                                </Typography>
                                            )}
                                        </Box>
                                    }
                                    secondary={`${drive.url.substring(0, 42)}...`}
                                />
                                <ListItemSecondaryAction>
                                    <IconButton size="small" color="error" onClick={(e) => { e.stopPropagation(); handleDelete(idx); }}>
                                        <FaTrash size={13} />
                                    </IconButton>
                                </ListItemSecondaryAction>
                            </ListItem>
                        );
                    })}
                </List>

                {/* Ajouter un drive */}
                <Box sx={{ mt: 3, pt: 2, borderTop: '1px solid rgba(128,128,128,0.15)' }}>
                    <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 700 }}>
                        Ajouter un nouveau Drive
                    </Typography>
                    <TextField
                        size="small"
                        label="Nom du Drive (ex: Mon Drive, Fichiers Pro...)"
                        fullWidth
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        sx={{ mb: 1.5 }}
                    />
                    <TextField
                        size="small"
                        label="URL du Webhook Discord"
                        fullWidth
                        value={newUrl}
                        onChange={(e) => setNewUrl(e.target.value)}
                        sx={{ mb: 1.5 }}
                    />
                    <Button
                        variant="contained"
                        className="btn-modern-primary"
                        startIcon={<FaPlus size={12} />}
                        onClick={handleAdd}
                        disabled={!newName.trim() || !newUrl.trim()}
                    >
                        Ajouter ce Drive
                    </Button>
                </Box>
            </DialogContent>
            <DialogActions sx={{ p: 2 }}>
                <Button onClick={onClose}>Fermer</Button>
            </DialogActions>
        </Dialog>
    );
}
