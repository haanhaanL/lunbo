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
  archive: { repost: {}, comment: {}, sign: {}, building: {} },
  dialogOpen: false,
  dialogModule: 'forward',
  dialogDate: '',
  items: { cards: [], comments: [], sign: [], building: [] },
  editingUid: null,
  dialogImg: null,
  dialogCount: '',
  dialogUrl: '',
  error: '',
  busy: {}
})

function persist() {
  if (!state.user) return
  try {
    localStorage.setItem(
      `wb-tracker:repost:${state.user}`,
      JSON.stringify({
        cards: state.cards,
        comments: state.comments,
        sign: state.sign,
        building: state.building,
        archive: state.archive,
        items: state.items
      })
    )
  } catch {
    state.error = '图片过大，本地存储空间不足'
  }
}

function emptyArchive() {
  return { repost: {}, comment: {}, sign: {}, building: {} }
}

function emptyItems() {
  return { cards: [], comments: [], sign: [], building: [] }
}

function itemStores(key) {
  const mapKey = { comment: 'comments', sign: 'sign', building: 'building' }[key]
  return [state[mapKey], state.items?.[mapKey] || []]
}

function findItem(key, uid) {
  for (const list of itemStores(key)) {
    const found = list.find((x) => x.uid === uid)
    if (found) return found
  }
  return null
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

async function submitCard({ img, url, count }) {
  img = img || null
  let link = null
  if (url && url.trim()) {
    link = { id: url.trim(), url: url.trim().replace(/[?#].*$/, '') }
  }
  if (!img && !link) {
    state.error = '截图和链接至少填一项'
    return false
  }
  if (count !== '' && count != null) {
    const n = Number(count)
    if (!Number.isFinite(n) || n < 0) {
      state.error = '转发数不能小于 0'
      return false
    }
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
  if (count !== '' && count != null) {
    card.history[payloadDate()] = Number(count)
  }
  persist()
  return true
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
  if (url && url.trim()) {
    card.linkId = url.trim()
    card.linkUrl = url.trim().replace(/[?#].*$/, '')
  }
  saveCount(card, count)
  if (
    JSON.stringify(before.history) !== JSON.stringify(card.history) ||
    before.linkUrl !== card.linkUrl
  ) {
    persist()
  }
  state.error = ''
  return true
}

const todayRepost = computed(() =>
  state.cards.reduce((sum, c) => {
    const n = Number(c.history?.[todayStr()])
    return sum + (Number.isFinite(n) ? n : 0)
  }, 0)
)

const repostDay = computed(() => {
  const map = { ...state.archive.repost }
  for (const c of [...(state.items?.cards || []), ...state.cards]) {
    for (const [date, count] of Object.entries(c.history || {})) {
      const n = Number(count)
      if (Number.isFinite(n)) map[date] = (map[date] || 0) + n
    }
  }
  return map
})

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
      persist()
    }
    reader.readAsDataURL(f)
  }
}

function removeImageItem(key, item) {
  if (item && typeof item === 'object' && item.uid) {
    for (const list of itemStores(key)) {
      const i = list.findIndex((x) => x.uid === item.uid)
      if (i !== -1) {
        list.splice(i, 1)
        persist()
        return
      }
    }
    return
  }
  const list = imageList(key)
  if (!list) return
  list.splice(item, 1)
  persist()
}

function saveImageItem(key, index, draft) {
  const list = imageList(key)
  if (!list) return
  const it = list[index]
  if (!it) return
  it.count = draft === '' || draft == null ? null : Number(draft)
  persist()
}

function payloadDate() {
  return state.dialogDate || todayStr()
}

function submitImage(key, { img, url, count }) {
  const list = imageList(key)
  if (!list) return false
  const isSign = key === 'sign'
  let link = null
  if (!isSign && url && url.trim()) {
    link = { id: url.trim(), url: url.trim().replace(/[?#].*$/, '') }
  }
  img = img || null
  if (isSign && !img) {
    state.error = '请上传截图'
    return false
  }
  if (!isSign && !img && !link) {
    state.error = '截图和链接至少填一项'
    return false
  }
  let n = null
  if (isSign) {
    n = count === '' || count == null ? 1 : Number(count)
    if (!Number.isFinite(n) || n < 0) {
      state.error = '数字不能小于 0'
      return false
    }
  } else if (count !== '' && count != null) {
    n = Number(count)
    if (!Number.isFinite(n) || n < 0) {
      state.error = '数字不能小于 0'
      return false
    }
  }
  state.error = ''
  list.push({
    uid: newUid(),
    img,
    linkId: link ? link.id : null,
    linkUrl: link ? link.url : null,
    count: n,
    date: payloadDate()
  })
  persist()
  return true
}

function setImageListImg(key, item, dataURL) {
  const it = typeof item === 'object' && item.uid ? findItem(key, item.uid) : imageList(key)?.[item]
  if (!it) return
  it.img = dataURL
  persist()
}

function applyImageEdit(key, uid, { img, url, count }) {
  const it = findItem(key, uid)
  if (!it) return false
  if (key === 'sign') {
    if (img) it.img = img
    it.count = count === '' || count == null ? 1 : Number(count)
    persist()
    return true
  }
  if (url && url.trim()) {
    it.linkId = url.trim()
    it.linkUrl = url.trim().replace(/[?#].*$/, '')
  }
  if (img) it.img = img
  it.count = count === '' || count == null ? null : Number(count)
  persist()
  return true
}

function applyCardEdit(uid, { img, url, count }) {
  const card = state.cards.find((c) => c.uid === uid)
  if (!card) return false
  if (url && url.trim()) {
    card.linkId = url.trim()
    card.linkUrl = url.trim().replace(/[?#].*$/, '')
  }
  if (img) card.img = img
  if (!card.history) card.history = {}
  card.history[payloadDate()] = count === '' || count == null ? null : Number(count)
  persist()
  return true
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
  state.dialogModule = 'forward'
  state.dialogDate = ''
  state.editingUid = null
  state.dialogImg = null
  state.dialogUrl = ''
  state.error = ''
  state.busy = {}
  state.cards = []
  state.comments = []
  state.sign = []
  state.building = []
  state.archive = emptyArchive()
  state.items = emptyItems()
  let saved = null
  try {
    saved = JSON.parse(localStorage.getItem(`wb-tracker:repost:${user}`) || 'null')
  } catch {
    saved = null
  }
  if (saved && typeof saved === 'object') {
    state.cards = Array.isArray(saved.cards) ? saved.cards : []
    if (saved.day === undefined) {
      state.comments = loadImages(user, 'comment')
      state.sign = loadImages(user, 'sign')
      state.building = loadImages(user, 'building')
    } else {
      state.comments = Array.isArray(saved.comments) ? saved.comments : []
      state.sign = Array.isArray(saved.sign) ? saved.sign : []
      state.building = Array.isArray(saved.building) ? saved.building : []
      const arc = saved.archive
      if (arc && typeof arc === 'object') {
        for (const k of Object.keys(state.archive)) {
          if (arc[k] && typeof arc[k] === 'object') state.archive[k] = arc[k]
        }
      }
      if (saved.items && typeof saved.items === 'object') {
        for (const k of Object.keys(state.items)) {
          if (Array.isArray(saved.items[k])) state.items[k] = saved.items[k]
        }
      }
    }
  }
}

export function useRepost() {
  return {
    state,
    latestCount,
    submitCard,
    removeCard,
    saveCount,
    saveCardEdit,
    todayRepost,
    repostDay,
    addImageList,
    removeImageItem,
    saveImageItem,
    submitImage,
    setImageListImg,
    applyImageEdit,
    applyCardEdit,
    newUid,
    setCardImage
  }
}
