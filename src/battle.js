import { roster } from './cast.js'
import { booth } from './booth.js'
import { beat, corner, controllers, judge, draw, pairFor, linesFor } from './referee.js'

const $ = (id) => document.getElementById(id)
const name = (i) => roster[i].name
const beds = ['Aftershock', 'Low end', 'Skyline']
const options = (labels, index) =>
  labels
    .map((text, i) => `<option value="${i}" ${index === i ? 'selected' : ''}>${text}</option>`)
    .join('')
const corners = ['Amber', 'Violet']
const rounds = ['Semifinal 1', 'Semifinal 2', 'Final']
const check = (b) => (b ? ' checked' : '')
const talking = (s) => ['intro', 'break', 'decision'].includes(s)
// Store scorecards only, without any audio or identifiers outside the game.
const archiveKey = 'cypher.v7.results'
const readResults = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(archiveKey))
    return Array.isArray(saved)
      ? saved
          .filter(
            (r) =>
              Array.isArray(r?.sides) &&
              r.sides.length === 2 &&
              r.sides.every((n) => Number.isInteger(n) && roster[n]) &&
              Array.isArray(r.points) &&
              r.points.length === 2 &&
              r.points.every((p) => Number.isFinite(p) && p >= 0 && p <= 1600) &&
              Number.isInteger(r.match) &&
              r.match >= 0 &&
              r.match <= 3,
          )
          .slice(0, 12)
      : []
  } catch {
    return []
  }
}
function logView(log) {
  if (!log.length) return ''
  return `<details class="matchLog"><summary>Recent results · ${log.length}</summary>
    ${log
      .map(
        (r) => `<div><small>${['Duel', 'Semifinal 1', 'Semifinal 2', 'Final'][r.match]}</small>
      <span>${name(r.sides[0])} <b>${r.points[0]} – ${r.points[1]}</b> ${name(r.sides[1])}</span></div>`,
      )
      .join('')}
    <button id="clearLog">Clear results</button>
  </details>`
}
export function battle({ record, notify, restore, stop, fx, icon, volume }) {
  const arena = $('arena'),
    sound = booth(MEDIA)
  let status = 'off',
    deck = [],
    history = [],
    pair = [],
    card = judge(),
    half = 0,
    attempt = 0,
    stamp = 0
  let roles = [0, 2],
    bed = 0,
    auto = false,
    capture = false,
    paused = false,
    tail,
    autoTimer,
    judgeTimer,
    startClock = 0
  let spoken = true,
    mode = 0,
    log = readResults()
  const cup = () => deck.length === 4
  const stage = () => (cup() ? rounds[history.length] : 'Head to head')
  const playing = () => talking(status) || status === 'running'
  const watch = () => roles.every(Boolean)
  const names = () => pair.map(name)
  const title = () => (card.winner() < 0 ? 'Draw' : name(pair[card.winner()]) + ' wins')
  function shell() {
    arena.hidden = false
    arena.innerHTML = `<div id="floorUI"></div>
   <div id="onAir"><button id="openDesk" aria-expanded="false" title="Control both corners and the sound mix">${icon('SlidersHorizontal')}Host desk</button>
   <button id="hold" aria-label="Pause battle" title="Pause battle (P)" hidden>${icon('Pause')}</button></div>
   <div id="desk" hidden></div>`
    $('openDesk').onclick = () => toggleDesk()
    $('hold').onclick = () => pause()
  }
  function schedule() {
    clearTimeout(autoTimer)
    if (
      !cup() ||
      status !== 'done' ||
      (history.length === 2 && card.winner() !== -1) ||
      !auto ||
      !watch()
    )
      return
    autoTimer = setTimeout(() => {
      if (status !== 'done') return
      if (card.winner() >= 0) advance()
      fight(volume())
    }, 4900)
  }
  function toggleDesk(open = $('desk').hidden) {
    $('desk').hidden = !open
    $('openDesk').setAttribute('aria-expanded', String(open))
    if (open) desk()
  }
  function desk() {
    const node = $('desk')
    if (!node || node.hidden) return
    const fader = (i, text) =>
      `<label class="mixRow">${text}<input aria-label="${text} level" data-gain="${i}" type="range" min="0" max="110" value="${Math.round(sound.gains[i] * 100)}"><output>${Math.round(sound.gains[i] * 100)}%</output></label>`
    node.innerHTML = `<div class="row between"><strong>Host desk</strong><button id="dismissDesk" aria-label="Close host desk">${icon('X')}</button></div>
   <p>Choose who plays each side. You can take over during a verse.</p>
   ${pair.map((id, i) => `<div class="bus"><div class="row between"><strong class="${i ? 'theirs' : 'mine'}">${name(id)}</strong><select id="role${i}" aria-label="${corners[i]} control">${options(['Key ' + (i ? 'J' : 'F'), 'CPU · Rookie', 'CPU · Pro', 'CPU · Ace'], roles[i])}</select></div>${fader(i, corners[i] + ' mic')}</div>`).join('')}
   ${fader(2, 'MC Knox')}${fader(3, 'Music & crowd')}
   <label class="checkRow"><input type="checkbox" id="voiceCheck"${check(spoken)}>Spoken introductions and judging</label>
   <p>Turning speech off skips upcoming host segments. Each music cue still has a four-beat count-in.</p>
   <button class="secondary" id="deskFx">${icon('Sparkles')}Fire sparks</button>
   <button class="secondary" id="deskReset">Reset mix</button>${logView(log)}`
    if ($('clearLog'))
      $('clearLog').onclick = () => {
        log = []
        try {
          localStorage.removeItem(archiveKey)
        } catch {}
        desk()
      }
    $('dismissDesk').onclick = () => toggleDesk(false)
    node.querySelectorAll('[data-gain]').forEach(
      (el) =>
        (el.oninput = () => {
          sound.fader(+el.dataset.gain, +el.value / 100)
          el.nextElementSibling.textContent = el.value + '%'
        }),
    )
    pair.forEach(
      (_, i) =>
        ($('role' + i).onchange = (e) => {
          roles[i] = Number(e.target.value)
          mode = watch() ? 2 : roles.every((v) => !v) ? 1 : 0
          if (!watch()) auto = false
          if (status === 'setup') form()
          else if (status === 'done') result()
          else if (status === 'running') pads()
        }),
    )
    $('voiceCheck').onchange = (e) => (spoken = e.target.checked)
    $('deskFx').onclick = () => fx()
    $('deskReset').onclick = () => {
      ;[1, 1, 1, 0.88].forEach((v, i) => sound.fader(i, v))
      desk()
    }
  }
  function setup(player) {
    quit(false)
    stop()
    deck = [player, (player + 1) % roster.length]
    roles = [0, 2]
    mode = 0
    auto = false
    history = []
    attempt = 0
    card = judge()
    status = 'setup'
    paused = false
    shell()
    form()
  }
  function form() {
    pair = pairFor(deck, history)
    const locked = history.length > 0
    const choose = (n, i) => `<label class="cornerPick ${i % 2 ? 'violet' : 'amber'}">
    <img alt="" src="${MEDIA.portraits[n]}">
    <span><small>${cup() ? 'S' + (1 + Math.floor(i / 2)) + ' · ' : ''}${corners[i % 2]} / ${roles[i % 2] ? 'CPU ' + controllers[roles[i % 2]] : 'Key ' + (i % 2 ? 'J' : 'F')}</small>
    <select aria-label="Artist ${i + 1}" id="${['who', 'rival', 'third', 'fourth'][i]}" data-pick="${i}" ${locked ? 'disabled' : ''}>${options(
      roster.map((r) => r.name),
      n,
    )}</select></span></label>`
    $('floorUI').innerHTML = `<div class="battlecard book">
     <div class="bookTop">
      <div class="row format">
       <button data-format="2" aria-pressed="${!cup()}" ${locked ? 'disabled' : ''}>Duel</button>
       <button data-format="4" aria-pressed="${cup()}" ${locked ? 'disabled' : ''}>Cypher Cup</button>
      </div>
      <select id="playMode" aria-label="Battle mode">${options(['Solo', '2 players', 'Watch CPU'], mode)}</select>
      <button id="draw" title="MC Knox draws a fresh lineup" ${locked ? 'hidden' : ''}>${icon('Dices')}Draw</button>
      ${locked ? `<b>${stage()}</b>` : ''}
     </div>
     <div id="corners">${(locked ? pair : deck).map(choose).join('')}</div>
     <div class="bookFoot">
     <select id="bed" aria-label="Beat">${options(beds, bed)}</select>
     <label class="checkRow"><input type="checkbox" id="saveDuel"${check(capture)}>Record</label>
     ${cup() && watch() ? `<label class="checkRow"><input type="checkbox" id="marathon"${check(auto)}>Auto advance</label>` : ''}
     <button data-id="fight" class="primary">${icon('Play')}${cup() ? stage() : 'Start battle'}</button>
     </div>
     <div class="instructions">${hint()}</div>
   </div>`
    $('floorUI')
      .querySelectorAll('[data-format]')
      .forEach(
        (el) =>
          (el.onclick = () => {
            const size = +el.dataset.format
            deck = deck.slice(0, size)
            if (deck.length < size)
              deck.push(
                ...draw(roster.length, roster.length)
                  .filter((i) => !deck.includes(i))
                  .slice(0, 2),
              )
            form()
          }),
      )
    $('playMode').onchange = (e) => {
      mode = +e.target.value
      roles = [
        [0, 2],
        [0, 0],
        [2, 2],
      ][mode]
      auto = watch()
      form()
    }
    $('draw').onclick = () => {
      deck = draw(deck.length, roster.length)
      form()
    }
    $('floorUI')
      .querySelectorAll('[data-pick]')
      .forEach(
        (el) =>
          (el.onchange = () => {
            const i = +el.dataset.pick,
              n = +el.value,
              j = deck.indexOf(n)
            if (j >= 0) deck[j] = deck[i]
            deck[i] = n
            form()
          }),
      )
    $('bed').onchange = (e) => (bed = +e.target.value)
    $('saveDuel').onchange = (e) => (capture = e.target.checked)
    if ($('marathon')) $('marathon').onchange = (e) => (auto = e.target.checked)
    desk()
  }
  function hint() {
    if (watch()) return 'MC Knox runs both corners. Open Host desk to take over.'
    if (roles.every((v) => !v))
      return 'Amber plays F. Violet plays J. Tap when your dots reach the ring.'
    return (
      'Press Space on ' +
      (roles[0] ? 'violet' : 'amber') +
      ' beats. Listen on ' +
      (roles[0] ? 'amber' : 'violet') +
      '.'
    )
  }
  async function fight(level) {
    if (!['setup', 'done'].includes(status)) return
    clearTimeout(tail)
    clearTimeout(autoTimer)
    const id = ++stamp
    sound.stop()
    const pending = record.stop()
    status = 'loading'
    toggleDesk(false)
    $('floorUI').innerHTML = '<div class="battlecard connected">Checking microphones…</div>'
    try {
      const master = await sound.prepare(level, pair, bed)
      await pending
      if (id !== stamp) return
      if (capture) record.start((cup() ? stage() + ' - ' : '') + names().join(' vs '), master)
      card = judge()
      attempt++
      half = 0
      paused = false
      startClock = sound.now()
      $('hold').hidden = false
      phase('intro')
    } catch (err) {
      if (id !== stamp) return
      console.error(err)
      record.stop()
      status = 'setup'
      form()
      notify('The audio could not start. Check browser sound permissions and try again.')
    }
  }
  function phase(next) {
    if (!spoken && talking(next)) {
      afterTalk(next)
      return
    }
    status = next
    const screen = $('floorUI')
    if (talking(status)) {
      const lines = linesFor(status, card, pair, history.length, deck, attempt)
      sound.talk(lines, bed)
      screen.innerHTML = `<div class="battlecard speech">
       <div><small><i></i>MC KNOX &nbsp; / &nbsp; ${status === 'intro' ? stage() : status === 'break' ? 'Halftime' : 'Decision'}</small>
       <strong id="caption" aria-live="polite"></strong></div>
       <button id="skipCall">Skip ${icon('SkipForward')}</button>
     </div>`
      $('skipCall').onclick = () => {
        if (!paused) afterTalk(status)
      }
    } else {
      sound.sing(pair, half, bed)
      screen.innerHTML = `<div id="verdict"></div><div class="battleline">
       <div class="row score"><span class="mine">${names()[0]} <strong id="playerScore">${card.stats[0].total}</strong></span>
       <span id="round">Get ready</span><span class="theirs">${names()[1]} <strong id="cpuScore">${card.stats[1].total}</strong></span></div>
       <div id="beats"><b></b>${Array.from({ length: 16 }, (_, i) => `<div class="${corner(i) ? 'theirs' : 'mine'}" hidden></div>`).join('')}</div>
       <div id="pads"></div></div>`
      pads()
    }
  }
  function afterTalk(which) {
    if (which === 'decision') {
      finish()
      return
    }
    half = which === 'break' ? 1 : 0
    phase('running')
  }
  function pads() {
    $('pads').innerHTML = pair
      .map(
        (id, i) =>
          `<button class="pad" data-corner="${i}" id="${i ? 'reply' : 'hit'}" ${roles[i] ? 'disabled' : ''}>${name(id)}<span>${roles[i] ? controllers[roles[i]] + ' CPU' : (i ? 'J' : 'F') + (roles[1 - i] ? ' / Space' : '')}</span></button>`,
      )
      .join('')
    $('pads')
      .querySelectorAll('button')
      .forEach((el) => {
        el.onpointerdown = (e) => {
          e.preventDefault()
          hit(+el.dataset.corner)
        }
        el.onclick = (e) => {
          if (e.detail === 0) hit(+el.dataset.corner)
        }
      })
  }
  function feedback(e) {
    if (!e) return
    const { points, streak, side, error } = e
    $(side ? 'cpuScore' : 'playerScore').textContent = card.stats[side].total
    const v = $('verdict')
    v.textContent =
      points === 100
        ? 'PERFECT +100'
        : points === 72
          ? 'GOOD +72'
          : points
            ? 'OK +42'
            : !Number.isFinite(error)
              ? 'MISS'
              : error < 0
                ? 'EARLY'
                : 'LATE'
    v.style.color = side ? '#d6adff' : '#ffc05b'
    clearTimeout(judgeTimer)
    judgeTimer = setTimeout(() => (v.textContent = ''), 355)
    if (streak && streak % 4 === 0) {
      fx()
      sound.cheer(0.145, 0.83)
    }
  }
  const beatTime = () => sound.elapsed() / beat - 4
  function hit(side) {
    if (status !== 'running' || paused || sound.elapsed() >= sound.end()) return
    if (side == null) {
      if ((roles[0] === 0) === (roles[1] === 0)) return
      side = roles[0] ? 1 : 0
    }
    const t = beatTime(),
      i = Math.round(t)
    if (i < 0 || i >= 16) return
    feedback(card.tap(side, 16 * half + t, roles))
  }

  function advance() {
    clearTimeout(autoTimer)
    if (status !== 'done' || card.winner() < 0 || history.length >= 2) return
    history.push({ pair: [...pair], winner: card.winner(), scores: card.stats.map((s) => s.total) })
    pair = pairFor(deck, history)
    card = judge()
    status = 'setup'
    form()
  }
  function finish() {
    sound.stop()
    status = 'done'
    log = [
      {
        sides: [...pair],
        points: card.stats.map((s) => s.total),
        match: cup() ? history.length + 1 : 0,
      },
      ...log,
    ].slice(0, 12)
    try {
      localStorage.setItem(archiveKey, JSON.stringify(log))
    } catch {}
    desk()
    $('hold').hidden = true
    if (card.winner() >= 0) fx(true)
    sound.cheer(0.39, 1.89)
    if (record.active) tail = setTimeout(() => record.stop(), 1900)
    result()
  }
  function result() {
    const won = card.winner(),
      final = cup() && history.length === 2,
      proceed = cup() && !final && won >= 0
    const next = proceed ? pairFor(deck, [...history, { pair, winner: won }]) : []
    const upcoming = proceed ? next.map(name).join(' vs ') : ''
    const showAuto = cup() && watch() && (proceed || won < 0) && auto
    $('floorUI').innerHTML = `<div class="battlecard scorecard">
     <div class="scoreTitle"><div><small>${final && won >= 0 ? 'Cypher Cup champion' : stage() + ' / MC Knox'}</small>
     <h2>${title()}</h2></div>
     ${history.length ? `<div class="bracket">${history.map(({ pair, winner, scores }, i) => `<div>S${i + 1} · ${name(pair[winner])} &nbsp; ${scores[winner]} – ${scores[1 - winner]}</div>`).join('')}</div>` : ''}</div>
     <table><thead><tr><th>Artist</th><th>R1</th><th>R2</th><th>R3</th><th>R4</th><th>Perfect</th><th>Streak</th><th>Score</th></tr></thead>
     <tbody>${card.stats.map((s, i) => `<tr class="${i ? 'theirs' : 'mine'}"><td>${names()[i]}</td>${[...s.rounds, s.perfect, s.best, s.total].map((n) => `<td>${n}</td>`).join('')}</tr>`).join('')}</tbody></table>
     <div class="instructions">${proceed ? 'Up next · ' + upcoming : won < 0 && cup() ? 'Tie · Replay to advance' : coach()}</div>
     <div class="row"><button data-id="change" class="secondary">New lineup</button>
      ${showAuto ? '<button id="cancelNext">Stop auto</button>' : ''}
      ${proceed ? `<button class="primary" id="nextMatch">${showAuto ? 'Next in 5s' : 'Next battle'} ${icon('SkipForward')}</button>` : `<button class="primary" data-id="fight">${showAuto ? 'Replay in 5s' : final && won >= 0 ? 'Replay final' : 'Rematch'}</button>`}</div>
     </div>`
    if (proceed)
      $('nextMatch').onclick = () => {
        advance()
        fight(volume())
      }
    if (showAuto)
      $('cancelNext').onclick = () => {
        auto = false
        result()
      }
    schedule()
  }
  function coach() {
    const sides = card.stats
      .map((s, i) => {
        if (!s.human) return null
        const ms = Math.round((s.offset * 1000) / s.human)
        return (
          names()[i] +
          ' · ' +
          (Math.abs(ms) < 10
            ? 'On time'
            : Math.abs(ms) + ' ms ' + (ms < 0 ? 'early' : 'late') + ' on average')
        )
      })
      .filter(Boolean)
    return sides.join('   /   ') || 'Each corner had 16 beats worth up to 100 points each.'
  }
  function renderNotes(t) {
    const dots = $('beats').children
    for (let j = 0; j < 16; j++) {
      const node = dots[j + 1]
      node.hidden = Math.abs(j - t) > 4
      if (!node.hidden) {
        node.style.left = 50 + (j - t) * 16 + '%'
        node.style.opacity = card.marks[16 * half + j] === null ? '1' : '.2'
      }
    }
    const n = Math.max(0, Math.min(15, Math.floor(t + 0.44)))
    const msg =
      t < -0.43
        ? 'Ready · ' + Math.min(4, Math.ceil(-t))
        : 'Round ' + (half * 2 + 1 + Math.floor(n / 8)) + ' / 4'
    if ($('round').textContent !== msg) $('round').textContent = msg
    for (let i = 0; i < 2; i++)
      $(i ? 'reply' : 'hit').classList.toggle('lit', corner(n) === i && t >= -0.43)
  }
  function frame() {
    let t = 0,
      preview = true,
      call = {},
      point = 0
    const clock = playing() ? Math.max(0, sound.now() - startClock) : performance.now() / 1000
    if (!paused && playing() && sound.elapsed() >= sound.end()) {
      if (status === 'running') {
        card.advance(half * 16 + 15.98, roles).forEach(feedback)
        phase(half ? 'decision' : 'break')
      } else afterTalk(status)
    }
    if (talking(status)) {
      call = sound.mc(sound.elapsed())
      if (call.caption && $('caption').textContent !== call.caption)
        $('caption').textContent = call.caption
      if (call.line) {
        if (/^a\d/.test(call.line)) point = -1
        if (/^b\d/.test(call.line)) point = 1
        if (/^(win|lead)\d/.test(call.line)) point = card.winner() === 0 ? -1 : 1
      }
    }
    if (status === 'running') {
      const time = beatTime()
      preview = time < 0
      t = 16 * half + Math.max(0, Math.min(15.999, time))
      if (!paused && time >= 0) card.advance(t, roles).forEach(feedback)
      renderNotes(time)
      point = corner(t) ? 1 : -1
    }
    const onFloor = status !== 'running'
    const selected = status === 'done' || status === 'decision' ? Math.max(0, card.winner()) : corner(t)
    const artist = pair[selected]
    const scores = card.stats.map((s) => s.total)
    return {
      players: pair,
      match: attempt,
      scores,
      artist,
      t,
      preview,
      status,
      point,
      onFloor,
      clock,
      paused,
      stage: stage(),
      ...call,
      energy: preview ? 0.34 : Math.min(1, 0.46 + card.stats[selected].streak * 0.067),
    }
  }
  function pause() {
    if (!playing()) return
    paused = !paused
    sound.pause(paused)
    if (record.active) record.pause(paused)
    $('hold').innerHTML = icon(paused ? 'Play' : 'Pause')
    $('hold').setAttribute('aria-label', paused ? 'Resume battle' : 'Pause battle')
    $('hold').title = paused ? 'Resume battle (P)' : 'Pause battle (P)'
    if (paused) {
      const el = document.createElement('button')
      el.id = 'resumeDuel'
      el.textContent = 'Paused · Resume'
      el.onclick = pause
      arena.appendChild(el)
    } else $('resumeDuel')?.remove()
  }
  function quit(back = true) {
    stamp++
    clearTimeout(tail)
    clearTimeout(judgeTimer)
    clearTimeout(autoTimer)
    if (status !== 'off') record.stop()
    sound.stop()
    if (paused) sound.pause(false)
    paused = false
    arena.innerHTML = ''
    arena.hidden = true
    status = 'off'
    if (back) restore()
  }
  return {
    setup,
    quit,
    fight,
    mute: sound.mute,
    get meter() {
      return sound.meter
    },
    frame,
    hit,
    pause,
    dismiss() {
      if ($('desk') && !$('desk').hidden) {
        toggleDesk(false)
        return true
      }
      return false
    },
    get active() {
      return status !== 'off'
    },
    get running() {
      return playing()
    },
  }
}
