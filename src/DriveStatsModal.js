import React, { useState, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Box, Grid, Card, CardContent, LinearProgress } from '@mui/material';
import { FaChartPie, FaDatabase, FaFileAlt, FaImages, FaVideo, FaMusic } from 'react-icons/fa';
import { formatSize } from './file-utils';

export default function DriveStatsModal({ open, onClose, fileManager }) {
    const [stats, setStats] = useState({
        totalFiles: 0,
        totalFolders: 0,
        totalSize: 0,
        byType: { images: 0, videos: 0, audio: 0, docs: 0, others: 0 },
        sizeByType: { images: 0, videos: 0, audio: 0, docs: 0, others: 0 }
    });

    useEffect(() => {
        if (!fileManager || !open) return;

        let files = 0;
        let folders = 0;
        let size = 0;
        const byType = { images: 0, videos: 0, audio: 0, docs: 0, others: 0 };
        const sizeByType = { images: 0, videos: 0, audio: 0, docs: 0, others: 0 };

        const queue = [""];
        while (queue.length > 0) {
            const current = queue.pop();
            const children = fileManager.getChildren(current.path !== undefined ? current.path : current);
            for (let k in children) {
                const item = children[k];
                if (item.type === 'directory') {
                    folders++;
                    queue.push(item);
                } else {
                    files++;
                    const itemSize = item.size || 0;
                    size += itemSize;

                    const ext = (item.name.split('.').pop() || '').toLowerCase();
                    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) {
                        byType.images++;
                        sizeByType.images += itemSize;
                    } else if (['mp4', 'webm', 'mkv', 'avi', 'mov'].includes(ext)) {
                        byType.videos++;
                        sizeByType.videos += itemSize;
                    } else if (['mp3', 'wav', 'ogg', 'aac', 'flac'].includes(ext)) {
                        byType.audio++;
                        sizeByType.audio += itemSize;
                    } else if (['txt', 'pdf', 'doc', 'docx', 'md', 'json', 'js', 'py'].includes(ext)) {
                        byType.docs++;
                        sizeByType.docs += itemSize;
                    } else {
                        byType.others++;
                        sizeByType.others += itemSize;
                    }
                }
            }
        }

        setStats({ totalFiles: files, totalFolders: folders, totalSize: size, byType, sizeByType });
    }, [fileManager, open]);

    const getPercent = (val) => stats.totalSize > 0 ? Math.round((val / stats.totalSize) * 100) : 0;

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <FaChartPie color="#6366f1" />
                <span>Statistiques & Utilisation du Drive</span>
            </DialogTitle>
            <DialogContent dividers>
                {/* Résumé global */}
                <Grid container spacing={2} sx={{ mb: 3 }}>
                    <Grid item xs={4}>
                        <Card sx={{ bgcolor: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', textAlign: 'center', p: 1.5 }}>
                            <Typography variant="caption" color="text.secondary">Taille totale</Typography>
                            <Typography variant="h6" sx={{ fontWeight: 800, color: '#6366f1' }}>{formatSize(stats.totalSize)}</Typography>
                        </Card>
                    </Grid>
                    <Grid item xs={4}>
                        <Card sx={{ bgcolor: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', textAlign: 'center', p: 1.5 }}>
                            <Typography variant="caption" color="text.secondary">Fichiers</Typography>
                            <Typography variant="h6" sx={{ fontWeight: 800, color: '#10b981' }}>{stats.totalFiles}</Typography>
                        </Card>
                    </Grid>
                    <Grid item xs={4}>
                        <Card sx={{ bgcolor: 'rgba(168,85,247,0.08)', border: '1px solid rgba(168,85,247,0.2)', textAlign: 'center', p: 1.5 }}>
                            <Typography variant="caption" color="text.secondary">Dossiers</Typography>
                            <Typography variant="h6" sx={{ fontWeight: 800, color: '#a855f7' }}>{stats.totalFolders}</Typography>
                        </Card>
                    </Grid>
                </Grid>

                {/* Répartition par type */}
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2 }}>Répartition du stockage</Typography>

                <Box sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <FaImages color="#3b82f6" /> Images ({stats.byType.images})
                        </Typography>
                        <Typography variant="caption">{formatSize(stats.sizeByType.images)} ({getPercent(stats.sizeByType.images)}%)</Typography>
                    </Box>
                    <LinearProgress variant="determinate" value={getPercent(stats.sizeByType.images)} sx={{ height: 6, borderRadius: 3 }} />
                </Box>

                <Box sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <FaVideo color="#ec4899" /> Vidéos ({stats.byType.videos})
                        </Typography>
                        <Typography variant="caption">{formatSize(stats.sizeByType.videos)} ({getPercent(stats.sizeByType.videos)}%)</Typography>
                    </Box>
                    <LinearProgress variant="determinate" color="secondary" value={getPercent(stats.sizeByType.videos)} sx={{ height: 6, borderRadius: 3 }} />
                </Box>

                <Box sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <FaMusic color="#eab308" /> Audio & Musiques ({stats.byType.audio})
                        </Typography>
                        <Typography variant="caption">{formatSize(stats.sizeByType.audio)} ({getPercent(stats.sizeByType.audio)}%)</Typography>
                    </Box>
                    <LinearProgress variant="determinate" color="warning" value={getPercent(stats.sizeByType.audio)} sx={{ height: 6, borderRadius: 3 }} />
                </Box>

                <Box sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <FaFileAlt color="#10b981" /> Documents & Code ({stats.byType.docs})
                        </Typography>
                        <Typography variant="caption">{formatSize(stats.sizeByType.docs)} ({getPercent(stats.sizeByType.docs)}%)</Typography>
                    </Box>
                    <LinearProgress variant="determinate" color="success" value={getPercent(stats.sizeByType.docs)} sx={{ height: 6, borderRadius: 3 }} />
                </Box>
            </DialogContent>
            <DialogActions sx={{ p: 2 }}>
                <Button onClick={onClose}>Fermer</Button>
            </DialogActions>
        </Dialog>
    );
}
