<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { attachDialogLightDismiss } from '../utils/dialogLightDismiss';

const props = defineProps<{
  submitting?: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: { content: string; author: string }): void;
}>();

const dialogRef = ref<HTMLDialogElement | null>(null);
const content = ref('');
const author = ref('');
const errorMsg = ref('');

const MAX_LEN = 60;
const QUICK_PROMPTS = [
  '2027 轻舟已过，万事顺遂，常有清风入怀。',
  '愿新的一年少一点内耗，多一点松弛与好眠。',
  '丁未羊年喜气洋洋，愿所求皆如愿，代码无 Bug。',
];

let detachDismiss = () => {};

onMounted(() => {
  if (dialogRef.value) {
    detachDismiss = attachDialogLightDismiss(dialogRef.value);
  }
});

onBeforeUnmount(() => {
  detachDismiss();
});

function open(initialDraft?: string) {
  errorMsg.value = '';
  if (typeof initialDraft === 'string' && initialDraft.trim()) {
    content.value = initialDraft.trim();
  }
  dialogRef.value?.showModal();
}

function close() {
  dialogRef.value?.close();
}

function usePrompt(text: string) {
  content.value = text;
  errorMsg.value = '';
}

function handleTextareaKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    // IME-safe check (covers both standard isComposing and Safari WebKit keyCode 229)
    if (event.isComposing || event.keyCode === 229) {
      return;
    }
    handleSubmit();
  }
}

function setError(msg: string) {
  errorMsg.value = msg;
}

function resetAndClose() {
  content.value = '';
  errorMsg.value = '';
  close();
}

function handleSubmit() {
  if (props.submitting) return;
  const trimmed = content.value.trim();
  if (!trimmed) {
    errorMsg.value = '先写下一句 2027 的祝福吧。';
    return;
  }
  if (Array.from(trimmed).length > MAX_LEN) {
    errorMsg.value = `祝福请控制在 ${MAX_LEN} 字以内。`;
    return;
  }

  errorMsg.value = '';
  emit('submit', {
    content: trimmed,
    author: author.value.trim() || '一位路过的朋友',
  });
}

defineExpose({ open, close, setError, resetAndClose });
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="composer-title"
    class="composer-dialog"
  >
    <div class="dialog-head">
      <div>
        <h1 id="composer-title" class="dialog-title">写下你的 2027 祝福</h1>
        <p class="dialog-desc">提交后，你的祝福将化作微光飞入这只 3D 祝福羊。</p>
      </div>
      <button type="button" class="icon-close" aria-label="关闭弹窗" @click="close">
        ✕
      </button>
    </div>

    <form class="composer-form" @submit.prevent="handleSubmit">
      <div class="field">
        <div class="label-row">
          <label for="wish-content">新年祝福</label>
          <span class="counter" :class="{ warn: Array.from(content).length > MAX_LEN }">
            {{ Array.from(content).length }} / {{ MAX_LEN }}
          </span>
        </div>
        <textarea
          id="wish-content"
          v-model="content"
          rows="3"
          :maxlength="MAX_LEN"
          autofocus
          placeholder="例如：愿 2027 保持节奏，平安喜乐，万事顺遂…"
          @keydown="handleTextareaKeydown"
        />
        <div class="chips">
          <button
            v-for="(item, idx) in QUICK_PROMPTS"
            :key="idx"
            type="button"
            class="chip"
            @click="usePrompt(item)"
          >
            {{ item.slice(0, 12) }}…
          </button>
        </div>
      </div>

      <div class="field">
        <label for="wish-author">署名（可选）</label>
        <input
          id="wish-author"
          v-model="author"
          type="text"
          maxlength="16"
          placeholder="留空则显示为「一位路过的朋友」"
        />
      </div>

      <p v-if="errorMsg" class="error-msg" role="alert">{{ errorMsg }}</p>

      <div class="dialog-actions">
        <button type="button" class="btn-ghost" @click="close">取消</button>
        <button type="submit" class="btn-primary" :disabled="submitting">
          {{ submitting ? '正在放飞…' : '放飞并点亮祝福羊' }}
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
  flex-shrink: 0;
}

.icon-close:hover {
  color: var(--text-primary);
  background: var(--accent-soft);
}

.composer-form {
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

.label-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

label {
  font-size: 12px;
  color: var(--text-secondary);
  letter-spacing: 0.04em;
}

.counter {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.counter.warn {
  color: #f07167;
}

textarea,
input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: rgba(127, 127, 127, 0.08);
  color: var(--text-primary);
  font-size: 16px;
  line-height: 1.55;
  resize: none;
  outline: none;
  transition: border-color 0.16s ease, background 0.16s ease;
}

textarea:focus,
input:focus {
  border-color: var(--border-strong);
  background: rgba(127, 127, 127, 0.12);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 2px;
}

.chip {
  font-size: 11px;
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  transition: color 0.16s ease, border-color 0.16s ease, background 0.16s ease;
}

.chip:hover {
  color: var(--accent);
  border-color: var(--border-strong);
  background: var(--accent-soft);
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
  margin-top: 4px;
}

.btn-ghost,
.btn-primary {
  padding: 9px 18px;
  border-radius: 999px;
  font-size: 13px;
  cursor: pointer;
  transition: transform 0.15s ease, opacity 0.15s ease, background 0.15s ease;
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
