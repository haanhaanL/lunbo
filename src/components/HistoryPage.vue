<script setup>
import { ref, computed } from 'vue'
import { useRepost } from '../composables/repost'
import { todayStr } from '../composables/store'

const { state, dayTotals } = useRepost()

const today = todayStr()
const now = new Date()
const view = ref({ y: now.getFullYear(), m: now.getMonth() })
const selected = ref(today)

function pad(n) {
  return String(n).padStart(2, '0')
}

function imgDayMap(list) {
  const map = {}
  for (const it of list) {
    if (!it.date || it.count === null) continue
    map[it.date] = (map[it.date] || 0) + (Number(it.count) || 0)
  }
  return map
}

function listSum(list) {
  return list.reduce((sum, it) => {
    const n = Number(it.count)
    return sum + (Number.isFinite(n) ? n : 0)
  }, 0)
}

const linkDay = computed(() =>
  Object.fromEntries(dayTotals.value.map((d) => [d.date, d.count]))
)

const screenshotDay = computed(() => imgDayMap(state.screenshot))
const commentDay = computed(() => imgDayMap(state.comments))
const buildingDay = computed(() => imgDayMap(state.building))

function dailyRepost(date) {
  return Math.max(linkDay.value[date] || 0, screenshotDay.value[date] || 0)
}

function dayData(date) {
  return {
    repost: dailyRepost(date),
    comment: commentDay.value[date] || 0,
    building: buildingDay.value[date] || 0
  }
}

const totalCards = computed(() => {
  let repost = 0
  for (const date of Object.keys(linkDay.value)) repost += dailyRepost(date)
  for (const date of Object.keys(screenshotDay.value)) {
    if (!(date in linkDay.value)) repost += dailyRepost(date)
  }
  return [
    { label: '总转发', value: repost },
    { label: '总评论', value: listSum(state.comments) },
    { label: '总盖楼', value: listSum(state.building) }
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
  for (const date of Object.keys(linkDay.value)) {
    if (date.startsWith(monthKey.value)) repost += dailyRepost(date)
  }
  for (const date of Object.keys(screenshotDay.value)) {
    if (date.startsWith(monthKey.value) && !(date in linkDay.value)) {
      repost += dailyRepost(date)
    }
  }
  return [
    { label: '月转发', value: repost },
    { label: '月评论', value: monthSum(commentDay.value) },
    { label: '月盖楼', value: monthSum(buildingDay.value) }
  ]
})

const selectedStats = computed(() => {
  const d = dayData(selected.value)
  return [
    { label: '转发', value: d.repost },
    { label: '评论', value: d.comment },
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
  return d.repost > 0 || d.comment > 0 || d.building > 0
}

function isFuture(date) {
  return date > today
}

const weekdays = ['一', '二', '三', '四', '五', '六', '日']
</script>

<template>
  <section>
    <div class="card mod-full">
      <div v-for="c in totalCards" :key="c.label" class="mod-cell">
        <strong>{{ c.value }}</strong>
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
          <strong>{{ t.value }}</strong>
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
          </button>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="detail-head">当前日期：{{ selected }}</div>
      <div class="detail-stats">
        <div v-for="s in selectedStats" :key="s.label" class="detail-item">
          <strong>{{ s.value }}</strong>
          <span>{{ s.label }}</span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped src="./page.css"></style>

<style scoped>
.mod-full {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  text-align: center;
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
  font-size: 22px;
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
}

.cal-nav {
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 8px;
  background: var(--bg);
  color: var(--text);
  font-size: 17px;
  cursor: pointer;
}

.cal-nav:hover:not(:disabled) {
  background: #ffe4f0;
}

.cal-nav:disabled,
.cal-nav.dim {
  color: #b9bcc8;
  cursor: not-allowed;
}

.month-totals {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  text-align: center;
  background: var(--bg);
  border-radius: 8px;
  padding: 10px 0;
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
  width: 100%;
  aspect-ratio: 1;
  border: none;
  border-radius: 8px;
  background: #ffeaf4;
  color: var(--text);
  font-size: 13px;
  cursor: pointer;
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
  background: linear-gradient(
    135deg,
    rgba(253, 142, 198, 0.16),
    rgba(255, 143, 64, 0.16)
  );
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

.detail-head {
  font-size: 13px;
  color: var(--muted, #868686);
  margin-bottom: 10px;
}

.detail-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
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
  font-size: 22px;
  color: var(--text);
}

.detail-item span {
  color: #868686;
  font-size: 12px;
}
</style>
