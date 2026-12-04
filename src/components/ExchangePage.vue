<template>
  <section>
    <div class="card board">
      <div class="mod-title">活动</div>
      <div class="banner">
        <span class="b-icon">✨</span>
        <div class="b-text">
          <strong>暂无活动</strong>
          <p>最新活动信息将在这里展示，敬请期待</p>
        </div>
      </div>
      <div class="banner">
        <span class="b-icon">🎀</span>
        <div class="b-text">
          <strong>活动占位</strong>
          <p>活动详情占位内容</p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped src="./page.css"></style>

<style scoped>
.board {
  padding: 10px;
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

.banner {
  display: flex;
  align-items: center;
  gap: 10px;
  background: linear-gradient(135deg, #fff0f7, #ffeaf4);
  border: 1px solid #ffd8ec;
  border-radius: 8px;
  padding: 12px 14px;
}

.banner + .banner {
  margin-top: 10px;
}

.b-icon {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 2px 8px rgba(253, 142, 198, 0.15);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  flex: none;
}

.b-text {
  min-width: 0;
}

.b-text strong {
  display: block;
  color: var(--text);
  font-size: 14px;
}

.b-text p {
  margin: 2px 0 0;
  color: #868686;
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
