import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Box } from '@mui/material';

export default function FilePreviewModal({ open, onClose, file, previewData, loading }) {
    if (!file) return null;

    const isImage = file.name.match(/\.(jpeg|jpg|gif|png|webp|svg)$/i);
    const isAudio = file.name.match(/\.(mp3|wav|ogg|aac|m4a)$/i);
    const isVideo = file.name.match(/\.(mp4|webm|ogv)$/i);
    const isText = file.name.match(/\.(txt|md|json|js|jsx|ts|tsx|html|css|py|csv|xml|log|env)$/i);

    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6" noWrap sx={{ maxWidth: '80%' }}>
                    Aperçu : {file.name}
                </Typography>
            </DialogTitle>
            <DialogContent dividers sx={{ minHeight: '300px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                {loading ? (
                    <Typography variant="body1">Chargement de l'aperçu...</Typography>
                ) : !previewData ? (
                    <Typography variant="body2" color="text.secondary">Impossible de charger l'aperçu ou aperçu indisponible.</Typography>
                ) : isImage ? (
                    <Box component="img" src={previewData} alt={file.name} sx={{ maxWidth: '100%', maxHeight: '65vh', objectFit: 'contain' }} />
                ) : isAudio ? (
                    <Box component="audio" controls src={previewData} sx={{ width: '100%' }} />
                ) : isVideo ? (
                    <Box component="video" controls src={previewData} sx={{ maxWidth: '100%', maxHeight: '65vh' }} />
                ) : isText ? (
                    <Box component="pre" sx={{ width: '100%', maxHeight: '60vh', overflow: 'auto', p: 2, bgcolor: 'background.default', borderRadius: 1, fontSize: '0.85rem' }}>
                        {previewData}
                    </Box>
                ) : (
                    <Typography variant="body2">Aperçu direct non disponible pour ce type de fichier.</Typography>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} color="primary">Fermer</Button>
            </DialogActions>
        </Dialog>
    );
}
