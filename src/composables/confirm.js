import { reactive } from 'vue'

const state = reactive({
  open: false,
  message: '',
  resolve: null
})

function confirmModal(message) {
  return new Promise((resolve) => {
    state.message = message
    state.open = true
    state.resolve = resolve
  })
}

function resolveConfirm(ok) {
  if (state.resolve) {
    state.resolve(ok)
    state.resolve = null
  }
  state.open = false
}

export { state, confirmModal, resolveConfirm }
