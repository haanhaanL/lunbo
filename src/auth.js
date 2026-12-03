const ACCOUNTS_KEY = 'wb-tracker:accounts'
const SESSION_KEY = 'wb-tracker:session'

export function loadAccounts() {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || {}
  } catch {
    return {}
  }
}

export function saveAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
}

export function getSession() {
  return localStorage.getItem(SESSION_KEY) || ''
}

export function saveSession(user) {
  if (user) localStorage.setItem(SESSION_KEY, user)
  else localStorage.removeItem(SESSION_KEY)
}

async function hash(salt, password) {
  const data = new TextEncoder().encode(`${salt}:${password}`)
  const buf = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

async function makeSalt() {
  const buf = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(buf)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export async function register(username, password, weiboName) {
  const name = username.trim()
  if (!name || !password) return '用户名和密码不能为空'
  if (password.length < 4) return '密码至少 4 位'
  const accounts = loadAccounts()
  if (accounts[name]) return '该用户名已存在，请直接登录'
  const salt = await makeSalt()
  accounts[name] = {
    salt,
    hash: await hash(salt, password),
    weiboName: weiboName.trim()
  }
  saveAccounts(accounts)
  saveSession(name)
  return ''
}

export function getWeiboName(username) {
  return loadAccounts()[username]?.weiboName || ''
}

export async function changePassword(username, oldPassword, newPassword) {
  const accounts = loadAccounts()
  const acc = accounts[username?.trim()]
  if (!acc) return '账号不存在'
  if ((await hash(acc.salt, oldPassword)) !== acc.hash) return '旧密码错误'
  if (!newPassword || newPassword.length < 4) return '新密码至少 4 位'
  if (newPassword === oldPassword) return '新密码不能与旧密码相同'
  const salt = await makeSalt()
  acc.salt = salt
  acc.hash = await hash(salt, newPassword)
  saveAccounts(accounts)
  return ''
}

export async function login(username, password) {
  const name = username.trim()
  if (!name || !password) return '用户名和密码不能为空'
  const accounts = loadAccounts()
  const acc = accounts[name]
  if (!acc) return '用户不存在，请先注册'
  if ((await hash(acc.salt, password)) !== acc.hash) return '密码错误'
  saveSession(name)
  return ''
}
