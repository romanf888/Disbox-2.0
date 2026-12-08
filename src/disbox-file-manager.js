/*global chrome*/
import { sha256 } from 'js-sha256';
import { encryptBuffer, decryptBuffer } from './crypto-utils';

const SERVER_URL = 'https://disbox-server.fly.dev';
export const FILE_DELIMITER = '/';
// Discord a réduit la limite d'envoi gratuite de 25 Mo à 10 Mo (et 8 Mo pour les webhooks sans Nitro).
// On découpe en morceaux de 7.5 Mo pour garantir l'acceptation sans erreur 413 "Entité trop volumineuse"
const FILE_CHUNK_SIZE = 7.5 * 1024 * 1024;

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function* readFileChunks(file, chunkSize, encryptionPassword = null) {
    const fileSize = file.size;
    let offset = 0;

    while (offset < fileSize) {
        const blob = file.slice(offset, offset + chunkSize);
        let arrayBuffer = await blob.arrayBuffer();
        if (encryptionPassword) {
            arrayBuffer = await encryptBuffer(arrayBuffer, encryptionPassword);
        }
        yield arrayBuffer;
        offset += chunkSize;
    }
}

async function fetchUrlFromExtension(url) {
    return new Promise((resolve) => {
        try {
            chrome.runtime.sendMessage("jklpfhklkhbfgeencifbmkoiaokeieah", { message: { url: url } }, response => {
                if (!response || !("data" in response)) {
                    resolve(null);
                }
                resolve(response.data);
            });
        } catch {
            resolve(null);
        }
    });
}

async function fetchUrlFromProxy(url) {
    const customProxy = localStorage.getItem('disbox_custom_proxy') || 'https://disbox-proxy.romanferriere4.workers.dev/?url=';
    return await fetch(`${customProxy}${encodeURIComponent(url)}`);
}

async function fetchUrl(url) {
    const extensionResult = await fetchUrlFromExtension(url);
    if (extensionResult !== null) {
        return await (await fetch(extensionResult)).blob();
    }
    return await (await fetchUrlFromProxy(url)).blob();
}

export async function downloadFromAttachmentUrls(attachmentUrls, writeStream, onProgress = null, fileSize = -1, encryptionPassword = null) {
    let bytesDownloaded = 0;
    const totalTarget = fileSize > 0 ? fileSize : attachmentUrls.length;
    if (onProgress) { 
        onProgress(0, totalTarget);
    }

    // Téléchargement parallèle par lots de 3 morceaux pour accélérer le débit
    const CONCURRENCY = 3;
    for (let i = 0; i < attachmentUrls.length; i += CONCURRENCY) {
        const batch = attachmentUrls.slice(i, i + CONCURRENCY);
        const buffers = await Promise.all(
            batch.map(async (attachmentUrl) => {
                const blob = await fetchUrl(attachmentUrl);
                let buffer = await blob.arrayBuffer();
                if (encryptionPassword) {
                    buffer = await decryptBuffer(buffer, encryptionPassword);
                }
                bytesDownloaded += buffer.byteLength;
                if (onProgress) {
                    onProgress(bytesDownloaded, totalTarget);
                }
                return buffer;
            })
        );

        for (const buffer of buffers) {
            if (writeStream && typeof writeStream.write === 'function') {
                await writeStream.write(new Uint8Array(buffer));
            }
        }
    }

    if (writeStream && typeof writeStream.close === 'function') {
        await writeStream.close();
    }
}

class DiscordWebhookClient {
    constructor(webhookUrl) {
        const parts = webhookUrl.split('/').filter(Boolean);
        const token = parts.pop();
        const id = parts.pop();
        this.baseUrl = `https://discord.com/api/webhooks/${id}/${token}`;
        this.rateLimitWaits = {};
    }

