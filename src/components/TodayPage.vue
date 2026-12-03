<script setup>
import { ref, computed } from 'vue'
import { useRepost } from '../composables/repost'
import { todayStr } from '../composables/store'
import ImageCards from './ImageCards.vue'

const {
  state,
  latestCount,
  fetchCount,
  addLink,
  removeLink,
  refreshAll,
  addImageList,
  removeImageItem,
  saveImageItem,
  todayTotal,
  total
} = useRepost()

const modules = [
  { key: 'forward', label: '转发' },
  { key: 'comment', label: '评论' },
  { key: 'aiman', label: '艾漫' }
]
const activeModule = ref('forward')

const subTabs = [
  { key: 'link', label: '链接' },
  { key: 'screenshot', label: '截图' }
]
const subTab = ref('link')

const aimanTabs = [
  { key: 'sign', label: '签到' },
  { key: 'building', label: '盖楼' }
]
const aimanTab = ref('sign')

const today = todayStr()

function imgSum(list) {
  return list.reduce((sum, it) => {
    if (it.date !== today) return sum
    const n = Number(it.count)
    return sum + (Number.isFinite(n) ? n : 0)
  }, 0)
}

const todayScreenshot = computed(() => imgSum(state.screenshot))

const commentTotal = computed(() => imgSum(state.comments))

const signTotal = computed(() => imgSum(state.sign))

const buildingTotal = computed(() => imgSum(state.building))

const moduleStats = computed(() => {
  if (activeModule.value === 'forward') {
    return [
      { label: '今日链接', value: todayTotal.value },
      { label: '今日截图', value: todayScreenshot.value }
    ]
  }
  if (activeModule.value === 'comment') {
    return [{ label: '今日评论', value: commentTotal.value }]
  }
  if (activeModule.value === 'aiman') {
    return [
      { label: '今日签到', value: signTotal.value },
      { label: '今日盖楼', value: buildingTotal.value }
    ]
  }
  return []
})

const anyBusy = computed(() =>
  state.links.some((l) => state.busy[l.id])
)
</script>

<template>
  <section>
    <nav class="module-tabs">
      <button
        v-for="m in modules"
        :key="m.key"
        class="module-tab"
        :class="{ active: activeModule === m.key }"
        @click="activeModule = m.key"
      >
        {{ m.label }}
      </button>
    </nav>

    <div class="stat-grid">
      <div v-for="s in moduleStats" :key="s.label" class="card stat">
        <strong>{{ s.value }}</strong>
        <span>{{ s.label }}</span>
      </div>
    </div>

    <template v-if="activeModule === 'forward'">
      <nav class="sub-tabs">
        <template v-for="(t, i) in subTabs" :key="t.key">
          <button
            class="sub-tab"
            :class="{ active: subTab === t.key }"
            @click="subTab = t.key"
          >
            {{ t.label }}
          </button>
          <span v-if="i < subTabs.length - 1" class="sub-divider">｜</span>
        </template>
      </nav>

      <div v-if="subTab === 'link'" class="card input-card">
        <div class="input-row">
          <input
            v-model="state.newUrl"
            class="url-input"
            placeholder="输入微博链接，如 https://weibo.com/bbb/aaa"
            @keyup.enter="addLink"
          />
          <button class="btn" @click="addLink">添加链接</button>
        </div>
        <p v-if="state.error" class="error">{{ state.error }}</p>
      </div>

      <div v-if="subTab === 'link'" class="card list-card">
        <div class="list-head">
          <h2 class="list-title">已添加链接</h2>
          <button
            v-if="state.links.length"
            class="icon-btn"
            :class="{ disabled: anyBusy }"
            :disabled="anyBusy"
            title="批量刷新"
            @click="refreshAll"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <path d="M21 3v6h-6" />
            </svg>
          </button>
        </div>
        <ul v-if="state.links.length" class="link-list">
          <li v-for="l in state.links" :key="l.id" class="link-item">
            <div class="row">
              <a
                class="idx-link"
                :href="l.url"
                target="_blank"
                rel="noopener"
                :title="l.url"
                >{{ l.id }}</a
              >
              <div class="row-right">
                <span class="count" :class="{ loading: state.busy[l.id] }">
                  <template v-if="state.busy[l.id]">抓取中…</template>
                  <template v-else-if="latestCount(l)">{{ latestCount(l).count }}</template>
                  <template v-else>—</template>
                </span>
                <div class="ops">
                  <button
                    class="icon-btn"
                    :class="{ disabled: state.busy[l.id] }"
                    :disabled="state.busy[l.id]"
                    title="刷新"
                    @click="fetchCount(l)"
                  >
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                      <path d="M21 3v6h-6" />
                    </svg>
                  </button>
                  <button class="icon-btn danger" title="删除" @click="removeLink(l)">
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                      <path d="M18 6L6 18" />
                      <path d="M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </li>
        </ul>
        <p v-else class="tip">尚未添加链接，每天发布新的微博链接后在此输入即可</p>
      </div>

      <ImageCards
        v-if="subTab === 'screenshot'"
        data-key="screenshot"
        :items="state.screenshot"
        @add="(f) => addImageList('screenshot', f)"
        @remove="(i) => removeImageItem('screenshot', i)"
        @save="(i, d) => saveImageItem('screenshot', i, d)"
      />
    </template>

    <template v-if="activeModule === 'comment'">
      <ImageCards
        data-key="comment"
        :items="state.comments"
        @add="(f) => addImageList('comment', f)"
        @remove="(i) => removeImageItem('comment', i)"
        @save="(i, d) => saveImageItem('comment', i, d)"
      />
    </template>

    <template v-if="activeModule === 'aiman'">
      <nav class="sub-tabs">
        <template v-for="(t, i) in aimanTabs" :key="t.key">
          <button
            class="sub-tab"
            :class="{ active: aimanTab === t.key }"
            @click="aimanTab = t.key"
          >
            {{ t.label }}
          </button>
          <span v-if="i < aimanTabs.length - 1" class="sub-divider">｜</span>
        </template>
      </nav>

      <ImageCards
        v-if="aimanTab === 'sign'"
        data-key="sign"
        simple
        :items="state.sign"
        @add="(f) => addImageList('sign', f)"
        @remove="(i) => removeImageItem('sign', i)"
        @save="(i, d) => saveImageItem('sign', i, d)"
      />

      <ImageCards
        v-if="aimanTab === 'building'"
        data-key="building"
        :items="state.building"
        @add="(f) => addImageList('building', f)"
        @remove="(i) => removeImageItem('building', i)"
        @save="(i, d) => saveImageItem('building', i, d)"
      />
    </template>
  </section>
