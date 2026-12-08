import React from 'react';
import { Grid, Card, CardContent, Typography, Box, IconButton, Tooltip } from '@mui/material';
import FileIcon from './FileIcon';
import { formatSize, getMimeType } from './file-utils';
import { FaFolder, FaStar, FaRegStar, FaEye, FaDownload, FaShareAlt, FaTrash, FaLock } from 'react-icons/fa';

export default function GridView({ rows, onOpenDirectory, onPreview, onDownload, onShare, onDelete, onToggleStar, isStarred }) {
    if (!rows || rows.length === 0) {
        return (
            <Box sx={{ p: 6, textAlign: 'center', color: '#64748b' }}>
                <Typography variant="body1">Aucun fichier ou dossier dans cet emplacement.</Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ p: 2, height: '100%', overflowY: 'auto' }}>
            <Grid container spacing={2}>
                {rows.map((file) => {
                    const isDir = file.type === 'directory';
                    const starred = isStarred(file.path);

                    return (
                        <Grid item xs={12} sm={6} md={4} lg={3} xl={2.4} key={file.id}>
                            <Card
                                sx={{
                                    bgcolor: 'background.paper',
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    borderRadius: 3,
                                    transition: 'all 0.2s ease',
                                    cursor: isDir ? 'pointer' : 'default',
                                    position: 'relative',
                                    '&:hover': {
                                        transform: 'translateY(-2px)',
                                        borderColor: '#6366f1',
                                        boxShadow: '0 8px 20px rgba(0,0,0,0.25)'
                                    }
                                }}
                                onDoubleClick={() => {
                                    if (isDir) onOpenDirectory(file.path);
                                    else onPreview(file);
                                }}
                            >
                                {/* Bouton Favori Étoile */}
                                <IconButton
                                    size="small"
                                    onClick={(e) => { e.stopPropagation(); onToggleStar(file.path); }}
                                    sx={{ position: 'absolute', top: 8, right: 8, color: starred ? '#eab308' : '#64748b', zIndex: 2 }}
                                >
                                    {starred ? <FaStar size={14} /> : <FaRegStar size={14} />}
                                </IconButton>

                                <CardContent sx={{ p: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                                    {/* Icône principale */}
                                    <Box sx={{ my: 1.5, position: 'relative' }}>
                                        {isDir ? (
                                            <FaFolder size={48} color="#6366f1" />
                                        ) : (
                                            <FileIcon mimeType={getMimeType(file.name)} />
                                        )}
                                        {file.encrypted && (
                                            <span style={{ position: 'absolute', bottom: -4, right: -4, color: '#ffb74d' }}>
                                                <FaLock size={12} />
                                            </span>
                                        )}
                                    </Box>

                                    {/* Nom */}
                                    <Tooltip title={file.name}>
                                        <Typography
                                            variant="subtitle2"
                                            noWrap
                                            sx={{ fontWeight: 600, width: '100%', mb: 0.5 }}
                                        >
                                            {file.name}
                                        </Typography>
                                    </Tooltip>

                                    {/* Métadonnées */}
                                    <Typography variant="caption" color="text.secondary">
                                        {isDir ? "Dossier" : formatSize(file.size)}
                                    </Typography>

                                    {/* Actions rapides au bas de la carte */}
                                    <Box sx={{ display: 'flex', gap: 0.5, mt: 1.5 }} onClick={(e) => e.stopPropagation()}>
                                        {!isDir && (
                                            <Tooltip title="Aperçu">
                                                <IconButton size="small" color="primary" onClick={() => onPreview(file)}>
                                                    <FaEye size={12} />
                                                </IconButton>
                                            </Tooltip>
                                        )}
                                        {!isDir && (
                                            <Tooltip title="Télécharger">
                                                <IconButton size="small" color="inherit" onClick={() => onDownload(file)}>
                                                    <FaDownload size={12} />
                                                </IconButton>
                                            </Tooltip>
                                        )}
                                        {!isDir && (
                                            <Tooltip title="Partager">
                                                <IconButton size="small" color="inherit" onClick={() => onShare(file)}>
                                                    <FaShareAlt size={12} />
                                                </IconButton>
                                            </Tooltip>
                                        )}
                                        <Tooltip title="Supprimer">
                                            <IconButton size="small" color="error" onClick={() => onDelete(file)}>
                                                <FaTrash size={12} />
                                            </IconButton>
                                        </Tooltip>
                                    </Box>
                                </CardContent>
                            </Card>
                        </Grid>
                    );
                })}
            </Grid>
        </Box>
    );
}
