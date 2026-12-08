import React, { useState, useRef } from 'react';
import { useSearchParams, useLocation } from "react-router-dom";
import { 
    Box, 
    Container, 
    Typography, 
    Card, 
    CardContent, 
    LinearProgress, 
    linearProgressClasses, 
    styled,
    Tooltip
} from '@mui/material';
import { Helmet } from "react-helmet";
import './App.css';
import { downloadFromAttachmentUrls } from "./disbox-file-manager";
import { formatSize, pickLocationAsWritable, getMimeType } from "./file-utils.js";
import NavigationBar from './NavigationBar';
import FileIcon from './FileIcon';
import pako from 'pako';
import { FaCloudDownloadAlt, FaCheckCircle, FaEye, FaQrcode, FaLock } from 'react-icons/fa';
import { sha256 } from 'js-sha256';
import { TextField, Button as MuiButton } from '@mui/material';

const BorderLinearProgress = styled(LinearProgress)(({ theme }) => ({
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    [`& .${linearProgressClasses.bar}`]: {
        borderRadius: 5,
        background: 'linear-gradient(90deg, #6366f1 0%, #a855f7 100%)',
    },
}));

export default function File() {
    const [routerSearchParams] = useSearchParams();
    const locationData = useLocation();
    const windowParams = new URLSearchParams(window.location.search);

    const fileNameParam = routerSearchParams.get("name") || windowParams.get("name");
    const fileSize = routerSearchParams.get("size") || windowParams.get("size");
    const attachmentUrlsParam = routerSearchParams.get("attachmentUrls") || windowParams.get("attachmentUrls");
    const expParam = routerSearchParams.get("exp") || windowParams.get("exp");
    const lockParam = routerSearchParams.get("lock") || windowParams.get("lock");
    const rawHashValue = (locationData.hash && locationData.hash !== '') ? locationData.hash : window.location.hash;

    const isExpired = expParam && Date.now() > Number(expParam);
    const [unlocked, setUnlocked] = useState(!lockParam);
    const [pinInput, setPinInput] = useState("");
    const [pinError, setPinError] = useState(false);

    const [progressValue, setProgressValue] = useState(-1);
    const [currentlyDownloading, setCurrentlyDownloading] = useState(false);
    const [downloadFinished, setDownloadFinished] = useState(false);
    const [downloadSpeed, setDownloadSpeed] = useState("");
    const [previewUrl, setPreviewUrl] = useState(null);
    const [previewText, setPreviewText] = useState(null);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [showQr, setShowQr] = useState(false);
    const speedRef = useRef({ lastTime: 0, lastBytes: 0 });

    const fileName = fileNameParam || "Fichier partagé";

    const onProgress = (value, total) => {
        if (!total || total <= 0) return;
        const percentage = Math.min(100, Math.round((value / total) * 100));
        setProgressValue(percentage);

        const now = Date.now();
        if (value === 0 || total <= 1) {
            speedRef.current = { lastTime: now, lastBytes: 0 };
            if (value === 0) setDownloadSpeed("");
        } else {
            const dt = (now - speedRef.current.lastTime) / 1000;
            const bytesDiff = value - speedRef.current.lastBytes;
            if (dt >= 0.2 && bytesDiff > 0) {
                setDownloadSpeed(`${formatSize(bytesDiff / dt)}/s`);
                speedRef.current = { lastTime: now, lastBytes: value };
            }
        }

        if (percentage === 100) {
            setTimeout(() => {
                setCurrentlyDownloading(false);
                setDownloadFinished(true);
                setDownloadSpeed("");
            }, 1200);
        }
    };

    async function download() {
        let attachmentUrlsArray;

        if (attachmentUrlsParam) {
            let base64AttachmentUrls = attachmentUrlsParam;
            base64AttachmentUrls = base64AttachmentUrls.replace(/~/g, '+').replace(/_/g, '/').replace(/-/g, '=');
            attachmentUrlsArray = JSON.parse(atob(base64AttachmentUrls));
        } else {
            const rawHash = rawHashValue.replace(/~/g, '+').replace(/_/g, '/').replace(/-/g, '=').replace(/#/g, '');
            const base64AttachmentUrls = atob(rawHash);
            const u8Array = new Uint8Array(base64AttachmentUrls.length);
            for (let i = 0; i < base64AttachmentUrls.length; i++) {
                u8Array[i] = base64AttachmentUrls.charCodeAt(i);
            }

            try {
                const attachmentUrls = pako.inflate(new Uint8Array(u8Array), { to: 'string' });
                attachmentUrlsArray = JSON.parse(attachmentUrls);
            } catch (error) {
                alert(`Erreur de décodage du lien de partage : ${error.message}`);
                return;
            }
        }

        try {
            const writable = await pickLocationAsWritable(fileName);
            setCurrentlyDownloading(true);
            setDownloadFinished(false);
            setProgressValue(0);
            await downloadFromAttachmentUrls(attachmentUrlsArray, writable, onProgress, fileSize);
        } catch (error) {
            alert(`Erreur lors du téléchargement : ${error.message}`);
            setCurrentlyDownloading(false);
        }
    }

    async function handlePreview() {
        setPreviewLoading(true);
        try {
            let attachmentUrlsArray;
            if (attachmentUrlsParam) {
                let base64AttachmentUrls = attachmentUrlsParam.replace(/~/g, '+').replace(/_/g, '/').replace(/-/g, '=');
                attachmentUrlsArray = JSON.parse(atob(base64AttachmentUrls));
            } else {
                const rawHash = rawHashValue.replace(/~/g, '+').replace(/_/g, '/').replace(/-/g, '=').replace(/#/g, '');
                const base64AttachmentUrls = atob(rawHash);
                const u8Array = new Uint8Array(base64AttachmentUrls.length);
                for (let i = 0; i < base64AttachmentUrls.length; i++) {
                    u8Array[i] = base64AttachmentUrls.charCodeAt(i);
                }
                const attachmentUrls = pako.inflate(new Uint8Array(u8Array), { to: 'string' });
                attachmentUrlsArray = JSON.parse(attachmentUrls);
            }

            const chunks = [];
            const dummyStream = {
                write: async (uint8) => chunks.push(uint8),
                close: async () => {}
            };
            await downloadFromAttachmentUrls(attachmentUrlsArray, dummyStream, null, fileSize);
            const totalLength = chunks.reduce((acc, c) => acc + c.length, 0);
            const merged = new Uint8Array(totalLength);
            let offset = 0;
            for (const c of chunks) {
                merged.set(c, offset);
                offset += c.length;
            }

            if (fileName.match(/\.(txt|md|json|js|jsx|ts|tsx|html|css|py|csv|xml|log|env)$/i)) {
                setPreviewText(new TextDecoder().decode(merged));
            } else {
                setPreviewUrl(URL.createObjectURL(new Blob([merged])));
            }
        } catch (e) {
            alert(`Impossible de charger l'aperçu : ${e.message}`);
        } finally {
            setPreviewLoading(false);
        }
    }

    const isValid = fileNameParam !== null && (attachmentUrlsParam !== null || (rawHashValue && rawHashValue !== '')) && fileSize !== null;

    return (
        <Box sx={{ minHeight: '100vh', bgcolor: '#0f111a', color: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
            <Helmet>
                <title>{fileName} - Disbox</title>
                <meta name="description" content="Fichier partagé via Disbox" />
            </Helmet>
            
            <NavigationBar />

            <Container maxWidth="sm" sx={{ my: 'auto', py: 6 }}>
                {!isValid ? (
                    <Card sx={{ bgcolor: '#161926', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 4, p: 4, textAlign: 'center' }}>
                        <Typography variant="h5" sx={{ fontWeight: 700, color: '#ef4444', mb: 1 }}>
                            Lien de partage invalide
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                            Ce lien de téléchargement semble incomplet ou a expiré.
                        </Typography>
                    </Card>
                ) : isExpired ? (
                    <Card sx={{ bgcolor: '#161926', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 4, p: 4, textAlign: 'center' }}>
                        <Typography variant="h5" sx={{ fontWeight: 700, color: '#f59e0b', mb: 1 }}>
                            Lien expiré
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                            La durée de validité de ce lien de partage est dépassée.
                        </Typography>
                    </Card>
                ) : !unlocked ? (
                    <Card sx={{ bgcolor: '#161926', color: '#f8fafc', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 4, p: 4, textAlign: 'center' }}>
                        <Box sx={{ mb: 2, color: '#6366f1' }}><FaLock size={36} /></Box>
                        <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                            Fichier protégé par mot de passe
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#94a3b8', mb: 3 }}>
                            Entrez le mot de passe pour accéder à « {fileName} ».
                        </Typography>
                        <TextField
                            type="password"
                            size="small"
                            fullWidth
                            placeholder="Mot de passe"
                            value={pinInput}
                            onChange={(e) => { setPinInput(e.target.value); setPinError(false); }}
                            error={pinError}
                            helperText={pinError ? "Mot de passe incorrect" : ""}
                            sx={{ mb: 2, '& .MuiInputBase-input': { color: '#fff' } }}
                        />
                        <MuiButton
                            fullWidth
                            variant="contained"
                            className="btn-modern-primary"
                            onClick={() => {
                                if (sha256(pinInput) === lockParam) {
                                    setUnlocked(true);
                                } else {
                                    setPinError(true);
                                }
                            }}
                        >
                            Déverrouiller
                        </MuiButton>
                    </Card>
                ) : (
                    <Card sx={{
                        bgcolor: '#161926',
                        color: '#f8fafc',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: 4,
                        boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
                        p: { xs: 3, md: 5 },
                        textAlign: 'center'
                    }}>
                        <CardContent>
                            {/* Icône du fichier */}
                            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
                                <Box sx={{ 
                                    width: 80, 
                                    height: 80, 
                                    borderRadius: 3, 
                                    bgcolor: 'rgba(99, 102, 241, 0.1)', 
                                    color: '#c7d2fe',
                                    display: 'flex', 
                                    alignItems: 'center', 
                                    justifyContent: 'center',
                                    border: '1px solid rgba(99, 102, 241, 0.2)'
                                }}>
                                    <FileIcon mimeType={getMimeType(fileName)} />
                                </Box>
                            </Box>

                            {/* Nom du fichier */}
                            <Typography variant="h5" sx={{ fontWeight: 800, wordBreak: 'break-all', mb: 1, color: '#f8fafc' }}>
                                {fileName}
                            </Typography>

                            {/* Taille */}
                            <Typography variant="body2" sx={{ color: '#94a3b8', mb: 4, fontWeight: 500 }}>
                                {formatSize(fileSize)} &bull; Partagé via Disbox
                            </Typography>

                            {/* Bouton de téléchargement */}
                            <Box sx={{ display: 'flex', gap: 1.5, flexDirection: 'column' }}>
                                <button
                                    className="btn-modern-primary"
                                    disabled={currentlyDownloading}
                                    onClick={download}
                                    style={{
                                        width: '100%',
                                        padding: '0.9rem',
                                        fontSize: '1.1rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: 10,
                                        cursor: currentlyDownloading ? 'not-allowed' : 'pointer',
                                        opacity: currentlyDownloading ? 0.7 : 1
                                    }}
                                >
                                    <FaCloudDownloadAlt size={20} />
                                    <span>{currentlyDownloading ? "Téléchargement en cours..." : "Télécharger le fichier"}</span>
                                </button>

                                <Box sx={{ display: 'flex', gap: 1.5 }}>
                                    <button
                                        className="btn-modern-secondary"
                                        disabled={previewLoading}
                                        onClick={handlePreview}
                                        style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: '#e2e8f0' }}
                                    >
                                        <FaEye size={15} />
                                        <span>{previewLoading ? "Chargement..." : "Aperçu direct"}</span>
                                    </button>
                                    <button
                                        className="btn-modern-secondary"
                                        onClick={() => setShowQr(!showQr)}
                                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: '#e2e8f0' }}
                                    >
                                        <FaQrcode size={15} />
                                        <span>QR Code</span>
                                    </button>
                                </Box>
                            </Box>

                            {showQr && (
                                <Box sx={{ mt: 3, p: 2, bgcolor: '#fff', borderRadius: 2, display: 'inline-block' }}>
                                    <img
                                        src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(window.location.href)}`}
                                        alt="QR Code de partage"
                                        style={{ display: 'block' }}
                                    />
                                </Box>
                            )}

                            {previewUrl && (
                                <Box sx={{ mt: 3 }}>
                                    {fileName.match(/\.(jpeg|jpg|gif|png|webp|svg)$/i) ? (
                                        <img src={previewUrl} alt={fileName} style={{ maxWidth: '100%', maxHeight: 350, borderRadius: 8 }} />
                                    ) : fileName.match(/\.(mp4|webm|ogv|mov)$/i) ? (
                                        <video controls src={previewUrl} style={{ width: '100%', maxHeight: 350, borderRadius: 8 }} />
                                    ) : fileName.match(/\.(mp3|wav|ogg|aac|m4a)$/i) ? (
                                        <audio controls src={previewUrl} style={{ width: '100%' }} />
                                    ) : null}
                                </Box>
                            )}

                            {previewText !== null && (
                                <Box component="pre" sx={{ mt: 3, p: 2, bgcolor: '#0f111a', borderRadius: 2, textAlign: 'left', maxHeight: 300, overflow: 'auto', fontSize: '0.8rem' }}>
                                    {previewText}
                                </Box>
                            )}

                            {/* Barre de progression */}
                            {currentlyDownloading && (
                                <Box sx={{ mt: 3 }}>
                                    <BorderLinearProgress variant="determinate" value={progressValue} />
                                    <Typography variant="caption" sx={{ color: '#c7d2fe', fontWeight: 600, mt: 1, display: 'block' }}>
                                        {progressValue}% téléchargé {downloadSpeed ? `• ${downloadSpeed}` : ''}
                                    </Typography>
                                </Box>
                            )}

                            {/* Succès */}
                            {downloadFinished && (
                                <Box sx={{ mt: 3, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, color: '#10b981' }}>
                                    <FaCheckCircle size={18} />
                                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                        Téléchargement terminé avec succès !
                                    </Typography>
                                </Box>
                            )}
                        </CardContent>
                    </Card>
                )}
            </Container>

            {/* Footer */}
            <Box sx={{ mt: 'auto', py: 3, textAlign: 'center', borderTop: '1px solid rgba(255, 255, 255, 0.05)', color: '#64748b', fontSize: '0.85rem' }}>
                Disbox &bull; Stockage cloud décentralisé &bull; 2026
            </Box>
        </Box>
    );
}
