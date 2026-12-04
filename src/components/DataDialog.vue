<script setup>
import { computed } from 'vue'
import { useRepost } from '../composables/repost'
import { todayStr } from '../composables/store'

const { state, submitCard, submitImage, applyCardEdit, applyImageEdit } = useRepost()

const modules = [
  { key: 'forward', label: '转发' },
  { key: 'comment', label: '评论' },
  { key: 'sign', label: '签到' },
  { key: 'building', label: '盖楼' }
]

const dlgTitle = computed(() => {
  if (state.editingUid) return '修改数据'
  if (state.dialogDate && state.dialogDate !== todayStr()) return `补数据 ${ state.dialogDate }`
  return '新增数据'
})

const dlgHint = computed(() =>
  state.dialogModule === 'sign' ? '' : '截图和链接至少填一项'
)

const dlgSubmitReady = computed(() =>
  state.dialogModule === 'sign'
    ? !!state.dialogImg
    : !!state.dialogImg || !!state.dialogUrl
)

const dlgCountLabel = computed(() =>
  state.dialogModule === 'forward'
    ? '转发数'
    : state.dialogModule === 'comment'
      ? '评论数'
      : state.dialogModule === 'sign'
        ? '签到数'
        : '盖楼数'
)

function onDlgCategoryChange() {
  state.dialogUrl = ''
  state.dialogCount = ''
  state.error = ''
}

function onDialogImagePick(e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file || !file.type.startsWith('image/')) return
  const reader = new FileReader()
  reader.onload = () => (state.dialogImg = reader.result)
  reader.readAsDataURL(file)
}

function closeDialog() {
  state.dialogOpen = false
  state.editingUid = null
  state.dialogImg = null
  state.dialogUrl = ''
  state.dialogCount = ''
  state.dialogDate = ''
  state.error = ''
}

async function dialogConfirm() {
  const mod = state.dialogModule
  const payload = { img: state.dialogImg, url: state.dialogUrl, count: state.dialogCount, date: state.dialogDate }
  let ok
  if (state.editingUid) {
    ok =
      mod === 'forward'
        ? applyCardEdit(state.editingUid, payload)
        : applyImageEdit(mod, state.editingUid, payload)
  } else if (mod === 'forward') {
    ok = await submitCard(payload)
  } else {
    ok = submitImage(mod, payload)
  }
  if (!ok) return
  closeDialog()
}
</script>

<template>
    <teleport to="body">
      <transition name="dlg">
        <div v-if="state.dialogOpen" class="mask" @click="closeDialog">
          <div class="dialog" @click.stop>
            <div class="dlg-title">{{ dlgTitle }}</div>
            <p v-if="dlgHint" class="dlg-hint">{{ dlgHint }}</p>
            <div class="dlg-body">
              <div class="dlg-field">
                <span>分类</span>
                <div class="dlg-cats">
                  <label
                    v-for="m in modules"
                    :key="m.key"
                    class="dlg-cat"
                    :class="{ active: state.dialogModule === m.key }"
                  >
                    <input
                      type="radio"
                      name="dlg-cat"
                      :value="m.key"
                      v-model="state.dialogModule"
                      :disabled="!!state.editingUid"
                      hidden
                      @change="onDlgCategoryChange"
                    />
                    {{ m.label }}
                  </label>
                </div>
              </div>
              <div class="dlg-field">
                <span>截图 <i v-if="state.dialogModule === 'sign'" class="required">*</i></span>
                <div class="shot-area">
                  <label class="shot-pick" :class="{ filled: state.dialogImg }">
                    <img v-if="state.dialogImg" :src="state.dialogImg" alt="" />
                    <span v-else class="shot-ph">上传图片</span>
                    <input type="file" accept="image/*" hidden @change="onDialogImagePick" />
                  </label>
                  <button
                    v-if="state.dialogImg"
                    class="shot-del"
                    type="button"
                    title="删除"
                    @click.prevent.stop="state.dialogImg = null"
                  >
                    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                      <path d="M18 6L6 18" />
                      <path d="M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
              <div v-if="state.dialogModule !== 'sign'" class="dlg-field">
                <span>链接</span>
                <input
                  v-model="state.dialogUrl"
                  placeholder="如：https://weibo.com/bbb/aaa"
                />
              </div>
              <div class="dlg-field">
                <span>{{ dlgCountLabel }}</span>
                <input
                  v-model="state.dialogCount"
                  min="0"
                  type="number"
                  :placeholder="state.dialogModule === 'sign' ? '不填默认为 1' : '请输入数字'"
                />
              </div>
              <p v-if="state.error" class="error">{{ state.error }}</p>
            </div>
            <div class="dlg-actions">
              <button class="dlg-cancel" @click="closeDialog">取消</button>
              <button
                class="dlg-ok"
                :disabled="!dlgSubmitReady"
                @click="dialogConfirm"
              >提交</button>
            </div>
          </div>
        </div>
      </transition>
    </teleport>
