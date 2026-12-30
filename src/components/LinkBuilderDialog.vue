<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { attachDialogLightDismiss } from '../utils/dialogLightDismiss';
import { copyTextWithFallback } from '../utils/clipboard';

const props = defineProps<{
  currentTo: string;
  currentFrom: string;
}>();

const emit = defineEmits<{
  (e: 'apply', payload: { to: string; from: string }): void;
  (e: 'toast', message: string): void;
}>();

const dialogRef = ref<HTMLDialogElement | null>(null);
const toInput = ref('');
const fromInput = ref('punctum.');
const copied = ref(false);

let detachDismiss = () => {};

onMounted(() => {
  if (dialogRef.value) {
    detachDismiss = attachDialogLightDismiss(dialogRef.value);
  }
});

onBeforeUnmount(() => {
  detachDismiss();
});

const generatedUrl = computed(() => {
  const url = new URL(window.location.href);
  url.search = '';
  const toVal = toInput.value.trim();
  const fromVal = fromInput.value.trim();
  if (toVal) url.searchParams.set('to', toVal);
  if (fromVal && fromVal !== 'punctum.') {
    url.searchParams.set('from', fromVal);
  }
  return url.toString();
});

function open() {
  toInput.value = props.currentTo;
  fromInput.value = props.currentFrom || 'punctum.';
  copied.value = false;
  dialogRef.value?.showModal();
}

function close() {
  dialogRef.value?.close();
}

async function copyLink() {
  const ok = await copyTextWithFallback(generatedUrl.value);
  if (ok) {
    copied.value = true;
    emit('toast', '专属定制链接已复制到剪贴板');
    setTimeout(() => {
      copied.value = false;
    }, 2200);
  } else {
    emit('toast', '复制失败，请手动选中上方链接复制');
  }
}

function applyPreview() {
  emit('apply', {
    to: toInput.value.trim(),
    from: fromInput.value.trim() || 'punctum.',
  });
  close();
}

defineExpose({ open, close });
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="link-builder-title"
    class="link-dialog"
  >
    <div class="dialog-head">
      <div>
        <h1 id="link-builder-title" class="dialog-title">生成专属定制链接</h1>
        <p class="dialog-desc">填上对方称呼与落款，发出去即是专属元旦贺卡。</p>
      </div>
      <button type="button" class="icon-close" aria-label="关闭弹窗" @click="close">
        ✕
      </button>
    </div>

    <form class="link-form" @submit.prevent="copyLink">
      <div class="field">
        <label for="link-to">收件人称呼（?to=）</label>
        <input
          id="link-to"
          v-model="toInput"
          type="text"
          maxlength="20"
          autofocus
          placeholder="留空为通用群发版，例如：阿泽 / 302 宿舍"
        />
      </div>

      <div class="field">
        <label for="link-from">落款署名（?from=）</label>
        <input
          id="link-from"
          v-model="fromInput"
          type="text"
          maxlength="20"
          placeholder="默认 punctum."
        />
      </div>

      <div class="preview-box">
        <span class="preview-label">生成的分享链接</span>
        <code class="preview-url">{{ generatedUrl }}</code>
      </div>

      <div class="dialog-actions">
        <button type="button" class="btn-ghost" @click="applyPreview">
          直接预览效果
        </button>
        <button type="submit" class="btn-primary">
          {{ copied ? '已复制 ✓' : '一键复制链接' }}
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
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-muted);
  width: 30px;
  height: 30px;
  border-radius: 50%;
  cursor: pointer;
  display: grid;
  place-items: center;
}

.icon-close:hover {
  color: var(--text-primary);
  background: var(--accent-soft);
}

.link-form {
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

.preview-box {
  padding: 11px 12px;
  border-radius: 10px;
  background: var(--accent-soft);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.preview-label {
  font-size: 11px;
  color: var(--text-muted);
}

.preview-url {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--accent);
  word-break: break-all;
  line-height: 1.45;
  user-select: all;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 2px;
}

.btn-ghost,
.btn-primary {
  padding: 9px 16px;
  border-radius: 999px;
  font-size: 13px;
  cursor: pointer;
}

.btn-ghost {
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-secondary);
}

.btn-ghost:hover {
  background: var(--accent-soft);
  color: var(--text-primary);
}

.btn-primary {
  border: 1px solid transparent;
  background: var(--accent);
  color: var(--accent-text);
  font-weight: 600;
}

.btn-primary:hover {
  opacity: 0.92;
}
</style>
