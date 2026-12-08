import React, { useState, useEffect } from 'react';
import { Button } from '@mui/material';
import { FaChevronRight, FaFolder } from 'react-icons/fa';

function PathPart(props) {
    const isRoot = props.path === "";
    return (
        <div style={{ display: 'flex', alignItems: 'center' }}>
            <Button
                className="breadcrumb-item-btn"
                onClick={() => props.showDirectory(props.path)}
                startIcon={isRoot ? <FaFolder style={{ color: '#6366f1', fontSize: '0.9rem' }} /> : null}
            >
                {props.name}
            </Button>
            <span className="breadcrumb-separator"><FaChevronRight size={10} /></span>
        </div>
    );
}

export default function PathParts(props) {
    const [partComponents, setPartComponents] = useState([]);

    useEffect(() => {
        async function buildBreadcrumb() {
            if (!props.fileManager) return;
            const parts = [];
            if (props.path !== null) {
                if (props.path !== "") {
                    const currentFile = props.fileManager.getFile(props.path);
                    parts.push(
                        <PathPart
                            key={props.path}
                            fileManager={props.fileManager}
                            path={props.path}
                            name={currentFile ? currentFile.name : props.path}
                            showDirectory={props.showDirectory}
                        />
                    );
                }
                let parent = await props.fileManager.getParent(props.path);
                while (parent && "path" in parent) {
                    parts.push(
                        <PathPart
                            key={parent.path}
                            fileManager={props.fileManager}
                            path={parent.path}
                            name={parent.name}
                            showDirectory={props.showDirectory}
                        />
                    );
                    parent = await props.fileManager.getParent(parent.path);
                }
            }
            parts.push(
                <PathPart
                    key="root"
                    fileManager={props.fileManager}
                    path={""}
                    name={"Stockage"}
                    showDirectory={props.showDirectory}
                />
            );
            setPartComponents(parts.reverse());
        }
        buildBreadcrumb();
    }, [props.path, props.fileManager]);

    return (
        <div className="breadcrumb-container">
            {partComponents.map((component, index) => (
                <React.Fragment key={index}>
                    {component}
                </React.Fragment>
            ))}
        </div>
    );
}
