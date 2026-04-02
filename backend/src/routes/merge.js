import { Router } from 'express';
import fetch from 'node-fetch';
import PU from '../core/proxy-utils-wrapper.mjs';
const ProxyUtils = PU;

const router = Router();

/**
 * Convert ShareConfig Processor format (type, enabled, params)
 * to ProxyUtils process format (type, disabled, args)
 */
function toOperator(processor) {
    return {
        type: processor.type,
        disabled: !processor.enabled,
        args: processor.params || {},
    };
}

/**
 * Fetch raw content for a URL subscription
 */
async function fetchRaw(url) {
    const response = await fetch(url, {
        headers: {
            'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept-Encoding': 'gzip, deflate',
        },
        redirect: 'follow',
        timeout: 30000,
    });
    if (!response.ok) {
        throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }
    return response.text();
}

/**
 * Merge proxies from subscriptions with mergeSources logic.
 * mergeSources: 'remoteFirst' | 'localFirst' | 'onlyRemote' | 'onlyLocal'
 */
async function mergeSubscriptionProxies(subscriptions, mergeSources) {
    let remoteRaw = '';
    let localRaw = '';

    const urlSubs = subscriptions.filter(
        (s) => s.enabled && s.type === 'url' && s.url,
    );
    const clipboardSubs = subscriptions.filter(
        (s) => s.enabled && s.type === 'clipboard' && s.localContent,
    );

    // Fetch all URL subscriptions in parallel
    const urlResults = await Promise.allSettled(
        urlSubs.map((s) => fetchRaw(s.url)),
    );
    for (const result of urlResults) {
        if (result.status === 'fulfilled') {
            remoteRaw += result.value + '\n';
        }
    }

    // Collect local content
    for (const sub of clipboardSubs) {
        localRaw += sub.localContent + '\n';
    }

    let raw = '';
    switch (mergeSources) {
        case 'remoteFirst':
            raw = (remoteRaw + '\n' + localRaw).trim();
            break;
        case 'localFirst':
            raw = (localRaw + '\n' + remoteRaw).trim();
            break;
        case 'onlyRemote':
            raw = remoteRaw.trim();
            break;
        case 'onlyLocal':
            raw = localRaw.trim();
            break;
        default:
            // Default: remoteFirst
            raw = (remoteRaw + '\n' + localRaw).trim();
    }

    return ProxyUtils.parse(raw);
}

// POST /api/merge - merge multiple subscriptions with processors
router.post('/api/merge', async (req, res) => {
    try {
        const { subscriptions = [], processors = [], mergeSources = 'remoteFirst' } = req.body;

        const proxies = await mergeSubscriptionProxies(subscriptions, mergeSources);

        // Apply collection-level processors
        const operators = processors.map(toOperator);
        const processed = await ProxyUtils.process(
            proxies,
            operators,
            'internal',
            'share',
            {},
        );

        return res.json({ proxies: processed, raw: proxies });
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

export { mergeSubscriptionProxies, toOperator };
export default router;
