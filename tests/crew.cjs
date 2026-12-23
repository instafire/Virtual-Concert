const { chromium } = require('playwright-core'),
  path = require('path')
;(async () => {
  const browser = await chromium.launch({
    channel: process.env.CHANNEL || 'chrome',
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
    page.on('pageerror', (e) => {
      process.exitCode = 1
      console.error(e.message)
    })
    page.on('console', (m) => console.log(m.type(), m.text().slice(0, 1280)))
    await page.goto(require('url').pathToFileURL(path.resolve('Cypher.html')).href)
    await page.waitForSelector('body[data-ready]', { timeout: 30000, state: 'attached' })
    const click = (n, i) =>
      page.click('[data-id="' + n + '"]' + (i !== undefined ? '[data-number="' + i + '"]' : ''))
    const key = (k) => page.keyboard.press(k),
      delay = (t) => page.waitForTimeout(t)
    const wait = (t) => page.waitForFunction((t) => player.currentTime > t, t, { timeout: 70000 })

    const lab = (action, v) =>
      page.click('[data-lab="' + action + '"]' + (v != null ? '[data-v="' + v + '"]' : ''))
    const photo = async (n) => {
      await delay(320)
      await page.screenshot({ path: n + '.jpg', quality: 93 })
    }
    const seek = async (time) => {
      await page.evaluate((t) => {
        player.pause()
        player.currentTime = t
      }, time)
      await delay(275)
    }

    await click('songs')
    await click('setTrack', 5)
    await wait(0.26)
    await seek(0)
    await delay(475)
    const file = page.waitForEvent('download', { timeout: 117000 })
    await key('r')
    await wait(0.45)
    console.log('Capturing the full Crew performance')
    await page.evaluate(() => {
      let frames = 0
      const watch = () => {
        frames++
        if (!player.ended) requestAnimationFrame(watch)
        else console.log(frames + ' animation frames')
      }
      watch()
    })
    for (const [beat, shortcut] of [
      [16, 'j'],
      [47.7, 'k'],
      [79.8, 'j'],
      [96, 'k'],
      [128, 'j'],
      [139.65, 'k'],
    ]) {
      await wait((beat * 60) / 116)
      await key(shortcut)
    }
    await (await file).saveAs('crewCapture.webm')
    console.log('Crew recording saved')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
