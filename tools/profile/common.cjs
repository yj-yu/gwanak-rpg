const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { gzipSync } = require('node:zlib');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const mime = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.gltf': 'model/gltf+json', '.glb': 'model/gltf-binary',
  '.gz': 'application/gzip', '.webp': 'image/webp', '.jpg': 'image/jpeg',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2',
};
const compressible = /\.(js|json|css|html|gltf|svg)$/;

async function startServer(root, { compress = false } = {}) {
  const cache = new Map();
  function compressedAsset(file) {
    if (!cache.has(file)) cache.set(file, gzipSync(fs.readFileSync(file), { level: 6 }));
    return cache.get(file);
  }
  if (compress) {
    // Precompress the boot scripts and JSON so server compression does not delay Chrome.
    for (const dir of ['', 'terrain', 'photos']) {
      for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
        if (entry.isFile() && compressible.test(entry.name)) compressedAsset(path.join(root, dir, entry.name));
      }
    }
  }
  const server = http.createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }
    const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + path.sep) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
      res.writeHead(404).end();
      return;
    }
    const headers = { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' };
    if (compress) headers['Cache-Control'] = 'no-store';
    if (compress && compressible.test(file)) {
      const body = compressedAsset(file);
      res.writeHead(200, { ...headers, 'Content-Encoding': 'gzip', 'Content-Length': body.length });
      res.end(body);
    } else {
      res.writeHead(200, { ...headers, 'Content-Length': fs.statSync(file).size });
      fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return {
    origin: 'http://127.0.0.1:' + server.address().port,
    close: () => new Promise(resolve => {
      server.close(resolve);
      server.closeAllConnections();
    }),
  };
}

function browserOptions({ runtime = false } = {}) {
  const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const executablePath = process.env.CHROME || (process.platform === 'darwin' && fs.existsSync(macChrome) ? macChrome : chromium.executablePath());
  const args = ['--disable-background-timer-throttling'];
  if (process.platform === 'darwin') args.push('--use-angle=metal');
  if (runtime) args.push('--enable-precise-memory-info');
  else args.push('--disable-blink-features=AutomationControlled', '--use-gl=angle', '--disable-renderer-backgrounding');
  return { executablePath, headless: true, args };
}

function launchBrowser(options) {
  return chromium.launch(browserOptions(options));
}

function outputDirectory() {
  if (!process.argv[2]) throw new Error('결과를 저장할 폴더 경로를 지정해 주세요.');
  const out = path.resolve(process.argv[2]);
  fs.mkdirSync(out, { recursive: true });
  return out;
}

function writeJSON(out, name, data) {
  fs.writeFileSync(path.join(out, name), JSON.stringify(data, null, 2) + '\n');
}

function revision(root) {
  return execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
}

module.exports = { startServer, browserOptions, launchBrowser, outputDirectory, writeJSON, revision };
