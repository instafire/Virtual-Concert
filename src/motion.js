import { mcStep, frontMark, backMark } from './host-step.js'
import { presence, cardRead } from './presence.js'
import { delivery, articulate, followThrough } from './performance.js'
import { positions } from './director.js'
import { sampleDancer } from './score.js'
export { dances, formations } from './steps.js'
import * as T from 'three'
import { V, PI, TAU, cos, sin, abs, min, max, sat, smooth, group } from './parts.js'
import { person, roster, trophy } from './cast.js'
import { placeMic,settleMic } from './prop-grip.js'
const up = V(0, -1, 0)
function aim(o, a, b, len) {
  const v = b.clone().sub(a),
    h = v.length()
  o.position.copy(a)
  o.scale.y = h / len
  o.quaternion.setFromUnitVectors(up, v.normalize())
}
// Solve the elbow/knee in the plane through the pole. Limit extension before the joint locks.
function ik(u, v, start, end, pole, l, r) {
  const line = end.clone().sub(start),
    d = max(0.001, line.length())
  line.normalize()
  const D = Math.min(l + r - 0.004, d)
  const a = (l * l - r * r + D * D) / (2 * D),
    h = Math.sqrt(max(0, l * l - a * a))
  const j = pole
    .addScaledVector(line, -pole.dot(line))
    .normalize()
    .multiplyScalar(h)
    .add(start)
    .addScaledVector(line, a)
  aim(u, start, j, l)
  aim(v, j, end, r)
}
function local(o, x, y, z) {
  return V(x, y, z).applyQuaternion(o.quaternion).add(o.position)
}
function pose(o, t, plan, vocal, preview, energy, form, dt, view = {}) {
  const { torso, neck, root, limbs, i, lead } = o
  const still = lead && !!view.still
  root.userData.still = still
  const f = i < 3 ? -1 : 1,
    index = i < 3 ? i : 5 - i
  const { poses, beat } = sampleDancer(o, t, plan, preview, dt)
  const [left, P] = poses
  if (!lead && preview) {
    const breath = (view.clock ?? 0) * 1.9 + i * 1.65
    P.bend += 0.012 * sin(breath)
    P.tilt += 0.035 * sin(breath * 0.77)
    P.nod += 0.049 * sin(breath * 1.6)
    P.hip += 0.029 * cos(breath * 0.6)
    for (const [j, p] of poses.entries()) {
      p.arm.y += 0.044 * cos(breath + j)
      p.wrist += 0.21 * sin(breath * 0.87 + j)
    }
  }
  const routine = { ...P, arm: P.arm.clone() }
  const won =
    lead &&
    view.bout?.status === 'done' &&
    view.bout.artist === i &&
    view.bout.scores[0] !== view.bout.scores[1]
  root.userData.holdCup=!!(won && view.bout?.stage==='Final')
  const side = lead ? view.side || 0 : 0
  const singing = !side || (view.bout.artist === i && !preview)
  const live = singing ? 1 : 0
  if (!side || o.side !== side || dt < 0) o.mic = live
  else o.mic += (live - o.mic) * (1 - Math.exp(-dt * 13))
  const enter = o.side !== side
  o.side = side
  const match = lead ? (preview || side ? 0 : plan.mix) : 1
  const phrase = lead ? delivery(t, i, vocal) : null
  const response = lead && !preview && !still ? (1 - match) * o.mic : 0
  const travel = 1 - match
  let [tx, tz] = lead
    ? [travel * 0.34 * sin((t * PI) / 8), 2.78 + travel * 0.14 * cos((t * PI) / 4)]
    : [o.destination.x, o.destination.z]
  if (still) {
    tx = 0
    tz = 2.78
  }
  if (side) {
    tx = side * ((view.bout.onFloor ? 1.49 : 1.26) - 0.29 * o.mic)
    tz = 2.55 + 0.34 * o.mic
  }

  const alpha = dt < 0 || enter ? 1 : 1 - Math.exp(-dt * (lead ? 9 : 3.75))
  const before = root.position.clone()
  if (lead || dt < 0 || enter) root.position.lerp(V(tx, 0, tz), alpha)
  else {
    const path = V(tx, 0, tz).sub(root.position)
    const step = Math.min(path.length() * alpha, dt * 2.32) * (1 - sat(P.ground * 1.4))
    if (step > 0) root.position.add(path.setLength(step))
  }
  const stride = lead ? 0 : Math.min(1, before.distanceTo(root.position) / Math.max(0.0001, dt * 3))
  if (!lead) {
    root.userData.featured = !!o.role?.accent
    root.userData.role = o.role?.role
    root.userData.performer = o.d.name
    o.travelPhase = (o.travelPhase || 0) + Math.min(0.26, before.distanceTo(root.position)) * 7.3
  }
  const turn = !lead || match === 1 ? P.turn : 0
  root.rotation.y = turn + (lead ? (0.18 * sin(t * 0.76) - 0.105) * travel : -f * 0.115)
  const amp = sin(beat * PI),
    r = cos(beat * PI),
    pulse = 0.5 + 0.5 * cos(beat * TAU),
    clap = pulse ** 3
  if (lead) {
    P.hip = 0.092 * amp + 0.046 * sin(1.57 * t)
    P.bend = 0.052 * pulse + 0.024
    P.tilt = 0.121 * amp + 0.026
    P.lean = 0.101 + 0.115 * pulse - 0.084 * sin(t * 0.72)
    P.twist = 0.21 * r - 0.13
    if (!preview) {
      // Independent grooves for each lead. Stance, shoulder accents and free hand share a beat.
      if (i % 4 === 0) P.lean += clap * 0.085
      if (i % 4 === 1) {
        P.hip += 0.049 * sin(beat * PI * 0.5)
        P.tilt -= 0.083 * r
        P.lean -= 0.069
      }
      if (i % 4 === 2) {
        P.bend += 0.058 * clap
        P.twist += 0.173 * amp
        P.lean += 0.055 * r
      }
      if (i % 4 === 3) {
        P.tilt += 0.103 * sin(beat * PI * 0.5)
        P.lean -= 0.101
        P.twist -= 0.09 * r
      }
    }
  }
  if (lead) {
    P.twist += phrase.twist * response
    P.lean += phrase.lean * response
    P.tilt += phrase.tilt * response
    for (const k of ['hip', 'twist', 'tilt', 'lean', 'bend']) P[k] += (routine[k] - P[k]) * match
  }
  // Each artist keeps their own side during the exchange. Relax the listener's shoulders.
  if (side) {
    const rest = 1 - o.mic
    root.rotation.y = -side * (0.83 - 0.38 * o.mic + 0.084 * sin(PI * t * 0.5))
    P.lean += rest * (-0.138 + 0.082 * clap)
    P.twist = P.twist * 0.75 - side * 0.087
    P.tilt = P.tilt * (1 - 0.55 * rest)
    P.bend *= 1 - 0.49 * rest
    P.hip *= 0.74
    P.ground = 0
    if (won) {
      root.rotation.y *= 0.29
      P.twist *= 0.32
      P.lean -= 0.075
    }
  }
  // Fit both legs to their targets before solving the knees. Account for toe
  // clearance on pitched shoes and lower the pelvis for wider stances.
  if (still) {
    root.rotation.y = view.turn || 0
    Object.assign(P, {
      hip: 0.024,
      bend: 0.048,
      lean: 0.016,
      tilt: -0.032,
      twist: -0.097,
      nod: 0,
      jump: 0,
      ground: 0,
    })
  }
  const listen=side && !won ? 1-o.mic : 0
  const acting=presence(o.acting || (o.acting={}),view.clock ?? t,i,listen,+!!won,+!!still,lead && singing && !preview ? vocal : 0)
  // Shift before IK: feet stay planted, wrists and microphones keep the previous sockets.
  const grounded=1-sat(Math.max(P.ground,P.jump*5))
  P.lean+=acting.lean*grounded
  P.tilt+=acting.tilt*grounded
  P.bend-=acting.breath*grounded
  const ankles = limbs.map(({ s }, idx) => {
    const move = poses[idx]
    const ankle = V(0.282 * s, 0.106 + 0.038 * max(0, s * amp), -0.132 * s + 0.045 * r)
    if (lead && !preview && !side && match < 1) {
      const start = 2 * Math.floor((t - (s < 0 ? 1 : 0)) / 2) + (s < 0 ? 1 : 0)
      const plant = (n) =>
        V(
          0.34 * sin((n * PI) / 8) + [0.269, 0.213, 0.299, 0.242][i % 4] * s,
          0,
          2.78 + 0.14 * cos((n * PI) / 4) - 0.106 * s,
        )
      const pt = plant(start - 0.58).lerp(plant(start + 1.42), smooth((t - start - 0.04) / 0.89))
      pt.sub(V(0.34 * sin((t * PI) / 8), 0, 2.78 + 0.14 * cos((t * PI) / 4)))
        .applyQuaternion(root.quaternion.clone().invert())
        .divide(root.scale)
      ankle.x = pt.x
      ankle.z = pt.z
    }
    ankle.lerp(V(move.x, 0.106 + move.y, move.z), match)
    const pitch = move.pitch * match
    ankle.y = Math.max(ankle.y, 0.106 * cos(pitch) + (pitch > 0 ? 0.185 : -0.067) * sin(pitch))
    if (!lead) {
      const lift = max(0, s * sin(o.travelPhase))
      ankle.y += stride * 0.146 * lift * (1 - P.ground)
      // A stance foot stays in world space during a formation change. Release
      // before it twists too far, during a jump or when the next step lifts.
      const leg = limbs[idx]
      const plant = ankle
        .clone()
        .multiply(root.scale)
        .applyQuaternion(root.quaternion)
        .add(root.position)
      const support =
        ankle.y < 0.139 && lift < 0.18 && P.ground < 0.04 && P.jump < 0.01 && stride > 0.035
      if (!support || !leg.fixed || dt < 0 || plant.distanceTo(leg.fixed) > 0.24) leg.fixed = plant
      if (support) {
        const corrected = leg.fixed
          .clone()
          .sub(root.position)
          .applyQuaternion(root.quaternion.clone().invert())
          .divide(root.scale)
        ankle.lerp(corrected, smooth((0.139 - ankle.y) / 0.027) * 0.88)
      }
    }
    if (still) ankle.set(0.219 * s, 0.106, 0.099 * s)
    return ankle
  })
  let h = 0.951 - P.bend + match * P.jump
  const target = h
  for (let j = 0; j < 2; j++) {
    const foot = ankles[j],
      s = j === 0 ? -1 : 1
    const lateral = (foot.x - P.hip - s * 0.101) ** 2 + (foot.z + 0.035) ** 2
    h = Math.min(h, foot.y + Math.sqrt(Math.max(0.096, 0.876 ** 2 - lateral)))
  }

  h += (target - h) * P.ground
  // Keep the head above the floor when the shortest route crosses an inversion.
  if (P.ground > 0) h = max(h, 0.092 - 0.782 * cos(P.lean) * cos(P.tilt))
  root.userData.floorWeight = P.ground * sat((0.87 - h) * 2)
  torso.position.set(P.hip, h, lead ? -0.013 : P.depth)
  torso.rotation.set(P.lean, P.twist, P.tilt, 'YXZ')
  neck.rotation.set(
    -P.lean * 0.72 * (1 - P.ground) + 0.13 * sin(beat * TAU - 0.45) + P.nod * match,
    -P.twist * 0.64 + (lead ? 0.1 : 0.18 * sin(t * 1.7)),
    -P.tilt * 0.496,
  )
  if (!lead) {
    const role = o.role
    const other = role?.watch == null ? null : o.targets[role.watch]
    const gaze = other
      ? Math.atan2(other.x - root.position.x, Math.max(0.8, other.z - root.position.z)) * 0.37
      : role?.follow
        ? view.bout
          ? -0.35 * f
          : -0.227 * f
        : role?.accent
          ? 0.12 * f
          : 0
    o.gaze = (o.gaze ?? gaze) + (gaze - (o.gaze ?? gaze)) * (dt < 0 ? 1 : 1 - Math.exp(-dt * 9))
    if (role && !P.ground) {
      neck.rotation.y += o.gaze + 0.063 * sin(beat * 1.6 + i * 1.33)
      neck.rotation.z += 0.033 * sin(beat * PI + i * 0.97)
    }
    for (const ear of o.face.userData.earrings) {
      ear.rotation.x = -0.198 * sin(beat * TAU - 0.6)
      ear.rotation.z = 0.17 * sin(beat * PI - 0.72)
    }
  }
  if (still) neck.rotation.set(0.036 + 0.015 * sin(t), 0.068 + 0.04 * sin(t * 0.62), 0.018)
  if (side) {
    neck.rotation.y -= side * (won ? 0.047 : 0.32 + 0.102 * amp) + 0.1
    neck.rotation.x += (1 - o.mic) * (0.146 * sin(beat * TAU - 0.81) - 0.043)
  }
  if (lead) {
    const chain = root.userData.necklace
    if (chain) {
      chain.position.x = still ? 0 : 0.013 * sin(beat * PI - 0.47) + P.tilt * 0.018
      chain.position.z = still ? 0 : 0.012 * max(0, sin(beat * TAU - 0.34)) + 0.028 * max(0, P.lean)
    }
    o.face.userData.shades.visible = view.looks?.[i].glasses ?? !!o.d.shade
    for (const e of o.face.userData.earrings) {
      e.rotation.x = still ? 0 : -0.2 * sin(beat * TAU - 0.68)
      e.rotation.z = still ? 0 : 0.17 * sin(beat * PI - 0.82)
    }
  }
  neck.rotation.x += acting.nod - acting.lean*.44
  neck.rotation.z -= acting.tilt*.32
  if (lead && response) {
    neck.rotation.y += phrase.look * response
    neck.rotation.z += 0.065 * response * phrase.cue * sin(t * PI)
  }
  articulate(o, beat, dt, phrase, response, still, max(left.support || 0, P.support || 0))
  followThrough(o, dt, still, true)
  o.face.userData.animate(
    beat,
    still || !singing ? 0 : lead ? vocal : 0.08 + 0.08 * sin(beat * TAU),
    view.clock ?? t,
    lead && !still ? (singing ? view.speech : [0, 0, 0]) : null,
    -side * (won ? 0 : 0.14) + (lead ? phrase.look * response * 0.39 : 0), acting,
  )
  for (let L of limbs) {
    const { s, thigh, shin, foot, upper, lower, palm } = L
    const j = s > 0 ? 1 : 0
    const step = poses[j],
      ankle = ankles[j]
    foot.position.copy(ankle)
    foot.rotation.set(step.pitch * match, 0.23 * s * travel + step.yaw * match, 0)
    const hip = local(torso, s * 0.101, 0, 0)
    ik(thigh, shin, hip, ankle, V(0.38 * s + step.kx, step.ky, step.kz), 0.456, 0.417)
    const shoulder = local(torso, 0.207 * s, 0.402, 0)
    if (!lead) {
      const reach = max(0, step.arm.y - 1.37)
      shoulder.y += 0.068 * min(0.63, reach) + 0.014 * s * sin(PI * beat + 0.58) * (1 - P.ground)
      shoulder.z += 0.038 * max(0, step.arm.z - 0.18)
      L.flex = (step.wrist || 0) + 0.092 * sin(beat * TAU - 0.71 * s)
      L.roll = (step.roll || 0) + s * (0.211 + 0.184 * cos(PI * beat - 0.713))
      L.contact = step.support
    }
    let goal = step.arm.clone()
    if (still) {
      goal.set(s * 0.327, 0.803 + 0.031 * s, 0.22 - 0.08 * s)
      palm.quaternion.setFromEuler(new T.Euler(0.18, s * 0.21, s < 0 ? -0.98 : 0.06))
    } else if (lead && s < 0) {
      const headPoint = local(neck, -0.008, 0.048, 0.124)
      const point = local(torso, ...headPoint.toArray())
      const hand = V(-0.119, -0.059, 0.162)
      if (!preview && Math.floor(t) % 16 === 15) hand.z += 0.168 * sin((t % 1) * PI)
      const dir = hand.clone().normalize().negate()
      const z = V(0, 1, 0).cross(dir).normalize()
      const y = dir.clone().cross(z).normalize().negate()
      palm.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(dir, y, z))
      goal = placeMic(point,palm)
      if (response && phrase.offer) {
        const give = phrase.offer * response
        const crowd = new T.Quaternion().setFromEuler(new T.Euler(-0.1, -1.21, 0.16))
        palm.quaternion.slerp(crowd, give)
        goal.lerp(V(-0.29, 1.48, 0.62), give)
      }
      if (side) {
        const idle = new T.Quaternion().setFromEuler(new T.Euler(-.055,-.76,.21))
        palm.quaternion.slerp(idle, 1 - o.mic)
        goal.lerp(V(-0.328, 0.964 + 0.063 * r + 0.071 * clap, 0.282 + 0.051 * amp), 1 - o.mic)
      }
    } else {
      if (lead) {
        const a = PI * t * 0.5
        goal.set(
          0.419 + 0.168 * sin(a) + 0.105 * r,
          1.245 + 0.201 * cos(a) + 0.15 * amp - 0.12 * clap,
          0.427 + 0.144 * r,
        )
        if (!preview) {
          if (i % 4 === 1) goal.set(0.429 + 0.134 * cos(a), 1.292 + 0.269 * sin(a), 0.321 + 0.14 * amp)
          if (i % 4 === 2)
            goal.set(0.362 + 0.164 * r, 1.199 + 0.219 * amp - 0.127 * clap, 0.348 + 0.294 * pulse)
          if (i % 4 === 3)
            goal.set(0.497 + 0.201 * sin(a), 1.384 + 0.194 * cos(a), 0.222 + 0.131 * sin(a + 1))
        }
        if (!preview && t % 8 > 5) {
          const q = sin((((t % 8) - 5) * PI) / 3)
          goal.lerp(V(0.357 + 0.18 * amp, 1.98, 0.24), q * (0.78 + energy * 0.22))
        }
        if (preview) goal.set(0.474, 1.25, 0.455)
        const target = routine.arm.clone()
        // Keep the free hand out of the mic on cross-body gestures.
        target.x = max(0.025, target.x)
        goal.lerp(target, match)
        goal.lerp(phrase.hand, phrase.cue * response)
        if (side) {
          const response = preview ? 0 : Math.max(0, -cos(t * PI * 0.5)) ** 2
          // Answer each verse with a different gesture from the listening artist.
          let hand = V(0.326 + 0.115 * r, 0.939 + 0.084 * amp, 0.27)
          if (!preview)
            hand.lerp(
              [V(0.48, 1.39, 0.45), V(0.186, 1.51, 0.128), V(0.34, 1.89, 0.26), V(0.052, 1.255, 0.221)][
                Math.floor(t / 8) % 4
              ],
              response,
            )
          if (won) hand.set(0.39 + 0.16 * sin(view.clock * 4), 1.96, 0.188)
          goal.lerp(hand, 1 - o.mic)
        }
      }
      const delta = goal.clone().sub(shoulder)
      if (delta.length() > 0.613) goal.copy(shoulder).add(delta.setLength(0.613))
      palm.quaternion.setFromUnitVectors(up, goal.clone().sub(shoulder).normalize())
      palm.rotateY(s * (lead ? 1.28 : 0.82))
      if (step.support > 0)
        palm.quaternion.slerp(
          new T.Quaternion().setFromUnitVectors(up, V(0.47 * s, -0.264, 1).normalize()),
          step.support,
        )
    }
    palm.position.copy(goal)
    if(root.userData.holdCup && s>0)palm.rotation.set(0,.19*sin(t*1.2),0)
    const elbow = lead && s < 0 ? 0 : match * step.elbow
    const solve=()=>ik(upper,lower,shoulder,palm.position,V((.68+.63*elbow)*s,-1+1.45*elbow,-.5+.27*elbow),.318,.306)
    solve()
    if(lead && s<0) settleMic(upper,lower,palm,shoulder,solve)
  }
}
// A separate performance rig keeps the announcer independent of the crew's choreography.
function emcee(o, b, dt, clock) {
  const { root, torso, neck, limbs, face } = o,
    t = b.clock ?? clock
  const floor = b.onFloor
  const rate = dt < 0 || !root.visible ? 1 : 1 - Math.exp(-dt * 8)
  const toward = b.point || 0
  o.focus = (o.focus || 0) + (toward - (o.focus || 0)) * rate
  const faceTo = o.focus
  const speaking = b.hostMouth?.[0] || 0
  const goalZ = floor ? frontMark : backMark
  const startZ = root.position.z
  if (!root.visible || dt < 0) root.position.z = goalZ
  else root.position.z += Math.sign(goalZ - startZ) * min(abs(goalZ - startZ), Math.max(0, dt) * 1.89)
  const leftStep = mcStep(o.leftStep ??= {}, root.position.z, -1)
  const rightStep = mcStep(o.rightStep ??= {}, root.position.z, 1)
  const walking = leftStep.weight + rightStep.weight
  root.visible = true
  root.rotation.y = faceTo * 0.44
  const raised = floor && ['intro', 'break', 'decision'].includes(b.status)
  o.lift = (o.lift ?? 0.16) + ((raised ? 1 : 0.06) - (o.lift ?? 0.16)) * rate
  const bounce = 0.5 + 0.5 * cos(t * TAU * 1.6)
  torso.position.set(0.039 * sin(t * 2.3) + .034 * (leftStep.weight - rightStep.weight), 0.917 - 0.034 * bounce + 0.015 * walking, 0)
  torso.rotation.set(
    0.028 + 0.053 * speaking + 0.024 * bounce,
    0.123 * faceTo + 0.09 * sin(t * 2),
    0.046 * cos(t * 2.31),
    'YXZ',
  )
  neck.rotation.set(
    0.027 + 0.062 * sin(9.6 * t) - 0.091 * speaking,
    0.33 * faceTo - 0.072 * sin(t * 2),
    -0.059 * cos(t * 1.91),
  )
  const read=cardRead(t,faceTo,speaking,raised)
  const acting=presence(o.acting || (o.acting={}),t,o.i,0,0,0,speaking,read)
  neck.rotation.x+=acting.nod
  neck.rotation.y+=read*.15
  torso.rotation.x+=acting.lean*.5
  face.userData.animate(t * 1.6, speaking, t, b.hostMouth || [0, 0, 0], faceTo * 0.08, acting)
  for (const { s, thigh, shin, foot, upper, lower, palm } of limbs) {
    const step = s < 0 ? leftStep : rightStep
    // Invert the root's turn/scale so a pointing gesture cannot drag
    // a supporting shoe across the floor. Curves are reversible on retreat.
    const footstep = V(s * .211 * root.scale.x, 0, step.z - root.position.z + s * .089 * root.scale.z)
      .applyQuaternion(root.quaternion.clone().invert()).divide(root.scale)
    const contact = .106 * cos(step.pitch) + (step.pitch > 0 ? .185 : -.067) * sin(step.pitch)
    footstep.y = Math.max(.106, contact) + step.lift
    foot.position.copy(footstep)
    foot.rotation.set(step.pitch, s * .172 - root.rotation.y, 0, 'YXZ')
    ik(thigh, shin, local(torso, s * 0.101, 0, 0), footstep, V(s * 0.35, 0, 1), 0.456, 0.417)
    const shoulder = local(torso, s * 0.207, 0.402, 0)
    let goal
    if (s < 0) {
      const point = local(torso, ...local(neck, -0.018, 0.038, 0.15).toArray())
      const dir = V(0.152, 0.083, -0.156).normalize()
      const z = V(0, 1, 0).cross(dir).normalize(),
        y = dir.clone().cross(z).normalize().negate()
      palm.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(dir, y, z))
      goal = placeMic(point,palm)
      palm.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(-.065,-.80,.245)), 1 - o.lift)
      goal.lerp(V(-0.312, 0.941 + 0.06 * bounce, 0.314), 1 - o.lift)
    } else {
      const reach = abs(faceTo)
      goal = V(
        0.306 + 0.111 * faceTo,
        1.085 + 0.041 * bounce + 0.069 * reach + 0.059 * speaking,
        0.374 + 0.05 * reach,
      )
      if (!floor) goal.y -= 0.17
      palm.rotation.set(.22+.035*bounce, -.15+.18*faceTo, -.13+.086*sin(t*4))
    }
    const delta = goal.clone().sub(shoulder)
    if (delta.length() > 0.611) goal.copy(shoulder).add(delta.setLength(0.611))
    palm.position.copy(goal)
    const solve=()=>ik(upper,lower,shoulder,palm.position,V(s*.75,-1,-.39),.318,.306)
    solve()
    if(s<0)settleMic(upper,lower,palm,shoulder,solve)
  }
  root.userData.updateRig(0)
}
export function cast(scene) {
  const leads = Array.from({ length: roster.length }, (_, i) => person(scene, i, true)),
    crew = Array.from({ length: 6 }, (_, i) => person(scene, i))
  const prize = trophy(scene)
  const mc = person(scene, roster.length, true)
  mc.root.visible = false
  const dj = person(scene, 0)
  dj.root.position.set(-5.79, 0.139, -3.012)
  dj.root.rotation.y = 0.31
  dj.root.traverse((o) => o.layers.disable(1))
  return (t, artist, plan, vocal, preview, energy, form, dt, view = {}) => {
    const b = cos(t * TAU) * 0.038
    dj.torso.position.set(0.048 * sin(t * PI), 0.935 + b, 0)
    dj.torso.rotation.set(0.254 + b, 0.23 * sin(t * 1.39), -0.063 * cos(t * PI))
    dj.neck.rotation.set(0.155 + 0.105 * sin(t * TAU + 0.19), sin(t * 0.766) * 0.32, 0)
    for (let l of dj.limbs) {
      const s = l.s
      const start = local(dj.torso, 0.21 * s, 0.42, 0)
      const end = V(s * (0.24 + 0.128 * sin(PI * 0.5 * t)), 1.136 + b * 0.46, 0.578)
      ik(l.upper, l.lower, start, end, V(0.34 * s, -1, -0.5), 0.318, 0.306)
      l.palm.position.copy(end)
      l.palm.rotation.x = -0.39
      const a = V(0.185 * s, 0.105, 0.025)
      l.foot.position.copy(a)
      ik(l.thigh, l.shin, local(dj.torso, 0.1 * s, 0, 0), a, V(0.2 * s, 0, 1), 0.456, 0.417)
    }
    dj.root.userData.updateRig()
    const hosting = ['intro', 'outro'].includes(view.relay?.part)
    for (const o of leads) {
      const active = (!hosting && o.i === artist) || !!view.bout?.players.includes(o.i)
      const changed = o.root.visible !== active
      o.root.visible = active
      if (active) {
        const side = view.bout ? (o.i === view.bout.players[0] ? -1 : 1) : 0
        pose(o, t, plan, vocal, preview, energy, form, changed ? -1 : dt, { ...view, side })
        const look = view.looks?.[o.i]
        o.root.userData.updateRig(look?.fit ?? view.fit ?? 0, look?.colors[look.fit])
      }
    }
    const layout = positions(form, (t - plan.anchor) * plan.rate, plan, preview, !!view.bout)
    for (const o of crew) {
      o.targets = layout
      o.destination = layout[o.i]
      o.room = o.destination.space
      pose(o, t, plan, 0, preview, energy, form, dt, view)
    }
    const active = [hosting ? mc.root : leads[artist].root, ...crew.map((o) => o.root)]
    for (const o of crew) o.root.userData.updateRig()
    if (view.bout) active.push(leads[view.bout.players.find((k) => k !== artist)].root)
    prize.visible =
      view.bout?.stage === 'Final' &&
      view.bout?.status === 'done' &&
      view.bout.scores[0] !== view.bout.scores[1]
    if (prize.visible) {
      const hand=leads[artist].limbs[1].palm
      if(prize.parent!==hand)hand.add(prize)
      prize.position.copy(hand.userData.cupSocket)
      prize.rotation.set(0,0,0)
    }
    if (view.bout) {
      emcee(mc, view.bout, dt, view.clock)
      active.push(mc.root)
    } else if (hosting) {
      emcee(
        mc,
        { clock: view.clock, status: 'intro', onFloor: true, hostMouth: view.relay.hostMouth },
        dt,
        view.clock,
      )
    } else mc.root.visible = false
    return active
  }
}
