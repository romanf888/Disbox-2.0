/*global chrome*/
import React, { useEffect, useState, useRef } from 'react';

import {
    CssBaseline,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    LinearProgress,
    linearProgressClasses,
    Snackbar,
    Tooltip,
    Typography,
    TextField,
    Button,
    Card,
    ToggleButton,
    ToggleButtonGroup
} from '@mui/material';
import { createTheme, styled, ThemeProvider } from '@mui/material/styles';
import { Box } from '@mui/system';
import { DataGrid, GridCloseIcon } from '@mui/x-data-grid';
import urlJoin from 'url-join';
import './App.css';
import buildColumns from './columns';
import DisboxFileManager, { FILE_DELIMITER } from "./disbox-file-manager";
import { getAvailableFileName, pickLocationAsWritable, formatSize } from "./file-utils.js";
import { sha256 } from 'js-sha256';
import NavigationBar from './NavigationBar';
import PathParts from './PathParts';
import SearchBar from './SearchBar';
import ThemeSwitch from './ThemeSwitch';
import pako from 'pako';
import ExtensionDialog from './ExtensionDialog.js';
import FilePreviewModal from './FilePreviewModal';
import ContextMenu from './ContextMenu';
import MultiDriveDialog from './MultiDriveDialog';
import { SimpleZipBuilder } from './zip-utils';
import GridView from './GridView';
import DriveStatsModal from './DriveStatsModal';
import TextEditorModal from './TextEditorModal';
import MoveFileDialog from './MoveFileDialog';
import MediaPlayerFloat from './MediaPlayerFloat';
import ApiEmbedModal from './ApiEmbedModal';

import { 
    FaCloudUploadAlt, 
    FaFolderPlus, 
    FaThLarge, 
    FaList, 
    FaStar, 
    FaRegStar, 
    FaTrashAlt, 
    FaShieldAlt 
} from 'react-icons/fa';

const darkTheme = createTheme({
    palette: {
        mode: 'dark',
        primary: { main: '#6366f1' },
        background: { default: '#0f111a', paper: '#181b26' },
    },
    typography: { fontFamily: "'Plus Jakarta Sans', sans-serif" },
    shape: { borderRadius: 10 }
});

const lightTheme = createTheme({
    palette: {
        mode: 'light',
        primary: { main: '#6366f1' },
        background: { default: '#f8fafc', paper: '#ffffff' },
    },
    typography: { fontFamily: "'Plus Jakarta Sans', sans-serif" },
    shape: { borderRadius: 10 }
});

const BorderLinearProgress = styled(LinearProgress)(({ theme }) => ({
    height: 8,
    borderRadius: 4,
    [`&.${linearProgressClasses.colorPrimary}`]: {
        backgroundColor: theme.palette.mode === 'light' ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)',
    },
    [`& .${linearProgressClasses.bar}`]: {
        borderRadius: 4,
        background: 'linear-gradient(90deg, #6366f1 0%, #a855f7 100%)',
    },
}));

