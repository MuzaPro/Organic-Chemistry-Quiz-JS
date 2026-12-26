/**
 * Local preview: npm start, then open http://localhost:8766
 * Tells the browser to keep nothing, so it always shows the current files.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PORT = 8766;
const TYPES = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp3': 'audio/mpeg'
};

const answer = (request, response) => {
    let file;
    try {
        file = path.join(ROOT, decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
    } catch {
        response.writeHead(400).end();
        return;
    }
    if (file.endsWith(path.sep)) file = path.join(file, 'index.html');
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        response.writeHead(404).end('Not found');
        return;
    }
    response.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(response);
};

// "localhost" can mean either address, so answer on both. Only this computer can connect.
['127.0.0.1', '::1'].forEach(host => {
    http.createServer(answer).on('error', error => console.error(`${host}: ${error.message}`)).listen(PORT, host);
});
console.log(`Open http://localhost:${PORT}`);
