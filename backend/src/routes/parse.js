import { Router } from 'express';
import PU from '../core/proxy-utils-wrapper.mjs';

const ProxyUtils = PU;

const router = Router();

// POST /api/parse - parse raw subscription text to proxy objects
router.post('/api/parse', async (req, res) => {
    try {
        const { raw } = req.body;
        if (typeof raw !== 'string') {
            return res.status(400).json({ error: 'raw string is required' });
        }

        const proxies = ProxyUtils.parse(raw);
        return res.json({ proxies });
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

export default router;
