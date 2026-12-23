const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
async function main() {
  const browser = await chromium.launch({
    channel: process.env.CHANNEL || 'chrome',
    headless: true,
    args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
  })
  try {
    const tab = await browser.newPage({ viewport: { width: 1280, height: 720 }, acceptDownloads: true })
    tab.setDefaultTimeout(12000)
    const errors = []
    tab.on('pageerror', (e) => errors.push(e.message))
    tab.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await tab.route(/^https?:/, (r) => {
      errors.push('Unexpected network request ' + r.request().url())
      return r.abort()
    })
    await tab.goto(pathToFileURL(path.resolve(process.argv[2] || 'Cypher.html')).href)
    const el = (name) => tab.locator('[data-id="' + name + '"]').first()
    const click = (id, i) =>
      tab.click('[data-id="' + id + '"]' + (i === undefined ? '' : '[data-number="' + i + '"]'))
    const key = (k) => tab.keyboard.press(k)
    await tab.waitForSelector('body[data-ready]', { state: 'attached', timeout: 45000 })
    // Test the library through its actual UI and confirm that edits survive reloads.
    const lab = (n, i) => tab.click('[data-lab="' + n + '"]' + (i == null ? '' : '[data-v="' + i + '"]'))
    await click('studio')
    await tab.waitForSelector('#playStep')
    const titles = new Set()
    for (const category of [0, 1, 2, 3, 4, 6, 5]) {
      await lab('tab', category)
      const n = category === 6 ? 36 : category === 5 ? 44 : 20
      for (let j = 0; j < n; j++) {
        if (j && j % 6 === 0) await lab('more')
        if (j % 6 === 0) assert.equal(await tab.locator('.tile').count(), Math.min(6, n - j))
        const id =
          category === 6 ? 144 + j : category === 5 ? (j >= 36 ? 100 + j : j) : 36 + category * 20 + j
        await lab('move', id)
        await tab.waitForSelector('[data-step="' + id + '"].chosen')
        titles.add(await tab.locator('#playStep').textContent())
      }
    }
    assert.equal(titles.size, 180)
    assert.equal(await tab.evaluate(() => player.paused), true)
    await lab('back')
    await lab('back')
    await lab('move', 35)
    await lab('edit')
    await lab('new')
    await lab('add', 30)
    await lab('add', 31)
    await lab('up', 2)
    await tab.selectOption('[data-fx="0"]', '3')
    await tab.selectOption('#lengthBar', '0')
    await lab('shuffle')
    assert.equal(await tab.locator('.editor li').count(), 12)
    await lab('undo')
    await lab('remove', 1)
    await lab('undo')
    await tab.reload()
    await tab.waitForSelector('body[data-ready]', { state: 'attached', timeout: 45000 })
    await key('b')
    await lab('routine')
    assert.deepEqual(await tab.locator('.editor li b').allTextContents(), [
      'Spin out',
      'Jumping jack',
      'Drop freeze',
    ])
    assert.equal(await tab.locator('[data-fx="0"]').inputValue(), '3')
    assert.equal(await tab.locator('#lengthBar').inputValue(), '0')
    for (const id of ['mode', 'rate', 'match', 'formation']) {
      const field = tab.locator('#lab-' + id)
      for (let j = (await field.locator('option').count()) - 1; j >= 0; j--)
        await field.selectOption(String(j))
    }
    await tab.selectOption('#lab-rate', '1')
    await tab.selectOption('#lab-match', '2')
    await lab('start')
    await tab.waitForFunction(() => player.currentTime > 2.95)
    assert.equal(await tab.locator('#playStep').textContent(), 'Jumping jack')
    await lab('play')
    await key(']')
    await key('[')
    await lab('free')
    await click('close')
    await key('k')
    await click('next')
    await click('prev')
    console.log(
      'All 180 moves, rehearsal, routine editing, reload, FX, timing and formation controls passed.',
    )
    await tab.reload()
    await tab.waitForSelector('body[data-ready]', { state: 'attached', timeout: 45000 })
    await click('studio')
    const query = tab.locator('#danceQuery')
    await query.fill('chasse')
    await lab('move', 78)
    await tab.waitForFunction(() => document.getElementById('playStep').textContent === 'Chassé')
    await query.fill('zzzzzz')
    assert.equal(await tab.locator('.tile').count(), 0)
    await query.fill('')
    for (let g = 0; g < 6; g++) {
      await lab('tab', g === 5 ? 6 : g)
      await lab('show')
      const name = ['Block Party', 'Prism', 'After Hours', 'Voltage', 'Floor Wars', 'Pulse Shift'][g]
      await tab.waitForFunction(
        (n) =>
          document.getElementById('track').textContent === n &&
          player.currentTime > 0.15 &&
          !player.paused,
        name,
      )
      const bpm = [96, 120, 128, 136, 108, 116][g]
      assert.ok(
        Math.abs((await tab.evaluate(() => player.duration)) - (g === 5 ? 8640 : 4800) / bpm) < 0.12,
      )
      await tab.evaluate((t) => (player.currentTime = t), ((g === 5 ? 141 : 77) * 60) / bpm)
      const target = [
        'Skate pull',
        'Encore turn',
        'Jazz drag',
        'Final chord',
        'Handstand split',
        'Final salute',
      ][g]
      await tab.waitForFunction((n) => document.getElementById('playStep').textContent === n, target)
    }
    await lab('tab', 0)
    const uri = await tab.evaluate(() => player.currentSrc)
    await lab('here')
    await tab.waitForFunction(() => document.getElementById('playKind').textContent.includes('Hip-hop'))
    assert.equal(await tab.evaluate(() => player.currentSrc), uri)
    await lab('edit')
    await lab('arrange')
    assert.equal(await tab.locator('.editor li').count(), 20)
    await lab('tab', 6)
    await lab('arrange')
    assert.equal(await tab.locator('.editor li').count(), 36)
    for (let j = 0; j < 12; j++) await lab('add', 144)
    assert.equal(await tab.locator('.editor li').count(), 48)
    await lab('add', 145)
    assert.equal(await tab.locator('.editor li').count(), 48)
    await lab('undo')
    assert.equal(await tab.locator('.editor li').count(), 47)
    await click('close')
    await click('songs')
    await click('setTrack', 2)
    await tab.waitForFunction(
      () => document.getElementById('track').textContent === 'After Hours' && !player.paused,
    )
    await click('studio')
    assert.equal(await tab.locator('.categories button.on').innerText(), 'Jazz')
    console.log('Search and six sets passed with original music and retained audio.')
    await tab.reload()
    await tab.waitForSelector('body[data-ready]', { state: 'attached', timeout: 45000 })
    // Host camera controls and persistence, including all manual drag modes.
    await key('g')
    const field = tab.locator('#zoom')
    await field.fill('27')
    await tab.locator('#travel').fill('170')
    await tab.waitForTimeout(330)
    assert.match(await tab.locator('#lensMeter').textContent(), /27°/)
    for (let i = 0; i < 4; i++) {
      await click('mode', i)
      await tab.mouse.move(452, 256)
      await tab.mouse.down()
      await tab.mouse.move(535, 293, { steps: 3 })
      await tab.mouse.up()
      await click('save', i)
    }
    const node = tab.locator('#coords')
    await tab.waitForFunction(() => document.querySelector('#coords')?.textContent.startsWith('X '))
    const before = await node.textContent()
    await tab.keyboard.down('w')
    await tab.waitForTimeout(290)
    await tab.keyboard.up('w')
    assert.notEqual(await node.textContent(), before)
    await key('4')
    await tab.waitForTimeout(200)
    assert.equal(await node.textContent(), before)
    await tab.locator('#views').selectOption('6')
    await tab.waitForTimeout(500)
    await tab.locator('#views').selectOption('7')
    await tab.waitForTimeout(260)
    await tab.locator('#views').selectOption('0')
    await click('close')
    console.log('Host controls, speed, field of view, shots and camera presets passed.')
    await click('play')
    await tab.waitForFunction(() => document.getElementById('player').currentTime > 0.25)
    await click('play')
    for (const song of ['Glass Ceiling', 'Block Heat', 'Night Drive', 'Aftershock']) {
      await click('next')
      await tab.waitForFunction(() => document.getElementById('player').readyState > 1)
      assert.equal(await tab.locator('#track').textContent(), song)
    }
    await click('custom')
    for (let i = 0; i <= 6; i++) {
      await tab.selectOption('#dance', String(i))
      await tab.selectOption('#formation', String(i % 8))
      await click('look', i % 5)
      await click('artist', i % 4)
      await tab.selectOption('#screen', String(i % 4))
    }
    await tab.locator('#lasers').fill('80')
    assert.equal(await tab.locator('#lasersVal').textContent(), '80%')
    await click('defaults')
    await click('close')
    for (let i = 0; i < 11; i++) {
      await key('c')
      await tab.waitForTimeout(190)
    }
    await key('j')
    await key('r')
    await tab.waitForFunction(() => document.getElementById('player').currentTime > 1.52)
    const result = tab.waitForEvent('download')
    await click('stop')
    const file = await result
    assert.equal(await file.failure(), null)
    assert.ok(file.suggestedFilename().startsWith('Cypher'))
    await tab.setInputFiles('#file', 'assets/song3.mp3')
    await tab.waitForFunction(
      () =>
        document.getElementById('track').textContent === 'song3' &&
        document.getElementById('player').currentTime > 0.16,
    )
    await click('custom')
    await tab.locator('#tempo').fill('108')
    assert.ok((await tab.locator('#by').textContent()).includes('108 BPM'))
    await click('close')
    await key('b')
    await lab('tap')
    await tab.waitForTimeout(480)
    await lab('tap')
    assert.match(await tab.locator('#tempoText').innerText(), /2 taps/)
    await lab('mark')
    await lab('clear')
    await click('close')
    await click('songs')
    await click('song', 0)
    console.log('Media, cameras, choreography, controls and recording passed.')
    await click('versus')
    await key('g')
    await tab.locator('#zoom').fill('39')
    await click('close')
    await key('Home')
    await tab.click('#openDesk')
    await tab.uncheck('#voiceCheck')
    await tab.click('#dismissDesk')
    await click('fight')
    await tab.waitForSelector('#hit')
    // Drive the same keydown event as a player when each playable dot reaches the ring.
    await tab.evaluate(() => {
      const id = setInterval(() => {
        if (document.querySelector('.scorecard')) return clearInterval(id)
        if (!document.getElementById('hit')) return
        for (const dot of document.querySelectorAll('#beats .mine:not([hidden])')) {
          const offset = Math.abs(parseFloat(dot.style.left) - 50)
          if (offset < 1.12 && dot.style.opacity !== '0.2') {
            document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: ' ' }))
          }
        }
      }, 12)
    })
    await tab.waitForSelector('[data-id=change]', { timeout: 41000 })
    const text = await tab.locator('#arena').innerText()
    console.log(text)
    assert.match(text, /Kairo wins/)
    await click('fight')
    await tab.waitForSelector('#hit')
    await key('Escape')
    assert.equal(await el('show').getAttribute('aria-pressed'), 'true')
    assert.deepEqual(errors, [])
    console.log('Passed. No script errors or external network requests.')
  } finally {
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

