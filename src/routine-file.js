// Portable rehearsal score. Never import arbitrary fields into live engine state.
const kind = 'cypher-studio/routine'
const countsOK = (n) => [4, 8, 16].includes(n)
const fxOK = (n) => Number.isInteger(n) && n >= 0 && n <= 3
export const maxRoutineFile = 65536

export function packRoutine(moves, counts, effects, names) {
  return JSON.stringify({ format: kind, version: 1, beatsPerMove: counts,
    cues: moves.map((id, i) => ({ id, name: names[id], fx: effects[i] || 0 })) }, null, 2)
}
export function readRoutine(text, names) {
  if (text.length > maxRoutineFile) throw Error('This file is too large for a routine.')
  let doc
  try { doc = JSON.parse(text) } catch { throw Error('This file is not valid JSON.') }
  if (!doc || doc.format !== kind || doc.version !== 1) throw Error('Choose a version 1 Cypher routine file.')
  if (!countsOK(doc.beatsPerMove) || !Array.isArray(doc.cues) || doc.cues.length < 1 || doc.cues.length > 48)
    throw Error('A routine needs 1–48 moves and 4, 8 or 16 beats per move.')
  const moves = [], fx = []
  for (const c of doc.cues) {
    if (!c || !Number.isInteger(c.id) || c.id < 0 || typeof c.name !== 'string' || !fxOK(c.fx))
      throw Error('A cue has an invalid move or effect.')
    // Stored names also guard against a different move order in another build.
    const id = names[c.id] === c.name ? c.id : names.indexOf(c.name)
    if (id < 0 || (id !== c.id && names.lastIndexOf(c.name) !== id))
      throw Error('This routine contains a move that is not available in this build.')
    moves.push(id)
    fx.push(c.fx)
  }
  return { moves, fx, counts: doc.beatsPerMove }
}
export function nextCue(pos, plan, single) {
  const index = (pos.index + 1) % plan.list.length
  return { index, move: single ? pos.k : plan.list[index], beats: Math.max(1, Math.ceil(plan.per - pos.phase)) }
}
