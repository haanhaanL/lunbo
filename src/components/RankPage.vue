<script setup>
import { computed, ref } from 'vue'
import { useRepost } from '../composables/repost'

const { state, repostDay } = useRepost()

const pad = (n) => String(n).padStart(2, '0')
const now = new Date()
const monthKey = now.getFullYear() + '-' + pad(now.getMonth() + 1)

const commentDay = computed(() => {
  const map = { ...state.archive.comment }
  for (const it of state.comments) {
    if (!it.date || it.count === null) continue
    map[it.date] = (map[it.date] || 0) + (Number(it.count) || 0)
  }
  return map
})

const myRepost = computed(() => {
  let total = 0
  for (const [d, c] of Object.entries(repostDay.value)) {
    if (d.startsWith(monthKey)) total += Number(c)
  }
  return total
})

const myComment = computed(() => {
  let total = 0
  for (const [d, c] of Object.entries(commentDay.value)) {
    if (d.startsWith(monthKey)) total += Number(c)
  }
  return total
})

const myTotal = computed(() => myRepost.value + myComment.value)

// 各榜单虚拟数据（不含我）
const mock = {
  all: [
    { name: '星野樱', fwd: 2210, comment: 890 },
    { name: 'milktea', fwd: 1802, comment: 962 },
    { name: '小葵', fwd: 1633, comment: 721 },
    { name: '桃子太太', fwd: 1401, comment: 153 },
    { name: 'Nana', fwd: 1205, comment: 265 },
    { name: '奶油泡芙', fwd: 1024, comment: 618 },
    { name: '青柠', fwd: 936, comment: 317 },
    { name: '软糖', fwd: 702, comment: 214 },
    { name: '阿澈', fwd: 610, comment: 317 },
    { name: '柚子茶', fwd: 520, comment: 180 }
  ],
  fwd: [
    { name: '星野樱', total: 2210 },
    { name: 'milktea', total: 1802 },
    { name: '小葵', total: 1633 },
    { name: '桃子太太', total: 1401 },
    { name: 'Nana', total: 1205 },
    { name: '奶油泡芙', total: 1024 },
    { name: '青柠', total: 936 },
    { name: '软糖', total: 702 },
    { name: '阿澈', total: 610 },
    { name: '柚子茶', total: 520 }
  ],
  comment: [
    { name: 'milktea', total: 962 },
    { name: '星野樱', total: 890 },
    { name: '小葵', total: 721 },
    { name: '奶油泡芙', total: 618 },
    { name: '阿澈', total: 317 },
    { name: 'Nana', total: 265 },
    { name: '软糖', total: 214 },
    { name: '柚子茶', total: 180 },
    { name: '桃子太太', total: 153 }
  ]
}

const boards = [
  { key: 'all', label: '总榜' },
  { key: 'fwd', label: '转发榜' },
  { key: 'comment', label: '评论榜' }
]
const board = ref('all')

const myValue = computed(() =>
  board.value === 'fwd'
    ? myRepost.value
    : board.value === 'comment'
      ? myComment.value
      : score(myRepost.value, myComment.value)
)

const score = (fwd, comment) =>
  Math.round((fwd / 2000 + comment / 200) * 100) / 100

const list = computed(() => {
  const arr = []
  for (const x of mock[board.value]) {
    const total =
      board.value === 'all' ? score(x.fwd, x.comment) : x.total
    arr.push({ name: x.name, total })
  }
  arr.push({ name: 'momo', me: true, total: myValue.value })
  arr.sort((a, b) => b.total - a.total)
  return arr.map((x, idx) => ({ ...x, rank: idx + 1 }))
})

const myRank = computed(() => {
  const found = list.value.find((x) => x.me)
  return found ? found.rank : '—'
})

const boardLabel = computed(() =>
  `${pad(now.getMonth() + 1)}月${boards.find((b) => b.key === board.value)?.label || ''}`
)
</script>

<template>
  <section>
    <nav class="board-tabs">
      <button
        v-for="b in boards"
        :key="b.key"
        class="board-tab"
        :class="{ active: board === b.key }"
        @click="board = b.key"
      >
        {{ b.label }}
      </button>
    </nav>

    <div class="card my-rank">
      <div class="cell">
        <strong>{{ myRank }}</strong>
        <span>我的排名</span>
      </div>
      <div class="cell">
        <strong>{{ myValue }}</strong>
        <span>累计数据</span>
      </div>
    </div>

    <div class="card rank-list">
      <div class="mod-title">{{ boardLabel }}</div>
      <div
        v-for="r in list"
        :key="r.name"
        class="rank-row"
      >
        <span class="rank-no" :class="r.rank <= 3 ? 't' + r.rank : ''">{{ r.rank }}</span>
        <div class="rank-user">
          <span class="avatar">{{ r.name.slice(0, 1) }}</span>
          <span class="name">{{ r.name }}</span>
        </div>
        <strong class="total">{{ r.total }}</strong>
      </div>
    </div>
  </section>
</template>

<style scoped src="./page.css"></style>

<style scoped>

</style>

<style scoped>
.board-tabs {
  display: flex;
  gap: 6px;
  margin-bottom: 12px;
}

.board-tab {
  flex: 1;
  padding: 6px 0;
  border: none;
  background: transparent;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  color: var(--text);
}

.board-tab.active {
  background: var(--card);
  color: var(--text);
  font-weight: 600;
  box-shadow: var(--shadow);
}

.my-rank {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 10px;
  margin-bottom: 12px;
}

.my-rank .cell {
  display: flex;
  flex-direction: column-reverse;
  align-items: center;
  justify-content: center;
  gap: 2px;
}

.my-rank .cell + .cell {
  border-left: 1px solid #fff3fa;
}

.my-rank .cell span {
  color: #868686;
  font-size: 12px;
  text-align: center;
}

.my-rank .cell strong {
  color: var(--text);
  font-size: 20px;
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

.rank-list {
  margin-top: 4px;
  padding: 10px 10px 10px;
}

.rank-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
}

.rank-row.me + .rank-row {
  border-top: 1px solid #fff3fa;
}

.rank-row + .rank-row {
  border-top: 1px solid #fff3fa;
}



.rank-no {
  position: relative;
  width: 22px;
  height: 22px;
  text-align: center;
  line-height: 22px;
  color: #b9bcc8;
  font-size: 13px;
  font-weight: 600;
  flex: none;
}

.rank-no.t1,
.rank-no.t2,
.rank-no.t3 {
  border-radius: 50%;
  color: #fff;
}

.rank-no.t1 {
  background: #ffb02e;
}

.rank-no.t2 {
  background: #c9cdd8;
}

.rank-no.t3 {
  background: #d9925f;
}


.rank-row {
  position: relative;
}

.rank-user {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--grad);
  color: #fff;
  font-size: 13px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.name {
  color: var(--text);
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.total {
  color: var(--text);
  font-size: 15px;
  font-weight: 700;
  flex: none;
}
</style>
