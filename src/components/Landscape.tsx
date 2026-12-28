import { useEffect, useRef } from 'react'

export default function Landscape() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!.getContext('2d')!
    let seed = 481
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const w = 2400,
      h = 410
    const sky = c.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#b3dfd3')
    sky.addColorStop(0.66, '#f4f3d8')
    sky.addColorStop(1, '#a5d9c8')
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#fffada'
    c.beginPath()
    c.arc(1810, 134, 75, 0, Math.PI * 2)
    c.fill()
    function ridge(nodes: number[], color: string, rough: number, trees: number) {
      const points: number[] = []
      function split(a: number, b: number, ya: number, yb: number) {
        if (b - a < 2) {
          points[a] = ya
          return
        }
        const m = Math.floor((a + b) / 2)
        const y = (ya + yb) * 0.5 + rough * (random() - 0.5) * Math.pow(b - a, 0.72)
        split(a, m, ya, y)
        split(m, b, y, yb)
      }
      nodes.slice(1).forEach((n, i) => split(i * 100, (i + 1) * 100, nodes[i], n))
      const grad = c.createLinearGradient(0, Math.min(...nodes), 0, Math.max(...nodes) + 45)
      grad.addColorStop(0, color)
      grad.addColorStop(1, color + '66')
      c.fillStyle = grad
      points.forEach((y, x) => {
        c.fillRect(x, y, 1, h - y)
        if (trees && random() < 0.55) {
          const size = trees * (0.18 + random() ** 3) * Math.max(0.15, (x - 1750) / 620)
          c.fillRect(x, y - size, 1, size + 4)
          for (let j = 2; j < size; j += 1.5) {
            const width = j * (0.04 + 0.13 * random())
            c.fillRect(x - width, y - size + j, width * 2, 2)
          }
        }
      })
    }
    ridge(
      [
        300, 290, 280, 250, 240, 270, 240, 230, 227, 236, 199, 183, 154, 187, 143, 102, 151, 177, 218,
        189, 139, 96, 135, 87, 120,
      ],
      '#8ac7b7',
      1.35,
      0,
    )
    ridge(
      [
        300, 290, 280, 250, 240, 270, 240, 230, 227, 236, 220, 210, 199, 170, 183, 210, 227, 246, 204,
        164, 183, 137, 103, 135, 84,
      ],
      '#61ab9e',
      1.1,
      3,
    )
    ridge(
      [
        330, 320, 324, 310, 310, 280, 240, 220, 220, 250, 232, 257, 251, 240, 224, 246, 269, 293, 264,
        246, 210, 193, 179, 140, 154,
      ],
      '#368f83',
      0.9,
      12,
    )
    ridge(
      [
        390, 370, 360, 350, 330, 320, 342, 330, 314, 280, 260, 253, 272, 280, 316, 346, 352, 326, 314,
        287, 278, 251, 223, 210, 164,
      ],
      '#12695f',
      0.64,
      34,
    )
    ridge(
      [
        401, 409, 400, 401, 404, 394, 374, 378, 356, 354, 348, 327, 350, 366, 383, 400, 410, 417, 371,
        365, 347, 312, 301, 260, 231,
      ],
      '#064941',
      0.54,
      80,
    )
    for (const [x, y, s] of [
      [1510, 58, 15],
      [1570, 85, 10],
      [1620, 43, 12],
      [2020, 62, 9],
      [2060, 52, 6],
    ]) {
      c.strokeStyle = '#245957'
      c.lineWidth = 2.5
      c.beginPath()
      c.moveTo(x - s, y - s * 0.4)
      c.quadraticCurveTo(x - 4, y - 5, x, y + 3)
      c.quadraticCurveTo(x + 6, y - 5, x + s, y - s * 0.5)
      c.stroke()
    }
    const pixels = c.getImageData(0, 0, w, h)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const noise = (random() - 0.5) * 20
      for (let j = 0; j < 3; j++) pixels.data[i + j] += noise
    }
    c.putImageData(pixels, 0, 0)
  }, [])
  return <canvas width="2400" height="410" ref={ref} aria-hidden />
}
