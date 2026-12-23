import fs from 'node:fs'
import { chromium } from 'playwright-core'
import { artists, cuts } from './src/artists.js'
const path = (s) => 'data:image/webp;base64,' + fs.readFileSync(s + '.webp').toString('base64')
const html = `<!DOCTYPE html><meta charset="UTF-8"><style>
@font-face{font-family:Anton;src:url(data:font/woff2;base64,${fs.readFileSync('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2').toString('base64')})}
@font-face{font-family:Inter;src:url(data:font/woff2;base64,${fs.readFileSync('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2').toString('base64')})}
*{box-sizing:border-box}
body{margin:0;padding:56px 62px 50px;background:#0c0d12;font:500 22px Inter;color:white}
header,footer,.row{display:flex;align-items:center}
header{justify-content:space-between;border-top:6px solid #ffb037;padding-top:29px;margin-bottom:42px}
h1{margin:0;font:84px/1.16 Anton;text-transform:uppercase;letter-spacing:1px}
.mark{color:#ffb037;display:inline-block;font:italic 54px Anton;margin-right:40px}
.note{font-size:24px;text-align:right;color:#d0cfd9;line-height:1.6}
.note b{color:#ffb037;font-size:20px;letter-spacing:4px}
main{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:28px 25px}
article{border:1px solid #353640;background:#191a21;border-radius:20px;overflow:hidden}
.row{gap:20px;padding:18px 26px}
.face{height:80px;width:80px;object-fit:cover;border-radius:50%;border:2px solid #ffffff44}
h2{font:48px Anton;text-transform:uppercase;letter-spacing:.7px;margin:0}
.idx{margin-left:auto;font:650 21px Inter;color:#acacb8;letter-spacing:3px}
.pics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;}
.look{width:100%;display:block}
figcaption{font:540 21px Inter;text-align:center;padding:17px 0 20px;color:#eeedf4}
figcaption:first-of-type{color:#ffbe56}
footer{justify-content:space-between;line-height:1.5;font-size:23px;padding-top:40px;color:#c4c3cd}
footer b{color:#ffbb54}
</style><header><h1><span class="mark">CYPHER / 07</span>Stage wardrobe</h1><div class="note"><b>16 ARTISTS &nbsp; / &nbsp; 48 LOOKS</b><br>Open Artists with V and choose an outfit.</div></header>
<main>${artists.map((d, i) => '<article><div class="row"><img class="face" src="' + path('artist' + i) + '"><h2>' + d.name + '</h2><span class="idx">' + String(i + 1).padStart(2, '0') + '</span></div><div class="pics">' + ['base', 'second', 'third'].map((f) => '<img class="look" src="' + path(f + i) + '">').join('') + d.fits.map((f) => '<figcaption>' + cuts[f.style] + '</figcaption>').join('') + '</div></article>').join('')}</main>
<footer><span><b>V</b> &nbsp; Artists &nbsp; &nbsp; &nbsp; <b>B</b> &nbsp; Dance studio &nbsp; &nbsp; &nbsp; <b>G</b> &nbsp; Host camera</span><span>Each artist’s last outfit saves in this browser.</span></footer>`
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 2900, height: 1180 } })
  await page.setContent(html)
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((x) => x.decode()))
  })
  await page.screenshot({ path: 'catalog.jpg', quality: 96, fullPage: true })
} finally {
  await browser.close()
}

