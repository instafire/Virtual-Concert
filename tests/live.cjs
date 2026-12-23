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

    const assert = require('node:assert/strict')
    const errors = []
    let peer,
      attempts = 0
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200))
    })
    await page.routeWebSocket(/^ws:\/\/localhost:21213\//, (socket) => {
      peer = socket
      attempts++
    })
    await page.goto(process.env.APPURL || require('url').pathToFileURL(path.resolve('Cypher.html')).href)
    await page.waitForSelector('body[data-ready]', { timeout: 30000, state: 'attached' })
    const click = (id) => page.click('[data-id="' + id + '"]'),
      key = (k) => page.keyboard.press(k),
      delay = (t) => page.waitForTimeout(t)
    const picture = async (label) => {
      await delay(300)
      if (process.env.SNAPS) await out.screenshot({ path: label + '.jpg', quality: 95 })
    }
    await click('play')
    await key('l')
    assert.equal(attempts, 0)
    const pop = page.waitForEvent('popup')
    await page.click('#openFeed')
    const out = await pop
    out.on('pageerror', (e) => errors.push(e.message))
    await out.setViewportSize({ width: 405, height: 720 })
    assert.equal(await out.title(), 'Cypher LIVE Output')
    assert.deepEqual(
      await out.evaluate(() => [...document.body.children].map((n) => [n.tagName, n.width, n.height])),
      [['CANVAS', 720, 1280]],
    )
    await page.waitForFunction(() => document.querySelector('#outputState')?.textContent.endsWith('fps'))
    assert.equal(attempts, 0)
    await page.waitForFunction(() => document.getElementById('meterText').textContent.includes('dBFS'))
    await picture('portrait9')
    const colorCount = () =>
      out.evaluate(() => {
        const raw = document.querySelector('canvas').getContext('2d').getImageData(0, 0, 720, 1280).data
        const colors = new Set()
        for (let i = 0; i < raw.length; i += 280)
          colors.add([raw[i] >> 4, raw[i + 1] >> 4, raw[i + 2] >> 4].join('-'))
        return colors.size
      })
    assert((await colorCount()) > 65)
    await page.click('#holdFeed')
    await picture('break9')
    assert.equal(await page.locator('#meterText').textContent(), 'Muted')
    assert.equal(await page.evaluate(() => player.volume), 0)
    await page.click('#holdFeed')
    assert((await page.evaluate(() => player.volume)) > 0)
    await page.check('#demoFeed')
    await delay(280)
    await page.evaluate(() => (player.currentTime = 1))
    await delay(250)
    await page.click('#voteB')
    await page.waitForFunction(() => /B\s+1/.test(document.getElementById('counts').textContent))
    await page.uncheck('#demoFeed')
    await page.selectOption('#feedLayout', 'duo')
    await page.click('#connectFeed')
    await page.waitForFunction(() => document.getElementById('linkState').textContent === 'Connected')
    await delay(210)
    assert.equal(attempts, 1)
    peer.send('{bad')
    await page.evaluate(() => (player.currentTime = 1))
    await delay(220)
    const vote = (key, side) =>
      peer.send(JSON.stringify({ event: 'chat', data: { uniqueId: key, comment: side } }))
    vote('sample', 'A')
    vote('sample', 'A')
    vote('other', '2')
    peer.send(JSON.stringify({ event: 'like', data: { likeCount: 26 } }))
    await page.waitForFunction(() =>
      /A\s+1.*B\s+1.*26\s*\//.test(document.getElementById('counts').textContent),
    )
    await picture('votes9')
    await peer.close()
    await page.waitForFunction(() => document.getElementById('linkState').textContent === 'Retrying')
    await page.waitForFunction(() => document.getElementById('linkState').textContent === 'Connected')
    assert.equal(attempts, 2)
    await page.click('#connectFeed')
    await page.waitForFunction(() => document.getElementById('linkState').textContent === 'Off')
    await page.selectOption('#feedLayout', 'host')
    await page.uncheck('#feedTitles')
    await picture('center9')
    await page.check('#feedTitles')
    await page.selectOption('#feedLayout', 'solo')
    await click('close')
    const file = page.waitForEvent('download')
    await key('r')
    await delay(2050)
    await key('r')
    const saved = await file
    assert.equal(await saved.failure(), null)
    if (process.env.SNAPS) await saved.saveAs('portrait-test.webm')
    await click('versus')
    await click('fight')
    await delay(2100)
    await picture('host9')
    assert((await colorCount()) > 65)
    await page.waitForSelector('#hit', { timeout: 30000 })
    await delay(3400)
    await picture('battle9')
    await key('l')
    await page.waitForFunction(() => document.getElementById('meterText').textContent.includes('dBFS'))
    await page.click('#holdFeed')
    await out.close()
    await page.waitForFunction(() => document.getElementById('outputState').textContent === 'Closed')
    assert((await page.evaluate(() => player.volume)) > 0)
    assert.deepEqual(errors, [])
    console.log(
      'Output, window isolation, intermission, mock TikFinity reconnect, effects, portrait recording and battle passed.',
    )
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
