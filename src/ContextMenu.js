import React from 'react';
import { Menu, MenuItem, ListItemIcon, ListItemText } from '@mui/material';
import { FaDownload, FaTrash, FaShareAlt, FaEye, FaEdit, FaFileArchive, FaStar, FaRegStar, FaFileCode, FaFolderOpen, FaPlayCircle } from 'react-icons/fa';

export default function ContextMenu({
    mousePosition,
    onClose,
    file,
    onDownload,
    onDelete,
    onShare,
    onPreview,
    onRename,
    onDownloadZip,
    onToggleStar,
    isStarred,
    onEditText,
    onMove,
    onPlayMedia
}) {
    if (!mousePosition || !file) return null;

    const isDir = file.type === 'directory';
    const starred = isStarred && file ? isStarred(file.path) : false;
    const isText = file && file.name && file.name.match(/\.(txt|md|json|js|jsx|ts|tsx|html|css|py|csv|xml|log|env|yml|yaml)$/i);
    const isMedia = file && file.name && file.name.match(/\.(mp3|wav|ogg|aac|m4a|mp4|webm|ogv|mov)$/i);

    return (
        <Menu
            open={!!mousePosition}
            onClose={onClose}
            anchorReference="anchorPosition"
            anchorPosition={
                mousePosition !== null
                    ? { top: mousePosition.mouseY, left: mousePosition.mouseX }
                    : undefined
            }
        >
            <MenuItem onClick={() => { onClose(); onToggleStar(file.path); }}>
                <ListItemIcon>{starred ? <FaStar size={15} color="#eab308" /> : <FaRegStar size={15} />}</ListItemIcon>
                <ListItemText>{starred ? "Retirer des favoris" : "Ajouter aux favoris"}</ListItemText>
            </MenuItem>

            {!isDir && (
                <MenuItem onClick={() => { onClose(); onPreview(file); }}>
                    <ListItemIcon><FaEye size={15} /></ListItemIcon>
                    <ListItemText>Aperçu / Prévisualiser</ListItemText>
                </MenuItem>
            )}

            {!isDir && isMedia && onPlayMedia && (
                <MenuItem onClick={() => { onClose(); onPlayMedia(file); }}>
                    <ListItemIcon><FaPlayCircle size={15} color="#10b981" /></ListItemIcon>
                    <ListItemText>Lire dans le mini-lecteur</ListItemText>
                </MenuItem>
            )}

            {!isDir && isText && (
                <MenuItem onClick={() => { onClose(); onEditText(file); }}>
                    <ListItemIcon><FaFileCode size={15} color="#6366f1" /></ListItemIcon>
                    <ListItemText>Modifier le texte</ListItemText>
                </MenuItem>
            )}

            {!isDir && (
                <MenuItem onClick={() => { onClose(); onDownload(file); }}>
                    <ListItemIcon><FaDownload size={15} /></ListItemIcon>
                    <ListItemText>Télécharger</ListItemText>
                </MenuItem>
            )}

            {isDir && (
                <MenuItem onClick={() => { onClose(); onDownloadZip(file); }}>
                    <ListItemIcon><FaFileArchive size={15} /></ListItemIcon>
                    <ListItemText>Télécharger en .ZIP</ListItemText>
                </MenuItem>
            )}

            {!isDir && (
                <MenuItem onClick={() => { onClose(); onShare(file); }}>
                    <ListItemIcon><FaShareAlt size={15} /></ListItemIcon>
                    <ListItemText>Partager (Lien)</ListItemText>
                </MenuItem>
            )}

            <MenuItem onClick={() => { onClose(); onRename(file); }}>
                <ListItemIcon><FaEdit size={15} /></ListItemIcon>
                <ListItemText>Renommer</ListItemText>
            </MenuItem>

            {onMove && (
                <MenuItem onClick={() => { onClose(); onMove(file); }}>
                    <ListItemIcon><FaFolderOpen size={15} /></ListItemIcon>
                    <ListItemText>Déplacer vers...</ListItemText>
                </MenuItem>
            )}

            <MenuItem onClick={() => { onClose(); onDelete(file); }} sx={{ color: 'error.main' }}>
                <ListItemIcon><FaTrash size={15} color="inherit" /></ListItemIcon>
                <ListItemText>{isDir ? "Supprimer le dossier" : "Supprimer"}</ListItemText>
            </MenuItem>
        </Menu>
    );
}
