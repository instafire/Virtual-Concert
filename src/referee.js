// Time is measured from the first playable downbeat. Four beats per turn.
export const beat = 0.625
export const corner = (i) => Math.floor(i / 4) % 2
export const controllers = ['Keys', 'Rookie', 'Pro', 'Ace']
export const rating = (seconds) =>
  Math.abs(seconds) < 0.087 ? 100 : Math.abs(seconds) < 0.169 ? 72 : Math.abs(seconds) < 0.25 ? 42 : 0
export function draw(count, size, random = Math.random) {
  const deck = Array.from({ length: size }, (_, i) => i)
  for (let j = 0; j < count; j++) {
    const k = j + Math.floor(random() * (size - j))
    ;[deck[k], deck[j]] = [deck[j], deck[k]]
  }
  return deck.slice(0, count)
}
export function pairFor(card, results) {
  if (results.length < 2) return card.slice(results.length * 2, results.length * 2 + 2)
  return results.slice(0, 2).map((r) => r.pair[r.winner])
}
const fresh = () => ({
  total: 0,
  perfect: 0,
  miss: 0,
  best: 0,
  streak: 0,
  rounds: [0, 0, 0, 0],
  human: 0,
  offset: 0,
})
export function judge(random = Math.random) {
  const stats = [fresh(), fresh()],
    marks = Array(32).fill(null)
  // A computer player has a timing error, evaluated with the same thresholds as a keyboard hit.
  const rolls = marks.map(() => random() + random() - 1)
  function mark(i, error, manual = false) {
    if (i < 0 || i >= 32 || marks[i] != null) return
    const side = corner(i),
      s = stats[side]
    const points = rating(error)
    marks[i] = points
    s.total += points
    s.rounds[Math.floor(i / 8)] += points
    if (points === 100) s.perfect++
    if (manual) {
      s.human++
      s.offset += error
    }
    if (!points) s.miss++
    s.streak = points ? s.streak + 1 : 0
    s.best = Math.max(s.streak, s.best)
    return { side, points, error, manual, streak: s.streak }
  }
  function tap(side, t, roles) {
    const i = Math.round(t)
    if (i < 0 || i >= 32 || corner(i) !== side || roles[side] !== 0) return
    return mark(i, (t - i) * beat, true)
  }
  function advance(t, roles) {
    const events = []
    for (let i = 0; i < 32 && i <= t; i++) {
      if (marks[i] != null) continue
      const bot = roles[corner(i)]
      if (bot) events.push(mark(i, rolls[i] * [0, 0.49, 0.325, 0.213][bot]))
      else if (t > i + 0.43) events.push(mark(i, Infinity))
    }
    return events
  }
  const winner = () => (stats[0].total === stats[1].total ? -1 : stats[0].total > stats[1].total ? 0 : 1)
  return { tap, advance, marks, stats, winner }
}
export function linesFor(status, card, pair, stage, drawn, attempt) {
  const cup = drawn.length === 4,
    leader = card.winner(),
    data = card.stats
  const diff = Math.abs(data[0].total - data[1].total)
  if (status === 'intro')
    return [
      cup ? ['semi1', 'semi2', 'final'][stage] : attempt % 2 ? 'intro' : 'intro2',
      'a' + pair[0],
      'b' + pair[1],
      attempt === 1 ? 'rules' : 'drop',
    ]
  if (status === 'break')
    return ['split', leader < 0 ? 'tie' : 'lead' + pair[leader], diff <= 100 ? 'tight' : 'press']
  if (leader < 0) return [cup ? 'again' : 'draw', 'salute']
  const why =
    data[leader].perfect === 16
      ? 'perfect'
      : diff <= 100
        ? 'close'
        : data[leader].best === 16
          ? 'combo'
          : 'judge'
  if (cup && stage === 2) return [why, 'crown', 'win' + pair[leader]]
  return [why, 'win' + pair[leader], cup ? 'qualify' : 'salute']
}
