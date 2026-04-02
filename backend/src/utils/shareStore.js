import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { nanoid } from 'nanoid';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '../../data');
const STORE_FILE = join(DATA_DIR, 'share-store.json');

function ensureStore() {
    if (!existsSync(DATA_DIR)) {
        mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!existsSync(STORE_FILE)) {
        writeFileSync(STORE_FILE, JSON.stringify([]), 'utf8');
    }
}

function readStore() {
    ensureStore();
    try {
        const data = JSON.parse(readFileSync(STORE_FILE, 'utf8'));
        // Ensure the store is always an array
        if (!Array.isArray(data)) {
            writeFileSync(STORE_FILE, JSON.stringify([]), 'utf8');
            return [];
        }
        return data;
    } catch {
        // Corrupt file - reset to empty array
        writeFileSync(STORE_FILE, JSON.stringify([]), 'utf8');
        return [];
    }
}

function writeStore(configs) {
    ensureStore();
    writeFileSync(STORE_FILE, JSON.stringify(configs, null, 2), 'utf8');
}

/**
 * Find a share config by token.
 * @param {string} token
 * @returns {object|undefined}
 */
export function findByToken(token) {
    const configs = readStore();
    return configs.find((c) => c && c.token === token);
}

/**
 * Save a new share config.
 * @param {object} config - ShareConfig fields (without id/token/createdAt)
 * @returns {object} - ShareConfig with id, token, createdAt
 */
export function saveShare(config) {
    const configs = readStore();
    const id = nanoid();
    const token = nanoid(16);
    const record = {
        ...config,
        id,
        token,
        createdAt: Date.now(),
    };
    configs.push(record);
    writeStore(configs);
    return record;
}

/**
 * Update an existing share config by id.
 * @param {string} id
 * @param {object} updates
 * @returns {object|null}
 */
export function updateShare(id, updates) {
    const configs = readStore();
    const idx = configs.findIndex((c) => c && c.id === id);
    if (idx === -1) return null;
    configs[idx] = { ...configs[idx], ...updates };
    writeStore(configs);
    return configs[idx];
}

/**
 * Regenerate the token for a share config (effectively refresh the share link).
 * @param {string} id
 * @returns {object|null}
 */
export function refreshShare(id) {
    const configs = readStore();
    const idx = configs.findIndex((c) => c && c.id === id);
    if (idx === -1) return null;
    configs[idx].token = nanoid(16);
    configs[idx].createdAt = Date.now();
    writeStore(configs);
    return configs[idx];
}
