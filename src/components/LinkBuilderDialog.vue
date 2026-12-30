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
      <div class="head-title-group">
        <span class="dialog-seal" aria-hidden="true">柬</span>
        <div>
          <h1 id="link-builder-title" class="dialog-title">生成专属定制链接</h1>
          <p class="dialog-desc">填上对方称呼与落款，发出去即是专属元旦贺卡。</p>
        </div>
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
  display: grid;
  place-items: center;
}

.icon-close:hover {
  color: var(--ink-primary);
  background: var(--paper-muted);
}

.link-form {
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
  font-family: var(--font-serif);
  font-size: 16px;
  outline: none;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

input::placeholder {
  color: var(--ink-muted);
}

input:focus {
  border-color: var(--cinnabar);
  box-shadow: 0 0 0 3px rgba(178, 44, 36, 0.1);
}

.preview-box {
  padding: 12px 14px;
  border-radius: 4px;
  background: var(--paper-canvas);
  border: 1px solid var(--paper-hairline);
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.preview-label {
  font-family: var(--font-serif);
  font-size: 11.5px;
  letter-spacing: 0.08em;
  color: var(--ink-muted);
}

.preview-url {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--cinnabar);
  word-break: break-all;
  line-height: 1.5;
  user-select: all;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 4px;
  padding-top: 14px;
  border-top: 1px solid var(--paper-hairline);
}

.btn-ghost,
.btn-primary {
  font-family: var(--font-serif);
  letter-spacing: 0.1em;
  padding: 9px 16px;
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
</style>
