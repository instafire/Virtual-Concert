// Optional real-player regression. Set APPURL to the running Windows build and MUSIC_ID to an embeddable music video.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')

async function check() {
  const address = new URL(process.env.APPURL || 'http://localhost:48672/?studio=1')
  assert.equal(address.hostname, 'localhost', 'Use the local launcher')
  const id = process.env.MUSIC_ID || 'M7lc1UVf-VE'
  assert.match(id, /^[A-Za-z0-9_-]{11}$/)
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
    const errors = []
    page.on('console', (msg) => {
      if (msg.text().startsWith('Crew check:')) console.log(msg.text())
    })
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(address.href, { timeout: 60000 })
    await page.locator('body[data-ready]').waitFor({ state: 'attached', timeout: 60000 })
    const click = (name) => page.locator('[data-id="' + name + '"]:visible').click()
    await click('camera')
    await page.locator('[data-id=angle][data-number="11"]').click()
    await click('youtube')
    await page.locator('#ytLink').fill('https://www.youtube.com/watch?v=' + id)
    await page.locator('#ytForm .primary').click()
    await page.waitForFunction(
      () => {
        if (document.querySelector('#ytError')?.textContent)
          throw Error(document.querySelector('#ytError').textContent)
        return (
          document.querySelector('#ytSurface iframe') &&
          document.querySelector('#now').textContent !== '0:00'
        )
      },
      null,
      { timeout: 45000 },
    )
    const report = await page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const wall = document.querySelector('#ytSurface')
          const frame = wall.querySelector('iframe')
          const src = frame.getAttribute('src')
          const transforms = new Set()
          const clock = () =>
            document
              .querySelector('#now')
              .textContent.split(':')
              .reduce((v, n) => v * 60 + Number(n), 0)
          const from = clock()
          let prev = from,
            samples = 0,
            min = Infinity
          const start = performance.now()
          let lastLog = -1
          const deadline = setTimeout(
            () => reject(Error('A minute of actual song playback did not finish in 120 seconds')),
            120000,
          )
          const finish = (err, result) => {
            clearTimeout(deadline)
            return err ? reject(err) : resolve(result)
          }
          function tick() {
            const now = clock(),
              r = wall.getBoundingClientRect()
            if (document.querySelector('#camName').textContent !== 'Crew director')
              return finish(Error('Left Crew Director'))
            if (
              wall.hidden ||
              wall.dataset.position !== 'wall' ||
              frame !== wall.querySelector('iframe') ||
              frame.getAttribute('src') !== src
            )
              return finish(
                Error(
                  'Wall change at ' +
                    now +
                    's, previous ' +
                    prev +
                    's, ' +
                    samples +
                    ' frames: ' +
                    JSON.stringify({
                      hidden: wall.hidden,
                      position: wall.dataset.position,
                      samePlayer: frame === wall.querySelector('iframe'),
                      sameSrc: frame.getAttribute('src') === src,
                      error: document.querySelector('#ytError')?.textContent,
                      title: document.querySelector('#track')?.textContent,
                    }),
                ),
              )
            if (
              r.x < -1 ||
              r.y < -1 ||
              r.right > innerWidth + 1 ||
              r.bottom > innerHeight + 1 ||
              r.width < Math.min(innerWidth * 0.91, innerHeight * 0.56)
            )
              return finish(Error('Video clipped or shrank at ' + now))
            if (!Number.isFinite(now) || now < prev) return finish(Error('Song clock restarted'))
            transforms.add(wall.style.transform)
            min = Math.min(min, r.width)
            if (Math.floor(now / 10) !== lastLog) {
              lastLog = Math.floor(now / 10)
              console.log('Crew check: ' + now + ' seconds, ' + wall.dataset.position)
            }
            prev = now
            samples++
            if (now - from >= 60)
              return finish(null, {
                from,
                to: now,
                samples,
                distinctFramings: transforms.size,
                minWidth: Math.round(min),
                elapsedSeconds: Math.round((performance.now() - start) / 1000),
              })
            requestAnimationFrame(tick)
          }
          tick()
        }),
    )
    assert.ok(report.distinctFramings > 8, 'Crew Director never exercised its cuts')
    assert.deepEqual(errors, [])
    console.log(
      'Real player stayed on the full stage wall through one minute of Crew Director playback.',
      JSON.stringify(report),
    )
  } finally {
    await browser.close()
  }
}
check().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
