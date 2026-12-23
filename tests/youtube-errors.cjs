// Offline checks against the real local host and game, with only the YouTube player stubbed.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { once } = require('node:events')
const { spawn } = require('node:child_process')
const http = require('node:http')
const path = require('node:path')

async function check() {
  let browser, server
  try {
    let address = process.env.APPURL
    if (!address) {
      server = spawn(process.execPath, ['serve.cjs'], { env: { ...process.env, PORT: '0' } })
      const [line] = await once(server.stdout, 'data')
      address = line.toString().match(/http:\/\/localhost:\d+\//)[0]
    }
    const port = new URL(address).port
    const origin = 'http://localhost:' + port
    const legacy = 'http://127.0.0.1:' + port + '/?studio=1'
    const redirect = await fetch(legacy, { redirect: 'manual' })
    assert.equal(redirect.status, 307)
    assert.equal(redirect.headers.get('location'), origin + '/?studio=1')
    assert.equal((await fetch(origin + '/ping')).status, 204)
    assert.equal((await fetch(origin + '/missing')).status, 404)
    const req = http.get(legacy, { headers: { Host: 'bad.example:' + port } })
    const [res] = await once(req, 'response')
    res.resume()
    assert.equal(res.statusCode, 403)

    browser = await chromium.launch({
      channel: process.env.CHANNEL || 'chrome',
      headless: true,
      args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
    })
    const tab = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    const errors = []
    tab.on('pageerror', (e) => errors.push(e.message))
    await tab.route('https://**', (route) => route.abort())
    const heartbeat = tab.waitForResponse(origin + '/ping', { timeout: 60000 })
    await tab.addInitScript(() => {
      window.YT = {
        Player: class {
          constructor(el, { events, playerVars }) {
            if (playerVars.origin !== location.origin) throw Error('Wrong origin')
            this.events = events
            setTimeout(() => events.onReady({ target: this }), 0)
          }
          playVideo() {
            this.events.onStateChange({ data: 3, target: this })
            this.events.onError({ data: window.playerError })
          }
          setVolume() {}
          getCurrentTime() {
            return 0
          }
          getDuration() {
            return 0
          }
        },
      }
    })
    const response = await tab.goto(legacy)
    assert.equal(response.headers()['referrer-policy'], 'strict-origin-when-cross-origin')
    assert.equal(tab.url(), origin + '/?studio=1')
    await tab.waitForSelector('body[data-ready]', { state: 'attached', timeout: 45000 })
    const click = (name) => tab.click('[data-id="' + name + '"]:visible')
    await click('camera')
    await tab.click('[data-id=angle][data-number="2"]')
    const camera = await tab.locator('#camName').textContent()
    const track = await tab.locator('#track').textContent()
    const input = tab.locator('#ytLink')
    const player = tab.locator('#player')
    const attempt = async (code) => {
      await tab.evaluate((value) => {
        window.playerError = value
      }, code)
      await input.fill('https://youtu.be/M7lc1UVf-VE?t=1m13s')
      await tab.click('#ytForm .primary')
      await tab.waitForSelector('#ytOptions:visible')
      assert.match(await tab.locator('#ytError').textContent(), new RegExp(String(code)))
      assert.equal(
        await tab.locator('#ytWatch').getAttribute('href'),
        'https://www.youtube.com/watch?v=M7lc1UVf-VE&t=73s',
      )
      assert.equal(await tab.locator('#ytSurface').isVisible(), false)
      assert.equal(await tab.locator('#camName').textContent(), camera)
    }
    await click('youtube')
    await attempt(101)
    assert.equal(await tab.locator('#track').textContent(), track)
    assert.equal(await player.evaluate((p) => p.paused), true)
    await input.fill('https://example.org/')
    assert.equal(await tab.locator('#ytOptions').isVisible(), false)
    assert.equal(await tab.locator('#ytWatch').getAttribute('href'), null)
    await attempt(153)
    const selecting = tab.waitForEvent('filechooser')
    await tab.click('#ytOptions [data-id=load]')
    await (await selecting).setFiles(path.resolve('assets/song1.mp3'))
    await tab.waitForFunction(() => document.getElementById('player').currentTime > 0.2)
    const before = await player.evaluate((p) => [p.src, p.currentTime])
    await click('youtube')
    await attempt(150)
    await tab.waitForFunction((time) => {
      const p = document.getElementById('player')
      return !p.paused && p.currentTime > time
    }, before[1])
    assert.equal(await player.evaluate((p) => p.src), before[0])
    assert.equal(await tab.locator('#track').textContent(), 'song1')
    assert.equal((await heartbeat).status(), 204)
    assert.deepEqual(errors, [])
    console.log(
      'Host checks, YouTube errors 101/150/153, camera, local file recovery and play state passed.',
    )
  } finally {
    await browser?.close()
    server?.kill()
  }
}
check().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
