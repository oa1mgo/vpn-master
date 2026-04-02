/**
 * Bundle proxy-utils from Sub-Store for use in our backend.
 * Replaces @/ path aliases with relative paths to Sub-Store src.
 */
import * as esbuild from 'esbuild';
import { resolve, dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const SUBSTORE_SRC = resolve(ROOT, '../../Sub-Store/backend/src');

const outfile = join(ROOT, 'src/core/proxy-utils-bundle.mjs');

const result = await esbuild.build({
    entryPoints: [join(SUBSTORE_SRC, 'core/proxy-utils/index.js')],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile,
    alias: {
        '@/utils/rs': join(SUBSTORE_SRC, 'utils/rs.js'),
        '@/utils/yaml': join(SUBSTORE_SRC, 'utils/yaml.js'),
        '@/utils/download': join(SUBSTORE_SRC, 'utils/download.js'),
        '@/utils': join(SUBSTORE_SRC, 'utils/index.js'),
        '@/core/app': join(SUBSTORE_SRC, 'core/app.js'),
        '@/constants': join(SUBSTORE_SRC, 'constants.js'),
        '@/utils/database': join(SUBSTORE_SRC, 'utils/database.js'),
        '@/restful/sync': join(SUBSTORE_SRC, 'restful/sync.js'),
        '@/utils/geo': join(SUBSTORE_SRC, 'utils/geo.js'),
        '@/utils/gist': join(SUBSTORE_SRC, 'utils/gist.js'),
        '@/utils/dns': join(SUBSTORE_SRC, 'utils/dns.js'),
        '@/vendor/md5': join(SUBSTORE_SRC, 'vendor/md5.js'),
        '@/utils/resource-cache': join(SUBSTORE_SRC, 'utils/resource-cache.js'),
        '@/utils/script-resource-cache': join(SUBSTORE_SRC, 'utils/script-resource-cache.js'),
        '@/utils/logical': join(SUBSTORE_SRC, 'utils/logical.js'),
        '@/utils/env': join(SUBSTORE_SRC, 'utils/env.js'),
        '@/utils/flow': join(SUBSTORE_SRC, 'utils/flow.js'),
    },
    loader: {
        '.js': 'js',
    },
    external: [],
    define: {
        'process.env.NODE_ENV': '"production"',
    },
    logLevel: 'info',
});

if (result.errors.length > 0) {
    console.error('Bundle errors:', result.errors);
    process.exit(1);
}

console.log('Proxy-utils bundle created at', outfile);
