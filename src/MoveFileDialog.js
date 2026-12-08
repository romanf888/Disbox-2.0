import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    List,
    ListItem,
    ListItemIcon,
    ListItemText,
    Typography
} from '@mui/material';
import { FaFolder, FaFolderOpen } from 'react-icons/fa';

export default function MoveFileDialog({ open, onClose, file, fileManager, onMove }) {
    const [folders, setFolders] = useState([]);
    const [selectedPath, setSelectedPath] = useState('');

    useEffect(() => {
        if (!open || !fileManager) return;
        const allFolders = [{ name: 'Stockage (Racine)', path: '' }];
        const queue = [''];
        while (queue.length > 0) {
            const curr = queue.pop();
            const children = fileManager.getChildren(curr);
            for (const key in children) {
                const item = children[key];
                if (item.type === 'directory' && (!file || item.path !== file.path)) {
                    allFolders.push({ name: item.path, path: item.path });
                    queue.push(item.path);
                }
            }
        }
        setFolders(allFolders);
        setSelectedPath('');
    }, [open, fileManager, file]);

    if (!file) return null;

    return (
        <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
            <DialogTitle>Déplacer « {file.name} »</DialogTitle>
            <DialogContent dividers>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    Choisissez le dossier de destination :
                </Typography>
                <List dense sx={{ maxHeight: 300, overflowY: 'auto' }}>
                    {folders.map((folder) => {
                        const isSelected = selectedPath === folder.path;
                        return (
                            <ListItem
                                button
                                key={folder.path || 'root'}
                                selected={isSelected}
                                onClick={() => setSelectedPath(folder.path)}
                                sx={{ borderRadius: 1.5, mb: 0.5 }}
                            >
                                <ListItemIcon sx={{ minWidth: 34 }}>
                                    {isSelected ? <FaFolderOpen color="#6366f1" /> : <FaFolder color="#94a3b8" />}
                                </ListItemIcon>
                                <ListItemText primary={folder.name} />
                            </ListItem>
                        );
                    })}
                </List>
            </DialogContent>
            <DialogActions sx={{ p: 2 }}>
                <Button onClick={onClose}>Annuler</Button>
                <Button
                    variant="contained"
                    className="btn-modern-primary"
                    onClick={() => {
                        onMove(file, selectedPath);
                        onClose();
                    }}
                >
                    Déplacer ici
                </Button>
            </DialogActions>
        </Dialog>
    );
}
