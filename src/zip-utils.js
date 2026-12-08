// Utilitaire de création de fichier ZIP non compressé (compatible standard ZIP) côté client
// Ne nécessite aucune bibliothèque externe.

function dosDateTime(date) {
    const d = new Date(date);
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    return { time, date: dt };
}

// Table CRC32
const crcTable = (() => {
    let c;
    const table = [];
    for (let n = 0; n < 256; n++) {
        c = n;
        for (let k = 0; k < 8; k++) {
            c = ((c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1));
        }
        table[n] = c;
    }
    return table;
})();

function computeCrc32(bytes) {
    let crc = 0 ^ (-1);
    for (let i = 0; i < bytes.length; i++) {
        crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[i]) & 0xFF];
    }
    return (crc ^ (-1)) >>> 0;
}

export class SimpleZipBuilder {
    constructor() {
        this.files = [];
    }

    addFile(relativePath, uint8Array) {
        this.files.push({
            name: relativePath.replace(/\\/g, '/').replace(/^\/+/, ''),
            data: uint8Array,
            date: new Date()
        });
    }

    buildBlob() {
        const fileParts = [];
        const centralEntries = [];
        let offset = 0;

        for (const f of this.files) {
            const enc = new TextEncoder();
            const nameBytes = enc.encode(f.name);
            const { time, date } = dosDateTime(f.date);
            const crc = computeCrc32(f.data);
            const size = f.data.length;

            // Local File Header (30 octets + nom)
            const localHeader = new Uint8Array(30 + nameBytes.length);
            const lv = new DataView(localHeader.buffer);
            lv.setUint32(0, 0x04034b50, true); // signature
            lv.setUint16(4, 20, true); // version needed
            lv.setUint16(6, 0, true); // flags
            lv.setUint16(8, 0, true); // compression (0 = stored)
            lv.setUint16(10, time, true);
            lv.setUint16(12, date, true);
            lv.setUint32(14, crc, true);
            lv.setUint32(18, size, true); // compressed size
            lv.setUint32(22, size, true); // uncompressed size
            lv.setUint16(26, nameBytes.length, true);
            lv.setUint16(28, 0, true); // extra length
            localHeader.set(nameBytes, 30);

            // Central directory entry (46 octets + nom)
            const cdir = new Uint8Array(46 + nameBytes.length);
            const cv = new DataView(cdir.buffer);
            cv.setUint32(0, 0x02014b50, true); // signature
            cv.setUint16(4, 20, true); // version made by
            cv.setUint16(6, 20, true); // version needed
            cv.setUint16(8, 0, true); // flags
            cv.setUint16(10, 0, true); // compression
            cv.setUint16(12, time, true);
            cv.setUint16(14, date, true);
            cv.setUint32(16, crc, true);
            cv.setUint32(20, size, true);
            cv.setUint32(24, size, true);
            cv.setUint16(28, nameBytes.length, true);
            cv.setUint16(30, 0, true); // extra length
            cv.setUint16(32, 0, true); // comment length
            cv.setUint16(34, 0, true); // disk start
            cv.setUint16(36, 0, true); // internal attrs
            cv.setUint32(38, 0, true); // external attrs
            cv.setUint32(42, offset, true); // relative offset
            cdir.set(nameBytes, 46);

            fileParts.push(localHeader, f.data);
            centralEntries.push(cdir);
            offset += localHeader.length + f.data.length;
        }

        const centralOffset = offset;
        let centralSize = 0;
        for (const c of centralEntries) {
            centralSize += c.length;
        }

        // End of central directory record (22 octets)
        const eocd = new Uint8Array(22);
        const ev = new DataView(eocd.buffer);
        ev.setUint32(0, 0x06054b50, true);
        ev.setUint16(4, 0, true); // disk #
        ev.setUint16(6, 0, true); // disk start
        ev.setUint16(8, this.files.length, true);
        ev.setUint16(10, this.files.length, true);
        ev.setUint32(12, centralSize, true);
        ev.setUint32(16, centralOffset, true);
        ev.setUint16(20, 0, true);

        return new Blob([...fileParts, ...centralEntries, eocd], { type: 'application/zip' });
    }
}
