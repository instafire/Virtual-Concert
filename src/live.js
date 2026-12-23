import { bridge, fanDesk } from './audience.js'
import { compositor } from './program.js'
const $ = (id) => document.getElementById(id)
const button = () => document.querySelector('[data-id="live"]')
const name = 'Cypher LIVE Output'
export function liveDesk({
  drawer,
  heading,
  getMeter,
  relayVotes,
  volume,
  sparks,
  confetti,
  stopCapture,
  isYouTube,
}) {
  let output = null,
    screen = null,
    monitor = null,
    last = 0,
    frames = 0,
    rate = 0,
    time = 0
  let layout = 'solo',
    graphics = true,
    hold = false,
    enabled = true,
    status = '',
    lastUpdate = 0
  let demo = false,
    demoCount = 0,
    events = 0
  const wave = new Float32Array(512)
  function meter() {
    const node = getMeter()
    let peak = 0
    if (node && !hold && !isYouTube() && node.context.state === 'running') {
      node.getFloatTimeDomainData(wave)
      for (const v of wave) peak = Math.max(peak, Math.abs(v))
    }
    const db = Math.round(20 * Math.log10(Math.max(peak, 0.0001)))
    $('meterText').textContent = isYouTube()
      ? 'External'
      : hold
        ? 'Muted'
        : db <= -60
          ? 'Silent'
          : db + ' dBFS'
    $('meterLine').style.clipPath = 'inset(0 ' + Math.min(100, Math.max(0, (-db / 60) * 100)) + '% 0 0)'
  }
  const feed = compositor()
  const fans = fanDesk({ enabled: () => enabled, sparks, confetti })
  const link = bridge(
    (msg, now) => {
      if (msg) {
        events++
        fans.receive(msg, now)
      }
    },
    () => {
      if (!link.ready) {
        events = 0
        fans.clear()
      }
      update()
    },
  )
  const mounted = () => !drawer.hidden && drawer.classList.contains('liveDesk')
  function update() {
    const active = !!output
    button().classList.toggle('sending', active)
    button().classList.toggle('intermission', hold)
    if (!mounted()) return
    const put = (id, str) => {
      if ($(id) && $(id).textContent !== str) $(id).textContent = str
    }
    put('openFeed', active ? 'Focus output' : 'Open output')
    put('outputState', !active ? 'Closed' : hold ? 'Intermission' : rate ? rate + ' fps' : 'Starting')
    put('holdFeed', hold ? 'Resume show' : 'Intermission')
    put('connectFeed', link.enabled ? 'Disconnect' : 'Connect')
    put('linkState', link.state)
    put(
      'liveWarning',
      status ||
        (isYouTube()
          ? 'YouTube video stays in the host window. Use a local video or built-in track for the output.'
          : ''),
    )
    put(
      'audienceNote',
      demo
        ? 'Rehearsal votes are local. Turn rehearsal off before broadcasting.'
        : link.ready
          ? 'TikFinity connected · ' +
            events +
            ' recognized events. Check the LIVE connection in TikFinity.'
          : link.enabled
            ? 'Open TikFinity Desktop, connect your LIVE and enable its Event API. Retrying automatically.'
            : 'Optional. Connect TikFinity Desktop on this PC to receive chat votes, likes, shares and follows.',
    )
    if ($('holdFeed')) {
      $('holdFeed').disabled = !active
      $('closeFeed').hidden = !active
      $('connectFeed').disabled = !active || demo
      $('demoFeed').disabled = !active || link.enabled
      $('demoFeed').checked = demo
      $('fakeVotes').hidden = !demo
      $('linkState').dataset.ready = String(link.ready)
      $('outputState').dataset.ready = String(active && !hold)
      $('previewNote').hidden = active
      $('deskPreview').hidden = !active
    }
  }
  function shut() {
    if (!output) return
    const old = output
    output = null
    screen = null
    if (!old.closed) old.close()
    if (hold) {
      hold = false
      volume()
    }
    rate = frames = 0
    last = 0
    demo = false
    status = ''
    link.stop()
    fans.clear()
    stopCapture(feed.canvas)
    update()
  }
  function open() {
    status = ''
    if (output && !output.closed) {
      output.focus()
      return
    }
    if (output) shut()
    const size = Math.min(
      80,
      Math.max(
        24,
        Math.floor(
          Math.min((window.screen.availHeight - 138) / 16, (window.screen.availWidth - 60) / 9),
        ),
      ),
    )
    output = window.open(
      '',
      '_blank',
      'popup=yes,resizable=yes,width=' + 9 * size + ',height=' + 16 * size,
    )
    if (!output) {
      status = 'Allow pop-ups for the game, then try Open output again.'
      update()
      return
    }
    const doc = output.document
    doc.title = name
    doc.body.style.cssText =
      'margin:0;overflow:hidden;background:black;display:grid;place-items:center;height:100dvh;cursor:none'
    const pane = doc.createElement('canvas')
    pane.width = 720
    pane.height = 1280
    pane.style.cssText = 'display:block;width:min(100vw,56.25vh);height:auto'
    pane.ondblclick = () => {
      const p = doc.fullscreenElement ? doc.exitFullscreen() : pane.requestFullscreen()
      p?.catch(() => {})
    }
    doc.body.appendChild(pane)
    screen = pane.getContext('2d', { alpha: false })
    const old = output
    output.addEventListener(
      'pagehide',
      () => {
        if (output === old) shut()
      },
      { once: true },
    )
    output.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !doc.fullscreenElement) window.focus()
    })
    last = 0
    rate = frames = 0
    time = performance.now()
    feed.standby(0, true)
    screen.drawImage(feed.canvas, 0, 0)
    update()
  }
  window.addEventListener('pagehide', shut)
  function pause() {
    if (!output) return
    hold = !hold
    volume()
    update()
  }
  function paint() {
    drawer.hidden = false
    drawer.className = 'liveDesk'
    drawer.innerHTML =
      heading('TikTok LIVE') +
      `
      <div class="onset"><div class="castPreview">
      <canvas id="deskPreview" width="144" height="256" hidden></canvas>
      <div id="previewNote"><span>9:16</span><small>720 × 1280</small></div></div>
      <div class="outActions">
        <div class="liveLine"><strong>Output</strong><b id="outputState"></b></div>
        <button id="openFeed" class="primary"></button>
        <button id="holdFeed" class="secondary"></button>
        <button id="closeFeed" class="secondary">Close output</button>
      </div></div>
      <div class="mixMeter"><span>Game audio</span><div><i id="meterLine"></i></div><b id="meterText">Silent</b></div>
      <div id="liveWarning" role="status"></div>
      <label>Camera layout<select id="feedLayout"><option value="solo">Portrait director</option><option value="duo">Full stage + close-up</option><option value="host">Host camera · center crop</option></select></label>
      <label class="castCheck"><input id="feedTitles" type="checkbox">Artist titles, scores and vote graphics</label>
      <div class="liveHelp"><strong>In TikTok LIVE Studio</strong>
      <ol><li>Choose a portrait scene. Add Window Capture and select <b>Cypher LIVE Output</b>.</li>
      <li>Fit the picture and crop borders. Add the host browser audio once and check the meter.</li>
      <li>Keep both windows visible. Start and stop your stream in LIVE Studio.</li></ol>
      <small>Opening the output doesn't start a stream. Intermission mutes the game and covers the stage. Mute external microphones separately.</small></div>
      <div class="liveLine"><h3>Audience controls</h3><b id="linkState"></b></div>
      <p id="audienceNote"></p>
      <div class="livePair"><button class="secondary" id="connectFeed">Connect</button>
      <button id="resetVotes" class="secondary">Reset votes</button></div>
      <div class="fanCounts" id="counts">A  0 &nbsp; · &nbsp; B  0</div>
      <p>Chat A or B to choose the next artist in Mic Relay or Wave and Spin in Showcase. In Battle, vote for either artist. Fan votes are separate from judging.</p>
      <label class="castCheck"><input id="fanFx" type="checkbox">Sparks at 100 likes, confetti on follows and shares</label>
      <label class="castCheck"><input id="demoFeed" type="checkbox">Rehearse without a TikTok connection</label>
      <div id="fakeVotes" hidden><button id="voteA">Vote A</button><button id="voteB">Vote B</button><button id="likes">+100 likes</button></div>
      <p>Press <b>L</b> to reopen this panel. Use <b>R</b> in Showcase for a local test recording with built-in or local media.</p>`
    drawer.scrollTop = 0
    monitor = $('deskPreview').getContext('2d', { alpha: false })
    $('feedLayout').value = layout
    $('feedTitles').checked = graphics
    $('fanFx').checked = enabled
    $('openFeed').onclick = open
    $('holdFeed').onclick = pause
    $('closeFeed').onclick = shut
    $('feedLayout').onchange = (e) => {
      layout = e.target.value
    }
    $('feedTitles').onchange = (e) => {
      graphics = e.target.checked
    }
    $('fanFx').onchange = (e) => {
      enabled = e.target.checked
    }
    $('connectFeed').onclick = () => (link.enabled ? link.stop() : link.connect())
    $('resetVotes').onclick = () => fans.reset()
    $('demoFeed').onchange = (e) => {
      demo = e.target.checked
      fans.clear()
      update()
    }
    $('likes').onclick = () => fans.receive({ type: 'like', n: 100 }, performance.now())
    for (const [side, id] of ['voteA', 'voteB'].entries())
      $(id).onclick = () =>
        fans.receive({ type: 'vote', id: 'test' + demoCount++, side }, performance.now())
    update()
  }
  function frame(ms, data) {
    if (!output) return null
    if (output.closed) {
      shut()
      return null
    }
    const { bout, beat, paused, artist, plan } = data
    const relay = data.relay
    const key = relay
      ? 'm' + relay.session + '-' + relay.id
      : bout
        ? 'b' + bout.players.join('-') + '/' + bout.match
        : 's' + artist + '/' + data.slot
    const accept =
      !hold &&
      (relay
        ? relay.canVote && !relay.paused
        : bout
          ? ['intro', 'running', 'break'].includes(bout.status) && !bout.paused
          : !paused && beat >= 0)
    const poll = fans.frame({
      key,
      beat,
      battle: !!bout || !!relay,
      enabled: demo || link.ready,
      accept,
    })
    if (relay?.canVote && !hold && !relay.paused) relayVotes(relay.id, poll.votes)
    if (!relay && !bout && poll.pick >= 0 && accept) {
      plan.dance = poll.pick === 0 ? 5 : 36
      // The voted phrase always spans four song beats, even if host rehearsal speed differs.
      plan.rate = 1
      plan.per = 4
      plan.anchor = 0
      plan.mode = 0
    }
    if (ms - last < 1000 / 30 - 0.5) return null
    last += (Math.max(1, Math.floor((ms - last + 0.5) / (1000 / 30))) * 1000) / 30
    if (ms - last > 26 || last > ms + 2) last = ms
    const dataOut = { ...data, layout, graphics, poll, demo }
    if (data.bout?.status === 'done' && (demo || link.ready)) poll.final = true
    const present = () => {
      if (!screen) return
      screen.drawImage(feed.canvas, 0, 0)
      frames++
      if (ms - time >= 1000) {
        rate = Math.round((frames * 1000) / (ms - time))
        frames = 0
        time = ms
      }
      if (mounted() && ms - lastUpdate > 96) {
        lastUpdate = ms
        meter()
        monitor.drawImage(feed.canvas, 0, 0, 144, 256)
        $('counts').textContent =
          'A   ' +
          poll.votes[0] +
          '      /      B   ' +
          poll.votes[1] +
          '     ·     ' +
          poll.likes +
          ' / 100 likes'
        update()
      }
    }
    if (hold) {
      feed.standby(ms / 1000, false)
      present()
      return null
    }
    return {
      layout,
      portrait: (source) => feed.portrait(source, layout),
      finish(source) {
        feed.finish(source, dataOut)
        present()
      },
    }
  }
  return {
    paint,
    frame,
    shut,
    pause,
    get connected() {
      return !!output && (demo || link.ready)
    },
    get canvas() {
      return output ? feed.canvas : null
    },
    get hold() {
      return hold
    },
  }
}
