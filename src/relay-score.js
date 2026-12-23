// Timing is measured in beats from the audio clock. Decide the next entry two
// beats before the cut so its audio can be scheduled ahead of the renderer.
export const beatSeconds = 60 / 96
export const relayBeats = 16
export const lockBeat = relayBeats - 2
export const introBeats = 8
export const endBeats = 4
export function validLineup(list) {
  return (
    Array.isArray(list) &&
    list.length >= 2 &&
    list.length <= 16 &&
    new Set(list).size === list.length &&
    list.every((i) => Number.isInteger(i) && i >= 0 && i < 16)
  )
}
export function shuffle(list, rng = Math.random) {
  const a = list.slice()
  for (let j = a.length - 1; j > 0; j--) {
    const k = Math.floor(rng() * (j + 1))
    ;[a[j], a[k]] = [a[k], a[j]]
  }
  return a
}
export function relayScore(lineup, loop, schedule, { random = Math.random, breaks = false } = {}) {
  const span = breaks ? relayBeats * 2 : relayBeats
  const deadline = span - (relayBeats - lockBeat)
  if (!validLineup(lineup)) throw new RangeError('Select between 2 and 16 different artists.')
  let queue = lineup.slice(),
    lap = 1,
    index = 0,
    start = introBeats
  let current = queue.shift(),
    result = null,
    override = null,
    votes = [0, 0],
    prior = null
  let ending = false
  schedule({ beat: start, artist: current })
  function lock() {
    let more = false
    if (!queue.length && loop) {
      more = true
      queue = shuffle(
        lineup.filter((i) => i !== current),
        random,
      )
      queue.push(current)
    }
    const selected = override ?? (votes[1] > votes[0] ? 1 : 0)
    const which = queue.length > 1 && !more ? selected : 0
    const next = queue.length ? queue.splice(which, 1)[0] : null
    result = {
      next,
      more,
      reason:
        next === null
          ? 'finish'
          : more
            ? 'repeat'
            : override !== null
              ? 'host'
              : votes[0] === votes[1]
                ? 'order'
                : 'fans',
    }
    schedule({ beat: start + span, artist: next })
  }
  function frame(t) {
    while (!ending && t >= start + deadline) {
      if (!result) lock()
      if (t < start + span) break
      prior = result
      start += span
      result = null
      override = null
      votes = [0, 0]
      if (prior.next === null) {
        ending = true
        break
      }
      current = prior.next
      if (prior.more) {
        lap++
        index = 0
      } else index++
    }
    const part = t < introBeats ? 'intro' : ending ? (t >= start + endBeats ? 'done' : 'outro') : 'verse'
    const elapsed = t - start
    const breaking = part === 'verse' && elapsed >= relayBeats
    const phase =
      part === 'intro' ? Math.max(0, t) : ending ? Math.min(elapsed, endBeats) : elapsed % relayBeats
    // The inside, middle and outside pairs alternate sides across sets.
    const pair = (lap - 1) * lineup.length + index
    const spot = breaking ? [2, 3, 4, 1, 0, 5][(2 * pair + Math.floor(phase / 8)) % 6] : null
    const options = result ? [result.next, ...queue].filter((x) => x !== null) : queue
    const canVote = part === 'verse' && !result && queue.length >= 2 && override === null
    return {
      current,
      part,
      phase,
      span,
      spot,
      remaining: deadline - elapsed,
      lap,
      index,
      total: lineup.length,
      id: lap + '-' + index,
      options: options.slice(0, 2),
      queue: options.slice(),
      votes: [...votes],
      override,
      canVote,
      locked: !!result,
      next: result?.next ?? options[override ?? 0] ?? null,
      decision: result?.reason,
      prior: prior?.reason,
    }
  }
  return {
    frame,
    receive(id, counts) {
      if (!result && !ending && id === lap + '-' + index) votes = counts.slice()
    },
    pin(id, pos) {
      if (
        result ||
        ending ||
        id !== lap + '-' + index ||
        queue.length < 2 ||
        ![0, 1, null].includes(pos)
      )
        return false
      override = pos
      return true
    },
  }
}