</template>

<style scoped src="./page.css"></style>

<style scoped>
.module-tabs {
  display: flex;
  gap: 6px;
  background: var(--card);
  padding: 6px;
  border-radius: 10px;
  box-shadow: var(--shadow);
  margin-bottom: 12px;
}

.module-tab {
  flex: 1;
  padding: 10px 0;
  border: none;
  background: transparent;
  border-radius: 8px;
  cursor: pointer;
  font-size: 15px;
  color: var(--text);
}

.module-tab.active {
  background: #fff0f7;
  color: var(--text);
  font-weight: 600;
}

.sub-tabs {
  display: flex;
  gap: 8px;
  margin-top: 10px;
  margin-bottom: 12px;
  padding-left: 2px;
  align-items: center;
}

.sub-tab {
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 15px;
  color: #ff9dd0;
}

.sub-tab.active {
  color: var(--text);
  font-weight: 600;
}

.sub-divider {
  color: #f8c4df;
  font-size: 13px;
}

.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

.list-title {
  font-size: 14px;
  margin: 0;
  color: var(--ok);
}

.idx-link {
  color: #ff8f40;
  font-weight: 600;
  text-decoration: none;
  background: linear-gradient(
    135deg,
    rgba(253, 142, 198, 0.12),
    rgba(255, 143, 64, 0.12)
  );
  border-radius: 6px;
  padding: 3px 10px;
  max-width: 50%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.idx-link:hover {
  background: linear-gradient(
    135deg,
    rgba(253, 142, 198, 0.24),
    rgba(255, 143, 64, 0.24)
  );
}

.row-right {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
}

.row-right .count {
  font-size: 18px;
  font-weight: 700;
}

.row-right .count.loading {
  color: #b9bcc8;
  font-size: 13px;
  font-weight: 400;
}

.stat-grid {
  grid-template-columns: 1fr 1fr;
}

section > .stat-grid {
  margin-bottom: 22px;
}

.stat-grid .stat {
  display: flex;
  flex-direction: column-reverse;
  align-items: center;
  justify-content: center;
  gap: 2px;
}

.stat-grid .stat span {
  color: #868686;
}

.stat-grid .stat strong {
  color: var(--text);
}

.input-card {
  margin-bottom: 12px;
}
</style>
