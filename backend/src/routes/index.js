import { Router } from 'express';
import fetchRoute from './fetch.js';
import parseRoute from './parse.js';
import mergeRoute from './merge.js';
import exportRoute from './export.js';
import shareRoute from './share.js';

const router = Router();

router.use(fetchRoute);
router.use(parseRoute);
router.use(mergeRoute);
router.use(exportRoute);
router.use(shareRoute);

export default router;
