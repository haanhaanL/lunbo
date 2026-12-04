<script setup>
import { ref, computed } from 'vue'
import { useRepost } from '../composables/repost'
import { todayStr } from '../composables/store'
import ImageCards from './ImageCards.vue'
import StatCards from './StatCards.vue'

const {
  state,
  latestCount,
  removeCard,
  submitCard,
  submitImage,
  applyCardEdit,
  applyImageEdit,
  setCardImage,
  addImageList,
  removeImageItem,
  saveImageItem,
  todayRepost
} = useRepost()

const modules = [
  { key: 'forward', label: '转发' },
  { key: 'comment', label: '评论' },
  { key: 'aiman', label: '艾漫' }
]
const activeModule = ref('forward')

const aimanTabs = [
  { key: 'sign', label: '签到' },
  { key: 'building', label: '盖楼' }
]
const aimanTab = ref('sign')

const today = todayStr()

const commentTotal = computed(() =>
  state.comments.reduce((sum, it) => {
    const n = Number(it.count)
    return sum + (Number.isFinite(n) ? n : 0)
  }, 0)
)

const signTotal = computed(() =>
  state.sign.reduce((sum, it) => {
    const n = Number(it.count)
    return sum + (Number.isFinite(n) ? n : 0)
  }, 0)
)

const buildingTotal = computed(() =>
  state.building.reduce((sum, it) => {
    const n = Number(it.count)
    return sum + (Number.isFinite(n) ? n : 0)
  }, 0)
)

