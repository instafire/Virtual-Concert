// Optional Node host for platforms without the Windows launcher.
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const html = fs.readFileSync(path.join(__dirname, 'Cypher.html'))
const srv = http.createServer((req, res) => {
  const port = srv.address().port
  const host = req.headers.host
  const localhost = 'localhost:' + port
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('X-Frame-Options', 'DENY')
  if (req.method !== 'GET' || (host !== localhost && host !== '127.0.0.1:' + port)) {
    res.writeHead(403)
    return res.end()
  }
  const route = req.url.split('?')[0]
  if (route === '/ping' || route === '/favicon.ico') {
    res.writeHead(204)
    return res.end()
  }
  if (route !== '/') {
    res.writeHead(404)
    return res.end()
  }
  // Use a hostname for the YouTube player, even for older numeric bookmarks.
  if (host !== localhost) {
    res.writeHead(307, { Location: 'http://' + localhost + req.url, 'Cache-Control': 'no-store' })
    return res.end()
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(html)
})
srv.listen(Number(process.env.PORT || 48672), '127.0.0.1', () => {
  console.log(
    'Open http://localhost:' + srv.address().port + '/ to play. Press Ctrl+C to stop the server.',
  )
})