    async fetchFromApi(path, { type, method, body }) {
        if (this.rateLimitWaits[type] > 0) {
            await sleep(this.rateLimitWaits[type]);
        }
        const response = await fetch(`${this.baseUrl}${path}`, {
            method: method,
            body: body,
        });
        const headers = response.headers;
        const remainingRequests = Number(headers.get("X-RateLimit-Remaining"));
        const resetAfter = Number(headers.get("X-RateLimit-Reset-After"));
        this.rateLimitWaits[type] = remainingRequests === 0 ? resetAfter * 1000 : 0;

        const status = response.status;
        if (status === 429) {
            const responseJson = await response.json();
            const retryAfter = responseJson.retry_after || 1;
            this.rateLimitWaits[type] = retryAfter * 1000;
            return await this.fetchFromApi(path, { method, body, type });
        }
        if (status >= 400) {
            throw new Error(`Failed to ${type} with status ${status}: ${await response.text()}`);
        }
        return response;
    }

    async sendAttachment(filename, blob) {
        const formData = new FormData();
        formData.append('payload_json', JSON.stringify({}));
        formData.append('file', blob, filename);
        const response = await this.fetchFromApi("?wait=true", {
            type: "sendAttachment",
            method: 'POST',
            body: formData,
        });
        return await response.json();
    }

    async getMessage(id) {
        const response = await this.fetchFromApi(`/messages/${id}`, {
            type: "getMessage",
            method: 'GET',
        });
        return await response.json();
    }

    async deleteMessage(id) {
        await this.fetchFromApi(`/messages/${id}`, {
            type: "deleteMessage",
            method: 'DELETE',
        });
    }
}

class DiscordFileStorage {
    constructor(webhookUrl) {
        this.webhookClient = new DiscordWebhookClient(webhookUrl);
    }

    async getAttachmentUrls(messageIds) {
        const attachmentUrls = new Array(messageIds.length);
        const CONCURRENCY = 5;
        for (let i = 0; i < messageIds.length; i += CONCURRENCY) {
            const batch = messageIds.slice(i, i + CONCURRENCY);
            await Promise.all(
                batch.map(async (id, idx) => {
                    const message = await this.webhookClient.getMessage(id);
                    attachmentUrls[i + idx] = message.attachments[0].url;
                })
            );
        }
        return attachmentUrls;
    }

    async upload(sourceFile, namePrefix, onProgress = null, encryptionPassword = null) {
        const messageIds = [];
        let uploadedBytes = 0;
        let index = 0;
        if (onProgress) {
            onProgress(0, sourceFile.size);
        }

        const CONCURRENCY = 3;
        let batch = [];

        const flushBatch = async (currentBatch) => {
            const results = await Promise.all(
                currentBatch.map(async ({ chunk, idx }) => {
                    const result = await this.webhookClient.sendAttachment(`${namePrefix}_${idx}`, new Blob([chunk]));
                    uploadedBytes += chunk.byteLength;
                    if (onProgress) {
                        onProgress(uploadedBytes, sourceFile.size);
                    }
                    return result.id;
                })
            );
            messageIds.push(...results);
        };

        for await (const chunk of readFileChunks(sourceFile, FILE_CHUNK_SIZE, encryptionPassword)) {
            batch.push({ chunk, idx: index });
            index++;
            if (batch.length >= CONCURRENCY) {
                await flushBatch(batch);
                batch = [];
            }
        }
        if (batch.length > 0) {
            await flushBatch(batch);
        }

        return messageIds;
    }

    async download(messageIds, writeStream, onProgress = null, fileSize = -1, encryptionPassword = null) {
        const attachmentUrls = await this.getAttachmentUrls(messageIds);
        await downloadFromAttachmentUrls(attachmentUrls, writeStream, onProgress, fileSize, encryptionPassword);
    }

    async delete(messageIds, onProgress) {
        let chunksDeleted = 0;
        if (onProgress) {
            onProgress(0, messageIds.length);
        }
        for (let id of messageIds) {
            await this.webhookClient.deleteMessage(id);
            chunksDeleted++;
            if (onProgress) {
                onProgress(chunksDeleted, messageIds.length);
            }
        }
    }
}

