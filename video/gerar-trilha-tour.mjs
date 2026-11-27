// Trilha ORIGINAL do tour do produto (sintetizada aqui): public/trilha-tour.wav — mesma base da trilha do tutorial, 84 s.
// Leve e alegre: pop/lo-fi em tom maior, 120 BPM (1 batida = 15 quadros a 30 fps), 45 s.
// Estrutura casada com o vídeo: abertura 0–4 s, 6 passos de 6 s (4–40 s) com um "plim" em cada,
// final 40–45 s resolvendo num acorde aberto. Piano elétrico (FM), pad quente, baixo, batida suave,
// arpejo em pluck e reverb (Schroeder) para encorpar.
// Uso: node gerar-trilha-tutorial.mjs
import { writeFileSync, mkdirSync } from 'node:fs'

const SR = 44100, BPM = 120, DUR = 84
const N = SR * DUR
const L = new Float32Array(N), R = new Float32Array(N)
const VL = new Float32Array(N), VR = new Float32Array(N) // envio para o reverb
const beat = 60 / BPM, bar = beat * 4
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12)
let semente = 2026
const rnd = () => ((semente = (semente * 16807) % 2147483647) / 2147483647) * 2 - 1

function add(t0, dur, fn, gl = 1, gr = 1, rev = 0) {
  const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR)
  for (let i = 0; i < n; i++) {
    const k = i0 + i
    if (k < 0 || k >= N) continue
    const v = fn(i / SR)
    L[k] += v * gl; R[k] += v * gr
    if (rev) { VL[k] += v * gl * rev; VR[k] += v * gr * rev }
  }
}
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d))
const TAU = Math.PI * 2

// progressão alegre: Cmaj9 – Am7 – Fmaj7 – G6sus (um acorde por compasso de 2 s)
const ACORDES = [[48, 55, 59, 62, 64], [45, 52, 55, 60, 64], [41, 48, 52, 57, 60], [43, 50, 55, 57, 62]]
const BAIXO = [36, 33, 29, 31]
const CORTES = [4, 12.5, 21, 29.5, 35.5, 44, 52.5, 66, 72]   // início de cada capítulo (s)
const compassos = Math.ceil(DUR / bar)

// piano elétrico: FM com índice que decai (timbre de sino/Rhodes)
const ep = (f, vel = 1) => (x) => {
  const idx = 2.2 * Math.exp(-x * 6) + 0.3
  return env(x, 0.004, 0.9) * 0.05 * vel * Math.sin(TAU * f * x + idx * Math.sin(TAU * f * x))
}
// pluck (Karplus simplificado: senoide com harmônicos que caem rápido)
const pluck = (f, vel = 1) => (x) => env(x, 0.002, 0.22) * 0.035 * vel * (Math.sin(TAU * f * x) + 0.4 * Math.exp(-x * 14) * Math.sin(TAU * 2 * f * x) + 0.2 * Math.exp(-x * 20) * Math.sin(TAU * 3 * f * x))

for (let c = 0; c < compassos; c++) {
  const t = c * bar
  if (t >= DUR) break
  const ac = ACORDES[c % 4]
  const final = t >= 78
  const intro = t < 4
  const batida = !intro && !final

  // pad quente (com leve abre/fecha de volume no tempo: "respira" com o bumbo)
  ac.forEach((m, k) => {
    const f = midi(m + 12)
    add(t, bar + 0.5, (x) => {
      const e = Math.min(1, x / 0.5) * Math.min(1, (bar + 0.5 - x) / 0.6)
      const pump = batida ? 0.55 + 0.45 * Math.min(1, ((x % beat) / beat) * 2.2) : 1
      return e * pump * 0.018 * (Math.sin(TAU * f * x) + 0.35 * Math.sin(TAU * f * 1.003 * x) + 0.2 * Math.sin(TAU * 2 * f * x))
    }, k % 2 ? 0.75 : 1, k % 2 ? 1 : 0.75, 0.5)
  })

  // piano elétrico: acorde no tempo 1 e uma "resposta" no 3,5
  if (!final) {
    ac.slice(1).forEach((m, k) => add(t + k * 0.012, 1.8, ep(midi(m + 12), 1), k % 2 ? 0.8 : 1, k % 2 ? 1 : 0.8, 0.35))
    ac.slice(2).forEach((m, k) => add(t + beat * 2.5 + k * 0.01, 1.2, ep(midi(m + 12), 0.6), 1, 1, 0.35))
  }

  if (batida) {
    for (let bt = 0; bt < 4; bt++) {
      const tb = t + bt * beat
      // bumbo suave (no 1 e no 3; no 2,5 em compassos ímpares)
      if (bt === 0 || bt === 2) add(tb, 0.3, (x) => env(x, 0.002, 0.08) * 0.42 * Math.sin(TAU * (52 + 70 * Math.exp(-x * 35)) * x))
      if (bt === 1 && c % 2) add(tb + beat / 2, 0.3, (x) => env(x, 0.002, 0.07) * 0.3 * Math.sin(TAU * (52 + 70 * Math.exp(-x * 35)) * x))
      // palma com corpo (2 e 4), com reverb
      if (bt === 1 || bt === 3) add(tb, 0.25, (x) => env(x, 0.002, 0.045) * 0.11 * rnd() * (0.6 + 0.4 * Math.sin(TAU * 1200 * x)), 1, 1, 0.4)
      // shaker em semicolcheias com swing
      for (let h = 0; h < 4; h++) {
        const sw = h % 2 ? 0.022 : 0
        add(tb + h * beat / 4 + sw, 0.06, (x) => env(x, 0.004, 0.018) * (h % 2 ? 0.03 : 0.022) * rnd(), h % 2 ? 0.7 : 1, h % 2 ? 1 : 0.7)
      }
      // baixo: nota do acorde no 1, quinta no 2,5, oitava no 4
      const fb = midi(BAIXO[c % 4] + 12)
      const notas = bt === 0 ? [fb, beat * 1.4] : bt === 1 ? [fb * 1.5, beat * 0.45] : bt === 3 ? [fb * 2, beat * 0.4] : null
      if (notas) {
        const off = bt === 1 ? beat / 2 : 0
        add(tb + off, notas[1], (x) => env(x, 0.006, 0.35) * 0.2 * (Math.sin(TAU * notas[0] * x) + 0.25 * Math.sin(TAU * notas[0] * 2 * x)) * Math.min(1, (notas[1] - x) / 0.04))
      }
    }
    // arpejo em pluck (sobe e desce), mais presente a partir do 2º passo
    if (t >= 10) {
      const ordem = [0, 2, 4, 3, 1, 3, 4, 2]
      ordem.forEach((o, k) => {
        const m = ac[Math.min(o, ac.length - 1)] + 24
        add(t + k * beat / 2, 0.5, pluck(midi(m), k % 4 === 0 ? 1 : 0.7), k % 2 ? 0.55 : 1, k % 2 ? 1 : 0.55, 0.45)
      })
    }
  }
}

