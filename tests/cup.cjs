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
    const width = Number(process.env.WIDTH) || 1360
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
    await page.goto(process.env.APPURL || require('url').pathToFileURL(path.resolve('Cypher.html')).href)
    await page.waitForSelector('body[data-ready]', { timeout: 30000, state: 'attached' })
    const click = (n, i) =>
      page.click('[data-id="' + n + '"]' + (i !== undefined ? '[data-number="' + i + '"]' : ''))
    const key = (k) => page.keyboard.press(k),
      delay = (t) => page.waitForTimeout(t)

    const pic = async (n) => {
      if (process.env.SNAPS) await page.screenshot({ path: n + '.jpg', quality: 96 })
    }

    await click('versus')
    await page.click('[data-format="4"]')
    await page.selectOption('#playMode', '2')
    await page.selectOption('#bed', '2')
    await page.click('#draw')
    // Verify that changing a seed to another existing seed swaps them.
    await page.selectOption('#who', await page.inputValue('#fourth'))
    const players = await page
      .locator('[data-pick]')
      .evaluateAll((list) => list.map((el) => el.selectedOptions[0].text))
    assert.equal(new Set(players).size, 4)
    assert(await page.isChecked('#marathon'))
    await page.click('#openDesk')
    await page.selectOption('#role0', '3')
    await page.selectOption('#role1', '1')
    await page.locator('[data-gain="2"]').fill('80')
    await page.click('#dismissDesk')
    await pic('CupDraw')
    await click('fight')
    const winners = []
    for (let i = 0; i < 3; i++) {
      await page.waitForSelector('#caption', { timeout: 15000 })
      if (i === 0) {
        await key('p')
        await page.waitForSelector('#resumeDuel')
        const sub = await page.innerText('#caption')
        await delay(1400)
        assert.equal(await page.innerText('#caption'), sub)
        await key('p')
      }
      await page.waitForSelector('#hit', { timeout: 20000 })
      if (i === 0 && process.env.GAIT_SNAPS) {
        for (const n of [1, 2, 3]) {
          await delay(150)
          await page.screenshot({path:path.join(process.env.GAIT_SNAPS,'mc-step-'+n+'.jpg'),quality:88})
        }
      }
      const expected = i === 2 ? winners : players.slice(i * 2, i * 2 + 2)
      const actual = await page
        .locator('#pads button')
        .evaluateAll((ls) => ls.map((b) => b.firstChild.textContent))
      assert.deepEqual(actual, expected)
      await page.waitForSelector('.scorecard', { timeout: 48000 })
      const rows = await page
        .locator('.scorecard tbody tr')
        .evaluateAll((ls) => ls.map((row) => [...row.cells].map((c) => c.textContent)))
      console.log(i, rows)
      for (const r of rows)
        assert.equal(
          r.slice(1, 5).reduce((a, v) => a + Number(v), 0),
          Number(r[7]),
        )
      if (rows[0][7] === rows[1][7]) {
        assert.equal(await page.innerText('.scorecard h2'), 'Draw')
        await page.waitForSelector('.scorecard', { state: 'detached' })
        i--
        continue
      }
      const w = Number(rows[0][7]) > Number(rows[1][7]) ? 0 : 1
      winners.push(actual[w])
      assert.equal(await page.innerText('.scorecard h2'), actual[w] + ' wins')
      if (i < 2) await page.waitForSelector('.scorecard', { state: 'detached' })
    }
    await delay(1200)
    await pic('Champion')
    assert.equal(await page.locator('.bracket div').count(), 2)
    assert.match(await page.innerText('.scorecard small'), /champion/i)
    await key('Escape')
    assert.deepEqual(errors, [])
    console.log('Three hosted battles, CPU playback, audio sliders, automatic bracket and crown passed.')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