class DisboxFileManager {
    static async create(webhookUrl) {
        const url = new URL(webhookUrl);
        let fileTrees = {};

        for (const hostname of ["discord.com", "discordapp.com"]) {
            url.hostname = hostname;
            const result = await fetch(`${SERVER_URL}/files/get/${sha256(url.href)}`);
            if (result.status === 200) {
                fileTrees[url.href] = await result.json();
            }
        }
        if (Object.keys(fileTrees).length === 0) {
            throw new Error(`Failed to get files for user.`);
        }

        const [chosenUrl, fileTree] = Object.entries(fileTrees).sort((f1, f2) => f2[1].length - f1[1].length)[0];

        return new this(sha256(chosenUrl), new DiscordFileStorage(webhookUrl), fileTree);
    }

    constructor(userId, storage, fileTree) {
        this.userId = userId;
        this.discordFileStorage = storage;
        this.fileTree = fileTree;
        this.encryptionPassword = null;
    }

    setEncryptionPassword(password) {
        this.encryptionPassword = password || null;
    }

    getFile(path, copy = true) {
        let file = this.fileTree;
        let pathParts = path.split(FILE_DELIMITER);
        pathParts.shift();
        for (let i = 0; i < pathParts.length; i++) {
            if (file.children && file.children[pathParts[i]]) {
                file = file.children[pathParts[i]];
            } else {
                return null;
            }
        }
        if (copy) {
            return { ...file, path };
        } else {
            return file;
        }
    }

    getChildren(path) {
        let children = {};
        if (path === '') {
            children = this.fileTree.children || {};
        } else {
            const file = this.getFile(path);
            if (!file) {
                throw new Error(`File not found: ${path}`);
            }
            if (file.type !== 'directory') {
                throw new Error(`File is not a directory: ${path}`);
            }
            children = file.children || {};
        }

        const parsedChildren = {};
        for (let child in children) {
            const childPath = `${path}${FILE_DELIMITER}${child}`;
            parsedChildren[child] = { ...children[child], path: childPath };
        }
        return parsedChildren;
    }

    getParent(path) {
        if (!path.includes(FILE_DELIMITER)) {
            return null;
        }
        if (path.split(FILE_DELIMITER).length === 2) {
            return this.fileTree;
        }
        const parentPath = path.split(FILE_DELIMITER).slice(0, -1).join(FILE_DELIMITER);
        return this.getFile(parentPath);
    }

    async updateFile(path, changes) {
        const file = this.getFile(path, false);
        if (!file) {
            throw new Error(`File not found: ${path}`);
        }
        const id = file.id;
        if (!("updated_at" in changes)) {
            changes.updated_at = new Date().toISOString();
        }
        const result = await fetch(`${SERVER_URL}/files/update/${this.userId}/${id}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(changes)
        });
        if (result.status !== 200) {
            throw new Error(`Error updating file: ${result.status} ${result.statusText}`);
        }
        for (let key in changes) {
            file[key] = changes[key];
        }
        return file;
    }

    async renameFile(path, newName) {
        const file = this.getFile(path);
        if (!file) {
            throw new Error(`File not found: ${path}`);
        }
        const newPath = path.replace(file.name, newName);
        const newFile = this.getFile(newPath);
        if (newFile) {
            throw new Error(`File already exists: ${newPath}`);
        }
        const changes = await this.updateFile(file.path, { name: newName });

        const parent = this.getParent(path);
        delete parent.children[file.name];
        parent.children[changes.name] = changes;

        return this.getFile(newPath);
    }

    async moveFile(path, newParentPath) {
        const file = this.getFile(path);
        if (!file) {
            throw new Error(`File not found: ${path}`);
        }
        const parent = this.getParent(path);
        const newParent = this.getFile(newParentPath);
        if (!newParent) {
            throw new Error(`Parent directory not found: ${newParentPath}`);
        }
        if (newParent.type !== 'directory') {
            throw new Error(`Parent is not a directory: ${newParentPath}`);
        }
        const newPath = newParentPath + FILE_DELIMITER + file.name;
        const newFile = this.getFile(newPath);
        if (newFile) {
            throw new Error(`File already exists: ${newPath}`);
        }
        const changes = await this.updateFile(file.path, { parent_id: newParent.id });

        delete parent.children[file.name];
        newParent.children[file.name] = file;
        return changes;
    }

    // Suppression récursive de dossier ou fichier
    async deleteFile(path, onProgress) {
        const file = this.getFile(path);
        if (!file) {
            throw new Error(`File not found: ${path}`);
        }
        if (file.type === 'directory') {
            const children = this.getChildren(path);
            for (let childKey in children) {
                await this.deleteFile(children[childKey].path, onProgress);
            }
        }

        const result = await fetch(`${SERVER_URL}/files/delete/${this.userId}/${file.id}`, {
            method: 'DELETE'
        });
        if (result.status !== 200) {
            throw new Error(`Error deleting file: ${result.status} ${result.statusText}`);
        }
        if (file.type === 'file' && file.content) {
            await this.discordFileStorage.delete(JSON.parse(file.content), onProgress);
        }

        const parent = this.getParent(path);
        if (parent && parent.children) {
            delete parent.children[file.name];
        }

        if (onProgress) {
            onProgress(1, 1);
        }
        return file;
    }

    async createDirectory(path) {
        return await this.createFile(path, 'directory');
    }

    async createFile(path, type = "file") {
        const file = this.getFile(path);
        if (file) {
            throw new Error(`File already exists: ${path}`);
        }
        const name = path.split(FILE_DELIMITER).slice(-1)[0];
        const parentFile = this.getParent(path);

        const extra = type === 'directory' ? { children: {} } : {};
        const newFile = {
            parent_id: parentFile.id,
            name: name,
            type: type,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        };

        const result = await fetch(`${SERVER_URL}/files/create/${this.userId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(newFile)
        });
        if (result.status !== 200) {
            throw new Error(`Error creating file: ${result.status} ${result.statusText}`);
        }
        const newFileId = Number(await result.text());
        parentFile.children[name] = { ...newFile, ...extra, id: newFileId };
        return this.getFile(path);
    }

