const fs = require('node:fs')
const { buildSync } = require('esbuild')
const read = (p) => fs.readFileSync(p, 'utf8')
const data = (p, type) => 'data:' + type + ';base64,' + fs.readFileSync(p).toString('base64')
const list = (f) => Array.from({ length: 5 }, (_, i) => f(i))
const suits = Array.from({ length: 10 }, (_, i) => {
  const rig = JSON.parse(read('assets/rig' + i + '.json'))
  const file = (s) => {
    const path = 'assets/' + rig.name + s + '.webp'
    return fs.existsSync(path) ? data(path, 'image/webp') : null
  }
  return { rig, map: file('diffuse'), normal: file('normal'), ao: file('ao') }
})
const cuts = JSON.parse(read('assets/hair.json'))
const hair = Object.entries(cuts).map(([name, geometry]) => ({
  name,
  geometry,
  map: data('assets/' + name + '.webp', 'image/webp'),
}))
const footwear = Object.entries(JSON.parse(read('assets/footwear.json'))).map(([name, pairs]) => ({
  num: Number(name.slice(-1)),
  pairs,
  image: data('assets/' + name + '.webp', 'image/webp'),
}))
const info = {
  footwear,
  hair,
  necks: JSON.parse(read('assets/neck.json')),
  skins: list((i) => data('assets/skin' + i + '.webp', 'image/webp')),
  portraits: Array.from({ length: 16 }, (_, i) =>
    fs.existsSync('assets/tour-portraits/artist' + i + '.webp')
      ? data('assets/tour-portraits/artist' + i + '.webp', 'image/webp')
      : fs.existsSync('assets/artist' + i + '.webp')
      ? data('assets/artist' + i + '.webp', 'image/webp')
      : '',
  ),

  suits,
  sets: Array.from({ length: 6 }, (_, i) => data('assets/set' + i + '.mp3', 'audio/mpeg')),
  setMeter: [...JSON.parse(read('assets/sets.json')), JSON.parse(read('assets/pulse.json'))],
  shoe: data('assets/shoes05diffuse.webp', 'image/webp'),
  posters: [0, 1, 2, 3].map((i) =>
    data('assets/cover' + (fs.existsSync('assets/cover' + i + '.png') ? i : 0) + '.png', 'image/png'),
  ),
  crowd: data('assets/crowd.mp3', 'audio/mpeg'),
  lyrics: JSON.parse(read('assets/lyrics.json')),
  night: data('assets/night-shift.mp3', 'audio/mpeg'),
  beds: ['battle', 'cipher', 'skyline'].map((n) => data('assets/' + n + '.mp3', 'audio/mpeg')),
  verses: Array.from({ length: 16 }, (_, i) => data('assets/verse' + i + '.mp3', 'audio/mpeg')),
  knox: data('assets/knox.mp3', 'audio/mpeg'),
  calls: JSON.parse(read('assets/knox.json')),
  heads: list((i) => JSON.parse(read('assets/head' + i + '.json'))),
  faces: list((i) => data('assets/face' + i + '.jpg', 'image/jpeg')),
  city: data('assets/city.png', 'image/png'),
  audio: [0, 1, 2, 3].map((i) => data('assets/song' + i + '.mp3', 'audio/mpeg')),
  mouths: JSON.parse(read('assets/articulation.json')),
  meter: JSON.parse(read('assets/envelope.json')),
}
const styles =
  '@font-face{font-family:Anton;src:url(' +
  data('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2', 'font/woff2') +
  ')}@font-face{font-family:Inter;font-weight:100 900;src:url(' +
  data('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', 'font/woff2') +
  ')}' +
  read('src/style.css')
info.mouths.verses.push(...Object.values(JSON.parse(read('assets/solos.json'))))
const js = buildSync({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: true,
  target: ['chrome110', 'firefox117', 'safari17'],
}).outputFiles[0].text
const html = read('src/index.html')
  .replace('/*css*/', () => styles)
  .replace(
    '/*app*/',
    () => 'const MEDIA=' + JSON.stringify(info) + ';\n' + js.replaceAll('</script', '<\\/script'),
  )
const notices = read('NOTICES.txt').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
fs.writeFileSync(
  process.argv[2] || 'Cypher.html',
  html.replace('</body>', () => '<pre hidden id="credits">' + notices + '</pre></body>'),
)
console.log('Built', (html.length / 1e6).toFixed(2), 'MB')
