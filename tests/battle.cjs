const assert = require('node:assert/strict'),
  fs = require('node:fs')
const { chromium } = require('playwright-core'),
  path = require('path')
;(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--enable-unsafe-swiftshader',
    ],
  })
  try {
    const width = Number(process.env.WIDTH) || 1600
    const page = await browser.newPage({
      viewport: { width, height: Math.round((width * 9) / 16) },
      acceptDownloads: true,
    })
    page.setDefaultTimeout(12000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 400))
    })
    await page.goto(require('url').pathToFileURL(path.resolve('Cypher.html')).href)
    await page.waitForSelector('body[data-ready]', { timeout: 30000, state: 'attached' })
    const click = (n, i) =>
      page.click('[data-id="' + n + '"]' + (i !== undefined ? '[data-number="' + i + '"]' : ''))
    const key = (k) => page.keyboard.press(k),
      delay = (t) => page.waitForTimeout(t)

    const pic = async (n) => {
      if (process.env.SNAPS) await page.screenshot({ path: n + '.jpg', quality: 96 })
    }
    await key('v')
    await click('artist', 13)
    await click('wear', 2)
    await click('portrait')
    await delay(440)
    await pic('Atlas')
    await click('artist', 12)
    await click('wear', 0)
    await delay(440)
    await pic('Nova')
    await click('artist', 13)
    await click('close')
    await click('versus')
    await page.selectOption('#rival', '12')
    await page.locator('#rival').blur()
    await key('g')
    await page.selectOption('#views', '5')
    await click('close')
    await page.selectOption('#bed', '1')
    await page.check('#saveDuel')
    await delay(880)
    await pic('Rivals')
    const file = page.waitForEvent('download', { timeout: 76000 })
    await click('fight')
    await page.waitForSelector('#caption')
    await delay(785)
    await pic('KnoxLive')
    await page.waitForSelector('#hit', { timeout: 18000 })
    await page.evaluate(() => {
      function play() {
        if (document.querySelector('.scorecard')) return
        for (const dot of document.querySelectorAll('#beats .mine:not([hidden])')) {
          const progress = parseFloat(dot.style.left)
          if (progress < 51.45 && progress > 47 && dot.style.opacity !== '0.2') {
            document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: ' ' }))
            break
          }
        }
        requestAnimationFrame(play)
      }
      play()
    })
    await page.waitForSelector('[data-id=change]', { timeout: 57000 })
    const label = await page.locator('#arena').innerText()
    console.log(label)
    const download = await file
    const source = await download.path()
    const bytes = fs.statSync(source).size
    console.log('Saved battle', download.suggestedFilename(), bytes, 'bytes')
    assert(bytes > 120000)
    if (process.env.SNAPS)
      await download.saveAs('battleCapture' + path.extname(download.suggestedFilename()))
    await pic('Result')
    assert.match(label, /Atlas wins/)
    assert.deepEqual(errors, [])
    await key('Escape')
    await page.waitForSelector('[data-id=show][aria-pressed=true]')
    await click('play')
    await page.waitForFunction(() => player.currentTime > 0.25)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
