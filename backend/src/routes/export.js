import { Router } from 'express';
import { mergeSubscriptionProxies, toOperator } from './merge.js';
import PU from '../core/proxy-utils-wrapper.mjs';
const ProxyUtils = PU;

const router = Router();

/** Map platform name to Content-Type and file extension */
function platformInfo(platform) {
    const p = (platform || '').toLowerCase();
    if (
        [
            'clash',
            'clashmeta',
            'meta',
            'mihomo',
            'clash.meta',
            'clash.meta',
            'clashmeta',
        ].includes(p)
    ) {
        return { contentType: 'text/plain; charset=utf-8', ext: 'yaml' };
    }
    if (['singbox', 'sing-box', 'sing_box'].includes(p)) {
        return { contentType: 'application/json', ext: 'json' };
    }
    if (['json'].includes(p)) {
        return { contentType: 'application/json', ext: 'json' };
    }
    return { contentType: 'text/plain; charset=utf-8', ext: 'txt' };
}

// POST /api/export - produce final subscription in target platform format
router.post('/api/export', async (req, res) => {
    try {
        const {
            subscriptions = [],
            processors = [],
            mergeSources = 'remoteFirst',
            platform = 'uri',
            filename,
        } = req.body;

        const proxies = await mergeSubscriptionProxies(subscriptions, mergeSources);

        // Apply collection-level processors
        const operators = processors.map(toOperator);
        const processed = await ProxyUtils.process(
            proxies,
            operators,
            platform,
            'share',
            {},
        );

        // Produce output
        const output = ProxyUtils.produce(processed, platform, 'external', {});

        const { contentType, ext } = platformInfo(platform);
        const safeName = (filename || 'subscription').replace(/[^a-zA-Z0-9_\-. ]/g, '');
        const downloadName = `${safeName}.${ext}`;

        res.setHeader('Content-Type', contentType);
        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${downloadName}"`,
        );
        return res.send(output);
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

export default router;
