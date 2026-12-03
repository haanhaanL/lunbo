<script setup>
import { ref } from 'vue'

const props = defineProps({
  items: { type: Array, default: () => [] },
  dataKey: { type: String, required: true },
  simple: { type: Boolean, default: false }
})

const emit = defineEmits(['add', 'remove', 'save'])

const fileEl = ref(null)
const editing = ref(null)
const draft = ref('')

function onFileChange(e) {
  emit('add', e.target.files)
  e.target.value = ''
}

function isEditing(i) {
  return editing.value === i || props.items[i]?.count === null
}

function displayValue(i) {
  return editing.value === i ? draft.value : props.items[i]?.count ?? ''
}

function onNumInput(i, e) {
  draft.value = e.target.value
  editing.value = i
}

function startEdit(i) {
  draft.value = props.items[i]?.count ?? ''
  editing.value = i
}

function saveAndClose(i) {
  emit('save', i, draft.value)
  editing.value = null
}
</script>

<template>
  <div class="upload-row">
    <input ref="fileEl" type="file" accept="image/*" multiple hidden @change="onFileChange" />
    <button class="btn upload-btn" @click="fileEl.click()">
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <path d="M17 8l-5-5-5 5" />
        <path d="M12 3v12" />
      </svg>
      上传图片
    </button>
  </div>

  <div v-if="items.length" class="img-cards">
    <div v-for="(it, i) in items" :key="i" class="card img-card">
      <div class="img-wrap">
        <img :src="it.img" alt="" class="img-view" />
        <span class="img-tag">图片{{ i + 1 }}</span>
        <button class="img-close" title="删除" @click="emit('remove', i)">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
            <path d="M18 6L6 18" />
            <path d="M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div v-if="!simple" class="img-ops">
        <template v-if="isEditing(i)">
          <input
            class="num-field"
            type="number"
            :value="displayValue(i)"
            placeholder="数字"
            @input="onNumInput(i, $event)"
          />
          <button class="btn img-save" @click="saveAndClose(i)">保存</button>
        </template>
        <template v-else>
          <strong class="img-count-num">{{ it.count }}</strong>
          <button class="icon-btn edit-btn" title="编辑" @click="startEdit(i)">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
            </svg>
          </button>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.upload-row {
  margin-bottom: 12px;
}

.upload-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  padding: 10px 0;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  background: var(--card);
  box-shadow: var(--shadow);
  color: var(--text);
  font-weight: 600;
  cursor: pointer;
}

.upload-btn:hover {
  filter: brightness(1.02);
}

.img-cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.img-card {
  background: var(--card);
  border-radius: 10px;
  box-shadow: var(--shadow);
  padding: 10px;
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  border-radius: 6px;
  color: var(--text);
  cursor: pointer;
  flex: none;
}

.icon-btn:hover {
  background: #fff0f7;
}

.edit-btn {
  margin-left: auto;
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

.img-ops {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  min-width: 0;
}

.num-field {
  flex: 1;
  min-width: 0;
  width: 100%;
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 14px;
  color: var(--text);
}

.num-field:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(253, 142, 198, 0.25);
}

.num-field::placeholder {
  color: #b9bcc8;
}

.img-save {
  padding: 7px 12px;
  font-size: 13px;
  border: none;
  border-radius: 6px;
  background: var(--grad);
  color: #fff;
  cursor: pointer;
  white-space: nowrap;
}

.img-save:hover {
  filter: brightness(1.05);
}

.img-ops .icon-btn {
  margin-left: auto;
}

.img-count-num {
  font-size: 18px;
  font-weight: 700;
  color: var(--text);
}
</style>
