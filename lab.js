const ink = '#131315', paper = '#fff5df', orange = '#ff5426'
const { PI, cos, sin, exp, min, max } = Math
const clamp = v => max(0, min(1, v))
const ease = v => v * v * (3 - 2 * v)

function ellipse(g, color, x, y, a, b, angle = 0, weight = 0) {
  g.beginPath()
  g.ellipse(x, y, a, b, angle, 0, 2 * PI)
  if (weight) {
    g.strokeStyle = color
    g.lineWidth = weight
    g.stroke()
  } else {
    g.fillStyle = color
    g.fill()
  }
}
function rect(g, color, x, y, w, h, radius = 0) {
  g.fillStyle = color
  if (!radius) return g.fillRect(x, y, w, h)
  g.beginPath()
  g.roundRect(x, y, w, h, radius)
  g.fill()
}
function gradient(g, x, y, dx, dy, ...colors) {
  const fill = g.createLinearGradient(x, y, dx, dy)
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color))
  return fill
}
function glow(g, color, x, y, a, b) {
  g.save()
  g.translate(x, y)
  g.scale(a, b)
  const fill = g.createRadialGradient(0, 0, 0, 0, 0, 1)
  fill.addColorStop(0, color)
  fill.addColorStop(1, color.slice(0, 7) + '00')
  rect(g, fill, -1, -1, 2, 2)
  g.restore()
}

// Custom drawn letters are independent so the wave can ripple through each face.
const letters = [
  'M-109 115V-115H-38L0 -15L38 -115H109V115H51V-2L21 72H-21L-51 -2V115Z',
  'M0 -119C140 -119 140 119 0 119C-140 119 -140 -119 0 -119M0 -57C-53 -57 -53 57 0 57C53 57 53 -57 0 -57',
  'M-109 -115H-39L0 34L39 -115H109L39 115H-39Z',
  'M-83 -115H83V-59H-19V-28H75V26H-19V59H83V115H-83Z'
].map(d => new Path2D(d))

function motion(g, height, t, px, py, name, orange) {
  rect(g, orange, 0, 0, 1000, height)
  g.translate(500, height / 2)
  g.scale(.91, .86 * height / 650)
  g.lineJoin = 'round'
  const beat = t * 1.44
  const phase = 1.14 * cos(beat) + px * .3
  g.translate(24 * phase, 7)
  // The visitor's own word is drawn locally. Keep complex scripts joined.
  if (name) {
    const text=name.toUpperCase()
    g.font='900 275px Inter, sans-serif'
    g.textAlign='center'
    g.textBaseline='alphabetic'
    const box=g.measureText(text)
    const cap=(box.actualBoundingBoxAscent+box.actualBoundingBoxDescent)||212
    const y=(box.actualBoundingBoxAscent-box.actualBoundingBoxDescent)*.5
    const scale=min(1.36,880/max(10,box.width))
    const tall=min(1.30,240/cap,scale*1.9)
    const deep=.64+.36*min(1,scale)
    for(let k=17;k>=0;k--){
      const z=k/17
      g.save()
      g.translate((z-.5)*120*phase, (z-.5)*deep*(155+27*py)+14*sin(beat*1.4+z))
      g.rotate(-.15*phase+.13*z*sin(beat))
      g.scale(scale*(.96-.12*z),tall*(1+.12*cos(beat*2+z)))
      g.lineWidth=10
      g.strokeStyle=ink
      g.strokeText(text,0,y)
      g.fillStyle=k===0?paper:ink
      g.fillText(text,0,y)
      if(k){
        g.strokeStyle=orange
        g.lineWidth=2.4
        g.strokeText(text,0,y)
      }
      g.restore()
    }
    return
  }
  const steps = 16
  for (let k = steps; k >= 0; k--) {
    const z = k / steps
    g.save()
    g.translate((z - .5) * (120 * phase), (z - .5) * (171 + 25 * sin(beat) + 27 * py))
    g.rotate(-.134 * phase + .04 * sin(beat + z))
    g.scale(.93 - .15 * z, 1 - .08 * z)
    for (let i = 0; i < 4; i++) {
      g.save()
      const angle = beat * 1.8 - i * 1.43 - z * 2
      const bounce = .5 * (1 + sin(angle))
      g.translate([-307,-83,125,316][i], 14 - 28 * bounce)
      g.scale(1, 1.02 + .19 * bounce)
      g.strokeStyle = ink
      g.lineWidth = 11
      g.stroke(letters[i])
      g.fillStyle = k === 0 ? paper : ink
      g.fill(letters[i], 'evenodd')
      if (k) {
        g.lineWidth = 2.8
        g.strokeStyle = orange
        g.stroke(letters[i])
      }
      g.restore()
    }
    g.restore()
  }
}

