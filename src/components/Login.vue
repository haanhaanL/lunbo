<script setup>
import { ref } from 'vue'
import { login, register } from '../auth'

const emit = defineEmits(['login'])

const mode = ref('login')
const username = ref('')
const password = ref('')
const weiboName = ref('')
const error = ref('')
const busy = ref(false)

function switchMode(m) {
  mode.value = m
  error.value = ''
}

async function submit() {
  error.value = ''
  busy.value = true
  const err = mode.value === 'login'
    ? await login(username.value, password.value)
    : await register(username.value, password.value, weiboName.value)
  busy.value = false
  if (err) {
    error.value = err
    return
  }
  emit('login', username.value.trim())
}
</script>

<template>
  <div class="auth-page">
    <div class="auth-card">
      <h1 class="title">数据追踪</h1>
      <p class="subtitle">每个用户的数据相互独立存储</p>

      <div class="mode-tabs">
        <button
          class="mode-tab"
          :class="{ active: mode === 'login' }"
          @click="switchMode('login')"
        >
          登录
        </button>
        <button
          class="mode-tab"
          :class="{ active: mode === 'register' }"
          @click="switchMode('register')"
        >
          注册
        </button>
      </div>

      <form @submit.prevent="submit">
        <label class="field">
          <span>用户名</span>
          <input v-model="username" autocomplete="username" placeholder="用户名" />
        </label>
        <label v-if="mode === 'register'" class="field">
          <span>微博名</span>
          <input
            v-model="weiboName"
            autocomplete="off"
            placeholder="微博昵称，用于展示"
          />
        </label>
        <label class="field">
          <span>密码</span>
          <input
            v-model="password"
            type="password"
            autocomplete="current-password"
            placeholder="密码"
          />
        </label>
        <p v-if="error" class="error">{{ error }}</p>
        <button class="btn submit" type="submit" :disabled="busy">
          {{ busy ? '请稍候…' : mode === 'login' ? '登录' : '注册并登录' }}
        </button>
      </form>

      <p class="hint">演示版：账号数据保存在本机浏览器 localStorage</p>
    </div>
  </div>
</template>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.auth-card {
  width: 360px;
  max-width: 100%;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 32px 28px;
  box-shadow: 0 8px 30px rgba(255, 143, 64, 0.15);
}

.title {
  margin: 0;
  font-size: 22px;
  text-align: center;
}

.subtitle {
  margin: 6px 0 20px;
  text-align: center;
  color: var(--text);
  font-size: 13px;
}

.mode-tabs {
  display: flex;
  gap: 6px;
  background: #f7f7f7;
  padding: 4px;
  border-radius: 8px;
  margin-bottom: 18px;
}

.mode-tab {
  flex: 1;
  padding: 8px 0;
  border: none;
  background: transparent;
  border-radius: 6px;
  cursor: pointer;
  color: var(--text);
  font-size: 14px;
}

.mode-tab.active {
  background: var(--card);
  color: var(--text);
  font-weight: 600;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.field {
  display: block;
  margin-bottom: 14px;
}

.field span {
  display: block;
  font-size: 13px;
  color: var(--text);
  margin-bottom: 6px;
}

.field input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 14px;
}

.field input::placeholder {
  color: #b9bcc8;
}

.field input:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(253, 142, 198, 0.25);
}

.error {
  color: var(--primary-dark);
  font-size: 13px;
  margin: 0 0 12px;
}

.btn {
  border: none;
  background: var(--grad);
  color: #fff;
  padding: 10px 0;
  border-radius: 6px;
  cursor: pointer;
  font-size: 15px;
  width: 100%;
}

.btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.hint {
  margin: 16px 0 0;
  text-align: center;
  color: var(--text);
  font-size: 12px;
}
</style>
