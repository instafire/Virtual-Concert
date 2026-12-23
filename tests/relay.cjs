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
    const act = (action) => page.click('[data-relay="' + action + '"]')
    const waitForArtist = (artist) =>
      page.waitForFunction(
        (name) => document.querySelector('.relayNow strong')?.textContent === name,
        artist,
        { timeout: 27000 },
      )

    await click('relay')
    await delay(1010)
    await photo('line10')
    await page.click('[data-relay="clear"]')
    assert.ok(await page.isDisabled('[data-relay="start"]'))
    for (const i of [12, 1, 4, 13]) await page.click('[data-pick="' + i + '"]')
    await page.check('#relayBreaks')
    await page.check('#relayRecord')
    await click('live')
    // Match the sideways 720 x 1280 program buffer without downscaling it.
    await page.setViewportSize({ width: 1280, height: 720 })
    const pop = page.waitForEvent('popup')
    await page.click('#openFeed')
    const out = await pop
    out.on('pageerror', captureError)
    await out.setViewportSize({ width: 405, height: 720 })
    await delay(640)
    const shot = async (n) => {
      if (!snaps) return
      await delay(340)
      await out.screenshot({ path: n + '.jpg', quality: 94 })
    }
    await page.check('#demoFeed')
    await click('close')
    const file = page.waitForEvent('download', { timeout: 116000 })
    file.catch(() => {})
    await page.click('[data-relay="start"]')
    await delay(1540)
    await shot('startP')
    await photo('start10')
    await waitForArtist('Nova')
    assert.match(await page.textContent('[data-side="1"]'), /Vale/)
    await delay(920)
    await photo('first10')
    await shot('firstP')
    await key('l')
    await page.click('#voteB')
    await page.click('#voteB')
    await page.click('#voteA')
    await click('close')
    await shot('ballot')
    await photo('vote10')
    await waitForArtist('Knell')
    await delay(790)
    await shot('knellP')
    await photo('crew10')
    await waitForArtist('Rin')
    await shot('rinP')
    await waitForArtist('Vale')
    await delay(1100)
    await photo('second10')
    await shot('secondP')
    const pin = '[data-side="1"]'
    assert.match(await page.textContent(pin), /Atlas/)
    await page.click(pin)
    await page.waitForSelector(pin + '[aria-pressed="true"]')
    await shot('pinP')
    await waitForArtist('Atlas')
    assert.equal(await page.locator('[data-side]').count(), 0)
    assert.match(await page.textContent('.relayNext'), /Vesper/)
    await waitForArtist('Vesper')
    await page.waitForSelector('[data-relay="start"]', { timeout: 28000 })
    assert.match(await page.textContent('.relayCount'), /Set complete/)
    const recording = await file
    assert.ok(require('fs').statSync(await recording.path()).size > 200000)
    if (snaps) await recording.saveAs('relay-test.webm')
    await photo('done10')
    await act('edit')
    await page.uncheck('#relayRecord')
    await page.selectOption('#relayBeat', '2')
    await page.check('#relayLoop')
    await act('start')
    await waitForArtist('MC Knox')
    await key('p')
    await page.waitForSelector('[aria-label="Resume relay"]')
    await delay(350)
    await key('p')
    await page.waitForSelector('[aria-label="Pause relay"]')
    await act('edit')
    await click('versus')
    await click('show')
    await page.reload()
    await page.waitForSelector('body[data-ready]', { timeout: 30000, state: 'attached' })
    await key('t')
    await page.waitForSelector('#relayBeat')
    assert.equal(await page.inputValue('#relayBeat'), '2')
    assert.ok(await page.isChecked('#relayLoop'))
    assert.ok(await page.isChecked('#relayBreaks'))
    assert.equal(await page.locator('[data-pick][aria-pressed="true"]').count(), 4)
    assert.match(await page.textContent('.relayOrder'), /Nova.+Vesper.+Vale.+Atlas/)
    assert.deepEqual(errors, [])
    console.log(
      'Portrait recording, chat pick, host priority, closing lineup, pause, mode switching and saved settings passed.',
    )
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
