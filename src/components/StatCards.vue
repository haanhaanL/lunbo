<script setup>
import { computed, ref } from 'vue'
import { useRepost } from '../composables/repost'
import { confirmModal } from '../composables/confirm'

const props = defineProps({
  dataKey: { type: String, required: true }
})

const { state, removeImageItem, saveImageItem, setImageListImg } = useRepost()

const items = computed(() => state[props.dataKey] || [])

const editing = ref(-1)
const draft = ref('')

function startEdit(i) {
  editing.value = i
  draft.value = items.value[i]?.count ?? ''
}

function saveAndClose(i) {
  saveImageItem(props.dataKey, i, draft.value)
  editing.value = -1
  draft.value = ''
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
        <button class="img-close" title="删除" @click="removeEntry(i)">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
            <path d="M18 6L6 18" />
            <path d="M6 6l12 12" />
          </svg>
        </button>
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
      <div class="card-body" :class="{ 'no-img': !it.img }">
        <div v-if="editing === i" class="count-row">
          <input v-model="draft" class="num-row" type="number" placeholder="数字" />
          <button class="btn img-save" @click="saveAndClose(i)">保存</button>
        </div>
        <div v-else class="count-row">
          <span class="count">{{ it.count ?? '—' }}</span>
          <button class="icon-btn" title="编辑" @click="startEdit(i)">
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
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.img-card {
  padding: 10px;
}

.img-view {
  width: 100%;
  height: 140px;
  object-fit: cover;
  border-radius: 8px;
  display: block;
}

.img-wrap {
  position: relative;
  border-radius: 8px;
}

.img-tag {
  position: absolute;
  top: 8px;
  left: 8px;
  background: rgba(0, 0, 0, 0.45);
  color: #fff;
  font-size: 12px;
  border-radius: 999px;
  padding: 2px 10px;
}

.img-close {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 22px;
  height: 22px;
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
  margin-top: 10px;
}

.card-body.no-img {
  margin-top: 12px;
}

.img-empty {
  height: 140px;
  background: #f0f0f2;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #b9bcc8;
  font-size: 13px;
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

.num-row {
  flex: 1;
  min-width: 0;
  height: 30px;
  padding: 4px 8px;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 13px;
  color: var(--text);
  text-align: left;
}

.num-row::placeholder {
  color: #b9bcc8;
}

.num-row:focus {
  outline: none;
  border-color: var(--primary);
}

.img-save {
  flex: none;
  height: 30px;
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  font-size: 12px;
  border: none;
  border-radius: 6px;
  background: var(--grad);
  color: #fff;
  cursor: pointer;
}

.img-save:hover {
  filter: brightness(1.05);
}

.empty {
  text-align: center;
  margin-top: 20px;
}
</style>