function lamp(g, i, px, py) {
  const palettes = [
    ['#ffd298', '#ff581e', '#e9350b', '#961003', '#480702'],
    ['#dadbff', '#6065ec', '#4044d1', '#1c1c92', '#0a0b37'],
    ['#fcf5d3', '#d2df77', '#81964a', '#365119', '#1b260a']
  ]
  const [hot, base, mid, dark, shade] = palettes[i]
  // Cast light, contact shadow and cord.
  glow(g, '#2a191471', 111, 307, 245, 38)
  glow(g, '#160905d5', 12, 304, 115, 23)
  g.beginPath()
  g.moveTo(30, 297)
  g.bezierCurveTo(112, 275, 203, 334, 317, 283)
  g.strokeStyle = '#342f2d'
  g.lineWidth = 3
  g.stroke()
  ellipse(g, shade, 0, 300, 74, 11)
  const neck = i === 0 ? 34 : i === 1 ? 16 : 56
  const rim = i === 0 ? 146 : i === 1 ? 122 : 166
  g.fillStyle = gradient(g, -74, 0, 74, 0, mid, base, mid, dark, shade, dark)
  g.beginPath()
  g.moveTo(-neck, 88)
  g.lineTo(-74, 300)
  g.bezierCurveTo(-73, 312, 73, 312, 74, 300)
  g.lineTo(neck, 88)
  g.closePath()
  g.fill()
  g.save()
  g.clip()
  glow(g, '#ffdfbfe8', -38 + 10 * px, 163, 38, 159)
  glow(g, '#fff4c3ff', 4, 155, 74, 95)
  g.restore()
  ellipse(g, shade, 0, 150, rim, 11)
  ellipse(g, hot, 0, 150, rim * .95, 8)
  glow(g, '#fff2c3aa', -23, 152, 168, 31)
  const reflection = -62 + 18 * px
  const dome = g.createRadialGradient(reflection, 30 + 15 * py, 1, -32, 21, 210)
  ;[hot, base, mid, dark, shade].forEach((color, n) => dome.addColorStop(n / 4, color))
  g.fillStyle = dome
  g.beginPath()
  g.moveTo(-rim, 150)
  if (i === 0) g.bezierCurveTo(-rim, -52, rim, -52, rim, 150)
  if (i === 1) {
    g.lineTo(-rim, 65)
    g.bezierCurveTo(-rim, -25, rim, -25, rim, 65)
    g.lineTo(rim, 150)
  }
  if (i === 2) {
    g.lineTo(-60, 3)
    g.quadraticCurveTo(0, -7, 60, 3)
    g.lineTo(rim, 150)
  }
  g.quadraticCurveTo(0, 163, -rim, 150)
  g.fill()
  g.save()
  g.clip()
  glow(g, '#ffc494c8', 0, 163, 243, 22)
  ellipse(g, '#ffffff8c', reflection, 27 + 10 * py, 25, 7, -.52)
  ellipse(g, '#ffffff73', reflection - 25, 46 + 10 * py, 6, 3, -.7)
  g.restore()
}

const slideTime = 4.3, travelTime = .76

