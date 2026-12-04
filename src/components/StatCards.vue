<script setup>
import { computed } from 'vue'
import { useRepost } from '../composables/repost'
import { confirmModal } from '../composables/confirm'

const props = defineProps({
  dataKey: { type: String, required: true },
  date: { type: String, default: '' },
  editable: { type: Boolean, default: true },
  simple: { type: Boolean, default: false }
})

const { state, removeImageItem, setImageListImg, newUid } = useRepost()

const all = computed(() => {
  const mapKey = { comment: 'comments', sign: 'sign', building: 'building' }[props.dataKey]
  return [...(state.items?.[mapKey] || []), ...(state[mapKey] || [])]
})

const items = computed(() => {
  if (props.date && (!props.date || !isRecentDate(props.date))) return []
  if (props.date) return all.value.filter((x) => x.date === props.date)
  return all.value
})

function isRecentDate(date) {
  const fmt = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const d = new Date()
  d.setMonth(d.getMonth() - 3)
  d.setHours(0, 0, 0, 0)
  return date >= fmt(d)
}

function startEdit(it) {
  if (!it.uid) it.uid = newUid()
  state.dialogModule = props.dataKey
  state.dialogDate = props.date
  state.editingUid = it.uid
  state.dialogImg = it.img
  state.dialogUrl = ''
  state.dialogCount = it.count ?? ''
  state.error = ''
  state.dialogOpen = true
}

async function removeEntry(it) {
  const ok = await confirmModal('确定删除该截图吗？其记录将一并删除')
  if (!ok) return
  removeImageItem(props.dataKey, it)
}

function onImgPick(it, e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file || !file.type.startsWith('image/')) return
  const reader = new FileReader()
  reader.onload = () => setImageListImg(props.dataKey, it, reader.result)
  reader.readAsDataURL(file)
}
</script>

<template>
    <div v-if="items.length" class="img-cards">
    <div v-for="(it, i) in items" :key="it.uid || i" class="card img-card">
      <div class="pic">
        <a v-if="it.img && it.linkId" class="img-link" :href="it.linkUrl" target="_blank" rel="noopener" :title="it.linkUrl">
          <img :src="it.img" alt="" class="img-view" />
        </a>
        <img v-else-if="it.img" :src="it.img" alt="" class="img-view" />
        <a
          v-else-if="it.linkId"
          class="img-empty img-empty-link"
          :href="it.linkUrl"
          target="_blank"
          rel="noopener"
          :title="it.linkUrl"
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
          <input type="file" accept="image/*" hidden @change="onImgPick(it, $event)" />
        </label>
        <button v-if="editable" class="icon-btn overlay-btn del-btn" title="删除" @click="removeEntry(it)">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
            <path d="M18 6L6 18" />
            <path d="M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div class="stat-row">
        <span class="count-badge">{{ it.count ?? '—' }}</span>
        <button v-if="editable" class="icon-btn" title="编辑" @click="startEdit(it)">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
          </svg>
        </button>
      </div>
    </div>
  </div>
  <p v-else class="tip empty">暂无记录</p>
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
</style>

