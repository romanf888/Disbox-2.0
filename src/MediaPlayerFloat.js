import React from 'react';
import { Box, Typography, IconButton, Paper } from '@mui/material';
import { FaTimes, FaMusic, FaVideo } from 'react-icons/fa';

export default function MediaPlayerFloat({ media, onClose }) {
    if (!media) return null;

    const isVideo = media.name.match(/\.(mp4|webm|ogv|mov)$/i);

    return (
        <Paper
            elevation={8}
            sx={{
                position: 'fixed',
                bottom: 20,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 1300,
                width: { xs: '92%', sm: 420 },
                bgcolor: 'background.paper',
                border: '1px solid rgba(99, 102, 241, 0.35)',
                borderRadius: 3,
                p: 1.5,
                boxShadow: '0 16px 32px rgba(0,0,0,0.45)'
            }}
        >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, overflow: 'hidden' }}>
                    {isVideo ? <FaVideo color="#6366f1" /> : <FaMusic color="#6366f1" />}
                    <Typography variant="subtitle2" noWrap sx={{ fontWeight: 600 }}>
                        {media.name}
                    </Typography>
                </Box>
                <IconButton size="small" onClick={onClose}>
                    <FaTimes size={14} />
                </IconButton>
            </Box>

            {isVideo ? (
                <video controls autoPlay src={media.url} style={{ width: '100%', maxHeight: 220, borderRadius: 8 }} />
            ) : (
                <audio controls autoPlay src={media.url} style={{ width: '100%' }} />
            )}
        </Paper>
    );
}