    async uploadFile(path, fileBlob, onProgress) {
        let file = this.getFile(path);
        if (!file) {
            await this.createFile(path);
            file = this.getFile(path);
        }
        if (file.type === 'directory') {
            throw new Error(`Directory can't have content: ${path}`);
        }
        const contentReferences = await this.discordFileStorage.upload(
            fileBlob,
            file.id,
            onProgress,
            this.encryptionPassword
        );
        // Le serveur distant Disbox n'accepte que les champs stricts : size et content
        const updatePayload = {
            size: fileBlob.size,
            content: JSON.stringify(contentReferences)
        };
        await this.updateFile(file.path, updatePayload);

        if (onProgress) {
            onProgress(1, 1);
        }
        return file;
    }

    async downloadFile(path, writeStream, onProgress) {
        const file = this.getFile(path);
        if (!file) {
            throw new Error(`Fichier introuvable : ${path}`);
        }
        if (file.type === 'directory') {
            throw new Error(`Impossible de télécharger un dossier directement : ${path}`);
        }

        if (!file.content) {
            throw new Error("Ce fichier n'a pas encore de contenu ou l'envoi précédent a échoué.");
        }

        let contentReferences;
        try {
            contentReferences = typeof file.content === 'string' ? JSON.parse(file.content) : file.content;
        } catch (e) {
            throw new Error(`Contenu invalide pour le fichier : ${file.content}`);
        }

        if (!Array.isArray(contentReferences) || contentReferences.length === 0) {
            throw new Error("Aucun bloc de données Discord trouvé pour ce fichier.");
        }

        await this.discordFileStorage.download(
            contentReferences,
            writeStream,
            onProgress,
            file.size,
            file.encrypted ? this.encryptionPassword : null
        );

        if (onProgress) {
            onProgress(1, 1);
        }
    }

    async getAttachmentUrls(path) {
        const file = this.getFile(path);
        if (!file) {
            throw new Error(`File not found: ${path}`);
        }
        if (file.type === 'directory') {
            throw new Error(`Cannot share directory: ${path}`);
        }
        if (!file.content) {
            throw new Error("Ce fichier n'a pas encore de contenu.");
        }

        const contentReferences = typeof file.content === 'string' ? JSON.parse(file.content) : file.content;
        return await this.discordFileStorage.getAttachmentUrls(Array.isArray(contentReferences) ? contentReferences : [contentReferences]);
    }
}

export default DisboxFileManager;
