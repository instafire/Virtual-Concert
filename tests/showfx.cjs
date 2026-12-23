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
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, acceptDownloads: true })
    page.setDefaultTimeout(12000)
    const assert = require('node:assert/strict'),
      errors = [],
      snaps = !!process.env.SNAPS
    const captureError = (e) => errors.push(e.message)
    page.on('pageerror', captureError)
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 160))
    })
    await page.goto(process.env.APPURL || require('url').pathToFileURL(path.resolve('Cypher.html')).href)
    await page.waitForSelector('body[data-ready]', { timeout: 30000, state: 'attached' })
    const click = (n, i) =>
      page.click('[data-id="' + n + '"]' + (i !== undefined ? '[data-number="' + i + '"]' : ''))
    const key = (k) => page.keyboard.press(k),
      delay = (t) => page.waitForTimeout(t)

    const photo = async (n) => {
      if (snaps) {
        await delay(320)
        await page.screenshot({ path: n + '.jpg', quality: 93 })
      }
    }
    const save = async (download, file) => {
      const capture = await download
      assert.ok(require('fs').statSync(await capture.path()).size > 140000)
      if (snaps) await capture.saveAs(file + '.webm')
    }
    const at = (t) => page.waitForFunction((t) => player.currentTime > t, t, { timeout: 31000 })
    const camera = async (i) => {
      await click('camera')
      await click('angle', i)
    }
    const deck = async (k) => {
      await key('i')
      await page.selectOption('#deck', String(k))
      await key('i')
    }
    await click('effects')
    assert.equal(await page.inputValue('#automation'), '1')
    await page.selectOption('#automation', '0')
    await page.uncheck('#marquees')
    await page.check('#marquees')
    await click('fire')
    await photo('effects11')
    await click('blackout')
    await key('i')
    await key('h')
    if (snaps) await delay(2040)
    await key('y')
    await delay(260)
    await photo('cover11')
    await key('h')
    await camera(4)
    await delay(920)
    await deck(2)
    await key('n')
    await photo('orbit11')
    await key('j')
    await photo('sparks11')
    await camera(1)
    await delay(920)
    await photo('detail11')
    await key('g')
    await page.selectOption('#views', '12')
    await click('close')
    assert.equal(await page.textContent('#camName'), 'One take')
    await page.setViewportSize({ width: 1280, height: 720 })
    await delay(800)
    const video = page.waitForEvent('download', { timeout: 60000 })
    video.catch(() => {})
    await page.evaluate(() => {
      window.wallGaps = []
      let last
      function monitor(timestamp) {
        if (player.currentTime > 3 && player.currentTime < 10 && last)
          window.wallGaps.push(timestamp - last)
        last = timestamp
        if (player.currentTime < 10) requestAnimationFrame(monitor)
      }
      requestAnimationFrame(monitor)
    })
    await key('r')
    await at(0.19)
    await key('y')
    await at(2.65)
    await key('j')
    await at(5.9)
    await key('k')
    await at(10.35)
    await key('n')
    await at(12.5)
    await deck(3)
    await at(15)
    await key('y')
    await at(16.5)
    await key('j')
    await at(18)
    await key('k')
    await at(20.4)
    await key('r')
    await page.evaluate(() => player.pause())
    await save(video, 'production-test')
    const stats = await page.evaluate(() => ({
      frames: wallGaps.length,
      gap: Math.round(Math.max(...wallGaps)),
    }))
    assert(stats.frames > 0)
    console.log(
      'First video wall switch, seconds 3 to 10:',
      stats.frames,
      'frames, longest gap',
      stats.gap,
      'ms',
    )
    await camera(5)
    await deck(1)
    await key('i')
    await page.selectOption('#automation', '1')
    await click('close')
    await click('relay')
    await page.click('[data-relay="clear"]')
    for (const i of [1, 12]) await page.click('[data-pick="' + i + '"]')
    await page.check('#relayRecord')
    const set = page.waitForEvent('download', { timeout: 66000 })
    set.catch(() => {})
    await page.click('[data-relay="start"]')
    await page.waitForFunction(
      () => document.querySelector('.relayNow strong')?.textContent === 'Vesper',
      null,
      { timeout: 19000 },
    )
    await key('i')
    assert.equal(await page.inputValue('#deck'), '1')
    await key('i')
    await save(set, 'company-test')
    await click('show')
    await click('settings')
    await page.selectOption('#quality', '0')
    await click('close')
    await key('y')
    await delay(880)
    await click('settings')
    await page.selectOption('#quality', '2')
    await click('close')
    await key('n')
    await delay(540)
    assert.deepEqual(errors, [])
    console.log(
      'Effects, floor presets, One take, singer and crew, relay and two audio/video captures passed.',
    )
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
