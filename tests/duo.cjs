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
    await page.goto(require('url').pathToFileURL(path.resolve('Cypher.html')).href)
    await page.waitForSelector('body[data-ready]', { timeout: 30000, state: 'attached' })
    const click = (n, i) =>
      page.click('[data-id="' + n + '"]' + (i !== undefined ? '[data-number="' + i + '"]' : ''))
    const key = (k) => page.keyboard.press(k),
      delay = (t) => page.waitForTimeout(t)

    const pic = async (n) => {
      if (process.env.SNAPS) await page.screenshot({ path: n + '.jpg', quality: 96 })
    }

    await click('versus')
    await page.selectOption('#playMode', '1')
    await page.selectOption('#bed', '2')
    await page.click('#openDesk')
    await page.uncheck('#voiceCheck')
    await page.locator('[data-gain="0"]').fill('0')
    await page.click('#deskReset')
    assert.equal(await page.inputValue('[data-gain="0"]'), '100')
    await page.click('#dismissDesk')
    await click('fight')
    await page.waitForSelector('#hit')
    await page.evaluate(() => {
      const id = setInterval(() => {
        if (document.querySelector('.scorecard')) return clearInterval(id)
        const dots = document.querySelectorAll('#beats div:not([hidden])')
        for (const el of dots) {
          const amber = el.classList.contains('mine')
          if (el.style.opacity === '0.2') continue
          const diff = parseFloat(el.style.left) - 50
          if (Math.abs(diff - (amber ? 0.77 : 4)) < 0.98) {
            const key = amber ? 'f' : 'j'
            const press = (key) =>
              document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key }))
            press(amber ? 'j' : 'f')
            press(key)
            press(key)
          }
        }
      }, 10)
    })
    await page.waitForSelector('.scorecard', { timeout: 42000 })
    const results = await page
      .locator('tbody tr')
      .evaluateAll((rows) => rows.map((r) => Array.from(r.cells, (c) => c.textContent)))
    console.log(results)
    assert(+results[0][7] > 1250)
    assert(+results[1][7] > 300)
    assert(+results[1][7] < +results[0][7])
    await page.click('#openDesk')
    await page.selectOption('#role0', '3')
    await page.selectOption('#role1', '2')
    await page.click('#dismissDesk')
    await click('fight')
    await page.waitForSelector('#hit')
    assert(await page.isDisabled('#hit'))
    assert(await page.isDisabled('#reply'))
    await page.click('#openDesk')
    await page.selectOption('#role1', '0')
    assert(!(await page.isDisabled('#reply')))
    await key('Escape')
    await key('Escape')
    assert.deepEqual(errors, [])
    console.log('Keyboard duel, wrong-side and duplicate taps, mic reset and takeovers passed.')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
