import { ref, watch } from 'vue'

const cache = new Map()

export function useUserData(userRef, moduleKey, defaults = {}) {
  const data = ref(null)
  const dataKey = () => `wb-tracker:${moduleKey}:${userRef.value}`

  function read() {
    if (!userRef.value) {
      data.value = null
      return
    }
    try {
      data.value = JSON.parse(localStorage.getItem(dataKey())) || null
    } catch {
      data.value = null
    }
    if (data.value === null) {
      data.value = { ...defaults }
    } else {
      for (const [k, v] of Object.entries(defaults)) {
        if (data.value[k] === undefined) data.value[k] = v
      }
    }
  }

  function write() {
    if (!userRef.value) return
    localStorage.setItem(dataKey(), JSON.stringify(data.value))
  }

  read()
  cache.set(moduleKey, { userRef, data, read })

  watch(userRef, () => read())

  return { data, write, reload: read }
}

export function todayStr() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
