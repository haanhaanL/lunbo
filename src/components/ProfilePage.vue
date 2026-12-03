<script setup>
import { computed, ref } from 'vue'
import { getWeiboName, changePassword } from '../auth'

const emit = defineEmits(['logout'])
const props = defineProps({ user: { type: String, default: '' } })

const weiboName = computed(() => getWeiboName(props.user))

const showChangePwd = ref(false)
const oldPwd = ref('')
const newPwd = ref('')
const confirmPwd = ref('')
const pwdError = ref('')
const pwdOk = ref(false)
const pwdBusy = ref(false)

function openChangePwd() {
  showChangePwd.value = true
  resetPwdForm()
}

function resetPwdForm() {
  oldPwd.value = ''
  newPwd.value = ''
  confirmPwd.value = ''
  pwdError.value = ''
  pwdOk.value = false
}

async function submitPwd() {
  pwdError.value = ''
  pwdOk.value = false
  if (newPwd.value !== confirmPwd.value) {
    pwdError.value = '两次输入的新密码不一致'
    return
  }
  pwdBusy.value = true
  const err = await changePassword(props.user, oldPwd.value, newPwd.value)
  pwdBusy.value = false
  if (err) {
    pwdError.value = err
    return
  }
  pwdOk.value = true
  resetPwdForm()
  setTimeout(() => (pwdOk.value = false), 2500)
}
</script>

<template>
  <section>
    <div v-if="!showChangePwd" class="stack">
      <div class="profile-card card">
      <div class="avatar">{{ (weiboName || 'momo').slice(0, 1) }}</div>
      <div class="profile-info">
        <strong>{{ weiboName || 'momo' }}</strong>
        <span>mzc051</span>
      </div>
    </div>

      <div class="card">
        <button class="module-row" @click="openChangePwd">
          <span>修改密码</span>
          <em>›</em>
        </button>
      </div>

      <button class="logout" @click="emit('logout')">退出登录</button>
      </div>

    <div v-else class="stack">
      <div class="card">
        <div class="pwd-head">
          <button class="cal-nav back" @click="showChangePwd = false">‹</button>
          <strong>修改密码</strong>
        </div>
        <label class="field">
          <span>旧密码</span>
          <input v-model="oldPwd" type="password" autocomplete="current-password" />
        </label>
        <label class="field">
          <span>新密码</span>
          <input v-model="newPwd" type="password" autocomplete="new-password" />
        </label>
        <label class="field">
          <span>确认新密码</span>
          <input v-model="confirmPwd" type="password" autocomplete="new-password" />
        </label>
        <p v-if="pwdError" class="error">{{ pwdError }}</p>
        <p v-if="pwdOk" class="ok">密码修改成功</p>
        <button class="btn submit" :disabled="pwdBusy" @click="submitPwd">
          {{ pwdBusy ? '请稍候…' : '保存新密码' }}
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped src="./page.css"></style>

<style scoped>
.profile-card {
  display: flex;
  align-items: center;
  gap: 14px;
}

.avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--grad);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 700;
}

.profile-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.profile-info span {
  color: var(--text);
  font-size: 13px;
}

.module-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 20px;
  padding: 0;
  margin: 0;
  font-size: 14px;
  line-height: 1.5;
  border: none;
  background: transparent;
  color: var(--text);
  cursor: pointer;
  text-align: left;
  border-radius: 0;
}

.module-row em {
  font-style: normal;
  color: #b9bcc8;
}

.logout {
  width: 100%;
  margin-top: 0;
  padding: 11px 0;
  border: none;
  border-radius: 8px;
  background: var(--grad);
  color: #fff;
  font-size: 15px;
  cursor: pointer;
}

.logout:hover {
  filter: brightness(1.05);
}

.stack > :not(:last-child) {
  margin-bottom: 12px;
}

.pwd-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.pwd-head strong {
  font-size: 15px;
}

.cal-nav.back {
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 8px;
  background: var(--bg);
  color: var(--text);
  font-size: 17px;
  cursor: pointer;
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

.btn.submit {
  width: 100%;
  padding: 10px 0;
  font-size: 15px;
}

.ok {
  color: var(--ok);
  font-size: 13px;
  margin: 0 0 12px;
}
</style>