</template>

<style scoped>
.mask {
  position: fixed;
  inset: 0;
  background: rgba(74, 42, 58, 0.4);
  backdrop-filter: blur(3px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: 24px;
}

.dialog {
  width: 380px;
  max-width: 100%;
  background: var(--card);
  border-radius: 14px;
  padding: 20px;
  box-shadow: 0 12px 40px rgba(74, 42, 58, 0.25);
}

.dlg-hint {
  font-size: 12px;
  color: #868686;
  text-align: center;
  margin: -8px 0 14px;
}

.dlg-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  text-align: center;
  margin-bottom: 16px;
}

.dlg-field {
  display: block;
  margin-top: 10px;
}

.dlg-field span {
  display: block;
  font-size: 12px;
  color: #868686;
  margin-bottom: 6px;
}

.dlg-field .required {
  font-style: normal;
  color: #ff5c8a;
  margin-left: 2px;
}

.dlg-cats {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.dlg-cats .dlg-cat {
  flex: 1;
  min-width: 0;
}

.dlg-cat {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 5px 12px;
  border: 1.5px solid var(--text);
  border-radius: 4px;
  background: #fff;
  color: var(--text);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
  transition: background 0.15s, color 0.15s;
}

.dlg-cat.active {
  background: var(--text);
  color: #fff;
}

.dlg-cat:has(input:disabled) {
  opacity: 0.6;
  cursor: not-allowed;
}

.dlg-field input {
  width: 100%;
  padding: 9px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 14px;
}

.dlg-field input::placeholder {
  color: #b9bcc8;
}

.dlg-field input:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(253, 142, 198, 0.25);
}

.shot-area {
  position: relative;
}

.shot-pick {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 90px;
  border: 1px dashed var(--border);
  border-radius: 6px;
  cursor: pointer;
  overflow: hidden;
}

.shot-pick:hover {
  border-color: var(--primary);
  background: #fff0f7;
}

.shot-pick.filled {
  border-style: solid;
}

.shot-pick img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.shot-ph {
  font-size: 13px;
  color: #b9bcc8;
}

.shot-del {
  position: absolute;
  top: 6px;
  right: 6px;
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

.shot-del:hover {
  background: rgba(0, 0, 0, 0.65);
}

.dlg-actions {
  display: flex;
  gap: 10px;
  margin-top: 18px;
}

.error {
  color: var(--primary-dark);
  font-size: 13px;
  margin: 10px 0 0;
}

.dlg-cancel,
.dlg-ok {
  flex: 1;
  padding: 10px 0;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  border: none;
}

.dlg-ok {
  background: var(--grad);
  color: #fff;
  font-weight: 600;
}

.dlg-ok:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  filter: none;
}

.dlg-ok:hover:not(:disabled) {
  filter: brightness(1.05);
}

.dlg-enter-active,
.dlg-leave-active {
  transition: opacity 0.18s ease;
}

.dlg-enter-from,
.dlg-leave-to {
  opacity: 0;
}
</style>