function web(g, h, t, px, py) {
  rect(g, '#beb9b2', 0, 0, 1000, h)
  const size = min(.87, h / 700)
  g.translate(500 + 6 * px, h / 2 + 5 * py)
  g.scale(size, size)
  g.translate(-500, -278)
  glow(g, '#2b201dad', 549, 550, 662, 64)
  rect(g, '#fdfbf6', 0, 0, 1000, 556, 20)
  g.clip()
  rect(g, '#222223', 0, 0, 1000, 42)
  for (let i = 0; i < 3; i++) ellipse(g, '#c2bdb7', 24 + i * 18, 21, 5.5, 5.5)
  rect(g, '#414142', 345, 11, 310, 20, 6)
  const text = (str, x, y, size, weight = 540, spacing = 0, color = ink) => {
    g.font = weight + ' ' + size + 'px Inter, sans-serif'
    g.letterSpacing = spacing + 'px'
    g.fillStyle = color
    g.fillText(str, x, y)
  }
  text('Forma', 40, 97, 40, 720, -2.6)
  g.save()
  g.translate(162, 74)
  g.rotate(t * .6)
  for (let j = 0; j < 4; j++) {
    rect(g, ink, -9, -1.4, 18, 2.8)
    g.rotate(PI / 4)
  }
  g.restore()
  text('Lighting', 383, 91, 19)
  text('Objects', 509, 91, 19)
  text('About', 632, 91, 19)
  text('Bag (0)', 897, 91, 19)
  rect(g, '#262626', 42, 122, 916, 1)
  const cycle = t / slideTime
  const index = Math.floor(cycle) % 3
  const mix = ease(clamp(1 - (1 - cycle % 1) * slideTime / travelTime))
  const stage = (i, offset) => {
    g.save()
    g.translate(offset, 0)
    g.beginPath()
    g.rect(0, 123, 1000, 433)
    g.clip()
    rect(g, gradient(g, 0, 123, 0, 556, '#fdfbf6', '#f1eee7', '#e5e1d9'), 0, 123, 1000, 433)
    text('TABLE LIGHT    /    0' + (i + 1), 46, 220, 18, 590, 1.6)
    text(['Dome', 'Bell', 'Cone'][i], 37, 360, 148, 540, -8.5)
    rect(g, ink, 46, 401, 192, 59, 30)
    text('View light', 72, 438, 21, 540, -.55, paper)
    text('↗', 190, 439, 24, 530, 0, paper)
    g.translate(728 + 9 * px, 180)
    lamp(g, i, px, py)
    g.restore()
  }
  stage(index, -1000 * mix)
  if (mix > 0) stage((index + 1) % 3, 1000 * (1 - mix))
  for (let i = 0; i < 3; i++) rect(g, (index + Math.round(mix)) % 3 === i ? ink : '#bfbdb7', 46 + i * 43, 519, 39, 4)
}

function sound(g, h, t, px, py) {
  rect(g, '#141313', 0, 0, 1000, h)
  g.scale(1, h / 650)
  const beat = t * 1.55
  const center = .5 + .11 * px + .06 * sin(beat * .55)
  glow(g, '#fc381128', center * 1000, 290, 480, 275)
  for (let i = 0; i < 71; i++) {
    const x = 45 + i * 13
    const color = i % 10 === 0 ? '#fff4dc' : '#79726d'
    const width = i % 10 === 0 ? 2.5 : 1.2
    const length = i % 10 === 0 ? 14 : 6
    rect(g, color, x, 42, width, length)
    rect(g, color, x, 608 - length, width, length)
  }
  const stroke = gradient(g, 0, 70, 0, 550, '#fff2d7', '#ff9a56', '#ff481c', '#ffd6aa', '#ff5524')
  const n = 64
  for (let k = 0; k < n; k++) {
    const v = k / (n - 1)
    const z = (v - .5) * 2
    const roll = cos(z * 4.2 + beat)
    const base = 394 + 178 * z
    const gain = (156 + 40 * py) * (1 - z ** 2 * .7)
    g.beginPath()
    for (let j = 0; j <= 170; j++) {
      const u = j / 170
      const x = 500 + (u - .5) * (790 + 126 * z)
      const delta = (u - center + .08 * roll)
      const env = exp(-18 * delta * delta) * sin(u * PI)
      const swell = sin(21 * u + z * 3.6 + beat) + .35 * cos(42 * u - z * 6 + beat)
      const raw = base - gain * env * (.96 + .67 * swell) + 20 * sin(11 * u - z * 2 - beat) * sin(u * PI)
      const y = raw < 127 ? 127 - 57 * Math.tanh((127 - raw) / 57) : raw
      g.lineTo(x, y)
    }
    g.strokeStyle = k % 13 ? stroke : paper
    g.lineWidth = k % 13 ? 1.65 : 2.7
    g.globalAlpha = .84 - .28 * z * z
    g.stroke()
  }
}