const moduleStats = computed(() => {
  if (activeModule.value === 'forward') {
    return [{ label: '今日转发', value: todayRepost.value }]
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

const dialogImgEl = ref(null)

function openDialog(key) {
  state.dialogModule = key
  state.editingUid = null
  state.dialogImg = null
  state.dialogUrl = ''
  state.dialogCount = ''
  state.error = ''
  state.dialogOpen = true
}

const dlgTitle = computed(() => (state.editingUid ? '修改数据' : '新增数据'))

const dlgHint = computed(() =>
  state.dialogModule === 'forward' ? '截图和链接至少填一项' : ''
)

const dlgSubmitReady = computed(() =>
  state.dialogModule === 'forward'
    ? !!state.dialogImg || !!state.dialogUrl
    : !!state.dialogImg
)

const dlgCountLabel = computed(() =>
  state.dialogModule === 'forward'
    ? '转发数'
    : state.dialogModule === 'comment'
      ? '评论数'
      : '盖楼数'
)

async function onDialogImagePick(e) {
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
  state.error = ''
}

async function dialogConfirm() {
  const mod = state.dialogModule
  const payload = { img: state.dialogImg, url: state.dialogUrl, count: state.dialogCount }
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

function startEdit(card) {
  state.dialogModule = 'forward'
  state.editingUid = card.uid
  state.dialogImg = card.img
  state.dialogUrl = card.linkUrl || ''
  state.dialogCount = card.history?.[today] ?? ''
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
      <button class="btn add-btn" @click="openDialog('forward')">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        </svg>
        新增数据
      </button>

      <div v-if="state.cards.length" class="img-cards">
        <div v-for="(c, i) in state.cards" :key="c.uid" class="card img-card">
          <div v-if="c.img" class="img-wrap">
            <img :src="c.img" alt="" class="img-view" />
            <span class="img-tag">{{ i + 1 }}</span>
          </div>
          <label v-else class="img-empty">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="M21 15l-5-5L5 21" />
            </svg>
            暂无
            <input type="file" accept="image/*" hidden @change="onCardImgPick(c, $event)" />
          </label>
          <div class="card-body" :class="{ 'no-img': !c.img }">
            <div class="link-row">
              <a
                v-if="c.linkId"
                class="idx-link"
                :href="c.linkUrl"
                target="_blank"
                rel="noopener"
                :title="c.linkUrl"
              >
                {{ c.linkId }}
              </a>
              <span v-else class="idx-link empty-tag">暂无</span>
              <button class="icon-btn danger" title="删除" @click="removeCard(c)">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                  <path d="M18 6L6 18" />
                  <path d="M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div class="count-row">
              <span class="count">
                <template v-if="latestCount(c)">{{ latestCount(c).count }}</template>
                <template v-else>—</template>
              </span>
              <button class="icon-btn" title="编辑" @click="startEdit(c)">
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

    <teleport to="body">
      <transition name="dlg">
        <div v-if="state.dialogOpen" class="mask" @click="closeDialog">
          <div class="dialog" @click.stop>
              <div class="dlg-title">{{ dlgTitle }}</div>
              <p v-if="dlgHint" class="dlg-hint">{{ dlgHint }}</p>
            <div class="dlg-body">
              <div class="dlg-field">
                <span>截图 <i v-if="state.dialogModule !== 'forward'" class="required">*</i></span>
                <div class="shot-area">
                  <label class="shot-pick" :class="{ filled: state.dialogImg }">
                    <img v-if="state.dialogImg" :src="state.dialogImg" alt="" />
                    <span v-else class="shot-ph">上传图片</span>
                    <input ref="dialogImgEl" type="file" accept="image/*" hidden @change="onDialogImagePick" />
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
              <label v-if="state.dialogModule === 'forward'" class="dlg-field">
                <span>微博链接</span>
                <input
                  v-model="state.dialogUrl"
                  placeholder="https://weibo.com/bbb/aaa"
                />
              </label>
              <label class="dlg-field">
                <span>{{ dlgCountLabel }}</span>
                <input
                  v-model="state.dialogCount"
                  min="0"
                  type="number"
                  placeholder="数字"
                />
              </label>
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

    <template v-if="activeModule === 'comment'">
      <button class="btn add-btn" @click="openDialog('comment')">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        </svg>
        新增数据
      </button>

      <StatCards data-key="comment" />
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

      <template v-if="aimanTab === 'building'">
        <button class="btn add-btn" @click="openDialog('building')">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M12 5v14" />
            <path d="M5 12h14" />
          </svg>
          新增数据
        </button>

        <StatCards data-key="building" />
      </template>
    </template>
  </section>
</template>

<style scoped src="./page.css"></style>

<style scoped>
.module-tabs {
  display: flex;
  gap: 6px;
  background: var(--card);
  padding: 4px 6px;
  border-radius: 10px;
  box-shadow: var(--shadow);
  margin-bottom: 12px;
}

.module-tab {
  flex: 1;
  padding: 6px 0;
  border: none;
  background: transparent;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  color: var(--text);
}

.module-tab.active {
  background: #fff0f7;
  color: var(--text);
  font-weight: 600;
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
  padding: 10px;
}

.stat-grid .stat span {
  color: #868686;
}

.stat-grid .stat strong {
  color: var(--text);
  font-size: 18px;
}

.add-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  padding: 10px 0;
  font-size: 14px;
  border-radius: 6px;
  background: var(--grad);
  color: #fff;
  cursor: pointer;
  margin-bottom: 12px;
}

.add-btn:hover {
  filter: brightness(1.05);
}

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
  justify-content: space-between;
}

.card-body.no-img {
  margin-top: 0;
}

.close-btn {
  position: absolute;
  top: 8px;
  right: 8px;
}

.link-row .icon-btn.danger {
  margin-left: auto;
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

.link-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  min-width: 0;
}

.tag-input {
  flex: 1 1 auto;
  min-width: 0;
  height: 30px;
  padding: 4px 10px;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 13px;
  color: var(--text);
  text-align: left;
}

.tag-input::placeholder {
  color: #b9bcc8;
}

.tag-input:focus {
  outline: none;
  border-color: var(--primary);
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
  padding: 5px 10px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  height: 30px;
  display: inline-flex;
  align-items: center;
  min-width: 0;
  flex-shrink: 1;
}

.empty-tag {
  color: #b9bcc8;
  background: #f0f0f2;
  font-weight: 400;
  font-size: 12px;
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

.count-row .icon-btn.disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.count {
  font-size: 21px;
  font-weight: 700;
  color: var(--text);
}

.count.loading {
  color: #b9bcc8;
  font-size: 13px;
  font-weight: 400;
}

.link-row .icon-btn {
  width: 26px;
  height: 26px;
  color: var(--text);
  flex: none;
}

.link-row .icon-btn.disabled {
  opacity: 0.4;
  cursor: not-allowed;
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

.empty {
  text-align: center;
  margin-top: 20px;
}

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

.error {
  color: var(--text);
  font-size: 13px;
  margin: 10px 0 0;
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

.dlg-cancel,
.dlg-ok {
  flex: 1;
  padding: 10px 0;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  border: none;
}

.dlg-cancel {
  background: var(--bg);
  color: #868686;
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
