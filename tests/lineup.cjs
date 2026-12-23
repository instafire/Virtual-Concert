const { chromium } = require('playwright-core')
const path = require('node:path'),
  assert = require('node:assert/strict')
async function check() {
  const browser = await chromium.launch({
    channel: process.env.CHANNEL || 'chrome',
    headless: true,
    args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 500))
    })
    const wait = () => page.waitForSelector('body[data-ready]', { timeout: 40000, state: 'attached' })
    await page.goto(require('node:url').pathToFileURL(path.resolve('Cypher.html')).href)
    await wait()
    const click = (n, i) =>
      page.click('[data-id="' + n + '"]' + (i !== undefined ? '[data-number="' + i + '"]' : ''))
    const frame = () =>
      page.evaluate(
        () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok(true)))),
      )
    await page.keyboard.press('v')
    await page.waitForSelector('.faceTile')
    const names = await page.locator('.faceTile').allTextContents()
    assert.equal(new Set(names).size, 16)
    await page.evaluate(() =>
      Promise.all([...document.querySelectorAll('.faceTile img')].map((img) => img.decode())),
    )
    const saved = []
    for (let i = 0; i < 16; i++) {
      await click('artist', i)
      assert.equal(await page.locator('.wearTitle strong').innerText(), names[i])
      assert.equal(await page.locator('.lookGrid button').count(), 3)
      const choices = new Set()
      for (let j = 0; j < 3; j++) {
        const option = (i + j) % 3
        await click('wear', option)
        await frame()
        const b = page.locator('.lookGrid [aria-pressed=true]')
        assert.equal(await b.getAttribute('data-number'), String(option))
        choices.add(await b.innerText())
      }
      assert.equal(choices.size, 3)
      await page.locator('#spinView').fill(String(i % 2 ? 49 : -66))
      await click('portrait')
      await frame()
      saved.push((i + 2) % 3)
    }
    assert.deepEqual(errors, [])
    console.log('16 unique artists, 48 outfit choices, portraits and turntable passed.')
    const changeDye = async (c, value) => page.locator('#dye-' + c).fill(value)
    const glasses = page.locator('[data-id=shades]')
    const initial = await glasses.getAttribute('aria-pressed')
    const base = await page.locator('#dye-top').inputValue()
    await changeDye('top', '#29aa21')
    await changeDye('leg', '#dca202')
    await changeDye('trim', '#ee2345')
    await click('shades')
    await frame()
    await page.reload()
    await wait()
    await click('cast')
    for (let i = 0; i < 16; i++) {
      await click('artist', i)
      assert.equal(
        await page.locator('.lookGrid [aria-pressed=true]').getAttribute('data-number'),
        String(saved[i]),
      )
    }
    for (const [c, expected] of Object.entries({ top: '#29aa21', leg: '#dca202', trim: '#ee2345' }))
      assert.equal(await page.locator('#dye-' + c).inputValue(), expected)
    assert.notEqual(await glasses.getAttribute('aria-pressed'), initial)
    await click('undye')
    assert.equal(await page.locator('#dye-top').inputValue(), base)
    assert.equal(await glasses.getAttribute('aria-pressed'), initial)
    await page.check('#keepLead')
    await click('close')
    await click('next')
    assert.match(await page.locator('#by').textContent(), /Cruz/)
    await click('play')
    await page.waitForFunction(() => player.currentTime > 0.29)
    await click('cast')
    await click('stance')
    for (let k = 15; k >= 0; k--) {
      await click('artist', k)
      await frame()
      assert.equal(await page.evaluate(() => player.paused), false)
    }
    await click('artist', 10)
    await page.setViewportSize({ width: 390, height: 844 })
    await frame()
    assert(
      await page.evaluate(
        () =>
          drawer.scrollWidth <= drawer.clientWidth + 1 &&
          document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    await click('close')
    await page.setViewportSize({ width: 1366, height: 768 })
    await click('versus')
    assert.equal(await page.locator('#who option').count(), 16)
    assert.equal(await page.locator('#who').inputValue(), '10')
    await page.selectOption('#rival', '9')
    await click('fight')
    await page.waitForSelector('#hit', { timeout: 18000 })
    await page.waitForTimeout(5900)
    assert.deepEqual(errors, [])
    await page.keyboard.press('Escape')
    console.log(
      'Saved outfits, track pinning, live switching, phone width and extended battle lineup passed.',
    )
  } finally {
    await browser.close()
  }
}
check().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
