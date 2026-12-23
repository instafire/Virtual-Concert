import { artists, cuts } from './artists.js'
const key = 'cypher.v5.looks'
const hex = (n) => '#' + n.toString(16).padStart(6, '0')
const $ = (id) => document.getElementById(id)
export function lineup(s, drawer, heading, icon, refresh) {
  const fits = artists.map(() => 0)
  try {
    const old = JSON.parse(localStorage.getItem(key))
    fits.forEach((_, i) => {
      if ([0, 1, 2].includes(old?.[i])) fits[i] = old[i]
    })
  } catch {}
  const styleKey = 'cypher.v6.wardrobe'
  let old
  try {
    old = JSON.parse(localStorage.getItem(styleKey))
  } catch {}
  const channels = ['top', 'leg', 'trim']
  const palette = ({ top, leg, trim }) => ({ top, leg, trim })
  const looks = artists.map((d, i) => {
    const saved = old?.[i]
    return {
      fit: fits[i],
      glasses: typeof saved?.glasses === 'boolean' ? saved.glasses : !!d.shade,
      colors: d.fits.map((f, j) => {
        const p = saved?.colors?.[j]
        return palette(
          channels.every((k) => Number.isInteger(p?.[k]) && p[k] >= 0 && p[k] <= 0xffffff) ? p : f,
        )
      }),
    }
  })
  function save() {
    try {
      localStorage.setItem(styleKey, JSON.stringify(looks))
    } catch {}
  }
  let zoom = false,
    turn = 0,
    still = true
  const angle = () => (turn * Math.PI) / 180
  function paint() {
    const d = artists[s.artist],
      fit = fits[s.artist],
      look = looks[s.artist]
    const dyes = channels
      .map(
        (k, i) =>
          '<label><input id="dye-' +
          k +
          '" type="color" value="' +
          hex(look.colors[fit][k]) +
          '">' +
          ['Top', 'Pants', 'Trim'][i] +
          '</label>',
      )
      .join('')
    const tile = (p, i) =>
      '<button data-id="artist" data-number="' +
      i +
      '" aria-pressed="' +
      (i === s.artist) +
      '" class="faceTile"><img alt="" src="' +
      MEDIA.portraits[i] +
      '"><span>' +
      p.name +
      '</span></button>'
    drawer.className = 'lineup'
    drawer.hidden = false
    drawer.innerHTML =
      heading('Artists') +
      '<div class="artistGrid">' +
      artists.map(tile).join('') +
      '</div>' +
      '<div class="wearTitle"><strong>' +
      d.name +
      '</strong><span>STAGE OUTFIT</span></div>' +
      '<div class="lookGrid">' +
      d.fits
        .map(
          ({ style }, i) =>
            '<button data-id="wear" data-number="' +
            i +
            '" aria-pressed="' +
            (fit === i) +
            '"><span class="swatch"><i style="background:' +
            hex(look.colors[i].top) +
            '"></i><i style="background:' +
            hex(look.colors[i].leg) +
            '"></i><i style="background:' +
            hex(look.colors[i].trim) +
            '"></i></span>' +
            cuts[style] +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<div class="tailor">' +
      dyes +
      '<button data-id="shades" aria-pressed="' +
      look.glasses +
      '">Shades</button><button data-id="undye" title="Restore outfit colors and eyewear">Reset</button></div>' +
      '<div class="lookTools"><button data-id="portrait" aria-pressed="' +
      zoom +
      '">' +
      icon('ScanFace') +
      (zoom ? 'Full body' : 'Close-up') +
      '</button><button data-id="stance" aria-pressed="' +
      !still +
      '">' +
      icon('Footprints') +
      (still ? 'Perform' : 'Hold pose') +
      '</button></div>' +
      '<label class="turntable">Turn<input type="range" id="spinView" aria-label="Rotate performer" min="-180" max="180" value="' +
      turn +
      '"><output id="turnValue">' +
      turn +
      '°</output></label>' +
      '<label class="pin"><input type="checkbox" id="keepLead" ' +
      (s.pin ? 'checked' : '') +
      '> Keep this artist when changing tracks</label>' +
      '<button class="primary" data-id="close">Back to stage</button>'
    channels.forEach((k, j) => {
      $('dye-' + k).oninput = (e) => {
        const shade = e.target.value
        look.colors[fit] = { ...look.colors[fit], [k]: parseInt(shade.slice(1), 16) }
        drawer.querySelectorAll('.lookGrid [aria-pressed=true] i')[j].style.background = shade
        save()
      }
    })
    // Keep the selected portrait in view on narrow, horizontally scrolling layouts.
    const selected = drawer.querySelector('.faceTile[aria-pressed=true]')
    const grid = selected.parentElement
    if (grid.scrollWidth > grid.clientWidth)
      grid.scrollLeft =
        selected.offsetLeft - grid.offsetLeft - grid.clientWidth / 2 + selected.offsetWidth / 2
    $('spinView').oninput = (e) => {
      turn = Number(e.target.value)
      $('turnValue').textContent = turn + '°'
      if (!still) {
        still = true
        const b = drawer.querySelector('[data-id=stance]')
        b.innerHTML = icon('Footprints') + 'Perform'
        b.setAttribute('aria-pressed', 'false')
      }
    }
    $('keepLead').onchange = (e) => (s.pin = e.target.checked)
  }
  return {
    paint,
    looks,
    fit: (i) => fits[i],
    view: () => ({ still, turn: angle(), closeUp: zoom }),
    reset: () => {
      still = true
      turn = 0
    },
    actions: {
      shades: () => {
        const look = looks[s.artist]
        look.glasses = !look.glasses
        drawer.querySelector('[data-id=shades]').setAttribute('aria-pressed', String(look.glasses))
        save()
      },
      undye: () => {
        const look = looks[s.artist],
          d = artists[s.artist]
        look.colors[look.fit] = palette(d.fits[look.fit])
        look.glasses = !!d.shade
        save()
        refresh()
      },
      wear: (i) => {
        looks[s.artist].fit = i
        fits[s.artist] = i
        try {
          localStorage.setItem(key, JSON.stringify(fits))
        } catch {}
        refresh()
      },
      portrait: () => {
        zoom = !zoom
        refresh()
      },
      stance: () => {
        still = !still
        turn = 0
        refresh()
      },
    },
  }
}
