<script setup>
import { ref, computed } from 'vue'
import { useRepost } from '../composables/repost'
import { todayStr } from '../composables/store'
import TodayPanels from './TodayPanels.vue'

const { state, repostDay } = useRepost()

const today = todayStr()
const now = new Date()
const view = ref({ y: now.getFullYear(), m: now.getMonth() })
const selected = ref(today)

function pad(n) {
  return String(n).padStart(2, '0')
}

function listSum(list) {
  return list.reduce((sum, it) => {
    const n = Number(it.count)
    return sum + (Number.isFinite(n) ? n : 0)
  }, 0)
}

function archiveSum(map) {
  return Object.values(map).reduce((sum, n) => sum + n, 0)
}

function dayMapOf(map, ...lists) {
  const merged = { ...map }
  for (const list of lists) {
    for (const it of list) {
      if (!it.date || it.count === null) continue
      merged[it.date] = (merged[it.date] || 0) + (Number(it.count) || 0)
    }
  }
  return merged
}

const commentDay = computed(() => dayMapOf(state.archive.comment, state.comments, state.items?.comments || []))
const buildingDay = computed(() => dayMapOf(state.archive.building, state.building, state.items?.building || []))
const signDay = computed(() => dayMapOf(state.archive.sign, state.sign, state.items?.sign || []))

function dailyRepost(date) {
  return repostDay.value[date] || 0
}

function dayData(date) {
  return {
    repost: dailyRepost(date),
    comment: commentDay.value[date] || 0,
    sign: signDay.value[date] || 0,
    building: buildingDay.value[date] || 0
  }
}

const totalCards = computed(() => {
  let repost = 0
  for (const date of Object.keys(repostDay.value)) repost += dailyRepost(date)
  return [
    { label: '总转发', value: repost },
    { label: '总评论', value: archiveSum(state.archive.comment) + listSum(state.comments) + listSum(state.items?.comments || []) },
    { label: '总签到', value: archiveSum(state.archive.sign) + listSum(state.sign) + listSum(state.items?.sign || []) },
    { label: '总盖楼', value: archiveSum(state.archive.building) + listSum(state.building) + listSum(state.items?.building || []) }
  ]
})

const monthKey = computed(() => `${view.value.y}-${pad(view.value.m + 1)}`)

function monthSum(map) {
  let sum = 0
  for (const [date, count] of Object.entries(map)) {
    if (date.startsWith(monthKey.value)) sum += count
  }
  return sum
}

const monthTotals = computed(() => {
  let repost = 0
  for (const date of Object.keys(repostDay.value)) {
    if (date.startsWith(monthKey.value)) repost += dailyRepost(date)
  }
  return [
    { label: '月转发', value: repost },
    { label: '月评论', value: monthSum(commentDay.value) },
    { label: '月签到', value: monthSum(signDay.value) },
    { label: '月盖楼', value: monthSum(buildingDay.value) }
  ]
})

const selectedStats = computed(() => {
  const d = dayData(selected.value)
  return [
    { label: '转发', value: d.repost },
    { label: '评论', value: d.comment },
    { label: '签到', value: d.sign },
    { label: '盖楼', value: d.building }
  ]
})

const cells = computed(() => {
  const { y, m } = view.value
  const offset = (new Date(y, m, 1).getDay() + 6) % 7
  const days = new Date(y, m + 1, 0).getDate()
  const arr = Array(offset).fill(null)
  for (let d = 1; d <= days; d++) {
    arr.push(`${view.value.y}-${pad(view.value.m + 1)}-${pad(d)}`)
  }
  return arr
})

const monthLabel = computed(() => `${view.value.y}年${view.value.m + 1}月`)

function canGoNext() {
  const { y, m } = view.value
  const now = new Date()
  return y < now.getFullYear() || (y === now.getFullYear() && m < now.getMonth())
}

function prevMonth() {
  const { y, m } = view.value
  view.value = m === 0 ? { y: y - 1, m: 11 } : { y, m: m - 1 }
}

function nextMonth() {
  if (!canGoNext()) return
  const { y, m } = view.value
  view.value = m === 11 ? { y: y + 1, m: 0 } : { y, m: m + 1 }
}

function hasData(date) {
  const d = dayData(date)
  return d.repost > 0 || d.comment > 0 || d.sign > 0 || d.building > 0
}

function isFuture(date) {
  return date > today
}

