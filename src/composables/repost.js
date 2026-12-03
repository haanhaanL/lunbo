import { reactive, computed } from 'vue'
import { todayStr } from './store'
import { confirmModal } from './confirm'

const state = reactive({
  user: '',
  loadedFor: '',
  links: [],
  screenshot: [],
  comments: [],
  sign: [],
  building: [],
  newUrl: '',
  error: '',
  busy: {}
})

export function loadFor(user) {
  if (state.loadedFor === user) return
  state.loadedFor = user
  state.user = user
  state.newUrl = ''
  state.error = ''
  state.busy = {}
  state.links = []
  state.screenshot = []
  state.comments = []
  try {
    const saved = JSON.parse(
      localStorage.getItem(`wb-tracker:repost:${user}`) || '{"links":[]}'
    )
    state.links = Array.isArray(saved.links) ? saved.links : []
  } catch {}
  state.screenshot = loadImages(user, 'screenshot')
  state.comments = loadImages(user, 'comment')
  state.sign = loadImages(user, 'sign')
  state.building = loadImages(user, 'building')
}

function loadImages(user, key) {
  try {
    const list = JSON.parse(
      localStorage.getItem(`wb-tracker:${key}:${user}`) || 'null'
    )
    return (Array.isArray(list) ? list : []).
      map((x) =>
        typeof x === 'string'
          ? { img: x, count: null, date: null }
          : { img: x.img, count: x.count ?? null, date: x.date ?? null }
      )
  } catch {
    return []
  }
}

function persist() {
  if (!state.user) return
  localStorage.setItem(
    `wb-tracker:repost:${state.user}`,
    JSON.stringify({ links: state.links })
  )
}

function persistImages(list, key) {
  if (!state.user) return
  try {
    localStorage.setItem(
      `wb-tracker:${key}:${state.user}`,
      JSON.stringify(list)
    )
  } catch {
    state.error = '图片过大，本地存储空间不足'
  }
}

function imageList(key) {
  return {
    screenshot: state.screenshot,
    comment: state.comments,
    sign: state.sign,
    building: state.building
  }[key]
}

function addImageList(key, fileList) {
  const list = imageList(key)
  if (!list) return
  _addImages(list, key, fileList)
}

function removeImageItem(key, index) {
  const list = imageList(key)
  if (!list) return
  list.splice(index, 1)
  persistImages(list, key)
}

function saveImageItem(key, index, draft) {
  const list = imageList(key)
  if (!list) return
  const it = list[index]
  if (!it) return
  it.count = draft === '' || draft == null ? null : Number(draft)
  persistImages(list, key)
}

function _addImages(list, key, fileList) {
  const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'))
  for (const f of files) {
    const reader = new FileReader()
    reader.onload = () => {
      list.push({
        img: reader.result,
        count: key === 'sign' ? 1 : null,
        date: todayStr()
      })
      persistImages(list, key)
    }
    reader.readAsDataURL(f)
  }
}

function latestCount(link) {
  const dates = Object.keys(link.history || {})
  if (!dates.length) return null
  const last = dates.sort()[dates.length - 1]
  return { date: last, count: link.history[last] }
}

const total = computed(() =>
  state.links.reduce((sum, l) => {
    const c = latestCount(l)
    return sum + (c ? c.count : 0)
  }, 0)
)

const dayTotals = computed(() => {
  const map = {}
  for (const l of state.links) {
    for (const [date, count] of Object.entries(l.history || {})) {
      map[date] = (map[date] || 0) + count
    }
  }
  return Object.entries(map)
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([date, count]) => ({ date, count }))
})

const todayTotal = computed(() =>
  state.links.reduce(
    (sum, l) => sum + (l.history?.[todayStr()] ?? 0),
    0
  )
)

const todayAdded = computed(
  () => state.links.filter((l) => l.addedDate === todayStr()).length
)

const RESERVED = ['show', 'detail', 'status', 'tv', 'fav', 'search', 'u', 'profile']

function parseId(raw) {
  const s = raw.trim()
  const m =
    s.match(/^https?:\/\/(?:www\.)?weibo\.com\/[A-Za-z0-9]+\/([A-Za-z0-9]+)(?:[?#].*)?$/) ||
    s.match(/^https?:\/\/m\.weibo\.cn\/status\/([A-Za-z0-9]+)/) ||
    s.match(/^https?:\/\/m\.weibo\.cn\/detail\/([A-Za-z0-9]+)/)
  if (!m) return null
  if (RESERVED.includes(m[1].toLowerCase())) return null
  return m[1]
}

async function requestShow(id) {
  for (let i = 0; i < 2; i++) {
    const res = await fetch(
      `/weibo-api/ajax/statuses/show?id=${encodeURIComponent(id)}&locale=zh-CN&isGetLongText=true`
    )
    let json
    try {
      json = await res.json()
    } catch {
      throw new Error(`接口返回 ${res.status}`)
    }
    if (json.ok === -100 && i === 0) {
      await new Promise((r) => setTimeout(r, 1500))
      continue
    }
    return json
  }
  throw new Error(
    '访客 Cookie 获取失败，可稍后重试或把登录 weibo.com 后的 Cookie 粘贴到项目根目录 cookie.txt 并重启 dev 服务'
  )
}

async function fetchCount(link) {
  state.busy = { ...state.busy, [link.id]: true }
  try {
    const json = await requestShow(link.id)
    if (typeof json.reposts_count !== 'number') {
      if (json.ok === 0 && json.error_code === 20101) {
        throw new Error('该微博不存在或已被删除/不可见')
      }
      throw new Error(json.message || '未获取到转发数')
    }
    link.history[todayStr()] = json.reposts_count
    persist()
  } catch (e) {
    state.error = `「${link.id}」抓取失败：${e.message}`
  } finally {
    state.busy = { ...state.busy, [link.id]: false }
  }
}

function addLink() {
  const raw = state.newUrl.trim()
  if (!raw) return
  const id = parseId(raw)
  if (!id) {
    state.error = '链接格式不正确，请输入正确链接，如 https://weibo.com/bbb/aaa'
    return
  }
  if (state.links.some((l) => l.id === id)) {
    state.error = '该微博已在列表中'
    return
  }
  state.error = ''
  state.links.push({
    id,
    url: raw.startsWith('http') ? raw.split('?')[0] : `https://weibo.com/${id}`,
    addedDate: todayStr(),
    history: {}
  })
  persist()
  state.newUrl = ''
  fetchCount(state.links[state.links.length - 1])
}

function refreshAll() {
  state.error = ''
  state.links.forEach(fetchCount)
}

async function removeLink(link) {
  const ok = await confirmModal(`确定删除 ${link.id} 吗？其历史记录将一并删除`)
  if (!ok) return
  state.links = state.links.filter((l) => l.id !== link.id)
  persist()
}

export function useRepost() {
  return {
    state,
    total,
    dayTotals,
    todayTotal,
    todayAdded,
    latestCount,
    fetchCount,
    addLink,
    refreshAll,
    removeLink,
    addImageList,
    removeImageItem,
    saveImageItem
  }
}
