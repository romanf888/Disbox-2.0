import React, { useState, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Typography, Box, Alert } from '@mui/material';
import { FaEdit, FaSave } from 'react-icons/fa';

export default function TextEditorModal({ open, onClose, file, initialContent, onSave }) {
    const [content, setContent] = useState('');
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState('');

    useEffect(() => {
        setContent(initialContent || '');
        setMsg('');
    }, [initialContent, open]);

    if (!file) return null;

    const handleSave = async () => {
        setSaving(true);
        setMsg('');
        try {
            await onSave(file, content);
            setMsg('Fichier enregistré avec succès !');
            setTimeout(() => {
                onClose();
            }, 1000);
        } catch (e) {
            setMsg(`Erreur : ${e.message}`);
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <FaEdit color="#6366f1" />
                <span>Éditeur de texte : {file.name}</span>
            </DialogTitle>
            <DialogContent dividers>
                {msg && <Alert severity={msg.includes('Erreur') ? 'error' : 'success'} sx={{ mb: 2 }}>{msg}</Alert>}
                <TextField
                    fullWidth
                    multiline
                    rows={18}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    variant="outlined"
                    sx={{
                        fontFamily: 'monospace',
                        '& .MuiInputBase-input': {
                            fontFamily: "'JetBrains Mono', Consolas, monospace",
                            fontSize: '0.9rem',
                            lineHeight: 1.5
                        }
                    }}
                />
            </DialogContent>
            <DialogActions sx={{ p: 2 }}>
                <Button onClick={onClose}>Annuler</Button>
                <Button
                    variant="contained"
                    className="btn-modern-primary"
                    startIcon={<FaSave />}
                    onClick={handleSave}
                    disabled={saving}
                >
                    {saving ? "Enregistrement..." : "Enregistrer"}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
