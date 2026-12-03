import { reactive, computed } from 'vue'
import { todayStr } from './store'
import { confirmModal } from './confirm'

const state = reactive({
  user: '',
  loadedFor: '',
  cards: [],
  comments: [],
  sign: [],
  building: [],
  dialogOpen: false,
  dialogImg: null,
  dialogUrl: '',
  error: '',
  busy: {}
})

function persist() {
  if (!state.user) return
  localStorage.setItem(
    `wb-tracker:repost:${state.user}`,
    JSON.stringify({ cards: state.cards })
  )
}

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

function newUid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

async function submitCard({ img, url }) {
  img = img || null
  let link = null
  if (url && url.trim()) {
    const id = parseId(url)
    if (!id) {
      state.error = '链接格式不正确，请输入正确链接，如 https://weibo.com/bbb/aaa'
      return false
    }
    if (state.cards.some((c) => c.linkId === id)) {
      state.error = '该微博已在卡片列表中'
      return false
    }
    link = { id, url: url.trim().replace(/[?#].*$/, '') }
  }
  if (!img && !link) {
    state.error = '请上传图片或填写链接，至少一项'
    return false
  }
  state.error = ''
  const card = {
    uid: newUid(),
    img,
    linkId: link ? link.id : null,
    linkUrl: link ? link.url : null,
    history: {}
  }
  state.cards.push(card)
  persist()
  if (link) await fetchCard(card)
  return true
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

async function fetchCard(card) {
  if (!card.linkId) return
  state.busy = { ...state.busy, [card.uid]: true }
  try {
    const json = await requestShow(card.linkId)
    if (typeof json.reposts_count !== 'number') {
      if (json.ok === 0 && json.error_code === 20101) {
        throw new Error('该微博不存在或已被删除/不可见')
      }
      throw new Error(json.message || '未获取到转发数')
    }
    card.history[todayStr()] = json.reposts_count
    persist()
  } catch (e) {
    state.error = `「${card.linkId}」抓取失败：${e.message}`
  } finally {
    state.busy = { ...state.busy, [card.uid]: false }
  }
}

function latestCount(card) {
  const dates = Object.keys(card.history || {})
  if (!dates.length) return null
  const last = dates.sort()[dates.length - 1]
  return { date: last, count: card.history[last] }
}

function removeCard(card) {
  return confirmModal(
    card.linkId
      ? `确定删除 ${card.linkId} 吗？其记录将一并删除`
      : '确定删除该截图吗？其记录将一并删除'
  ).then((ok) => {
    if (!ok) return false
    state.cards = state.cards.filter((c) => c !== card)
    persist()
    return true
  })
}

function saveCount(card, draft) {
  card.history[todayStr()] = draft === '' || draft == null ? null : Number(draft)
  persist()
}

async function saveCardEdit(card, { url, count }) {
  const before = {
    linkId: card.linkId,
    linkUrl: card.linkUrl,
    history: { ...(card.history || {}) }
  }
  let linkChanged = false
  if (url && url.trim()) {
    const s = url.trim()
    const id = parseId(s)
    if (!id) {
      state.error = '链接格式不正确，请输入正确链接，如 https://weibo.com/bbb/aaa'
      return false
    }
    if (state.cards.some((c) => c !== card && c.linkId === id)) {
      state.error = '该微博已在卡片列表中'
      return false
    }
    linkChanged = card.linkId !== id
    card.linkId = id
    card.linkUrl = s.replace(/[?#].*$/, '')
  }
  saveCount(card, count)
  if (linkChanged) {
    await fetchCard(card)
  } else {
    if (
      JSON.stringify(before.history) !== JSON.stringify(card.history) ||
      before.linkUrl !== card.linkUrl
    ) {
      persist()
    }
  }
  state.error = ''
  return true
}

const todayLinkTotal = computed(() =>
  state.cards.reduce((sum, c) => {
    if (!c.linkId) return sum
    const n = Number(c.history?.[todayStr()])
    return sum + (Number.isFinite(n) ? n : 0)
  }, 0)
)

const todayShotTotal = computed(() =>
  state.cards.reduce((sum, c) => {
    if (c.linkId) return sum
    const n = Number(c.history?.[todayStr()])
    return sum + (Number.isFinite(n) ? n : 0)
  }, 0)
)

function dayMap(linkOnly) {
  const map = {}
  for (const c of state.cards) {
    if (linkOnly ? !c.linkId : c.linkId) continue
    for (const [date, count] of Object.entries(c.history || {})) {
      const n = Number(count)
      if (Number.isFinite(n)) map[date] = (map[date] || 0) + n
    }
  }
  return map
}

const linkDay = computed(() => dayMap(true))
const screenshotDay = computed(() => dayMap(false))

function loadImages(user, key) {
  try {
    const list = JSON.parse(
      localStorage.getItem(`wb-tracker:${key}:${user}`) || 'null'
    )
    return (Array.isArray(list) ? list : []).map((x) =>
      typeof x === 'string'
        ? { img: x, count: null, date: null }
        : { img: x.img, count: x.count ?? null, date: x.date ?? null }
    )
  } catch {
    return []
  }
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
    comment: state.comments,
    sign: state.sign,
    building: state.building
  }[key]
}

function addImageList(key, fileList) {
  const list = imageList(key)
  if (!list) return
  for (const f of Array.from(fileList).filter((f) => f.type.startsWith('image/'))) {
    const reader = new FileReader()
    reader.onload = () => {
      list.push({ img: reader.result, count: key === 'sign' ? 1 : null, date: todayStr() })
      persistImages(list, key)
    }
    reader.readAsDataURL(f)
  }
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

function setCardImage(card, dataURL) {
  card.img = dataURL
  if (!card.history) card.history = {}
  persist()
}

export function loadFor(user) {
  if (state.loadedFor === user) return
  state.loadedFor = user
  state.user = user
  state.dialogOpen = false
  state.dialogImg = null
  state.dialogUrl = ''
  state.error = ''
  state.busy = {}
  state.cards = []
  state.comments = []
  state.sign = []
  state.building = []
  try {
    const saved = JSON.parse(
      localStorage.getItem(`wb-tracker:repost:${user}`) || '{"cards":[]}'
    )
    state.cards = Array.isArray(saved.cards) ? saved.cards : []
  } catch {
    state.cards = []
  }
  state.comments = loadImages(user, 'comment')
  state.sign = loadImages(user, 'sign')
  state.building = loadImages(user, 'building')
}

export function useRepost() {
  return {
    state,
    latestCount,
    submitCard,
    fetchCard,
    removeCard,
    saveCount,
    saveCardEdit,
    todayLinkTotal,
    todayShotTotal,
    linkDay,
    screenshotDay,
    addImageList,
    removeImageItem,
    saveImageItem,
    setCardImage
  }
}
