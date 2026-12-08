import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    Button as MuiButton, 
    Dialog, 
    DialogActions, 
    DialogContent, 
    DialogTitle,
    Box,
    Typography,
    Container,
    Grid,
    Card,
    CardContent
} from '@mui/material';
import './App.css';
import NavigationBar from './NavigationBar';
import { BiLogIn } from "react-icons/bi";
import { IoInfiniteSharp } from 'react-icons/io5';
import { MdLockOutline, MdMoneyOff, MdOutlineSpeed } from 'react-icons/md';
import { FaCloud, FaRocket, FaGithub } from 'react-icons/fa';

function isMobile() {
    let check = false;
    (function (a) { 
        if (/(android|bb\d+|meego).+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|iris|kindle|lge |maemo|midp|mmp|mobile.+firefox|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows ce|xda|xiino/i.test(a) || /1207|6310|6590|3gso|4thp|50[1-6]i|770s|802s|a wa|abac|ac(er|oo|s\-)|ai(ko|rn)|al(av|ca|co)|amoi|an(ex|ny|yw)|aptu|ar(ch|go)|as(te|us)|attw|au(di|\-m|r |s )|avan|be(ck|ll|nq)|bi(lb|rd)|bl(ac|az)|br(e|v)w|bumb|bw\-(n|u)|c55\/|capi|ccwa|cdm\-|cell|chtm|cldc|cmd\-|co(mp|nd)|craw|da(it|ll|ng)|dbte|dc\-s|devi|dica|dmob|do(c|p)o|ds(12|\-d)|el(49|ai)|em(l2|ul)|er(ic|k0)|esl8|ez([4-7]0|os|wa|ze)|fetc|fly(\-|_)|g1 u|g560|gene|gf\-5|g\-mo|go(\.w|od)|gr(ad|un)|haie|hcit|hd\-(m|p|t)|hei\-|hi(pt|ta)|hp( i|ip)|hs\-c|ht(c(\-| |_|a|g|p|s|t)|tp)|hu(aw|tc)|i\-(20|go|ma)|i230|iac( |\-|\/)|ibro|idea|ig01|ikom|im1k|inno|ipaq|iris|ja(t|v)a|jbro|jemu|jigs|kddi|keji|kgt( |\/)|klon|kpt |kwc\-|kyo(c|k)|le(no|xi)|lg( g|\/(k|l|u)|50|54|\-[a-w])|libw|lynx|m1\-w|m3ga|m50\/|ma(te|ui|xo)|mc(01|21|ca)|m\-cr|me(rc|ri)|mi(o8|oa|ts)|mmef|mo(01|02|bi|de|do|t(\-| |o|v)|zz)|mt(50|p1|v )|mwbp|mywa|n10[0-2]|n20[2-3]|n30(0|2)|n50(0|2|5)|n7(0(0|1)|10)|ne((c|m)\-|on|tf|wf|wg|wt)|nok(6|i)|nzph|o2im|op(ti|wv)|oran|owg1|p800|pan(a|d|t)|pdxg|pg(13|\-([1-8]|c))|phil|pire|pl(ay|uc)|pn\-2|po(ck|rt|se)|prox|psio|pt\-g|qa\-a|qc(07|12|21|32|60|\-[2-7]|i\-)|qtek|r380|r600|raks|rim9|ro(ve|zo)|s55\/|sa(ge|ma|mm|ms|ny|va)|sc(01|h\-|oo|p\-)|sdk\/|se(c(\-|0|1)|47|mc|nd|ri)|sgh\-|shar|sie(\-|m)|sk\-0|sl(45|id)|sm(al|ar|b3|it|t5)|so(ft|ny)|sp(01|h\-|v\-|v )|sy(01|mb)|t2(18|50)|t6(00|10|18)|ta(gt|lk)|tcl\-|tdg\-|tel(i|m)|tim\-|t\-mo|to(pl|sh)|ts(70|m\-|m3|m5)|tx\-9|up(\.b|g1|si)|utst|v400|v750|veri|vi(rg|te)|vk(40|5[0-3]|\-v)|vm40|voda|vulc|vx(52|53|60|61|70|80|81|83|85|98)|w3c(\-| )|webc|whit|wi(g |nc|nw)|wmlb|wonu|x700|yas\-|your|zeto|zte\-/i.test(a.substr(0, 4))) check = true; 
    })(navigator.userAgent || navigator.vendor || window.opera);
    return check;
}

const features = [
    {
        icon: <MdMoneyOff size={32} color="#10b981" />,
        title: "100% Gratuit",
        desc: "Aucune publicité, aucun abonnement, aucun frais caché. Toutes les fonctionnalités sont libres d'accès pour toujours."
    },
    {
        icon: <MdOutlineSpeed size={32} color="#6366f1" />,
        title: "Ultra Rapide",
        desc: "Profitez des débits exceptionnels de Discord pour vos uploads et téléchargements sans bridage artificiel."
    },
    {
        icon: <IoInfiniteSharp size={32} color="#a855f7" />,
        title: "Stockage Illimité",
        desc: "Stockez autant de fichiers que vous le souhaitez sans quota de stockage : vidéos, musiques, images, archives ou sauvegardes."
    },
    {
        icon: <BiLogIn size={32} color="#f59e0b" />,
        title: "Simple & Sans Compte",
        desc: "Un simple Webhook Discord suffit. Pas besoin de créer un nouveau compte ni de renseigner d'adresse e-mail."
    },
    {
        icon: <MdLockOutline size={32} color="#ec4899" />,
        title: "Sécurisé & Privé",
        desc: "Vos données restent stockées sur votre salon privé Discord. Vous pouvez également activer le chiffrement fort AES-256."
    }
];

