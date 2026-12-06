// Yönetim paneli test sunucusu: depo kökünü statik olarak sunar (yalnızca localhost).
// Kullanım: node marketing/admin-test/server.js  → http://localhost:4173/marketing/admin-test/index.html
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..', '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json' };
http.createServer((req, res) => {
  const p = path.normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^([/\\])+/, '');
  const file = path.join(root, p);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end('yasak'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('yok'); }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(data);
  });
}).listen(4173, '127.0.0.1', () => console.log('hazır: http://localhost:4173'));
