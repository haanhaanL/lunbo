<script setup>
import { state, resolveConfirm } from '../composables/confirm'
</script>

<template>
  <transition name="dlg">
    <div v-if="state.open" class="mask" @click="resolveConfirm(false)">
      <div class="dialog" @click.stop>
        <p class="msg">{{ state.message }}</p>
        <div class="actions">
          <button class="cancel" @click="resolveConfirm(false)">取消</button>
          <button class="ok" @click="resolveConfirm(true)">确定</button>
        </div>
      </div>
    </div>
  </transition>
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
  width: 300px;
  max-width: 100%;
  background: var(--card);
  border-radius: 14px;
  padding: 24px 20px 16px;
  box-shadow: 0 12px 40px rgba(74, 42, 58, 0.25);
}

.msg {
  margin: 0 0 20px;
  text-align: center;
  color: #868686;
  font-size: 14px;
  line-height: 1.6;
  word-break: break-all;
}

.actions {
  display: flex;
  gap: 10px;
}

.cancel,
.ok {
  flex: 1;
  padding: 10px 0;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  border: none;
}

.cancel {
  background: var(--bg);
  color: var(--text);
}

.cancel:hover {
  background: #ffe4f0;
}

.ok {
  background: var(--grad);
  color: #fff;
}

.ok:hover {
  filter: brightness(1.05);
}

.dlg-enter-active,
.dlg-leave-active {
  transition: opacity 0.18s ease;
}

.dlg-enter-active .dialog,
.dlg-leave-active .dialog {
  transition: transform 0.18s ease;
}

.dlg-enter-from,
.dlg-leave-to {
  opacity: 0;
}

.dlg-enter-from .dialog,
.dlg-leave-to .dialog {
  transform: scale(0.92);
}
</style>
