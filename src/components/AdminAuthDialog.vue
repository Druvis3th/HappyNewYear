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
      <div>
        <h1 id="admin-auth-title" class="dialog-title">管理入口</h1>
        <p class="dialog-desc">验证口令后，可在祝福墙直接置顶或删除留言。</p>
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
  padding: 20px 22px 12px;
  border-bottom: 1px solid var(--border);
}

.dialog-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 0.06em;
}

.dialog-desc {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--text-muted);
}

.icon-close {
  border: none;
  background: transparent;
  color: var(--text-muted);
  width: 30px;
  height: 30px;
  border-radius: 50%;
  cursor: pointer;
}

.icon-close:hover {
  color: var(--text-primary);
  background: var(--accent-soft);
}

.admin-form {
  padding: 16px 22px 22px;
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
  font-size: 12px;
  color: var(--text-secondary);
}

input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: rgba(127, 127, 127, 0.08);
  color: var(--text-primary);
  font-size: 16px;
  outline: none;
}

input:focus {
  border-color: var(--border-strong);
}

.error-msg {
  margin: 0;
  font-size: 12px;
  color: #f07167;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.btn-ghost,
.btn-primary {
  padding: 9px 18px;
  border-radius: 999px;
  font-size: 13px;
  cursor: pointer;
}

.btn-ghost {
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-secondary);
}

.btn-primary {
  border: 1px solid transparent;
  background: var(--accent);
  color: var(--accent-text);
  font-weight: 600;
}

.btn-primary:disabled {
  opacity: 0.65;
  cursor: wait;
}
</style>
