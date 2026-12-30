<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { verifyAdminToken } from '../api/blessingsApi';
import { attachDialogLightDismiss } from '../utils/dialogLightDismiss';

const emit = defineEmits<{
  (e: 'authenticated', token: string): void;
}>();

const dialogRef = ref<HTMLDialogElement | null>(null);
const passphrase = ref('');
const errorMsg = ref('');
const verifying = ref(false);

let detachDismiss = () => {};

onMounted(() => {
  if (dialogRef.value) {
    detachDismiss = attachDialogLightDismiss(dialogRef.value);
  }
});

onBeforeUnmount(() => {
  detachDismiss();
});

function open() {
  passphrase.value = '';
  errorMsg.value = '';
  dialogRef.value?.showModal();
}

function close() {
  dialogRef.value?.close();
}

async function handleVerify() {
  const token = passphrase.value.trim();
  if (!token) {
    errorMsg.value = '请输入管理口令。';
    return;
  }

  verifying.value = true;
  errorMsg.value = '';
  try {
    await verifyAdminToken(token);
    emit('authenticated', token);
    passphrase.value = '';
    close();
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : '验证失败，请重试。';
  } finally {
    verifying.value = false;
  }
}

defineExpose({ open, close });
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="admin-auth-title"
    class="admin-dialog"
  >
    <div class="dialog-head">
      <div class="head-title-group">
        <span class="dialog-seal" aria-hidden="true">印</span>
        <div>
          <h1 id="admin-auth-title" class="dialog-title">管理入口</h1>
          <p class="dialog-desc">验证口令后，可在祝福墙直接置顶或删除留言。</p>
        </div>
      </div>
      <button type="button" class="icon-close" aria-label="关闭管理弹窗" @click="close">
        ✕
      </button>
    </div>

    <form class="admin-form" @submit.prevent="handleVerify">
      <div class="field">
        <label for="admin-passphrase">管理口令</label>
        <input
          id="admin-passphrase"
          v-model="passphrase"
          type="password"
          autocomplete="current-password"
          autofocus
          placeholder="输入部署时配置的 ADMIN_PASSPHRASE"
        />
      </div>

      <p v-if="errorMsg" class="error-msg" role="alert">{{ errorMsg }}</p>

      <div class="dialog-actions">
        <button type="button" class="btn-ghost" @click="close">取消</button>
        <button type="submit" class="btn-primary" :disabled="verifying">
          {{ verifying ? '验证中…' : '解锁管理' }}
        </button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
.dialog-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 22px 24px 14px;
  border-bottom: 1px solid var(--paper-hairline);
}

.head-title-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.dialog-seal {
  width: 28px;
  height: 28px;
  border-radius: 2px;
  background: var(--cinnabar);
  color: #fcf9f2;
  font-family: var(--font-serif);
  font-size: 13.5px;
  font-weight: 600;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.dialog-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: var(--ink-primary);
}

.dialog-desc {
  margin: 4px 0 0;
  font-family: var(--font-serif);
  font-size: 12px;
  color: var(--ink-muted);
}

.icon-close {
  border: 1px solid transparent;
  background: transparent;
  color: var(--ink-muted);
  width: 30px;
  height: 30px;
  border-radius: 4px;
  cursor: pointer;
}

.icon-close:hover {
  color: var(--ink-primary);
  background: var(--paper-muted);
}

.admin-form {
  padding: 18px 24px 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

label {
  font-family: var(--font-serif);
  font-size: 12.5px;
  letter-spacing: 0.08em;
  color: var(--ink-secondary);
}

input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 4px;
  border: 1px solid var(--paper-hairline-strong);
  background: #ffffff;
  color: var(--ink-primary);
  font-size: 16px;
  outline: none;
}

input::placeholder {
  color: var(--ink-muted);
}

input:focus {
  border-color: var(--cinnabar);
  box-shadow: 0 0 0 3px rgba(178, 44, 36, 0.1);
}

.error-msg {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 12.5px;
  color: var(--cinnabar);
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px solid var(--paper-hairline);
}

.btn-ghost,
.btn-primary {
  font-family: var(--font-serif);
  letter-spacing: 0.1em;
  padding: 9px 18px;
  border-radius: 4px;
  font-size: 13px;
  cursor: pointer;
}

.btn-ghost {
  border: 1px solid var(--paper-hairline-strong);
  background: transparent;
  color: var(--ink-secondary);
}

.btn-ghost:hover {
  background: var(--paper-muted);
  color: var(--ink-primary);
}

.btn-primary {
  border: 1px solid var(--cinnabar);
  background: var(--cinnabar);
  color: #fcf9f2;
  font-weight: 500;
}

.btn-primary:hover {
  background: var(--cinnabar-hover);
  border-color: var(--cinnabar-hover);
}

.btn-primary:disabled {
  opacity: 0.65;
  cursor: wait;
}
</style>
