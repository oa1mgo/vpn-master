import { Router } from 'express';
import fetch from 'node-fetch';

const router = Router();

// POST /api/fetch - fetch remote subscription URL, return raw text
router.post('/api/fetch', async (req, res) => {
    try {
        const { url } = req.body;
        if (!url || typeof url !== 'string') {
            return res.status(400).json({ error: 'url is required' });
        }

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
            return res.status(response.status).json({
                error: `Failed to fetch: ${response.status} ${response.statusText}`,
            });
        }

        const raw = await response.text();
        return res.json({ raw });
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

export default router;
