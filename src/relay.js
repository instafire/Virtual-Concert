import { traits } from './director.js'
import { artists } from './artists.js'
import { beats, relayAudio } from './relay-audio.js'
import { validLineup, shuffle } from './relay-score.js'

const name = (i) => artists[i].name
const storage = 'cypher.mic-relay.v1'
const first = [0, 12, 1, 13, 3, 8, 14, 9, 10, 4, 15, 11, 2, 6, 5, 7]
const num = (i) => String(i).padStart(2, '0')
export function micRelay({ record, volume, notify, fx, icon, closePanel }) {
  const root = document.getElementById('relayStage')
  const $ = (id) => document.getElementById(id)
  const audio = relayAudio()
  let config = { order: first.slice(0, 8), beat: 0, loop: false, breaks: false },
    capture = false
  let status = 'off',
    stamp = 0,
    last = '',
    data = null,
    session = 0,
    recording = false
  try {
    const existing = JSON.parse(localStorage.getItem(storage))
    if (
      existing &&
      validLineup(existing.order) &&
      Number.isInteger(existing.beat) &&
      beats[existing.beat]
    ) {
      config = {
        order: existing.order,
        beat: existing.beat,
        loop: !!existing.loop,
        breaks: !!existing.breaks,
      }
    }
  } catch {}
  function save() {
    if (validLineup(config.order))
      try {
        localStorage.setItem(storage, JSON.stringify(config))
      } catch {}
  }
  function portrait(i) {
    return '<img alt="" draggable="false" src="' + MEDIA.portraits[i] + '">'
  }
  function setup() {
    const scroll = root.querySelector('.relayCard')?.scrollTop || 0
    status = 'setup'
    root.hidden = false
    root.className = 'relaySetup'
    const n = config.order.length
    const seconds = 7.5 + n * (config.breaks ? 20 : 10)
    root.innerHTML = `<div class="relayCard"><div class="relayTitle"><div><small>96 BPM   /   ${config.breaks ? '32' : '16'} BEATS EACH</small><h2>Mic Relay</h2></div><span id="crewSize">${n} artists · ${config.loop ? 'Repeat' : Math.floor(seconds / 60) + ':' + num(Math.ceil(seconds % 60))}</span></div>
     <p>Pick artists in performance order. During the show, you or the chat can choose who gets the next verse.</p>
     <div class="relayPresets"><button data-relay="all">All 16</button><button data-relay="mix">${icon('Shuffle')} Shuffle</button><button data-relay="clear">Clear</button></div>
     <div class="relayRoster">${artists
       .map((a, i) => {
         const index = config.order.indexOf(i)
         return `<button data-pick="${i}" aria-pressed="${index >= 0}" aria-label="${a.name}${index >= 0 ? ' position ' + (index + 1) : ''}">${portrait(i)}<span>${a.name}</span><b>${index < 0 ? '+' : num(index + 1)}</b></button>`
       })
       .join('')}</div>
     <div class="relayOrder"><b>Order</b> ${config.order.map((i) => name(i)).join('  ›  ') || 'Pick at least two artists'}</div>
     <div class="relayOpts relayBreaks"><label><input id="relayBreaks" type="checkbox"${config.breaks ? ' checked' : ''}>Dance breaks</label><span>Two dancer solos · 10s more to vote</span></div>
     <div class="relayOpts">
       <label>Beat<select id="relayBeat">${beats.map((n, i) => `<option value="${i}"${i === config.beat ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
       <label><input id="relayLoop" type="checkbox"${config.loop ? ' checked' : ''}>Repeat set</label>
       <label><input id="relayRecord" type="checkbox"${capture ? ' checked' : ''}>Record</label>
     </div>
     <button data-relay="start" class="primary" ${n < 2 ? 'disabled' : ''}>${icon('Play')} ${n < 2 ? 'Select at least two artists' : 'Start relay'}</button>
     </div>`
    if (scroll) root.querySelector('.relayCard').scrollTop = scroll
    $('relayBeat').onchange = (e) => {
      config.beat = +e.target.value
      save()
    }
    $('relayBreaks').onchange = (e) => {
      config.breaks = e.target.checked
      save()
      setup()
    }
    $('relayRecord').onchange = (e) => {
      capture = e.target.checked
    }
    $('relayLoop').onchange = (e) => {
      config.loop = e.target.checked
      save()
      setup()
    }
  }
  function paint(d) {
    const mark = [
      d.id,
      d.part,
      d.spot,
      d.paused,
      d.locked,
      d.override,
      ...d.votes,
      d.connected,
      d.next,
    ].join('/')
    if (mark !== last) {
      last = mark
      const ended = d.part === 'done',
        intro = d.part === 'intro',
        final = d.part === 'outro' || ended
      const option = d.options.length === 2 && !d.locked && !intro && !final
      const title = intro ? 'MC Knox' : d.dancer || name(d.current)
      const label = intro
        ? 'Opening'
        : final
          ? 'Finale'
          : d.dancer
            ? 'Dance break'
            : 'Verse ' + num(d.index + 1) + ' / ' + num(d.total)
      root.innerHTML = `<div class="relayBar">
         <div class="relayNow">${intro || d.dancer ? '<i>' + icon('Radio') + '</i>' : portrait(d.current)}<div><small>${config.loop ? 'SET ' + num(d.lap) + ' · ' : ''}${label}</small><strong>${title}</strong></div></div>
         <div class="relayCount"><div class="relayLine"><b>${ended ? 'Set complete' : d.paused ? 'Paused' : beats[config.beat]}</b><span id="relayLeft"></span></div><div id="relaySteps"></div></div>
         <div class="relayNext">${
           option
             ? `
          <small>${d.override !== null ? 'Host pick · tap again to undo' : d.connected ? 'Chat voting · tap to override' : 'Choose next · A plays by default'}</small>
          <div>${d.options.map((k, i) => `<button data-side="${i}" aria-pressed="${d.override === i}">${i ? 'B' : 'A'} · ${name(k)}${d.connected ? '  ' + d.votes[i] : ''}</button>`).join('')}</div>`
             : `<small>${final ? 'Mic relay' : intro ? 'Opening artist' : d.decision === 'fans' ? 'Chat pick' : d.decision === 'host' ? 'Host pick' : 'Up next'}</small><strong>${final ? d.total + ' artists' : intro ? name(d.current) : d.next === null ? 'Finale' : name(d.next)}</strong>`
         }</div>
         <div class="relayControl">${ended ? '<button data-relay="start" class="primary">Replay</button>' : '<button class="relayPause" data-relay="pause" aria-label="' + (d.paused ? 'Resume relay' : 'Pause relay') + '">' + icon(d.paused ? 'Play' : 'Pause') + '</button>'}
          <button data-relay="edit">${ended ? 'Lineup' : 'End set'}</button>
          <button data-id="host" aria-label="Host camera" title="Host camera (G)">${icon('Move3d')}</button>
          </div>
       </div>`
    }
    const count = d.part === 'intro' ? 8 : d.part === 'verse' ? 16 : 4
    const k = Math.min(count, Math.floor(d.phase) + 1)
    if ($('relaySteps').dataset.beat !== String(k)) {
      $('relaySteps').dataset.beat = k
      $('relaySteps').innerHTML = Array.from(
        { length: count },
        (_, j) => '<i class="' + (j < k ? 'lit' : '') + '"></i>',
      ).join('')
      $('relayLeft').textContent = d.part === 'done' ? '' : num(k) + ' / ' + num(count)
    }
  }
  function end() {
    ++stamp
    audio.stop()
    if (recording) record.stop()
    recording = false
    data = null
    last = ''
  }
  function quit() {
    if (status === 'off') return
    end()
    root.hidden = true
    root.innerHTML = ''
    status = 'off'
  }
  async function start() {
    if (!['setup', 'done'].includes(status) || !validLineup(config.order)) return
    closePanel()
    end()
    const id = stamp
    status = 'loading'
    root.className = 'relayPlaying'
    root.innerHTML = '<div class="relayBar">Checking the mics…</div>'
    try {
      const bus = await audio.start(config, volume, capture)
      if (id !== stamp || !bus) return
      recording = capture && record.start('Mic Relay', bus)
      ++session
      status = 'running'
    } catch (e) {
      if (stamp !== id) return
      console.error(e)
      end()
      setup()
      notify('Relay could not start. Check your browser audio settings.')
    }
  }
  function pause() {
    if (status !== 'running') return
    audio.pause()
    if (recording) record.pause(audio.paused)
  }
  function frame(connected) {
    if (status === 'off') return null
    if (status === 'done') return data
    if (status !== 'running')
      return {
        current: config.order[0] ?? 0,
        part: 'setup',
        phase: 0,
        beat: 0,
        total: config.order.length,
        index: 0,
        id: 'setup',
        options: [],
        votes: [0, 0],
        paused: false,
      }
    const d = audio.frame()
    if (d.spot != null) d.dancer = traits[d.spot].name
    d.connected = connected
    d.session = session
    if (d.dancer && !data?.dancer) fx(false)
    if (d.part === 'verse' && data?.id !== d.id) fx(d.index % 3 === 2)
    if (d.part === 'outro' && data?.part !== 'outro') fx(true)
    data = d
    if (d.part === 'done') {
      status = 'done'
      audio.stop()
      if (recording) record.stop()
      recording = false
    }
    paint(d)
    return d
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b || b.disabled || b.dataset.id) return
    b.blur()
    const { side, relay: action, pick } = b.dataset
    if (action === 'start') return start()
    if (action === 'pause') return pause()
    if (action === 'edit') {
      end()
      setup()
      return
    }
    if (side !== undefined && data) return audio.pin(data.id, data.override === +side ? null : +side)
    if (status !== 'setup') return
    if (action === 'all') config.order = first.slice()
    if (action === 'mix') config.order = shuffle(config.order.length ? config.order : first)
    if (action === 'clear') config.order = []
    if (pick !== undefined) {
      const i = +pick
      if (config.order.includes(i)) config.order = config.order.filter((j) => i !== j)
      else config.order.push(i)
    }
    save()
    setup()
  })
  return {
    setup,
    quit,
    pause,
    frame,
    receive: audio.receive,
    mute: audio.mute,
    cheer: audio.cheer,
    get active() {
      return status !== 'off'
    },
    get running() {
      return status === 'running'
    },
    get meter() {
      return audio.meter
    },
  }
}
