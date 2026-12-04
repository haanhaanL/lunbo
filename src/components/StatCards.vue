<script setup>
import { computed } from 'vue'
import { useRepost } from '../composables/repost'
import { confirmModal } from '../composables/confirm'

const props = defineProps({
  dataKey: { type: String, required: true }
})

const { state, removeImageItem, setImageListImg, newUid } = useRepost()

const items = computed(
  () => state[{ comment: 'comments', sign: 'sign', building: 'building' }[props.dataKey]] || []
)

function startEdit(it) {
  if (!it.uid) it.uid = newUid()
  state.dialogModule = props.dataKey
  state.editingUid = it.uid
  state.dialogImg = it.img
  state.dialogUrl = ''
  state.dialogCount = it.count ?? ''
  state.error = ''
  state.dialogOpen = true
}

async function removeEntry(i) {
  const ok = await confirmModal('确定删除该截图吗？其记录将一并删除')
  if (!ok) return
  removeImageItem(props.dataKey, i)
}

function onImgPick(i, e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file || !file.type.startsWith('image/')) return
  const reader = new FileReader()
  reader.onload = () => setImageListImg(props.dataKey, i, reader.result)
  reader.readAsDataURL(file)
}
</script>

<template>
  <div v-if="items.length" class="img-cards">
    <div v-for="(it, i) in items" :key="it.uid || i" class="card img-card">
      <div v-if="it.img" class="img-wrap">
        <img :src="it.img" alt="" class="img-view" />
        <span class="img-tag">{{ i + 1 }}</span>
      </div>
      <label v-else class="img-empty">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="M21 15l-5-5L5 21" />
        </svg>
        暂无
        <input type="file" accept="image/*" hidden @change="onImgPick(i, $event)" />
      </label>
      <button class="icon-btn close-btn danger" title="删除" @click="removeEntry(i)">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <path d="M18 6L6 18" />
          <path d="M6 6l12 12" />
        </svg>
      </button>
      <div class="card-body" :class="{ 'no-img': !it.img }">
        <div class="count-row">
          <span class="count">{{ it.count ?? '—' }}</span>
          <button class="icon-btn" title="编辑" @click="startEdit(it)">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </div>
  <p v-else class="tip empty">暂无记录</p>
</template>

<style scoped src="./page.css"></style>

<style scoped>
.img-cards {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

.img-card {
  padding: 10px;
  display: flex;
  gap: 12px;
  align-items: stretch;
  position: relative;
}

.img-view {
  width: 88px;
  height: 88px;
  object-fit: cover;
  border-radius: 8px;
  display: block;
}

.img-wrap {
  position: relative;
  width: 88px;
  height: 88px;
  flex: none;
  border-radius: 8px;
}

.img-tag {
  position: absolute;
  top: 6px;
  left: 6px;
  background: rgba(0, 0, 0, 0.45);
  color: #fff;
  font-size: 10px;
  border-radius: 999px;
  padding: 1px 8px;
}

.img-close {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.45);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.img-close:hover {
  background: rgba(0, 0, 0, 0.65);
}

.card-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}

.card-body.no-img {
  margin-top: 0;
}

.close-btn {
  position: absolute;
  top: 8px;
  right: 8px;
}

.img-empty {
  width: 88px;
  height: 88px;
  background: #f0f0f2;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #b9bcc8;
  font-size: 12px;
  cursor: pointer;
}

.img-empty:hover {
  background: #e9e9ee;
}

.count-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  min-height: 30px;
}

.count-row .count {
  font-size: 21px;
  font-weight: 700;
  color: var(--text);
}

.count-row .icon-btn {
  width: 26px;
  height: 26px;
  color: var(--text);
  margin-left: auto;
  flex: none;
}

.count-row .icon-btn + .icon-btn {
  margin-left: 0;
}






.empty {
  text-align: center;
  margin-top: 20px;
}
</style>
