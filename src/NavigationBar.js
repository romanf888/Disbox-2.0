import React, { useState, useEffect } from 'react';
import { Container, Nav, Navbar, NavItem, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { FaHdd, FaLock, FaLockOpen, FaGithub, FaCloud, FaDiscord, FaChartPie, FaCode } from 'react-icons/fa';
import { getCurrentDiscordUser, getDiscordAuthUrl } from './discord-auth';

function NavigationBar({ onOpenDrives, isEncrypted, onToggleEncryption, onOpenStats, onOpenApi }) {
    const [discordUser, setDiscordUser] = useState(null);

    useEffect(() => {
        setDiscordUser(getCurrentDiscordUser());
    }, []);

    return (
        <Navbar variant="dark" className="modern-navbar sticky-top">
            <Container fluid className="px-3">
                <Navbar.Brand as={Link} to="/" className="d-flex align-items-center gap-2">
                    <span style={{ fontSize: "1.4rem", color: "#6366f1" }}><FaCloud /></span>
                    <span className="brand-badge">Disbox</span>
                </Navbar.Brand>
                <Navbar.Collapse>
                    <Nav className="me-auto ms-3 gap-1">
                        <NavItem href="/home">
                            <Nav.Link as={Link} to="/home" className="px-3 py-1 rounded" style={{ fontSize: '0.9rem', color: '#cbd5e1' }}>
                                Accueil
                            </Nav.Link>
                        </NavItem>
                        <NavItem href="/setup">
                            <Nav.Link as={Link} to="/setup" className="px-3 py-1 rounded" style={{ fontSize: '0.9rem', color: '#cbd5e1' }}>
                                Configuration
                            </Nav.Link>
                        </NavItem>
                    </Nav>
                    <Nav className="ml-auto align-items-center gap-2">
                        {/* API & Intégration */}
                        {onOpenApi && (
                            <Button
                                variant="dark"
                                size="sm"
                                className="d-flex align-items-center gap-2 px-2.5 py-1"
                                style={{
                                    borderRadius: '8px',
                                    border: '1px solid rgba(255,255,255,0.12)',
                                    fontSize: '0.85rem'
                                }}
                                onClick={onOpenApi}
                                title="Intégrer un fichier sur votre site web (API / HTML)"
                            >
                                <FaCode size={13} style={{ color: '#a855f7' }} />
                                <span>API</span>
                            </Button>
                        )}

                        {/* Statistiques */}
                        {onOpenStats && (
                            <Button
                                variant="dark"
                                size="sm"
                                className="d-flex align-items-center gap-2 px-2.5 py-1"
                                style={{
                                    borderRadius: '8px',
                                    border: '1px solid rgba(255,255,255,0.12)',
                                    fontSize: '0.85rem'
                                }}
                                onClick={onOpenStats}
                                title="Statistiques & Analyse du stockage"
                            >
                                <FaChartPie size={13} style={{ color: '#10b981' }} />
                                <span>Stats</span>
                            </Button>
                        )}

                        {/* Discord Account */}
                        {discordUser ? (
                            <Button
                                variant="dark"
                                size="sm"
                                className="d-flex align-items-center gap-2 px-2.5 py-1"
                                style={{
                                    borderRadius: '8px',
                                    border: '1px solid rgba(88, 101, 242, 0.4)',
                                    bgcolor: 'rgba(88, 101, 242, 0.1)',
                                    fontSize: '0.85rem'
                                }}
                                onClick={onOpenDrives}
                                title="Compte Discord synchronisé"
                            >
                                <FaDiscord size={14} color="#5865F2" />
                                <span style={{ color: '#c7d2fe', fontWeight: 600 }}>{discordUser.username}</span>
                            </Button>
                        ) : (
                            <Button
                                variant="dark"
                                size="sm"
                                className="d-flex align-items-center gap-2 px-2.5 py-1"
                                style={{
                                    borderRadius: '8px',
                                    border: '1px solid rgba(88, 101, 242, 0.3)',
                                    fontSize: '0.85rem',
                                    color: '#cbd5e1'
                                }}
                                onClick={() => { window.location.href = getDiscordAuthUrl(); }}
                                title="Se connecter avec Discord"
                            >
                                <FaDiscord size={14} color="#5865F2" />
                                <span>Connexion Discord</span>
                            </Button>
                        )}

                        {/* Chiffrement */}
                        <Button 
                            variant={isEncrypted ? "warning" : "dark"} 
                            size="sm" 
                            className="d-flex align-items-center gap-2 px-3 py-1"
                            style={{
                                borderRadius: '8px',
                                border: isEncrypted ? 'none' : '1px solid rgba(255,255,255,0.12)',
                                fontSize: '0.85rem',
                                fontWeight: 500
                            }}
                            onClick={onToggleEncryption}
                            title="Chiffrement de bout en bout AES-256"
                        >
                            {isEncrypted ? <FaLock size={12} /> : <FaLockOpen size={12} />}
                            <span>{isEncrypted ? "Chiffré (AES-256)" : "Chiffrer"}</span>
                        </Button>

                        {/* Drives */}
                        <Button 
                            variant="dark" 
                            size="sm" 
                            className="d-flex align-items-center gap-2 px-3 py-1"
                            style={{
                                borderRadius: '8px',
                                border: '1px solid rgba(255,255,255,0.12)',
                                fontSize: '0.85rem',
                                fontWeight: 500
                            }}
                            onClick={onOpenDrives}
                            title="Gérer vos webhooks Discord"
                        >
                            <FaHdd size={12} style={{ color: '#6366f1' }} />
                            <span>Mes Drives</span>
                        </Button>

                        <NavItem href="https://github.com/DisboxApp/web">
                            <Nav.Link href="https://github.com/DisboxApp/web" target="_blank" rel="noopener noreferrer" className="d-flex align-items-center gap-1 ms-2" style={{ color: '#94a3b8' }}>
                                <FaGithub size={16} />
                            </Nav.Link>
                        </NavItem>
                    </Nav>
                </Navbar.Collapse>
            </Container>
        </Navbar>
    );
}

export default NavigationBar;
