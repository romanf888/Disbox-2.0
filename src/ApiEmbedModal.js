import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    Box,
    Grid,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    TextField,
    ToggleButtonGroup,
    ToggleButton,
    CircularProgress
} from '@mui/material';
import { FaCode, FaCopy, FaCheck, FaCloudDownloadAlt, FaFileAlt, FaEye } from 'react-icons/fa';
import pako from 'pako';
import urlJoin from 'url-join';
import { formatSize } from './file-utils';

export default function ApiEmbedModal({ open, onClose, fileManager }) {
    const [files, setFiles] = useState([]);
    const [selectedPath, setSelectedPath] = useState('');
    const [selectedFile, setSelectedFile] = useState(null);
    const [shareUrl, setShareUrl] = useState('');
    const [directUrl, setDirectUrl] = useState('');
    const [loadingLink, setLoadingLink] = useState(false);
    const [widgetTheme, setWidgetTheme] = useState('dark');
    const [embedType, setEmbedType] = useState('card');
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!open || !fileManager) return;
        const allFiles = [];
        const queue = [''];
        while (queue.length > 0) {
            const curr = queue.pop();
            const children = fileManager.getChildren(curr);
            for (const key in children) {
                const item = children[key];
                if (item.type === 'directory') {
                    queue.push(item.path);
                } else {
                    allFiles.push(item);
                }
            }
        }
        setFiles(allFiles);
        if (allFiles.length > 0 && !selectedPath) {
            setSelectedPath(allFiles[0].path);
        }
    }, [open, fileManager]);

    useEffect(() => {
        async function generateLink() {
            if (!selectedPath || !fileManager) return;
            const file = fileManager.getFile(selectedPath);
            setSelectedFile(file);
            if (!file) return;

            setLoadingLink(true);
            try {
                const attachmentUrls = await fileManager.getAttachmentUrls(file.path);
                const encoded = pako.deflate(JSON.stringify(attachmentUrls));
                const b64 = btoa(String.fromCharCode.apply(null, encoded))
                    .replace(/\+/g, '~')
                    .replace(/\//g, '_')
                    .replace(/=/g, '-');
                const base = window.location.origin + '/web';
                const url = encodeURI(urlJoin(base, `/file?name=${file.name}&size=${file.size}#${b64}`));
                setShareUrl(url);
                setDirectUrl(attachmentUrls && attachmentUrls.length > 0 ? attachmentUrls[0] : '');
            } catch (e) {
                setShareUrl('');
                setDirectUrl('');
            } finally {
                setLoadingLink(false);
            }
        }
        generateLink();
    }, [selectedPath, fileManager]);

    const isDark = widgetTheme === 'dark';
    const isImage = selectedFile && selectedFile.name.match(/\.(jpeg|jpg|gif|png|webp|svg)$/i);
    const isVideo = selectedFile && selectedFile.name.match(/\.(mp4|webm|ogv|mov)$/i);
    const isPdf = selectedFile && selectedFile.name.match(/\.pdf$/i);

    const cardEmbedCode = selectedFile
        ? `<!-- Widget Disbox (Carte) pour ${selectedFile.name} -->
<div style="font-family: 'Segoe UI', sans-serif; max-width: 380px; background: ${isDark ? '#161926' : '#ffffff'}; color: ${isDark ? '#f8fafc' : '#0f172a'}; border: 1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}; border-radius: 12px; padding: 16px; box-shadow: 0 10px 25px rgba(0,0,0,0.15);">
  <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 14px;">
    <div style="width: 44px; height: 44px; border-radius: 10px; background: rgba(99,102,241,0.15); color: #6366f1; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 18px;">📄</div>
    <div style="overflow: hidden;">
      <div style="font-weight: 700; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${selectedFile.name}</div>
      <div style="font-size: 12px; color: ${isDark ? '#94a3b8' : '#64748b'};">${formatSize(selectedFile.size)} • Hébergé sur Disbox</div>
    </div>
  </div>
  <div style="display: flex; gap: 8px;">
    <a href="${shareUrl || '#'}" target="_blank" rel="noopener noreferrer" style="flex: 1; text-align: center; background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%); color: #ffffff; text-decoration: none; font-weight: 600; font-size: 13px; padding: 10px 12px; border-radius: 8px;">
      ⬇ Télécharger
    </a>
    <a href="${shareUrl || '#'}" target="_blank" rel="noopener noreferrer" style="text-align: center; background: ${isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9'}; color: ${isDark ? '#f8fafc' : '#0f172a'}; border: 1px solid ${isDark ? 'rgba(255,255,255,0.12)' : '#cbd5e1'}; text-decoration: none; font-weight: 600; font-size: 13px; padding: 10px 14px; border-radius: 8px;">
      👁 Aperçu
    </a>
  </div>
</div>`
        : '';

    const mediaInnerHtml = isImage
        ? `<img src="${directUrl}" alt="${selectedFile?.name}" style="width: 100%; max-height: 360px; object-fit: contain; display: block; border-radius: 8px;" />`
        : isVideo
            ? `<video controls src="${directUrl}" style="width: 100%; max-height: 360px; display: block; border-radius: 8px;"></video>`
            : isPdf
                ? `<iframe src="${directUrl}" style="width: 100%; height: 400px; border: none; border-radius: 8px;"></iframe>`
                : `<iframe src="${shareUrl}" style="width: 100%; height: 320px; border: none; border-radius: 8px;"></iframe>`;

    const mediaEmbedCode = selectedFile
        ? `<!-- Widget Disbox (Média / Aperçu direct) pour ${selectedFile.name} -->
<div style="font-family: 'Segoe UI', sans-serif; max-width: 520px; background: ${isDark ? '#161926' : '#ffffff'}; border: 1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}; border-radius: 12px; padding: 10px; box-shadow: 0 10px 25px rgba(0,0,0,0.15);">
  ${mediaInnerHtml}
  <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px; padding: 0 4px; font-size: 11px; color: ${isDark ? '#94a3b8' : '#64748b'};">
    <span>${selectedFile.name}</span>
    <a href="${shareUrl || '#'}" target="_blank" rel="noopener noreferrer" style="color: #6366f1; text-decoration: none; font-weight: 600;">Hébergé sur Disbox</a>
  </div>
</div>`
        : '';

    const embedCode = embedType === 'media' ? mediaEmbedCode : cardEmbedCode;

    const handleCopy = () => {
        navigator.clipboard.writeText(embedCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <FaCode color="#6366f1" />
                <span>API & Intégration sur site web</span>
            </DialogTitle>

            <DialogContent dividers>
                <Grid container spacing={3}>
                    {/* Colonne Gauche : Sélection du fichier & Options */}
                    <Grid item xs={12} md={6}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>
                            1. Choisissez un fichier à intégrer
                        </Typography>
                        <FormControl fullWidth size="small" sx={{ mb: 2.5 }}>
                            <InputLabel>Fichier du Drive</InputLabel>
                            <Select
                                value={selectedPath}
                                label="Fichier du Drive"
                                onChange={(e) => setSelectedPath(e.target.value)}
                            >
                                {files.map((f) => (
                                    <MenuItem key={f.id} value={f.path}>
                                        {f.name} ({formatSize(f.size)})
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>

                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                            2. Type d'intégration
                        </Typography>
                        <ToggleButtonGroup
                            size="small"
                            value={embedType}
                            exclusive
                            onChange={(e, val) => val && setEmbedType(val)}
                            sx={{ mb: 2.5 }}
                        >
                            <ToggleButton value="card">Carte Téléchargement</ToggleButton>
                            <ToggleButton value="media">Média / Aperçu Direct</ToggleButton>
                        </ToggleButtonGroup>

                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                            3. Thème du widget
                        </Typography>
                        <ToggleButtonGroup
                            size="small"
                            value={widgetTheme}
                            exclusive
                            onChange={(e, val) => val && setWidgetTheme(val)}
                        >
                            <ToggleButton value="dark">Sombre</ToggleButton>
                            <ToggleButton value="light">Clair</ToggleButton>
                        </ToggleButtonGroup>
                    </Grid>

                    {/* Colonne Droite : Aperçu en direct */}
                    <Grid item xs={12} md={6}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>
                            Aperçu sur votre site :
                        </Typography>
                        <Box sx={{
                            p: 2.5,
                            borderRadius: 2,
                            bgcolor: isDark ? '#0f111a' : '#f1f5f9',
                            border: '1px dashed rgba(128,128,128,0.3)',
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            minHeight: 150
                        }}>
                            {loadingLink ? (
                                <CircularProgress size={28} />
                            ) : selectedFile ? (
                                embedType === 'media' ? (
                                    <Box sx={{
                                        width: '100%',
                                        maxWidth: 420,
                                        bgcolor: isDark ? '#161926' : '#ffffff',
                                        color: isDark ? '#f8fafc' : '#0f172a',
                                        border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`,
                                        borderRadius: 3,
                                        p: 1.5,
                                        boxShadow: '0 10px 25px rgba(0,0,0,0.18)'
                                    }}>
                                        {isImage ? (
                                            <img src={directUrl} alt={selectedFile.name} style={{ width: '100%', maxHeight: 200, objectFit: 'contain', borderRadius: 8, display: 'block' }} />
                                        ) : isVideo ? (
                                            <video controls src={directUrl} style={{ width: '100%', maxHeight: 200, borderRadius: 8, display: 'block' }} />
                                        ) : isPdf ? (
                                            <iframe title={selectedFile.name} src={directUrl} style={{ width: '100%', height: 200, border: 'none', borderRadius: 8 }} />
                                        ) : (
                                            <Box sx={{ p: 3, textAlign: 'center', color: '#94a3b8' }}>
                                                Aperçu direct disponible pour images, vidéos et PDF
                                            </Box>
                                        )}
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1, px: 0.5 }}>
                                            <Typography variant="caption" noWrap sx={{ color: isDark ? '#94a3b8' : '#64748b', maxWidth: '60%' }}>
                                                {selectedFile.name}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: '#6366f1', fontWeight: 600 }}>
                                                Hébergé sur Disbox
                                            </Typography>
                                        </Box>
                                    </Box>
                                ) : (
                                    <Box sx={{
                                        width: '100%',
                                        maxWidth: 360,
                                        bgcolor: isDark ? '#161926' : '#ffffff',
                                        color: isDark ? '#f8fafc' : '#0f172a',
                                        border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`,
                                        borderRadius: 3,
                                        p: 2,
                                        boxShadow: '0 10px 25px rgba(0,0,0,0.18)'
                                    }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                                            <Box sx={{
                                                width: 44,
                                                height: 44,
                                                borderRadius: 2,
                                                bgcolor: 'rgba(99,102,241,0.15)',
                                                color: '#6366f1',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center'
                                            }}>
                                                <FaFileAlt size={20} />
                                            </Box>
                                            <Box sx={{ overflow: 'hidden' }}>
                                                <Typography variant="subtitle2" noWrap sx={{ fontWeight: 700 }}>
                                                    {selectedFile.name}
                                                </Typography>
                                                <Typography variant="caption" sx={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                                                    {formatSize(selectedFile.size)} &bull; Hébergé sur Disbox
                                                </Typography>
                                            </Box>
                                        </Box>
                                        <Box sx={{ display: 'flex', gap: 1 }}>
                                            <Button
                                                fullWidth
                                                variant="contained"
                                                className="btn-modern-primary"
                                                startIcon={<FaCloudDownloadAlt />}
                                                href={shareUrl || '#'}
                                                target="_blank"
                                                sx={{ textTransform: 'none', flex: 1 }}
                                            >
                                                Télécharger
                                            </Button>
                                            <Button
                                                variant="outlined"
                                                startIcon={<FaEye />}
                                                href={shareUrl || '#'}
                                                target="_blank"
                                                sx={{ textTransform: 'none' }}
                                            >
                                                Aperçu
                                            </Button>
                                        </Box>
                                    </Box>
                                )
                            ) : (
                                <Typography variant="body2" color="text.secondary">
                                    Aucun fichier disponible dans ce Drive.
                                </Typography>
                            )}
                        </Box>
                    </Grid>
                </Grid>

                {/* Code HTML/CSS à copier en dessous */}
                <Box sx={{ mt: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                            3. Code HTML / CSS à copier sur votre site :
                        </Typography>
                        <Button
                            size="small"
                            variant="outlined"
                            startIcon={copied ? <FaCheck color="#10b981" /> : <FaCopy />}
                            onClick={handleCopy}
                            disabled={!selectedFile}
                        >
                            {copied ? "Copié !" : "Copier le code"}
                        </Button>
                    </Box>
                    <TextField
                        fullWidth
                        multiline
                        rows={7}
                        value={embedCode}
                        InputProps={{
                            readOnly: true,
                            style: { fontFamily: "'JetBrains Mono', monospace", fontSize: '0.8rem' }
                        }}
                    />
                </Box>
            </DialogContent>

            <DialogActions sx={{ p: 2 }}>
                <Button onClick={onClose}>Fermer</Button>
            </DialogActions>
        </Dialog>
    );
}
