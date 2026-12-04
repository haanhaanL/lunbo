<script setup>
import { computed } from 'vue'
import { useRepost } from '../composables/repost'
import StatCards from './StatCards.vue'

const props = defineProps({
  date: { type: String, default: '' }
})

const {
  state,
  removeCard,
  setCardImage
} = useRepost()

const modules = [
  { key: 'forward', label: '转发' },
  { key: 'comment', label: '评论' },
  { key: 'sign', label: '签到' },
  { key: 'building', label: '盖楼' }
]
const editable = computed(() => {
  if (!props.date) return false
  const fmt = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const d = new Date()
  d.setMonth(d.getMonth() - 3)
  d.setHours(0, 0, 0, 0)
  return props.date >= fmt(d)
})

const forwardCards = computed(() => {
  if (props.date && !editable.value) return []
  const all = [...(state.items?.cards || []), ...state.cards]
  if (props.date) {
    return all.filter((c) => c.history && c.history[props.date] != null)
  }
  return all
})

function dateCount(card) {
  return card.history?.[props.date] ?? '—'
}

function startEdit(card) {
  state.dialogModule = 'forward'
  state.dialogDate = props.date
  state.editingUid = card.uid
  state.dialogImg = card.img
  state.dialogUrl = card.linkUrl || ''
  state.dialogCount = card.history?.[props.date] ?? ''
  state.error = ''
  state.dialogOpen = true
}

function onCardImgPick(card, e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file || !file.type.startsWith('image/')) return
  const reader = new FileReader()
  reader.onload = () => setCardImage(card, reader.result)
  reader.readAsDataURL(file)
}

</script>

<template>
  <section v-if="!date || editable">
    <div class="card mod-wrap">
    <div class="mod-block">
      <div class="mod-title">转发</div>
      <div v-if="forwardCards.length" class="img-cards">
        <div v-for="(c, i) in forwardCards" :key="c.uid || i" class="card img-card">
          <div class="pic">
            <a v-if="c.img && c.linkId" class="img-link" :href="c.linkUrl" target="_blank" rel="noopener" :title="c.linkUrl">
              <img :src="c.img" alt="" class="img-view" />
            </a>
            <img v-else-if="c.img" :src="c.img" alt="" class="img-view" />
            <a
              v-else-if="c.linkId"
              class="img-empty img-empty-link"
              :href="c.linkUrl"
              target="_blank"
              rel="noopener"
              :title="c.linkUrl"
            >
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
              暂无
            </a>
            <label v-else class="img-empty">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
              暂无
              <input type="file" accept="image/*" hidden @change="onCardImgPick(c, $event)" />
            </label>
            <button v-if="editable" class="icon-btn overlay-btn del-btn" title="删除" @click="removeCard(c)">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                <path d="M18 6L6 18" />
                <path d="M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div class="stat-row">
            <span class="count-badge">{{ dateCount(c) }}</span>
            <button v-if="editable" class="icon-btn" title="编辑" @click="startEdit(c)">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
      <p v-else class="tip empty">暂无记录</p>
    </div>

    <div class="mod-block">
      <div class="mod-title">评论</div>
      <StatCards data-key="comment" :date="date" :editable="editable" />
    </div>

    <div class="mod-block">
      <div class="mod-title">签到</div>
      <StatCards simple data-key="sign" :date="date" :editable="editable" />
    </div>

    <div class="mod-block">
      <div class="mod-title">盖楼</div>
      <StatCards data-key="building" :date="date" />
    </div>
    </div>

  </section>
</template>

<style scoped src="./page.css"></style>

<style scoped>









.img-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.img-card {
  padding: 6px;
  border: 1px solid #ffd8ec;
  box-shadow: 0 2px 8px rgba(253, 142, 198, 0.1);
  display: flex;
  flex-direction: column;
  gap: 6px;
  aspect-ratio: 1 / 1;
  position: relative;
  overflow: hidden;
}

.pic {
  position: relative;
  flex: 1;
  min-height: 0;
  border-radius: 6px;
  overflow: hidden;
}

.img-view {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.img-empty {
  width: 100%;
  height: 100%;
  background: #f0f0f2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #b9bcc8;
  font-size: 12px;
  cursor: pointer;
}

.img-empty-link {
  color: #b9bcc8;
  cursor: pointer;
  text-decoration: none;
}

.img-empty:hover {
  background: #e9e9ee;
}

.empty {
  text-align: center;
  margin-top: 20px;
  color: #d8d8d8;
}

.dlg-field select {
  width: 100%;
  padding: 9px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 14px;
  background: #fff;
  color: var(--text);
}

.dlg-field select:focus {
  outline: none;
  border-color: var(--primary);
}

.dlg-field select:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.error {
  color: var(--text);
  font-size: 13px;
  margin: 10px 0 0;
}

.dlg-cancel {
  background: #fff0f7;
  color: var(--text);
}

.del-btn {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.45);
  color: #fff;
}

.stat-row {
  flex: none;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 30px;
}

.stat-row .count-badge {
  color: var(--text);
  font-size: 18px;
  font-weight: 700;
  padding-left: 4px;
}

.stat-row .icon-btn {
  margin-left: auto;
  width: 26px;
  height: 26px;
  color: var(--text);
}

.img-link {
  display: block;
  width: 100%;
  height: 100%;
}

.img-link .img-view {
  cursor: pointer;
}
.mod-wrap {
  padding: 6px 10px;
}

.mod-block {
  padding: 8px 0;
}

.mod-block + .mod-block {
  border-top: 1px solid #fff3fa;
  margin-top: 10px;
  padding-top: 14px;
}

.mod-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
  margin-bottom: 10px;
}

.mod-title::before {
  content: '';
  width: 4px;
  height: 14px;
  border-radius: 999px;
  background: var(--text);
}

</style>
