// Optional online integration check. The API demo also works on IP origins where music can fail.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const address = process.env.APPURL || 'http://localhost:48672/'
async function check() {
  const browser = await chromium.launch({
    channel: process.env.CHANNEL || 'chrome',
    headless: true,
    args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
  })
  try {
    const tab = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    tab.setDefaultTimeout(24000)
    const errors = []
    tab.on('pageerror', (err) => errors.push(err.message))
    const click = (name) => tab.click('[data-id="' + name + '"]:visible')
    const ready = () => tab.waitForSelector('body[data-ready]', { state: 'attached' })
    const position = (where) =>
      tab.waitForSelector('#ytSurface[data-position=' + where + ']:visible')
    const key = (k) => tab.keyboard.press(k)
    await tab.goto(address)
    assert.equal(new URL(tab.url()).hostname, 'localhost')
    await ready()
    await key('g')
    await tab.locator('#zoom').fill('35')
    await key('Shift+3')
    await tab.reload()
    await ready()
    await key('3')
    await key('g')
    await tab.waitForFunction(() => document.getElementById('lensMeter').textContent === '35°')
    await click('close')
    console.log('Saved shot persisted across page reload.')
    await click('youtube')
    const link = tab.locator('#ytLink')
    await link.fill('https://example.com/watch?v=M7lc1UVf-VE')
    await tab.click('#ytForm .primary')
    assert.match(await tab.locator('#ytError').textContent(), /Paste/)
    await link.fill('https://youtu.be/M7lc1UVf-VE?t=13')
    await tab.click('#ytForm .primary')
    await position('wall')
    await tab.waitForFunction(() => document.getElementById('now').textContent >= '0:14')
    console.log('YouTube video playing on wall.', await tab.locator('#track').textContent())
    await click('play')
    await tab.waitForSelector('[data-id=play][aria-label^=Play]')
    await tab.locator('#scrub').fill('170')
    await click('play')
    await tab.waitForFunction(() => document.getElementById('now').textContent.startsWith('3:'))
    await click('custom')
    await tab.locator('#tempo').fill('111')
    assert.match(await tab.locator('#by').textContent(), /111 BPM/)
    await click('close')
    await key('b')
    await tab.click('[data-lab=tab][data-v="4"]')
    const title = await tab.locator('#track').innerText()
    await tab.click('[data-lab=here]')
    await tab.waitForFunction(() =>
      document.getElementById('playKind').textContent.includes('Breaking'),
    )
    assert.equal(await tab.locator('#track').innerText(), title)
    await tab.locator('#danceQuery').fill('jumping jack')
    await tab.click('[data-lab=move][data-v="31"]')
    await tab.selectOption('#lab-match', '2')
    await tab.waitForFunction(
      () => document.getElementById('playStep').textContent === 'Jumping jack',
    )
    assert.equal(await tab.locator('#ytSurface iframe').count(), 1)
    await key('b')
    await position('wall')
    await key('c')
    await position('monitor')
    await key('c')
    await tab.waitForTimeout(510)
    await click('camera')
    await tab.click('[data-id=angle][data-number="0"]')
    await position('wall')
    await tab.setViewportSize({ width: 1366, height: 640 })
    await tab.waitForTimeout(950)
    await position('wall')
    for (const id of (process.env.MUSIC_IDS || 'dQw4w9WgXcQ').split(',')) {
      await click('youtube')
      await link.fill('https://www.youtube.com/watch?v=' + id)
      await tab.click('#ytForm .primary')
      await tab.waitForFunction(() => {
        const frame = document.querySelector('#ytSurface iframe')
        return (
          document.querySelector('#ytError')?.innerText ||
          (frame &&
            document.querySelector('#now').textContent !== '0:00' &&
            document.querySelector('[data-id=play][aria-label^=Pause]'))
        )
      })
      assert.equal(await tab.locator('#ytError').textContent(), '')
      await position('wall')
      assert.equal(
        new URL(await tab.locator('#ytSurface iframe').getAttribute('src')).searchParams.get(
          'origin',
        ),
        new URL(tab.url()).origin,
      )
      console.log('Music video playing on wall.', await tab.locator('#track').textContent())
    }
    await click('youtube')
    await click('unload')
    assert.equal(await tab.locator('#ytSurface iframe').count(), 0)
    assert.equal(await tab.locator('#track').textContent(), 'Aftershock')
    await click('play')
    await tab.waitForFunction(() => document.getElementById('player').currentTime > 0.23)
    assert.deepEqual(errors, [])
    console.log(
      'YouTube link validation, timestamp, controls, tempo, docking, return to wall and local playback passed.',
    )
  } finally {
    await browser.close()
  }
}
check().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