export default function Home() {
    const [showMobileDialog, setShowMobileDialog] = useState(isMobile());
    const navigate = useNavigate();

    return (
        <Box sx={{ minHeight: '100vh', bgcolor: '#0f111a', color: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
            <NavigationBar />

            <Dialog open={showMobileDialog} onClose={() => setShowMobileDialog(false)}>
                <DialogTitle>Attention</DialogTitle>
                <DialogContent>
                    Disbox est optimisé pour les ordinateurs de bureau. Certaines fonctionnalités peuvent être restreintes sur mobile.
                </DialogContent>
                <DialogActions>
                    <MuiButton onClick={() => setShowMobileDialog(false)}>Continuer</MuiButton>
                </DialogActions>
            </Dialog>

            {/* Hero Section */}
            <Box sx={{
                py: { xs: 8, md: 12 },
                textAlign: 'center',
                position: 'relative',
                overflow: 'hidden',
                background: 'radial-gradient(circle at 50% 20%, rgba(99, 102, 241, 0.15) 0%, transparent 60%)'
            }}>
                <Container maxWidth="md">
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, px: 2, py: 0.8, borderRadius: 5, bgcolor: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.25)', mb: 3 }}>
                        <FaCloud color="#6366f1" size={16} />
                        <Typography variant="caption" sx={{ color: '#c7d2fe', fontWeight: 600, letterSpacing: 0.5 }}>
                            STOCKAGE CLOUD DÉCENTRALISÉ SUR DISCORD
                        </Typography>
                    </Box>

                    <Typography variant="h2" sx={{
                        fontWeight: 800,
                        fontSize: { xs: '2.8rem', md: '4.5rem' },
                        letterSpacing: '-1.5px',
                        lineHeight: 1.1,
                        mb: 2.5
                    }}>
                        Votre Cloud Gratuit, Rapide & <span style={{
                            background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent'
                        }}>Illimité</span>.
                    </Typography>

                    <Typography variant="h6" sx={{ color: '#94a3b8', fontWeight: 400, maxWidth: '640px', mx: 'auto', mb: 5, fontSize: { xs: '1rem', md: '1.25rem' } }}>
                        Transformez votre serveur Discord en un disque dur sécurisé sans limite de taille ni abonnement.
                    </Typography>

                    <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, flexWrap: 'wrap' }}>
                        <button
                            className="btn-modern-primary"
                            style={{ fontSize: '1.05rem', padding: '0.85rem 2rem', display: 'flex', alignItems: 'center', gap: 10 }}
                            onClick={() => navigate("/setup")}
                        >
                            <FaRocket />
                            <span>Commencer maintenant</span>
                        </button>
                        <button
                            className="btn-modern-secondary"
                            style={{ fontSize: '1.05rem', padding: '0.85rem 1.8rem', display: 'flex', alignItems: 'center', gap: 10 }}
                            onClick={() => window.open("https://github.com/DisboxApp/web", "_blank")}
                        >
                            <FaGithub size={18} />
                            <span>Code Source</span>
                        </button>
                    </Box>
                </Container>
            </Box>

            {/* Features Section */}
            <Container maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
                <Grid container spacing={3} justifyContent="center">
                    {features.map((feat, idx) => (
                        <Grid item xs={12} sm={6} md={4} key={idx}>
                            <Card sx={{
                                height: '100%',
                                bgcolor: '#161926',
                                border: '1px solid rgba(255, 255, 255, 0.06)',
                                borderRadius: 3,
                                transition: 'all 0.25s ease',
                                '&:hover': {
                                    transform: 'translateY(-4px)',
                                    borderColor: 'rgba(99, 102, 241, 0.35)',
                                    boxShadow: '0 12px 28px rgba(0,0,0,0.4)'
                                }
                            }}>
                                <CardContent sx={{ p: 3.5 }}>
                                    <Box sx={{ mb: 2 }}>{feat.icon}</Box>
                                    <Typography variant="h6" sx={{ fontWeight: 700, color: '#f8fafc', mb: 1.5 }}>
                                        {feat.title}
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: '#94a3b8', lineHeight: 1.6 }}>
                                        {feat.desc}
                                    </Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            </Container>

            {/* Footer */}
            <Box sx={{ mt: 'auto', py: 3, textAlign: 'center', borderTop: '1px solid rgba(255, 255, 255, 0.05)', color: '#64748b', fontSize: '0.85rem' }}>
                Disbox &bull; Client Web open-source pour Discord &bull; 2026
            </Box>
        </Box>
    );
}