export function mountLab(canvas, options = {}) {
  const g = canvas.getContext('2d', {alpha: false})
  const scenes = [motion, web, sound]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let word = '', hue = orange
  let mode = 0, frame = 0, time = 0, last = 0
  let paused = options.paused ?? reduced.matches
  let visible = false, disposed = false
  let tx = 0, ty = 0, x = 0, y = 0
  function paint() {
    if (disposed || !canvas.width) return
    const scale = canvas.width / 1000
    g.save()
    g.scale(scale, scale)
    scenes[mode](g, canvas.height / scale, time, x, y, word, hue)
    g.restore()
  }
  function tick(now) {
    // Cap redraws on high refresh displays.
    if (last && now - last < 15) {
      frame = requestAnimationFrame(tick)
      return
    }
    const dt = last ? min(.1, (now - last) * .001) : 0
    last = now
    time += dt
    const f = 1 - exp(-7 * dt)
    x += (tx - x) * f
    y += (ty - y) * f
    paint()
    frame = requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(frame)
    last = 0
    if (!disposed && !paused && visible && !document.hidden) frame = requestAnimationFrame(tick)
  }
  function resize() {
    if (disposed) return
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    const ratio = min(devicePixelRatio, 2, 1600 / w)
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    paint()
  }
  function move(e) {
    const box = canvas.getBoundingClientRect()
    tx = 2 * clamp((e.clientX - box.left) / box.width) - 1
    ty = 2 * clamp((e.clientY - box.top) / box.height) - 1
  }
  function reset() { tx = ty = 0 }
  function advance() {
    if (mode !== 1 || disposed) return
    if (paused) {
      time = (Math.floor(time / slideTime) + 1) * slideTime
      paint()
      return
    }
    time += max(0, slideTime - travelTime - time % slideTime)
  }
  const watch = new ResizeObserver(resize)
  watch.observe(canvas)
  const observer = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting
    sync()
  })
  observer.observe(canvas)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('click', advance)
  canvas.addEventListener('pointerdown', move)
  canvas.addEventListener('pointerleave', reset)
  canvas.addEventListener('pointercancel', reset)
  document.addEventListener('visibilitychange', sync)
  document.fonts.ready.then(paint)
  resize()
  return {
    personalize(name, color) {
      word = name
      hue = color
      if(mode === 0)paint()
    },
    setMode(index) {
      if (disposed || !Number.isInteger(+index) || !scenes[index] || mode === +index) return
      mode = +index
      time = x = y = 0
      paint()
    },
    setPaused(value) {
      paused = value
      sync()
    },
    destroy() {
      disposed = true
      sync()
      watch.disconnect()
      observer.disconnect()
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('click', advance)
      canvas.removeEventListener('pointerdown', move)
      canvas.removeEventListener('pointerleave', reset)
      canvas.removeEventListener('pointercancel', reset)
      document.removeEventListener('visibilitychange', sync)
    }
  }
}