// "plim" no começo de cada passo (glockenspiel: parciais de sino) + respiro leve antes
CORTES.forEach((tc, i) => {
  const nota = [76, 79, 81, 79, 83, 81, 84, 83, 86][i]
  const f = midi(nota)
  add(tc, 1.6, (x) => env(x, 0.001, 0.45) * 0.06 * (Math.sin(TAU * f * x) + 0.45 * Math.sin(TAU * f * 2.756 * x) * Math.exp(-x * 4) + 0.25 * Math.sin(TAU * f * 5.404 * x) * Math.exp(-x * 8)), 0.85, 1, 0.6)
  add(tc - 0.6, 0.6, (x) => (x / 0.6) ** 2 * 0.018 * rnd(), 1, 1, 0.3)
})

// final: acorde aberto de Cmaj9 tocando junto e ecoando
const FINAL = [48, 55, 60, 64, 67, 71, 74]
FINAL.forEach((m, k) => add(78 + k * 0.05, 6, ep(midi(m + (k > 2 ? 0 : 12)), 1.2), k % 2 ? 0.7 : 1, k % 2 ? 1 : 0.7, 0.6))
add(78, 1.8, (x) => env(x, 0.001, 0.5) * 0.06 * (Math.sin(TAU * midi(88) * x) + 0.4 * Math.sin(TAU * midi(88) * 2.756 * x) * Math.exp(-x * 4)), 1, 0.85, 0.7)

// ---------- reverb (Schroeder: 4 pentes em paralelo + 2 passa-tudo) ----------
function reverb(entrada) {
  const saida = new Float32Array(N)
  const pentes = [1557, 1617, 1491, 1422].map((d) => ({ d, b: new Float32Array(d), i: 0, g: 0.8, lp: 0 }))
  for (let n = 0; n < N; n++) {
    let s = 0
    for (const p of pentes) {
      const y = p.b[p.i]
      p.lp = y * 0.7 + p.lp * 0.3 // amortecimento dos agudos
      p.b[p.i] = entrada[n] + p.lp * p.g
      p.i = (p.i + 1) % p.d
      s += y
    }
    saida[n] = s * 0.25
  }
  for (const [d, g] of [[225, 0.5], [556, 0.5]]) {
    const buf = new Float32Array(d); let i = 0
    for (let n = 0; n < N; n++) {
      const bv = buf[i], x = saida[n]
      const y = -x + bv
      buf[i] = x + bv * g
      i = (i + 1) % d
      saida[n] = y
    }
  }
  return saida
}
const RL = reverb(VL), RR = reverb(VR)
for (let n = 0; n < N; n++) { L[n] += RL[n] * 0.5; R[n] += RR[n] * 0.5 }

// leve compressão (tanh), fade e normalização
let pico = 0
for (let n = 0; n < N; n++) {
  const t = n / SR
  const f = Math.min(1, t / 0.8) * Math.min(1, (DUR - t) / 1.2)
  L[n] = Math.tanh(L[n] * 1.4) * f; R[n] = Math.tanh(R[n] * 1.4) * f
  pico = Math.max(pico, Math.abs(L[n]), Math.abs(R[n]))
}
const ganho = 0.9 / pico
const dados = Buffer.alloc(N * 4)
for (let n = 0; n < N; n++) {
  dados.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[n] * ganho)) * 32767), n * 4)
  dados.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[n] * ganho)) * 32767), n * 4 + 2)
}
const cab = Buffer.alloc(44)
cab.write('RIFF', 0); cab.writeUInt32LE(36 + dados.length, 4); cab.write('WAVE', 8)
cab.write('fmt ', 12); cab.writeUInt32LE(16, 16); cab.writeUInt16LE(1, 20); cab.writeUInt16LE(2, 22)
cab.writeUInt32LE(SR, 24); cab.writeUInt32LE(SR * 4, 28); cab.writeUInt16LE(4, 32); cab.writeUInt16LE(16, 34)
cab.write('data', 36); cab.writeUInt32LE(dados.length, 40)
mkdirSync('public', { recursive: true })
writeFileSync('public/trilha-tour.wav', Buffer.concat([cab, dados]))
console.log('public/trilha-tour.wav pronto,', DUR, 's,', BPM, 'BPM')
