<script setup>
import { ref, computed, watch } from 'vue'
import { getSession, saveSession } from './auth'
import { getWeiboName } from './auth'
import { loadFor } from './composables/repost'
import Login from './components/Login.vue'
import TodayPage from './components/TodayPage.vue'
import HistoryPage from './components/HistoryPage.vue'
import RankPage from './components/RankPage.vue'
import ExchangePage from './components/ExchangePage.vue'
import ProfilePage from './components/ProfilePage.vue'
import DataDialog from './components/DataDialog.vue'
import ConfirmDialog from './components/ConfirmDialog.vue'

const currentUser = ref(getSession())
const page = ref('today')

const navs = [
  { key: 'today', label: '今日' },
  { key: 'history', label: '历史' },
  { key: 'rank', label: '排名' },
  { key: 'exchange', label: '兑换' },
  { key: 'profile', label: '我的' }
]

const titles = { today: '今日数据', history: '历史数据', rank: '排名', exchange: '兑换', profile: '' }

const pageTitle = computed(() => titles[page.value])
const weiboName = computed(() => getWeiboName(currentUser.value) || 'momo')

function onLoggedIn(name) {
  currentUser.value = name
  page.value = 'today'
}

function logout() {
  saveSession('')
  currentUser.value = ''
}

watch(currentUser, (u) => loadFor(u), { immediate: true })
</script>

<template>
  <Login v-if="!currentUser" class="login-wrap" @login="onLoggedIn" />

  <div v-else class="shell">
    <header class="topbar">
      <h1 class="logo">{{ pageTitle }}</h1>
      <span v-if="page !== 'profile'" class="user-chip">{{ weiboName }}</span>
    </header>

    <main class="content">
      <TodayPage v-if="page === 'today'" />
      <HistoryPage v-else-if="page === 'history'" />
      <RankPage v-else-if="page === 'rank'" />
      <ExchangePage v-else-if="page === 'exchange'" />
      <ProfilePage v-else-if="page === 'profile'" :user="currentUser" @logout="logout" />
    </main>

    <DataDialog />

    <nav class="bottom-nav">
      <div class="nav-inner">
        <button
          v-for="n in navs"
          :key="n.key"
          class="nav-item"
          :class="{ active: page === n.key }"
          @click="page = n.key"
        >
          <template v-if="n.key === 'today'">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <circle cx="12" cy="12" r="4.5" />
              <g stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
              </g>
            </svg>
          </template>
          <template v-else-if="n.key === 'history'">
            <svg viewBox="0 0 24 24" width="18" height="18">
              <circle cx="12" cy="12" r="9" fill="currentColor" />
              <path d="M12 7.5V12l3 2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </template>
          <template v-else-if="n.key === 'rank'">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M10 3h4v8h-4z" />
              <path d="M3.5 7h4.5v9H3.5z" opacity=".75" />
              <path d="M16 10h4.5v6H16z" opacity=".5" />
              <path d="M2.5 18.5h19V21h-19z" />
            </svg>
          </template>
          <template v-else-if="n.key === 'exchange'">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M4 9.2V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.2a2.4 2.4 0 0 0 0 4.6V16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.2a2.4 2.4 0 0 0 0-4.6z" />
              <path d="M12 6v3" stroke="#fff" stroke-width="1.4" stroke-dasharray="0.6 2.6" stroke-linecap="round" />
              <path d="M12 11v6" stroke="#fff" stroke-width="1.4" stroke-dasharray="0.6 2.6" stroke-linecap="round" />
            </svg>
          </template>
          <template v-else>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <circle cx="12" cy="7.5" r="4.5" />
              <path d="M4 20.5a8 8 0 0 1 16 0v.5H4z" />
            </svg>
          </template>
          <span>{{ n.label }}</span>
        </button>
      </div>
    </nav>

    <ConfirmDialog />
  </div>
</template>

<style scoped>
.shell {
  max-width: 640px;
  margin: 0 auto;
  padding: 20px 16px 64px;
  min-height: 100vh;
  box-sizing: border-box;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  min-height: 28px;
}

.logo {
  font-size: 20px;
  margin: 0;
  color: var(--text);
}

.user-chip {
  background: transparent;
  border: none;
  padding: 5px 0;
  font-size: 14px;
  color: var(--text);
  font-weight: 600;
}

.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: var(--card);
  box-shadow: 0 -6px 20px rgba(253, 142, 198, 0.16);
  padding: 3px 0 max(3px, env(safe-area-inset-bottom));
  z-index: 10;
}

.nav-inner {
  display: flex;
  max-width: 640px;
  margin: 0 auto;
}

.nav-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  border: none;
  background: transparent;
  color: #b9bcc8;
  cursor: pointer;
  font-size: 11px;
  padding: 3px 0;
}

.nav-item.active {
  color: var(--text);
}
</style>