function monthsAgoDate() {
  const d = new Date()
  d.setMonth(d.getMonth() - 3)
  d.setHours(0, 0, 0, 0)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function recentThree() {
  const d = new Date()
  d.setDate(d.getDate() - 2)
  d.setHours(0, 0, 0, 0)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const canBackfill = computed(() => !isFuture(selected.value) && selected.value >= recentThree())

function backfill() {
  state.dialogDate = selected.value
  state.dialogModule = 'forward'
  state.editingUid = null
  state.dialogImg = null
  state.dialogUrl = ''
  state.dialogCount = ''
  state.error = ''
  state.dialogOpen = true
}

const weekdays = ['一', '二', '三', '四', '五', '六', '日']
</script>

<template>
  <section>
    <div class="card mod-full">
      <div v-for="c in totalCards" :key="c.label" class="mod-cell">
        <strong :class="{ zero: !c.value }">{{ c.value || '—' }}</strong>
        <span>{{ c.label }}</span>
      </div>
    </div>

    <div class="card">
      <div class="cal-head">
        <button class="cal-nav" @click="prevMonth">‹</button>
        <strong>{{ monthLabel }}</strong>
        <button class="cal-nav" :class="{ dim: !canGoNext() }" :disabled="!canGoNext()" @click="nextMonth">›</button>
      </div>

      <div class="month-totals">
        <div v-for="t in monthTotals" :key="t.label" class="month-item">
          <strong :class="{ zero: !t.value }">{{ t.value || '—' }}</strong>
          <span>{{ t.label }}</span>
        </div>
      </div>

      <div class="cal-week">
        <div v-for="w in weekdays" :key="w" class="cal-wd">{{ w }}</div>
      </div>

      <div class="cal-grid">
        <div v-for="(c, i) in cells" :key="i" class="cal-cell">
          <button
            v-if="c"
            class="cal-day"
            :class="{
              has: hasData(c),
              sel: c === selected,
              today: c === today,
              disabled: isFuture(c)
            }"
            :disabled="isFuture(c)"
            @click="!isFuture(c) && (selected = c)"
          >
            {{ Number(c.slice(8)) }}
            <span v-if="hasData(c)" class="cal-star">★</span>
          </button>
        </div>
      </div>
    </div>

    <div class="card detail-card">
      <button v-if="canBackfill" class="icon-btn hist-edit" title="补数据" @click="backfill">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
        </svg>
      </button>
      <div class="detail-head">{{ selected }}</div>
      <div class="detail-stats">
        <div v-for="s in selectedStats" :key="s.label" class="detail-item">
          <strong :class="{ zero: !s.value }">{{ s.value || '—' }}</strong>
          <span>{{ s.label }}</span>
        </div>
      </div>
    </div>

    <TodayPanels :date="selected" />
  </section>
</template>

<style scoped src="./page.css"></style>

<style scoped>
.detail-card {
  position: relative;
}

.hist-edit {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 26px;
  height: 26px;
  color: var(--text);
}


.zero,
strong.zero {
  color: #d8d8d8 !important;
}

.mod-full {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  text-align: center;
  padding: 10px;
}

.mod-full .mod-cell {
  display: flex;
  flex-direction: column-reverse;
  align-items: center;
  justify-content: center;
  gap: 2px;
}

.mod-cell + .mod-cell {
  border-left: 1px solid var(--border);
}

.mod-cell strong {
  display: block;
  font-size: 20px;
  color: var(--text);
}

.mod-cell span {
  color: #868686;
  font-size: 12px;
}

.cal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.cal-head strong {
  font-size: 15px;
  color: var(--text);
}

.cal-nav {
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 999px;
  background: #ffeaf4;
  color: var(--text);
  font-size: 17px;
  cursor: pointer;
}

.cal-nav:hover:not(:disabled) {
  background: #ffe4f0;
}

.cal-nav:disabled,
.cal-nav.dim {
  background: #f0f0f2;
  color: #b9bcc8;
  cursor: not-allowed;
}

.month-totals {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  text-align: center;
  background: linear-gradient(135deg, #fff9f3 0%, #fff2f7 100%);
  border-radius: 8px;
  padding: 8px 0;
  margin-bottom: 12px;
}

.month-item {
  display: flex;
  flex-direction: column-reverse;
  align-items: center;
  gap: 2px;
}

.month-item strong {
  display: block;
  font-size: 20px;
  color: var(--text);
}

.month-item + .month-item {
  border-left: 1px solid var(--border);
}

.month-item span {
  color: #868686;
  font-size: 12px;
}

.cal-week,
.cal-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}

.cal-wd {
  text-align: center;
  font-size: 12px;
  color: var(--muted, #868686);
  padding: 4px 0;
}

.cal-day {
  position: relative;
  width: 100%;
  height: 34px;
  border: none;
  border-radius: 8px;
  background: #fff3fa;
  color: var(--text);
  font-size: 13px;
  cursor: pointer;
}

.cal-star {
  position: absolute;
  top: 3px;
  right: 4px;
  font-size: 9px;
  color: #ff8f40;
  line-height: 1;
}

.cal-day:hover:not(:disabled):not(.sel) {
  background: var(--grad);
  color: #fff;
}

.cal-day:disabled {
  background: #f0f0f2;
  color: #b9bcc8;
  cursor: not-allowed;
}

.cal-day.has {
  background: #ffe4f0;
  font-weight: 600;
}

.cal-day.today {
  box-shadow: inset 0 0 0 1.5px var(--primary);
}

.cal-day.sel {
  background: var(--grad);
  color: #fff;
  font-weight: 700;
}

.cal-day.sel .cal-star {
  color: #fff;
}

.detail-head {
  font-size: 13px;
  font-weight: 600;
  color: var(--text);
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.detail-head::before {
  content: '';
  width: 4px;
  height: 14px;
  border-radius: 999px;
  background: var(--text);
}

.detail-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  text-align: center;
}

.detail-item {
  display: flex;
  flex-direction: column-reverse;
  align-items: center;
  gap: 2px;
}

.detail-item strong {
  display: block;
  font-size: 20px;
  color: var(--text);
}

.detail-item span {
  color: #868686;
  font-size: 12px;
}
</style>
