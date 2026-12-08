// Module de chiffrement AES-GCM côté client avec Web Crypto API

async function getKey(password, salt) {
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
        "raw",
        enc.encode(password),
        { name: "PBKDF2" },
        false,
        ["deriveKey"]
    );
    return await window.crypto.subtle.deriveKey(
        {
            name: "PBKDF2",
            salt: salt,
            iterations: 100000,
            hash: "SHA-256"
        },
        keyMaterial,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"]
    );
}

/**
 * Chiffre un ArrayBuffer avec AES-GCM 256
 * Format résultat : [16 octets salt][12 octets iv][données chiffrées + tag]
 */
export async function encryptBuffer(arrayBuffer, password) {
    if (!password) return arrayBuffer;
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const key = await getKey(password, salt);

    const encryptedContent = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv: iv },
        key,
        arrayBuffer
    );

    const result = new Uint8Array(salt.byteLength + iv.byteLength + encryptedContent.byteLength);
    result.set(salt, 0);
    result.set(iv, salt.byteLength);
    result.set(new Uint8Array(encryptedContent), salt.byteLength + iv.byteLength);
    return result.buffer;
}

/**
 * Déchiffre un ArrayBuffer chiffré par encryptBuffer
 */
export async function decryptBuffer(encryptedBuffer, password) {
    if (!password) return encryptedBuffer;
    const dataView = new Uint8Array(encryptedBuffer);
    if (dataView.byteLength < 28) {
        throw new Error("Données chiffrées corrompues ou incomplètes.");
    }
    const salt = dataView.slice(0, 16);
    const iv = dataView.slice(16, 28);
    const cipherData = dataView.slice(28);

    const key = await getKey(password, salt);

    try {
        const decrypted = await window.crypto.subtle.decrypt(
            { name: "AES-GCM", iv: iv },
            key,
            cipherData
        );
        return decrypted;
    } catch (e) {
        throw new Error("Mot de passe incorrect ou données corrompues.");
    }
}
