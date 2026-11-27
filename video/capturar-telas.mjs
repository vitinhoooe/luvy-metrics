// Captura as telas da PRÉVIA do app (dados de exemplo) em 2x e salva a posição de cada elemento
// que o vídeo-tour vai destacar. Precisa do app rodando em localhost:3000.
// Uso: node capturar-telas.mjs            (captura tudo)
//      node capturar-telas.mjs descobrir /previa/vender   (lista os blocos da página)
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs'

const CHROME = 'node_modules/.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64/chrome-headless-shell.exe'
const BASE = 'http://localhost:3000'
const PORTA = 9333

// id → página, altura da janela e blocos (seletor CSS) que o vídeo usa
export const TELAS = {
  hoje: { url: '/previa', h: 900 },
  vender: { url: '/previa/vender', h: 900 },
  loja: { url: '/previa-loja', h: 1700 },
  produto: { url: '/previa/produto', h: 900 },
  pedidos: { url: '/previa/pedidos', h: 900 },
  repor: { url: '/previa/repor', h: 900 },
  historico: { url: '/previa/vendas/historico', h: 2900 },
  atendente: { url: '/previa/atendente', h: 900 },
  importar: { url: '/previa/importar', h: 900 },
  ajuda: { url: '/previa/ajuda', h: 900 },
  clientes: { url: '/previa/clientes', h: 900 },
  fornecedores: { url: '/previa/fornecedores', h: 900 },
  landing: { url: '/', h: 900, so: true, inteira: true },
}

const CSS_LIMPO = `
  .lv-ativar-alerta, [class*="toast"], [class*="Toast"], nextjs-portal { display: none !important; }
  *, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; transition: none !important; }
  ::-webkit-scrollbar { display: none; }`

const espera = (ms) => new Promise((r) => setTimeout(r, ms))

async function conectar() {
  const chrome = spawn(CHROME, [`--remote-debugging-port=${PORTA}`, '--headless', '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' })
  let alvo
  for (let i = 0; i < 50 && !alvo; i++) {
    await espera(200)
    try { alvo = (await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json()).find((t) => t.type === 'page') } catch {}
  }
  const ws = new WebSocket(alvo.webSocketDebuggerUrl)
  await new Promise((r) => ws.addEventListener('open', r))
  let id = 0
  const pend = new Map()
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } })
  const cmd = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, (m) => (m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id: i, method, params })) })
  return { cmd, fim: () => { ws.close(); chrome.kill() } }
}

async function abrir(cmd, url, h) {
  await cmd('Emulation.setDeviceMetricsOverride', { width: 1440, height: h, deviceScaleFactor: 2, mobile: false })
  await cmd('Page.navigate', { url: BASE + url })
  await espera(3500)
  await cmd('Runtime.evaluate', { expression: `(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(CSS_LIMPO)}; document.head.appendChild(s); document.querySelectorAll('.reveal').forEach(e => e.classList.add('in')); document.querySelectorAll('*').forEach(e => { if (getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().bottom > innerHeight - 160 && e.getBoundingClientRect().left > 900) e.style.display = 'none' }) })()` })
  await cmd('Runtime.evaluate', { expression: `[...document.querySelectorAll('button')].find(b => /Tenho 18/.test(b.textContent))?.click()` })
  await espera(900)
}

const { cmd, fim } = await conectar()
await cmd('Page.enable')
await cmd('Runtime.enable')
try {
  if (process.argv[2] === 'ajuda') {
    // prints da Central de Ajuda (public/ajuda/*.webp): tela de 1400x984 em 1x, ou só um bloco (sel)
    const AJUDA = {
      vender: { url: '/previa/vender' },
      'primeiros-passos': { url: '/previa/conta-nova?feitos=produtos' },
      compartilhar: { url: '/previa/vitrine', sel: '.lv-share' },
    }
    const so = process.argv[3]
    for (const [id, t] of Object.entries(AJUDA)) {
      if (so && so !== id) continue
      await cmd('Emulation.setDeviceMetricsOverride', { width: 1400, height: 984, deviceScaleFactor: 1, mobile: false })
      await cmd('Page.navigate', { url: BASE + t.url })
      await espera(3500)
      await cmd('Runtime.evaluate', { expression: `(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(CSS_LIMPO)} + ' .lv-ativar-alerta{display:none!important}'; document.head.appendChild(s) })()` })
      await espera(600)
      let opc = { format: 'png' }
      if (t.sel) {
        const r = (await cmd('Runtime.evaluate', { returnByValue: true, expression: `(() => { const e = document.querySelector(${JSON.stringify(t.sel)}); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height } })()` })).result.value
        opc = { format: 'png', captureBeyondViewport: true, clip: { ...r, scale: 1400 / r.width } }
      }
      const shot = await cmd('Page.captureScreenshot', opc)
      writeFileSync(`out/ajuda-${id}.png`, Buffer.from(shot.data, 'base64'))
      console.log('ok', id)
    }
  } else if (process.argv[2] === 'descobrir') {
    await abrir(cmd, process.argv[3], Number(process.argv[4] ?? 900))
    const r = await cmd('Runtime.evaluate', { returnByValue: true, expression: `[...document.querySelectorAll('main [class], .lv-main [class], [class^="vt-"], [class*=" vt-"]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 140 && r.height > 40 }).slice(0, 80).map(e => { const r = e.getBoundingClientRect(); return e.tagName.toLowerCase() + '.' + String(e.className).split(' ').join('.') + ' ' + [r.x, r.y, r.width, r.height].map(Math.round).join(',') })` })
    console.log(r.result.value.join('\n'))
  } else {
    mkdirSync('public/tour', { recursive: true })
    const so = process.argv[2]
    for (const [id, t] of Object.entries(TELAS)) {
      if (so ? so !== id : t.so) continue
      await abrir(cmd, t.url, t.h)
      let opc = { format: 'png' }
      if (t.inteira) {
        // rola até o fim para disparar as animações de entrada, depois fotografa a página toda
        await cmd('Runtime.evaluate', { awaitPromise: true, expression: `(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)) } scrollTo(0, 0); document.querySelectorAll('.reveal').forEach(e => e.classList.add('in')) })()` })
        await espera(1500)
        const alt = (await cmd('Runtime.evaluate', { returnByValue: true, expression: 'document.documentElement.scrollHeight' })).result.value
        opc = { format: 'jpeg', quality: 70, captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: alt, scale: 1 } }
      }
      const shot = await cmd('Page.captureScreenshot', opc)
      writeFileSync(t.inteira ? `out/${id}.jpg` : `public/tour/${id}.png`, Buffer.from(shot.data, 'base64'))
      console.log('ok', id)
    }
  }
} finally { fim() }
