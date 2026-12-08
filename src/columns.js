import { Tooltip, IconButton } from '@mui/material';
import { formatSize, getMimeType } from './file-utils';
import FileIcon from './FileIcon';
import { FaEye, FaLock, FaStar, FaRegStar, FaShareAlt, FaDownload, FaTrash } from 'react-icons/fa';

function formatDateString(dateString) {
    if (!dateString) return '';
    let date = new Date(dateString);
    return date.toLocaleString();
}

export default function buildColumns(fileManager, currentAction, onShareClick, onDownloadClick, onDeleteClick, onPreviewClick, onToggleStar, isStarred) {
    return [
        {
            field: 'star',
            headerName: '',
            width: 42,
            sortable: false,
            disableColumnMenu: true,
            renderCell: (params) => {
                const starred = isStarred ? isStarred(params.row.path) : false;
                return (
                    <IconButton
                        size="small"
                        onClick={(e) => { e.stopPropagation(); onToggleStar(params.row.path); }}
                        sx={{ color: starred ? '#eab308' : '#64748b' }}
                    >
                        {starred ? <FaStar size={13} /> : <FaRegStar size={13} />}
                    </IconButton>
                );
            }
        },
        {
            field: 'type',
            headerName: '',
            width: 46,
            renderCell: (params) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <FileIcon mimeType={params.row.type === "directory" ? "inode/directory" : getMimeType(params.row.name)} />
                    {params.row.encrypted && (
                        <Tooltip title="Fichier chiffré (AES-GCM)">
                            <span style={{ color: '#ffb74d', display: 'flex', alignItems: 'center' }}><FaLock size={11} /></span>
                        </Tooltip>
                    )}
                </div>
            ),
            disableColumnMenu: true,
            sortable: false,
            headerClassName: 'no-seperator',
            cellClassName: 'icon-cell'
        },
        {
            field: 'name',
            headerName: 'Nom',
            flex: 2,
            minWidth: 150,
            editable: true,
        },
        {
            field: 'created_at',
            headerName: 'Créé le',
            type: 'date',
            flex: 1,
            minWidth: 130,
            valueFormatter: (params) => formatDateString(params.value),
        },
        {
            field: 'updated_at',
            headerName: 'Modifié le',
            type: 'date',
            flex: 1,
            minWidth: 130,
            valueFormatter: (params) => formatDateString(params.value),
        },
        {
            field: 'size',
            headerName: 'Taille',
            flex: 0.6,
            minWidth: 85,
            valueFormatter: (params) => formatSize(params.value),
        },
        {
            field: 'path',
            headerName: 'Chemin',
            flex: 1.5,
            minWidth: 120,
        },
        {
            field: 'actions',
            headerName: 'Actions',
            width: 150,
            sortable: false,
            disableColumnMenu: true,
            renderCell: (params) => {
                const isDir = params.row.type === "directory";
                return (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }} onClick={(e) => e.stopPropagation()}>
                        {!isDir && (
                            <Tooltip title="Prévisualiser">
                                <span>
                                    <IconButton
                                        size="small"
                                        color="info"
                                        disabled={currentAction !== ""}
                                        onClick={() => onPreviewClick(params.row)}
                                    >
                                        <FaEye size={14} />
                                    </IconButton>
                                </span>
                            </Tooltip>
                        )}
                        {!isDir && (
                            <Tooltip title="Partager">
                                <span>
                                    <IconButton
                                        size="small"
                                        color="primary"
                                        disabled={currentAction !== ""}
                                        onClick={() => onShareClick(params)}
                                    >
                                        <FaShareAlt size={13} />
                                    </IconButton>
                                </span>
                            </Tooltip>
                        )}
                        {!isDir && (
                            <Tooltip title="Télécharger">
                                <span>
                                    <IconButton
                                        size="small"
                                        color="primary"
                                        disabled={currentAction !== ""}
                                        onClick={() => onDownloadClick(params)}
                                    >
                                        <FaDownload size={13} />
                                    </IconButton>
                                </span>
                            </Tooltip>
                        )}
                        <Tooltip title="Supprimer">
                            <span>
                                <IconButton
                                    size="small"
                                    color="error"
                                    disabled={currentAction !== ""}
                                    onClick={() => onDeleteClick(params)}
                                >
                                    <FaTrash size={13} />
                                </IconButton>
                            </span>
                        </Tooltip>
                    </div>
                );
            }
        }
    ];
}