function App() {
    const [fileManager, setFileManager] = useState(null);
    const [rows, setRows] = useState([]);
    const [theme, setTheme] = useState(true);
    const [path, setPath] = useState(null);

    const [searchOptions, setSearchOptions] = useState([]);
    const [searchValue, setSearchValue] = useState("");

    const [currentAction, setCurrentAction] = useState("");
    const [showProgress, setShowProgress] = useState(false);
    const [progressValue, setProgressValue] = useState(-1);
    const [transferSpeed, setTransferSpeed] = useState("");
    const transferStatsRef = useRef({ lastTime: 0, lastBytes: 0 });

    // Améliorations : Vue Grille, Favoris, Filtres
    const [viewMode, setViewMode] = useState(localStorage.getItem('disbox_view_mode') || 'list');
    const [filterCategory, setFilterCategory] = useState('all');
    const [starredPaths, setStarredPaths] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('disbox_starred') || '[]');
        } catch (e) {
            return [];
        }
    });

    // Modals
    const [isDragging, setIsDragging] = useState(false);
    const [contextMenuPos, setContextMenuPos] = useState(null);
    const [contextMenuFile, setContextMenuFile] = useState(null);

    const [previewOpen, setPreviewOpen] = useState(false);
    const [previewTargetFile, setPreviewTargetFile] = useState(null);
    const [previewContent, setPreviewContent] = useState(null);
    const [previewLoading, setPreviewLoading] = useState(false);

    const [multiDriveOpen, setMultiDriveOpen] = useState(false);
    const [statsModalOpen, setStatsModalOpen] = useState(false);
    const [apiModalOpen, setApiModalOpen] = useState(false);

    // Éditeur de texte
    const [editorOpen, setEditorOpen] = useState(false);
    const [editorFile, setEditorFile] = useState(null);
    const [editorContent, setEditorContent] = useState('');

    // Sélection multiple, Déplacement & Mini-lecteur
    const [selectionModel, setSelectionModel] = useState([]);
    const [moveModalOpen, setMoveModalOpen] = useState(false);
    const [moveTargetFile, setMoveTargetFile] = useState(null);
    const [playingMedia, setPlayingMedia] = useState(null);

    // Chiffrement
    const [encryptionPassword, setEncryptionPassword] = useState(localStorage.getItem("disbox_crypto_pwd") || "");
    const [cryptoDialogOpen, setCryptoDialogOpen] = useState(false);
    const [tempPassword, setTempPassword] = useState("");

    const dragCounter = useRef(0);

    const loadDrive = async (webhookUrl) => {
        if (!webhookUrl) return;
        try {
            const manager = await DisboxFileManager.create(webhookUrl);
            const savedPwd = localStorage.getItem("disbox_crypto_pwd");
            if (savedPwd) {
                manager.setEncryptionPassword(savedPwd);
            }
            setFileManager(manager);
            setRows(Object.values(manager.getChildren("")));
            setPath("");
        } catch (e) {
            alert(`Erreur de connexion au Webhook : ${e.message}`);
        }
    };

    useEffect(() => {
        const webhookUrl = localStorage.getItem("webhookUrl");
        if (webhookUrl) {
            loadDrive(webhookUrl);
        }
    }, []);

    useEffect(() => {
        if (fileManager) {
            fileManager.setEncryptionPassword(encryptionPassword);
        }
    }, [encryptionPassword, fileManager]);

    useEffect(() => {
        if (progressValue === 100 || progressValue === -1) {
            const timer1 = setTimeout(() => setShowProgress(false), 1500);
            const timer2 = setTimeout(() => {
                setProgressValue(-1);
                setCurrentAction("");
                setTransferSpeed("");
            }, 1600);
            return () => {
                clearTimeout(timer1);
                clearTimeout(timer2);
            };
        } else {
            setShowProgress(true);
        }
    }, [progressValue]);

    // Sauvegarde Favoris
    const isStarred = (itemPath) => starredPaths.includes(itemPath);

    const onToggleStar = (itemPath) => {
        let updated;
        if (starredPaths.includes(itemPath)) {
            updated = starredPaths.filter(p => p !== itemPath);
        } else {
            updated = [...starredPaths, itemPath];
        }
        setStarredPaths(updated);
        localStorage.setItem('disbox_starred', JSON.stringify(updated));
    };

    const handleViewModeChange = (e, nextView) => {
        if (nextView !== null) {
            setViewMode(nextView);
            localStorage.setItem('disbox_view_mode', nextView);
        }
    };

    const getRowById = (id) => rows.find(row => row.id === id);

    const updateRowById = (id, row) => {
        setRows(rows.map(r => r.id === id ? row : r));
    };

    const deleteRowById = (id) => {
        setRows(rows.filter(r => r.id !== id));
    };

    const addRow = (row) => {
        setRows(prev => [...prev, row]);
    };

    const showDirectory = async (targetPath) => {
        setPath(targetPath);
        setFilterCategory('all');
        if (fileManager) {
            setRows(Object.values(fileManager.getChildren(targetPath)));
        }
    };

    const onProgress = (value, total) => {
        if (!total || total <= 0) return;
        const percentage = Math.min(100, Math.round((value / total) * 100));
        setProgressValue(percentage);

        const now = Date.now();
        if (value === 0 || total <= 1) {
            transferStatsRef.current = { lastTime: now, lastBytes: 0 };
            if (value === 0) setTransferSpeed("");
            return;
        }

        const dt = (now - transferStatsRef.current.lastTime) / 1000;
        const bytesDiff = value - transferStatsRef.current.lastBytes;
        if (dt >= 0.2 && bytesDiff > 0) {
            const speedBps = bytesDiff / dt;
            setTransferSpeed(`${formatSize(speedBps)}/s`);
            transferStatsRef.current = { lastTime: now, lastBytes: value };
        }
    };

    const onCellEditCommit = async (params) => {
        if (params.field !== "name") return;
        const row = getRowById(params.id);
        const newValue = params.value;
        if (row.name === newValue) return;
        if (newValue.includes(FILE_DELIMITER)) {
            alert(`Le nom du fichier ne peut pas contenir "${FILE_DELIMITER}".`);
            updateRowById(params.id, row);
            return;
        }
        try {
            const changedFile = await fileManager.renameFile(row.path, newValue);
            updateRowById(params.id, changedFile);
        } catch (e) {
            alert(`Erreur de renommage : ${e.message}`);
            updateRowById(params.id, row);
        }
    };

    const onCellDoubleClick = async (params) => {
        if (params.field === "name") return;
        if (params.row.type === "directory") {
            await showDirectory(params.row.path);
        } else {
            handleOpenPreview(params.row);
        }
    };

    const onDeleteFileClick = async (row) => {
        const fileObj = row.row ? row.row : row;
        if (currentAction) return;

        const inTrash = path && path.startsWith(`${FILE_DELIMITER}.corbeille`);
        const isDir = fileObj.type === "directory";
        const confirmMsg = inTrash
            ? `Supprimer définitivement "${fileObj.name}" ?`
            : isDir
                ? `Déplacer le dossier "${fileObj.name}" vers la corbeille ?`
                : `Déplacer "${fileObj.name}" vers la corbeille ?`;

        if (!window.confirm(confirmMsg)) return;

        try {
            if (inTrash || fileObj.name === '.corbeille') {
                setCurrentAction(`Suppression définitive de ${fileObj.name}...`);
                await fileManager.deleteFile(fileObj.path, onProgress);
                deleteRowById(fileObj.id);
            } else {
                setCurrentAction(`Déplacement vers la corbeille...`);
                const trashPath = `${FILE_DELIMITER}.corbeille`;
                if (!fileManager.getFile(trashPath)) {
                    await fileManager.createDirectory(trashPath);
                }
                await fileManager.moveFile(fileObj.path, trashPath);
                deleteRowById(fileObj.id);
            }
        } catch (e) {
            alert(`Erreur lors de la suppression : ${e.message}`);
        } finally {
            setCurrentAction("");
        }
    };

    const uploadSingleFile = async (file) => {
        if (!fileManager || path === null) return;
        const fileName = await getAvailableFileName(fileManager, path, file.name);
        setCurrentAction(`Envoi de ${fileName}...`);
        const filePath = `${path}${FILE_DELIMITER}${fileName}`;
        try {
            await fileManager.uploadFile(filePath, file, onProgress);
            const row = fileManager.getFile(filePath);
            addRow(row);
        } catch (e) {
            alert(`Erreur d'envoi pour ${file.name} : ${e.message}`);
        }
    };

    const onUploadFileClick = async (params) => {
        if (currentAction) return;
        const files = Array.from(params.target.files || []);
        for (const file of files) {
            await uploadSingleFile(file);
        }
        params.target.value = null;
        setCurrentAction("");
    };

    const ensureDirectoryExists = async (dirPath) => {
        const parts = dirPath.split(FILE_DELIMITER).filter(Boolean);
        let current = "";
        for (const part of parts) {
            current = `${current}${FILE_DELIMITER}${part}`;
            if (!fileManager.getFile(current)) {
                await fileManager.createDirectory(current);
            }
        }
    };

    const onUploadFolderClick = async (params) => {
        if (currentAction || !fileManager || path === null) return;
        const files = Array.from(params.target.files || []);
        for (const file of files) {
            const relPath = file.webkitRelativePath || file.name;
            const parts = relPath.split('/');
            const fileName = parts.pop();
            const subDir = parts.join(FILE_DELIMITER);
            const targetDir = subDir ? `${path}${FILE_DELIMITER}${subDir}` : path;
            if (targetDir) {
                await ensureDirectoryExists(targetDir);
            }
            const fullPath = `${targetDir}${FILE_DELIMITER}${fileName}`;
            setCurrentAction(`Envoi de ${relPath}...`);
            try {
                await fileManager.uploadFile(fullPath, file, onProgress);
            } catch (e) {
                console.error(`Erreur upload ${relPath}:`, e);
            }
        }
        setRows(Object.values(fileManager.getChildren(path)));
        params.target.value = null;
        setCurrentAction("");
    };

    const handleMoveFile = async (file, newParentPath) => {
        try {
            await fileManager.moveFile(file.path, newParentPath);
            if (newParentPath !== path) {
                deleteRowById(file.id);
            }
        } catch (e) {
            alert(`Erreur lors du déplacement : ${e.message}`);
        }
    };

    const handlePlayMedia = async (file) => {
        try {
            setCurrentAction(`Chargement de ${file.name}...`);
            const chunks = [];
            const dummyStream = {
                write: async (uint8) => chunks.push(uint8),
                close: async () => {}
            };
            await fileManager.downloadFile(file.path, dummyStream, onProgress);
            const totalLength = chunks.reduce((acc, c) => acc + c.length, 0);
            const merged = new Uint8Array(totalLength);
            let offset = 0;
            for (const c of chunks) {
                merged.set(c, offset);
                offset += c.length;
            }
            if (playingMedia && playingMedia.url) {
                URL.revokeObjectURL(playingMedia.url);
            }
            setPlayingMedia({ name: file.name, url: URL.createObjectURL(new Blob([merged])) });
        } catch (e) {
            alert(`Erreur lecture média : ${e.message}`);
        } finally {
            setCurrentAction("");
        }
    };

    const handleDownloadSelectedZip = async () => {
        if (selectionModel.length === 0 || currentAction) return;
        try {
            setCurrentAction(`Création du ZIP (${selectionModel.length} éléments)...`);
            const zipBuilder = new SimpleZipBuilder();
            for (const id of selectionModel) {
                const file = getRowById(id);
                if (!file || file.type === 'directory') continue;
                const chunks = [];
                await fileManager.downloadFile(file.path, {
                    write: async (u8) => chunks.push(u8),
                    close: async () => {}
                });
                const total = chunks.reduce((acc, c) => acc + c.length, 0);
                const merged = new Uint8Array(total);
                let off = 0;
                for (const c of chunks) {
                    merged.set(c, off);
                    off += c.length;
                }
                zipBuilder.addFile(file.name, merged);
            }
            const a = document.createElement("a");
            a.href = URL.createObjectURL(zipBuilder.buildBlob());
            a.download = `selection-disbox.zip`;
            a.click();
            URL.revokeObjectURL(a.href);
        } catch (e) {
            alert(`Erreur ZIP : ${e.message}`);
        } finally {
            setCurrentAction("");
        }
    };

    const handleDeleteSelected = async () => {
        if (selectionModel.length === 0 || currentAction) return;
        if (!window.confirm(`Supprimer les ${selectionModel.length} éléments sélectionnés ?`)) return;
        for (const id of selectionModel) {
            const file = getRowById(id);
            if (file) {
                await onDeleteFileClick(file);
            }
        }
        setSelectionModel([]);
    };

    const handleBatchRename = async () => {
        if (selectionModel.length === 0 || currentAction) return;
        const prefix = window.prompt("Préfixe pour le renommage en masse (ex: Vacances_) :");
        if (!prefix) return;
        let idx = 1;
        for (const id of selectionModel) {
            const file = getRowById(id);
            if (!file) continue;
            const ext = file.name.includes('.') ? `.${file.name.split('.').pop()}` : '';
            const newName = `${prefix}${idx}${ext}`;
            try {
                const changed = await fileManager.renameFile(file.path, newName);
                updateRowById(file.id, changed);
                idx++;
            } catch (e) {
                console.error(`Erreur renommage ${file.name}:`, e);
            }
        }
        setSelectionModel([]);
    };

    // Raccourcis clavier (Suppr, F2, Ctrl+A)
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            if (e.key === 'Delete' && selectionModel.length > 0) {
                e.preventDefault();
                handleDeleteSelected();
            } else if (e.key === 'F2' && selectionModel.length === 1) {
                e.preventDefault();
                const file = getRowById(selectionModel[0]);
                if (file) {
                    const newName = prompt("Nouveau nom :", file.name);
                    if (newName && newName !== file.name) {
                        onCellEditCommit({ field: 'name', id: file.id, value: newName });
                    }
                }
            } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
                e.preventDefault();
                setSelectionModel(rows.map(r => r.id));
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectionModel, rows]);

    const onDownloadFileClick = async (row) => {
        const fileObj = row.row ? row.row : row;
        if (currentAction) return;
        try {
            const fileName = fileObj.name;
            const writable = await pickLocationAsWritable(fileName);
            setCurrentAction(`Téléchargement de ${fileName}...`);
            await fileManager.downloadFile(fileObj.path, writable, onProgress);
        } catch (e) {
            alert(`Erreur de téléchargement : ${e.message}`);
        } finally {
            setCurrentAction("");
        }
    };

    const onDownloadFolderZip = async (folder) => {
        if (currentAction) return;
        try {
            setCurrentAction(`Création de l'archive ZIP pour ${folder.name}...`);
            const zipBuilder = new SimpleZipBuilder();

            const collectFiles = async (dirPath, relativePrefix) => {
                const children = fileManager.getChildren(dirPath);
                for (let childKey in children) {
                    const child = children[childKey];
                    const rel = relativePrefix ? `${relativePrefix}/${child.name}` : child.name;
                    if (child.type === 'directory') {
                        await collectFiles(child.path, rel);
                    } else {
                        const chunks = [];
                        const dummyStream = {
                            write: async (uint8) => chunks.push(uint8),
                            close: async () => {}
                        };
                        await fileManager.downloadFile(child.path, dummyStream);
                        const totalLength = chunks.reduce((acc, c) => acc + c.length, 0);
                        const merged = new Uint8Array(totalLength);
                        let offset = 0;
                        for (let c of chunks) {
                            merged.set(c, offset);
                            offset += c.length;
                        }
                        zipBuilder.addFile(rel, merged);
                    }
                }
            };

            await collectFiles(folder.path, "");
            const zipBlob = zipBuilder.buildBlob();

            const a = document.createElement("a");
            a.href = URL.createObjectURL(zipBlob);
            a.download = `${folder.name}.zip`;
            a.click();
            URL.revokeObjectURL(a.href);
        } catch (e) {
            alert(`Erreur génération ZIP : ${e.message}`);
        } finally {
            setCurrentAction("");
        }
    };

    const handleOpenPreview = async (file) => {
        setPreviewTargetFile(file);
        setPreviewOpen(true);
        setPreviewLoading(true);
        setPreviewContent(null);

        try {
            const chunks = [];
            const dummyStream = {
                write: async (uint8) => chunks.push(uint8),
                close: async () => {}
            };
            await fileManager.downloadFile(file.path, dummyStream);

            const isText = file.name.match(/\.(txt|md|json|js|jsx|ts|tsx|html|css|py|csv|xml|log|env|yml|yaml)$/i);
            const totalLength = chunks.reduce((acc, c) => acc + c.length, 0);
            const merged = new Uint8Array(totalLength);
            let offset = 0;
            for (let c of chunks) {
                merged.set(c, offset);
                offset += c.length;
            }

            if (isText) {
                const dec = new TextDecoder();
                setPreviewContent(dec.decode(merged));
            } else {
                const blob = new Blob([merged]);
                setPreviewContent(URL.createObjectURL(blob));
            }
        } catch (e) {
            setPreviewContent(null);
        } finally {
            setPreviewLoading(false);
        }
    };

    const handleClosePreview = () => {
        if (previewContent && typeof previewContent === 'string' && previewContent.startsWith('blob:')) {
            URL.revokeObjectURL(previewContent);
        }
        setPreviewOpen(false);
        setPreviewContent(null);
    };

    // Éditeur de texte
    const handleOpenEditor = async (file) => {
        setEditorFile(file);
        setEditorContent('Chargement du fichier...');
        setEditorOpen(true);
        try {
            const chunks = [];
            const dummyStream = {
                write: async (uint8) => chunks.push(uint8),
                close: async () => {}
            };
            await fileManager.downloadFile(file.path, dummyStream);
            const totalLength = chunks.reduce((acc, c) => acc + c.length, 0);
            const merged = new Uint8Array(totalLength);
            let offset = 0;
            for (let c of chunks) {
                merged.set(c, offset);
                offset += c.length;
            }
            const dec = new TextDecoder();
            setEditorContent(dec.decode(merged));
        } catch (e) {
            setEditorContent(`Erreur de lecture : ${e.message}`);
        }
    };

    const handleSaveEditedText = async (file, newText) => {
        const enc = new TextEncoder();
        const blob = new Blob([enc.encode(newText)], { type: 'text/plain' });
        await fileManager.uploadFile(file.path, blob);
        const updatedRow = fileManager.getFile(file.path);
        updateRowById(file.id, updatedRow);
    };

    const onShareFileClick = async (row) => {
        const fileObj = row.row ? row.row : row;
        if (currentAction) return;
        if (!window.confirm("Créer un lien de partage permanent vers ce fichier ?")) return;

        try {
            const fileName = fileObj.name;
            const pwd = window.prompt("Mot de passe pour protéger le lien (laisser vide si aucun) :");
            const hoursStr = window.prompt("Expiration en heures (ex: 24, laisser vide pour permanent) :");

            let extraParams = "";
            if (pwd && pwd.trim()) {
                extraParams += `&lock=${sha256(pwd.trim())}`;
            }
            if (hoursStr && !isNaN(Number(hoursStr)) && Number(hoursStr) > 0) {
                const expTs = Date.now() + Number(hoursStr) * 3600 * 1000;
                extraParams += `&exp=${expTs}`;
            }

            const attachmentUrls = await fileManager.getAttachmentUrls(fileObj.path);
            const stringifyAttachmentUrls = JSON.stringify(attachmentUrls);
            const encodedAttachmentUrls = pako.deflate(stringifyAttachmentUrls);
            const base64EncodedAttachmentUrls = btoa(String.fromCharCode.apply(null, encodedAttachmentUrls)).replace(/\+/g, '~').replace(/\//g, '_').replace(/=/g, '-');

            const shareUrl = encodeURI(urlJoin(window.location.href, `/file/?name=${fileName}&size=${fileObj.size}${extraParams}#${base64EncodedAttachmentUrls}`));

            if (navigator.share) {
                try {
                    await navigator.share({ title: fileName, url: shareUrl });
                    return;
                } catch (e) {}
            }
            navigator.clipboard.writeText(shareUrl);
            alert("Lien copié dans le presse-papier !");
        } catch (e) {
            alert(`Erreur de partage : ${e.message}`);
        }
    };

    const onNewFolderClick = async () => {
        try {
            const folderName = await getAvailableFileName(fileManager, path, "Nouveau Dossier");
            const folderPath = `${path}${FILE_DELIMITER}${folderName}`;
            await fileManager.createDirectory(folderPath);
            const row = fileManager.getFile(folderPath);
            addRow(row);
        } catch (e) {
            alert(`Erreur de création de dossier : ${e.message}`);
        }
    };

    // Glisser-Déposer
    const handleDragEnter = (e) => {
        e.preventDefault();
        e.stopPropagation();
        dragCounter.current += 1;
        if (e.dataTransfer.items && e.dataTransfer.items.length > 0) setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        dragCounter.current -= 1;
        if (dragCounter.current <= 0) {
            setIsDragging(false);
            dragCounter.current = 0;
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDrop = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        dragCounter.current = 0;

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const droppedFiles = Array.from(e.dataTransfer.files);
            for (const file of droppedFiles) {
                await uploadSingleFile(file);
            }
            setCurrentAction("");
        }
    };

    const handleContextMenu = (e) => {
        e.preventDefault();
        const rowElem = e.target.closest('[data-id]');
        if (rowElem) {
            const rowId = Number(rowElem.getAttribute('data-id')) || rowElem.getAttribute('data-id');
            const targetRow = getRowById(rowId);
            if (targetRow) {
                setContextMenuFile(targetRow);
                setContextMenuPos({ mouseX: e.clientX, mouseY: e.clientY });
            }
        }
    };

    const showSearchResults = (value = null) => {
        if (value === null) value = searchValue;
        const file = fileManager.getFile(value);
        if (file && file.type === "directory") {
            showDirectory(value);
        } else {
            const fileOptions = searchOptions.map(opt => fileManager.getFile(opt)).filter(Boolean);
            setRows(fileOptions);
            setPath(null);
        }
    };

    // Filtrage des éléments affichés (Toutes / Favoris / Images...)
    const getDisplayedRows = () => {
        if (filterCategory === 'starred') {
            return rows.filter(r => isStarred(r.path));
        }
        if (filterCategory === 'images') {
            return rows.filter(r => r.type !== 'directory' && (r.name.match(/\.(png|jpg|jpeg|gif|webp|svg)$/i)));
        }
        if (filterCategory === 'videos') {
            return rows.filter(r => r.type !== 'directory' && (r.name.match(/\.(mp4|webm|mkv|avi|mov)$/i)));
        }
        if (filterCategory === 'docs') {
            return rows.filter(r => r.type !== 'directory' && (r.name.match(/\.(txt|md|json|js|py|pdf|doc|docx)$/i)));
        }
        return rows;
    };

    const displayedRows = getDisplayedRows();

    return (
        <div 
            style={{ height: "100vh", display: 'flex', flexDirection: 'column' }}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onContextMenu={handleContextMenu}
        >
            <NavigationBar 
                onOpenDrives={() => setMultiDriveOpen(true)}
                isEncrypted={!!encryptionPassword}
                onToggleEncryption={() => {
                    setTempPassword(encryptionPassword);
                    setCryptoDialogOpen(true);
                }}
                onOpenStats={() => setStatsModalOpen(true)}
                onOpenApi={() => setApiModalOpen(true)}
            />

            <ThemeProvider theme={theme ? darkTheme : lightTheme}>
                <CssBaseline />

                {/* Overlay Drag & Drop */}
                {isDragging && (
                    <Box
                        sx={{
                            position: 'fixed',
                            top: 0, left: 0, right: 0, bottom: 0,
                            bgcolor: 'rgba(99, 102, 241, 0.25)',
                            backdropFilter: 'blur(6px)',
                            border: '3px dashed #6366f1',
                            zIndex: 9999,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 2,
                            pointerEvents: 'none'
                        }}
                    >
                        <FaCloudUploadAlt size={72} color="#fff" />
                        <Typography variant="h4" sx={{ color: 'white', fontWeight: 700, textShadow: '0 4px 12px rgba(0,0,0,0.5)' }}>
                            Déposez vos fichiers pour les uploader
                        </Typography>
                    </Box>
                )}

                {/* Progression */}
                <Snackbar message="" anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} open={showProgress}>
                    <Box sx={{
                        backgroundColor: 'background.paper',
                        width: '420px',
                        p: 2,
                        borderRadius: 3,
                        boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)',
                        border: '1px solid rgba(255,255,255,0.08)'
                    }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>{currentAction}</Typography>
                            {transferSpeed && (
                                <Typography variant="caption" sx={{ fontWeight: 700, color: '#6366f1' }}>
                                    {transferSpeed}
                                </Typography>
                            )}
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Box sx={{ width: '100%' }}>
                                <BorderLinearProgress variant="determinate" value={Math.max(0, progressValue)} />
                            </Box>
                            <Typography variant="caption" sx={{ fontWeight: 700, minWidth: 35 }}>{`${progressValue}%`}</Typography>
                            <IconButton size="small" onClick={() => setShowProgress(false)}>
                                <GridCloseIcon fontSize="small" />
                            </IconButton>
                        </Box>
                    </Box>
                </Snackbar>

                {/* Layout Principal */}
                <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', p: { xs: 1, md: 2 }, gap: 1.5 }}>
                    
                    {/* Barre d'actions & Outils */}
                    <Card elevation={0} sx={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 2,
                        p: 1.5,
                        bgcolor: 'background.paper',
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 2
                    }}>
                        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
                            <input id="uploadFile" type="file" multiple style={{ display: "none" }} onChange={onUploadFileClick} />
                            <input id="uploadFolder" type="file" webkitdirectory="" directory="" multiple style={{ display: "none" }} onChange={onUploadFolderClick} />
                            <button
                                className="btn-modern-primary"
                                onClick={() => document.getElementById("uploadFile").click()}
                                disabled={currentAction !== "" || path === null}
                                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                            >
                                <FaCloudUploadAlt size={16} />
                                <span>Envoyer un fichier</span>
                            </button>
                            <button
                                className="btn-modern-secondary"
                                onClick={() => document.getElementById("uploadFolder").click()}
                                disabled={currentAction !== "" || path === null}
                                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                            >
                                <FaFolderPlus size={15} />
                                <span>Envoyer un dossier</span>
                            </button>
                            <button
                                className="btn-modern-secondary"
                                onClick={onNewFolderClick}
                                disabled={currentAction !== "" || path === null}
                                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                            >
                                <FaFolderPlus size={15} />
                                <span>Nouveau Dossier</span>
                            </button>
                            <button
                                className="btn-modern-secondary"
                                onClick={() => {
                                    const trashPath = `${FILE_DELIMITER}.corbeille`;
                                    if (fileManager && fileManager.getFile(trashPath)) {
                                        showDirectory(trashPath);
                                    } else {
                                        alert("La corbeille est vide.");
                                    }
                                }}
                                disabled={currentAction !== "" || !fileManager}
                                style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fca5a5' }}
                            >
                                <FaTrashAlt size={14} />
                                <span>Corbeille</span>
                            </button>

                            {/* Filtres de catégorie */}
                            <Box sx={{ display: 'flex', gap: 0.5, bgcolor: 'rgba(255,255,255,0.03)', p: 0.5, borderRadius: 2, border: '1px solid rgba(255,255,255,0.06)' }}>
                                <Button
                                    size="small"
                                    variant={filterCategory === 'all' ? 'contained' : 'text'}
                                    onClick={() => setFilterCategory('all')}
                                    sx={{ minWidth: 50, textTransform: 'none', px: 1.2, py: 0.4 }}
                                >
                                    Tous
                                </Button>
                                <Button
                                    size="small"
                                    variant={filterCategory === 'starred' ? 'contained' : 'text'}
                                    color="warning"
                                    startIcon={<FaStar size={11} />}
                                    onClick={() => setFilterCategory('starred')}
                                    sx={{ textTransform: 'none', px: 1.2, py: 0.4 }}
                                >
                                    Favoris ({starredPaths.length})
                                </Button>
                                <Button
                                    size="small"
                                    variant={filterCategory === 'images' ? 'contained' : 'text'}
                                    onClick={() => setFilterCategory('images')}
                                    sx={{ textTransform: 'none', px: 1.2, py: 0.4 }}
                                >
                                    Photos
                                </Button>
                                <Button
                                    size="small"
                                    variant={filterCategory === 'videos' ? 'contained' : 'text'}
                                    onClick={() => setFilterCategory('videos')}
                                    sx={{ textTransform: 'none', px: 1.2, py: 0.4 }}
                                >
                                    Vidéos
                                </Button>
                                <Button
                                    size="small"
                                    variant={filterCategory === 'docs' ? 'contained' : 'text'}
                                    onClick={() => setFilterCategory('docs')}
                                    sx={{ textTransform: 'none', px: 1.2, py: 0.4 }}
                                >
                                    Docs
                                </Button>
                            </Box>
                        </Box>

                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flex: { xs: '1 1 100%', md: '0 1 480px' } }}>
                            <Box sx={{ flex: 1 }}>
                                <SearchBar
                                    fileManager={fileManager}
                                    files={true}
                                    directories={true}
                                    advanced={true}
                                    rows={rows}
                                    search={true}
                                    onOptionsChanged={setSearchOptions}
                                    onChange={setSearchValue}
                                    onSelect={showSearchResults}
                                    onEnter={showSearchResults}
                                    placeholder="Rechercher (ex: ext:png, documents...)"
                                />
                            </Box>

                            {/* Bascule Vue Liste / Grille */}
                            <ToggleButtonGroup
                                size="small"
                                value={viewMode}
                                exclusive
                                onChange={handleViewModeChange}
                                aria-label="Mode d'affichage"
                            >
                                <ToggleButton value="list" title="Vue Liste">
                                    <FaList size={14} />
                                </ToggleButton>
                                <ToggleButton value="grid" title="Vue Grille / Miniatures">
                                    <FaThLarge size={14} />
                                </ToggleButton>
                            </ToggleButtonGroup>
                        </Box>
                    </Card>

                    {/* Fil d'ariane + Actions groupées */}
                    <Box sx={{ bgcolor: 'background.paper', borderRadius: 2, border: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', pr: 1.5 }}>
                        <PathParts path={path} fileManager={fileManager} showDirectory={showDirectory} />
                        {selectionModel.length > 0 && (
                            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', py: 0.5 }}>
                                <Typography variant="caption" sx={{ fontWeight: 600, color: '#6366f1' }}>
                                    {selectionModel.length} sélectionné(s)
                                </Typography>
                                <Button size="small" variant="outlined" onClick={handleDownloadSelectedZip} sx={{ textTransform: 'none' }}>
                                    Télécharger en .ZIP
                                </Button>
                                {selectionModel.length > 1 && (
                                    <Button size="small" variant="outlined" onClick={handleBatchRename} sx={{ textTransform: 'none' }}>
                                        Renommer en masse
                                    </Button>
                                )}
                                <Button size="small" variant="outlined" color="error" onClick={handleDeleteSelected} sx={{ textTransform: 'none' }}>
                                    Supprimer
                                </Button>
                            </Box>
                        )}
                    </Box>

                    {/* Zone de contenu (Liste DataGrid ou Grille) */}
                    <Box sx={{
                        flex: 1,
                        bgcolor: 'background.paper',
                        borderRadius: 2,
                        border: '1px solid',
                        borderColor: 'divider',
                        overflow: 'hidden'
                    }}>
                        {viewMode === 'grid' ? (
                            <GridView
                                rows={displayedRows}
                                onOpenDirectory={showDirectory}
                                onPreview={handleOpenPreview}
                                onDownload={onDownloadFileClick}
                                onShare={onShareFileClick}
                                onDelete={onDeleteFileClick}
                                onToggleStar={onToggleStar}
                                isStarred={isStarred}
                            />
                        ) : (
                            <DataGrid
                                sx={{
                                    width: 1,
                                    height: '100%',
                                    border: 0,
                                    '& .MuiDataGrid-cell--editing': { bgcolor: 'rgba(99, 102, 241, 0.15)' },
                                }}
                                rows={displayedRows}
                                columns={buildColumns(
                                    fileManager,
                                    currentAction,
                                    onShareFileClick,
                                    onDownloadFileClick,
                                    onDeleteFileClick,
                                    handleOpenPreview,
                                    onToggleStar,
                                    isStarred
                                )}
                                hideFooter={true}
                                checkboxSelection
                                disableSelectionOnClick
                                selectionModel={selectionModel}
                                onSelectionModelChange={(newSelection) => setSelectionModel(newSelection)}
                                onCellEditCommit={onCellEditCommit}
                                onCellDoubleClick={onCellDoubleClick}
                            />
                        )}
                    </Box>
                </Box>

                {/* Modals & Dialogs */}
                <FilePreviewModal
                    open={previewOpen}
                    onClose={handleClosePreview}
                    file={previewTargetFile}
                    previewData={previewContent}
                    loading={previewLoading}
                />

                <TextEditorModal
                    open={editorOpen}
                    onClose={() => setEditorOpen(false)}
                    file={editorFile}
                    initialContent={editorContent}
                    onSave={handleSaveEditedText}
                />

                <DriveStatsModal
                    open={statsModalOpen}
                    onClose={() => setStatsModalOpen(false)}
                    fileManager={fileManager}
                />

                <ApiEmbedModal
                    open={apiModalOpen}
                    onClose={() => setApiModalOpen(false)}
                    fileManager={fileManager}
                />

                <ContextMenu
                    mousePosition={contextMenuPos}
                    onClose={() => setContextMenuPos(null)}
                    file={contextMenuFile}
                    onDownload={onDownloadFileClick}
                    onDelete={onDeleteFileClick}
                    onShare={onShareFileClick}
                    onPreview={handleOpenPreview}
                    onEditText={handleOpenEditor}
                    onRename={(f) => {
                        const newName = prompt("Nouveau nom :", f.name);
                        if (newName && newName !== f.name) {
                            onCellEditCommit({ field: 'name', id: f.id, value: newName });
                        }
                    }}
                    onDownloadZip={onDownloadFolderZip}
                    onToggleStar={onToggleStar}
                    isStarred={isStarred}
                    onMove={(f) => {
                        setMoveTargetFile(f);
                        setMoveModalOpen(true);
                    }}
                    onPlayMedia={handlePlayMedia}
                />

                <MoveFileDialog
                    open={moveModalOpen}
                    onClose={() => setMoveModalOpen(false)}
                    file={moveTargetFile}
                    fileManager={fileManager}
                    onMove={handleMoveFile}
                />

                <MediaPlayerFloat
                    media={playingMedia}
                    onClose={() => {
                        if (playingMedia && playingMedia.url) URL.revokeObjectURL(playingMedia.url);
                        setPlayingMedia(null);
                    }}
                />

                <MultiDriveDialog
                    open={multiDriveOpen}
                    onClose={() => setMultiDriveOpen(false)}
                    onSelectDrive={(url) => loadDrive(url)}
                />

                {/* Chiffrement AES-256 */}
                <Dialog open={cryptoDialogOpen} onClose={() => setCryptoDialogOpen(false)} maxWidth="xs" fullWidth>
                    <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <FaShieldAlt style={{ color: '#6366f1' }} />
                        <span>Chiffrement AES-256</span>
                    </DialogTitle>
                    <DialogContent>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            Vos fichiers seront chiffrés en local dans votre navigateur avant d'être envoyés sur Discord.
                            Laissez vide pour désactiver le chiffrement.
                        </Typography>
                        <TextField
                            autoFocus
                            label="Clé secrète / Mot de passe"
                            type="password"
                            fullWidth
                            size="small"
                            value={tempPassword}
                            onChange={(e) => setTempPassword(e.target.value)}
                        />
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setCryptoDialogOpen(false)}>Annuler</Button>
                        <Button
                            variant="contained"
                            className="btn-modern-primary"
                            onClick={() => {
                                setEncryptionPassword(tempPassword);
                                localStorage.setItem("disbox_crypto_pwd", tempPassword);
                                setCryptoDialogOpen(false);
                            }}
                        >
                            Enregistrer
                        </Button>
                    </DialogActions>
                </Dialog>

            </ThemeProvider>

            {/* Switch Thème */}
            <div style={{ position: 'fixed', bottom: 12, left: 16, zIndex: 100 }}>
                <ThemeSwitch theme={theme} setTheme={setTheme} />
            </div>
        </div>
    );
}

export default App;
