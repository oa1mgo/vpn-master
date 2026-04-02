/**
 * ESM wrapper that loads the bundled proxy-utils CJS module.
 * This approach avoids ESM/CJS interop issues with Sub-Store's complex module.
 */
import { createRequire } from 'module';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const bundlePath = resolve(__dirname, 'proxy-utils-bundle.cjs');
const { ProxyUtils } = createRequire(bundlePath)(bundlePath);

export const parse = ProxyUtils.parse.bind(ProxyUtils);
export const process = ProxyUtils.process.bind(ProxyUtils);
export const produce = ProxyUtils.produce.bind(ProxyUtils);
export default ProxyUtils;
