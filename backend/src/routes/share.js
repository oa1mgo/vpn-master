import { Router } from 'express';
import PU from '../core/proxy-utils-wrapper.mjs';
const ProxyUtils = PU;
import {
    findByToken,
    saveShare,
    refreshShare,
} from '../utils/shareStore.js';
import { mergeSubscriptionProxies, toOperator } from './merge.js';

const router = Router();

/** Map platform name to Content-Type */
function platformContentType(platform) {
    const p = (platform || '').toLowerCase();
    if (
        [
            'clash',
            'clashmeta',
            'meta',
            'mihomo',
            'clash.meta',
            'clashmeta',
        ].includes(p)
    ) {
        return 'text/plain; charset=utf-8';
    }
    if (['singbox', 'sing-box', 'sing_box'].includes(p)) {
        return 'application/json';
    }
    if (['json'].includes(p)) {
        return 'application/json';
    }
    return 'text/plain; charset=utf-8';
}

/**
 * Internal helper: resolve a share config and produce output.
 */
async function resolveShare(config) {
    const { subscriptions = [], processors = [], platform = 'uri' } = config;
    const mergeSources = config.mergeSources || 'remoteFirst';

    const proxies = await mergeSubscriptionProxies(subscriptions, mergeSources);
    const operators = (processors || []).map(toOperator);
    const processed = await ProxyUtils.process(
        proxies,
        operators,
        platform,
        'share',
        {},
    );
    return ProxyUtils.produce(processed, platform, 'external', {});
}

// POST /api/share - save config to store, return token + id
router.post('/api/share', (req, res) => {
    try {
        const { name, subscriptions, processors, platform } = req.body;
        if (!subscriptions || !Array.isArray(subscriptions)) {
            return res.status(400).json({ error: 'subscriptions array is required' });
        }

        const record = saveShare({
            name: name || 'Unnamed Share',
            subscriptions,
            processors: processors || [],
            platform: platform || 'uri',
            mergeSources: req.body.mergeSources || 'remoteFirst',
        });

        return res.json({
            id: record.id,
            token: record.token,
            url: `/sub/${record.token}`,
            createdAt: record.createdAt,
        });
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

// GET /sub/:token - client-facing endpoint: resolve token and return formatted subscription
router.get('/sub/:token', async (req, res) => {
    try {
        const { token } = req.params;
        const config = findByToken(token);

        if (!config) {
            return res.status(404).json({ error: 'Share link not found' });
        }

        const output = await resolveShare(config);
        const contentType = platformContentType(config.platform);

        res.setHeader('Content-Type', contentType);
        res.setHeader(
            'Content-Disposition',
            `attachment; filename="subscription.${getExt(config.platform)}"`,
        );
        return res.send(output);
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

// POST /api/share/refresh - regenerate token for an existing share
router.post('/api/share/refresh', (req, res) => {
    try {
        const { id } = req.body;
        if (!id) {
            return res.status(400).json({ error: 'id is required' });
        }

        const updated = refreshShare(id);
        if (!updated) {
            return res.status(404).json({ error: 'Share not found' });
        }

        return res.json({
            id: updated.id,
            token: updated.token,
            url: `/sub/${updated.token}`,
            createdAt: updated.createdAt,
        });
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

function getExt(platform) {
    const p = (platform || '').toLowerCase();
    if (['clash', 'clashmeta', 'meta', 'mihomo', 'clash.meta'].includes(p))
        return 'yaml';
    if (['singbox', 'sing-box', 'sing_box', 'json'].includes(p)) return 'json';
    return 'txt';
}

export default router;
