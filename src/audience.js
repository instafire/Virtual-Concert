// TikFinity Desktop event bridge. Only read from its local Event API after the host opts in.
// Never put a viewer's username, chat text or an external URL on the output.
const sides = new Map([
  ['a', 0],
  ['1', 0],
  ['b', 1],
  ['2', 1],
])
export function readEvent(message) {
  if (typeof message !== 'string' || message.length > 65536) return
  let obj
  try {
    obj = JSON.parse(message)
  } catch {
    return
  }
  const data = obj?.data
  if (!data || typeof data !== 'object') return
  const id = data.user?.userId ?? data.userId ?? data.user?.uniqueId ?? data.uniqueId
  if (obj.event === 'chat') {
    const text = data.comment
    if (typeof text !== 'string' || text.length > 32 || !['string', 'number'].includes(typeof id)) return
    const key = String(id).trim()
    if (!key || key === '0' || key.length > 100) return
    const side = sides.get(text.trim().toLowerCase())
    if (side !== undefined) return { type: 'vote', id: key, side }
  }
  if (obj.event === 'like') {
    const n = Number(data.likeCount ?? 1)
    if (Number.isInteger(n) && n > 0) return { type: 'like', n: Math.min(n, 1000) }
  }
  if (obj.event === 'follow' || obj.event === 'share') return { type: 'celebrate' }
}
export function fanDesk(effects) {
  let room = '',
    votes = [0, 0],
    likes = 0,
    lastFx = -Infinity,
    until = 0,
    pick = -1,
    lastBeat = -Infinity,
    open = false
  const voters = new Map()
  function reset() {
    votes = [0, 0]
    voters.clear()
    until = 0
    pick = -1
  }
  function clear() {
    reset()
    likes = 0
    open = false
    room = ''
    lastBeat = -Infinity
  }
  function receive(msg, now) {
    if (!open || !msg) return
    if (msg.type === 'vote') {
      const prev = voters.get(msg.id)
      if (prev === msg.side || (prev === undefined && voters.size >= 50000)) return
      if (prev !== undefined) votes[prev]--
      voters.set(msg.id, msg.side)
      votes[msg.side]++
      return
    }
    if (!effects.enabled()) return
    if (msg.type === 'like') {
      likes += msg.n
      if (likes < 100) return
      likes %= 100
    }
    if (now - lastFx < 5500) return
    lastFx = now
    if (msg.type === 'like') effects.sparks()
    else effects.confetti()
  }
  // Each showcase vote spans 16 beats. A winning move lasts 4 beats.
  // A battle keeps one vote per viewer for the whole match, separate from the judge.
  function frame({ key, beat, battle, enabled, accept }) {
    if (key !== room || (!battle && (beat < lastBeat - 0.1 || beat - lastBeat > 5 || !accept))) {
      reset()
      room = key
    }
    if (!battle && enabled && accept) {
      if (Math.floor(beat / 16) !== Math.floor(lastBeat / 16) && lastBeat !== -Infinity) {
        const result = Math.sign(votes[0] - votes[1])
        reset()
        if (result) {
          pick = result > 0 ? 0 : 1
          until = 16 * Math.floor(beat / 16) + 4
        }
      }
      if (beat >= until) pick = -1
    }
    lastBeat = beat
    open = enabled && accept
    return {
      votes,
      likes,
      open,
      pick: enabled ? pick : -1,
      remaining: Math.ceil(16 - (((beat % 16) + 16) % 16)),
    }
  }
  return { clear, reset, receive, frame }
}
export function bridge(onEvent, changed) {
  let socket,
    timeout,
    attempt = 0,
    wanted = false,
    status = 'Off'
  const tell = (s) => {
    status = s
    changed()
  }
  function retry() {
    if (!wanted) return
    tell('Retrying')
    timeout = setTimeout(start, Math.min(30000, 1500 * 2 ** Math.min(attempt++, 5)))
  }
  function start() {
    tell('Connecting')
    let peer
    try {
      peer = socket = new WebSocket('ws://localhost:21213/')
    } catch {
      return retry()
    }
    peer.onopen = () => {
      if (peer === socket) {
        attempt = 0
        tell('Connected')
      }
    }
    peer.onmessage = (e) => {
      if (peer === socket) onEvent(readEvent(e.data), performance.now())
    }
    peer.onerror = () => {
      if (peer === socket) peer.close()
    }
    peer.onclose = () => {
      if (peer === socket) {
        socket = null
        retry()
      }
    }
  }
  return {
    get state() {
      return status
    },
    get enabled() {
      return wanted
    },
    get ready() {
      return status === 'Connected'
    },
    connect() {
      if (!wanted) {
        wanted = true
        start()
      }
    },
    stop() {
      wanted = false
      clearTimeout(timeout)
      const peer = socket
      socket = null
      peer?.close()
      attempt = 0
      tell('Off')
    },
  }
}
