// Draw the same five bars as the browser wordmark into a 32-bit Windows icon.
const fs = require('node:fs')
const n = 64,
  length = 40 + n * n * 4 + (n * n) / 8
const data = Buffer.alloc(22 + length)
data.writeUInt16LE(1, 2)
data.writeUInt16LE(1, 4)
data[6] = n
data[7] = n
data[10] = 1
data[12] = 32
data.writeUInt32LE(length, 14)
data.writeUInt32LE(22, 18)
data.writeUInt32LE(40, 22)
data.writeUInt32LE(n, 26)
data.writeUInt32LE(n * 2, 30)
data.writeUInt16LE(1, 34)
data.writeUInt16LE(32, 36)
data.writeUInt32LE(n * n * 4, 42)
for (let y = 0; y < n; y++)
  for (let x = 0; x < n; x++) {
    const k = 62 + ((n - 1 - y) * n + x) * 4,
      px = x - 31.5,
      py = y - 31.5
    if (Math.hypot(Math.max(0, Math.abs(px) - 17), Math.max(0, Math.abs(py) - 17)) > 14.5) continue
    const bar = [-2, -1, 0, 1, 2].some(
      (i) => Math.abs(px + 0.26 * py - i * 10) < 3.12 && Math.abs(py) < 22 - 7 * Math.abs(i),
    )
    data.set(bar ? [42, 171, 255, 255] : [24, 19, 17, 255], k)
  }
fs.writeFileSync('Studio.ico', data)
