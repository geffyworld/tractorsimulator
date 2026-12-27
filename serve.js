// A small local web server for trying the site: npm start, then open http://localhost:8080
const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  root = path.join(__dirname, 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const port = +process.env.PORT || 8080;
http
  .createServer((q, r) => {
    let f = path.normalize(path.join(root, decodeURIComponent(q.url.split('?')[0])));
    if (f.endsWith(path.sep)) f += 'index.html';
    if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) {
      r.writeHead(404);
      return r.end('Not found');
    }
    r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    fs.createReadStream(f).pipe(r);
  })
  .listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
