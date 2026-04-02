/**
 * Rebuild the proxy-utils bundle before starting the server.
 * This script is run automatically by `npm start`.
 */
const { execSync } = require('child_process');
const { join } = require('path');
const fs = require('fs');

const SUBSTORE_SRC = '/Users/miaojiaxin/projects/vpn-master/Sub-Store/backend/src';
const OUT_FILE = '/Users/miaojiaxin/projects/vpn-master/backend/src/core/proxy-utils-bundle.cjs';
const WRAPPER_FILE = '/Users/miaojiaxin/projects/vpn-master/backend/src/core/proxy-utils-wrapper.mjs';
const ESBUILD_BIN = '/Users/miaojiaxin/projects/vpn-master/Sub-Store/backend/node_modules/esbuild/bin/esbuild';

const utilsFiles = [
    'archive', 'create-item-position', 'database', 'dns', 'download', 'env', 'flow',
    'geo', 'gist', 'headers-resource-cache', 'logical', 'migration', 'resource-cache',
    'rs', 'script-resource-cache', 'user-agent', 'yaml', 'index'
];

const aliasArgs = [
    ...utilsFiles.map(f => '--alias:@/utils/' + f + '=' + join(SUBSTORE_SRC, 'utils', f + '.js')),
    '--alias:@/core/app=' + join(SUBSTORE_SRC, 'core/app.js'),
    '--alias:@/constants=' + join(SUBSTORE_SRC, 'constants.js'),
    '--alias:@/restful/sync=' + join(SUBSTORE_SRC, 'restful/sync.js'),
    '--alias:@/vendor/md5=' + join(SUBSTORE_SRC, 'vendor/md5.js'),
    '--alias:@/core=' + join(SUBSTORE_SRC, 'core'),
    '--alias:@/vendor=' + join(SUBSTORE_SRC, 'vendor'),
    '--alias:@/restful=' + join(SUBSTORE_SRC, 'restful'),
];

const cmd = [
    ESBUILD_BIN,
    join(SUBSTORE_SRC, 'core/proxy-utils/index.js'),
    '--bundle', '--format=cjs', '--platform=node',
    '--outfile=' + OUT_FILE,
    ...aliasArgs,
].join(' ');

try {
    execSync(cmd, { encoding: 'utf8', stdio: 'pipe' });
    console.log('[bundle] Proxy-utils bundled successfully (' + (fs.statSync(OUT_FILE).size / 1024).toFixed(0) + ' KB)');
} catch(e) {
    console.error('[bundle] Failed:', e.stderr || e.message);
    process.exit(1);
}
