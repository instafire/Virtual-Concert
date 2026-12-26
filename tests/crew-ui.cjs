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
    await page.goto(process.env.APPURL || require('url').pathToFileURL(path.resolve('Cypher.html')).href)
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

    const assert = require('node:assert/strict')
    await click('studio')
    assert.equal((await page.locator('.categories .on').innerText()).trim(), 'Crew')
    await lab('show')
    await wait(0.55)
    assert.equal(await page.locator('#camName').innerText(), 'Crew director')
    assert.equal(await page.locator('#lab-mode').inputValue(), '4')
    assert.equal(await page.locator('#lab-formation').inputValue(), '9')
    await delay(300)
    if (process.env.SNAPS) await photo('Rehearsal')
    await click('close')
    await click('custom')
    assert.equal(await page.locator('#mode').inputValue(), '4')
    assert.equal(await page.locator('[data-id="look"]').count(), 7)
    await click('look', 6)
    await page.selectOption('#mode', '0')
    await click('close')
    await click('studio')
    assert.equal(await page.locator('#lab-mode').inputValue(), '0')
    for (let width of [980, 412, 360]) {
      await page.setViewportSize({ width, height: 800 })
      await delay(280)
      const sizes = await page.locator('.categories').evaluate((el) => [el.clientWidth, el.scrollWidth])
      console.log('category width at', width, sizes)
      if (process.env.SNAPS) await photo('mobile' + width)
      await lab('tab', 0)
      await lab('tab', 6)
    }
    await page.setViewportSize({ width: 1280, height: 720 })
    await click('close')
    await click('camera')
    await click('angle', 8)
    await click('songs')
    await click('setTrack', 5)
    await wait(0.39)
    assert.equal(await page.locator('#camName').innerText(), 'Crew left')
    await click('studio')
    await lab('edit')
    await lab('arrange')
    for (let i = 0; i < 12; i++) await lab('add', 144)
    await page.reload()
    await page.waitForSelector('body[data-ready]', { timeout: 30000, state: 'attached' })
    await click('studio')
    await lab('routine')
    assert.equal(await page.locator('.editor li').count(), 48)
    assert.equal(await page.locator('.editor li b').nth(35).textContent(), 'Final salute')
    console.log(
      'Crew timing, mobile tabs, new lighting, host camera preference and 48-slot persistence passed.',
    )
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
