import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
const TARGET = 'https://weibo.com'

const root = resolve(fileURLToPath(import.meta.url), '..')

let manualCookie = ''
try {
  manualCookie = readFileSync(resolve(root, 'cookie.txt'), 'utf8').trim()
  if (manualCookie) console.log('[weibo] 已加载 cookie.txt，优先使用手动登录态')
} catch {}

let visitorCookie = ''
let fetching = null

async function fetchVisitorCookie() {
  const res = await fetch(
    'https://passport.weibo.com/visitor/genvisitor2?cb=cb&ver=20250916&from=weibo&webdriver=false',
    { headers: { 'User-Agent': UA, Referer: 'https://weibo.com/' } }
  )
  const text = await res.text()
  const m = text.match(/\{[\s\S]*\}/)
  if (!m) throw new Error('返回异常: ' + text.slice(0, 120))
  const json = JSON.parse(m[0])
  if (!json.data?.sub) throw new Error('未返回访客数据')
  visitorCookie = `SUB=${json.data.sub}; SUBP=${json.data.subp}`
  console.log('[weibo] 已自动获取微博访客 Cookie，匿名抓取可用')
}

function ensureCookie() {
  if (!fetching) {
    fetching = fetchVisitorCookie()
      .catch((e) => console.error('[weibo] 获取访客 Cookie 失败：', e.message))
      .finally(() => {
        fetching = null
      })
  }
  return fetching
}

function weiboProxyPlugin() {
  return {
    name: 'weibo-proxy',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const prefix = '/weibo-api/'
        if (!req.url.startsWith(prefix)) return next()

        await ensureCookie()
        const path = req.url.slice('/weibo-api'.length)

        const call = () =>
          fetch(TARGET + path, {
            headers: {
              'User-Agent': UA,
              Referer: 'https://weibo.com/',
              Accept: 'application/json, text/plain, */*',
              Cookie: manualCookie || visitorCookie
            },
            redirect: 'manual'
          })

        try {
          let r = await call()
          if (r.status === 302 && !manualCookie) {
            console.log('[weibo] 访客 Cookie 失效，自动刷新…')
            visitorCookie = ''
            await ensureCookie()
            r = await call()
          }
          const text = await r.text()
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(
            r.status === 302
              ? JSON.stringify({ ok: -100, message: '访客 Cookie 不可用，请稍后重试' })
              : text
          )
        } catch (e) {
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify({ ok: -1, message: '代理请求失败：' + e.message }))
        }
      })
    }
  }
}

export default defineConfig({
  base: './',
  plugins: [vue(), weiboProxyPlugin()]
})
