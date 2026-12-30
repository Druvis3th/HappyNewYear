<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { BlessingItem } from '../types/blessing';
import { attachDialogLightDismiss } from '../utils/dialogLightDismiss';

const props = defineProps<{
  blessings: BlessingItem[];
  isAdmin?: boolean;
}>();

const emit = defineEmits<{
  (e: 'locate', blessing: BlessingItem): void;
  (e: 'like', id: string): void;
  (e: 'pin', payload: { id: string; pinned: boolean }): void;
  (e: 'delete', id: string): void;
  (e: 'request-admin'): void;
  (e: 'logout-admin'): void;
}>();

const dialogRef = ref<HTMLDialogElement | null>(null);
const filterMode = ref<'all' | 'friends'>('all');
let titleTapCount = 0;
let titleTapTimer = 0;

function handleTitleTap() {
  if (props.isAdmin) return;
  titleTapCount++;
  window.clearTimeout(titleTapTimer);
  if (titleTapCount >= 5) {
    titleTapCount = 0;
    close();
    emit('request-admin');
    return;
  }
  titleTapTimer = window.setTimeout(() => {
    titleTapCount = 0;
  }, 2200);
}

let detachDismiss = () => {};

onMounted(() => {
  if (dialogRef.value) {
    detachDismiss = attachDialogLightDismiss(dialogRef.value);
  }
});

onBeforeUnmount(() => {
  detachDismiss();
});

const friendCount = computed(() => props.blessings.filter((b) => !b.isSeed).length);

const filteredBlessings = computed(() => {
  const list =
    filterMode.value === 'friends'
      ? props.blessings.filter((b) => !b.isSeed)
      : props.blessings;

  return [...list].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    if (Boolean(a.isSeed) !== Boolean(b.isSeed)) return a.isSeed ? 1 : -1;
    return b.createdAt.localeCompare(a.createdAt);
  });
});

function open() {
  dialogRef.value?.showModal();
}

function close() {
  dialogRef.value?.close();
}

function handleLocate(b: BlessingItem) {
  emit('locate', b);
  close();
}

defineExpose({ open, close });
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="wall-title"
    class="wall-dialog"
  >
    <div class="dialog-head">
      <div class="head-title-group">
        <span class="dialog-seal" aria-hidden="true">录</span>
        <div>
          <h1 id="wall-title" class="dialog-title" @click="handleTitleTap">2027 祝福墙</h1>
          <p class="dialog-desc">
            共 {{ blessings.length }} 条祝福织就这只羊 · 点击任意一条在 3D 羊身上定位
          </p>
        </div>
      </div>
      <button type="button" class="icon-close" aria-label="关闭祝福墙" @click="close">
        ✕
      </button>
    </div>

    <div v-if="isAdmin" class="admin-banner">
      <span>管理模式已开启（可置顶 / 删除留言）</span>
      <button type="button" class="admin-exit-btn" @click="emit('logout-admin')">退出管理</button>
    </div>

    <div class="filter-bar">
      <button
        type="button"
        class="filter-btn"
        :class="{ active: filterMode === 'all' }"
        @click="filterMode = 'all'"
      >
        全部 ({{ blessings.length }})
      </button>
      <button
        type="button"
        class="filter-btn"
        :class="{ active: filterMode === 'friends' }"
        @click="filterMode = 'friends'"
      >
        真实留言 ({{ friendCount }})
      </button>
    </div>

    <div class="wall-list">
      <article
        v-for="item in filteredBlessings"
        :key="item.id"
        class="wall-card"
        :class="{ pinned: item.pinned, friend: !item.isSeed }"
      >
        <div class="card-top">
          <div class="author-wrap">
            <span v-if="item.pinned" class="tag-pin">置顶</span>
            <span v-else-if="!item.isSeed" class="tag-friend">好友</span>
            <span class="author">{{ item.author }}</span>
          </div>
          <span class="short-chip">#{{ item.shortLabel }}</span>
        </div>

        <p class="card-content">{{ item.content }}</p>

        <div class="card-foot">
          <button type="button" class="mini-btn" @click="handleLocate(item)">
            在 3D 羊上查看 ↗
          </button>
          <div class="foot-right">
            <template v-if="isAdmin">
              <button
                type="button"
                class="mini-btn admin-op"
                @click="emit('pin', { id: item.id, pinned: !item.pinned })"
              >
                {{ item.pinned ? '取消置顶' : '置顶' }}
              </button>
              <button
                type="button"
                class="mini-btn admin-del"
                @click="emit('delete', item.id)"
              >
                删除
              </button>
            </template>
            <button type="button" class="mini-btn" @click="emit('like', item.id)">
              同祝 · {{ item.likes }}
            </button>
          </div>
        </div>
      </article>
    </div>
  </dialog>
</template>

<style scoped>
.wall-dialog {
  max-width: min(94vw, 520px);
  max-height: min(82vh, 660px);
}

.dialog-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 20px 22px 14px;
  border-bottom: 1px solid var(--paper-hairline);
  flex-shrink: 0;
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
  background: var(--paper-muted);
  color: var(--ink-primary);
}

.filter-bar {
  display: flex;
  gap: 8px;
  padding: 10px 22px;
  border-bottom: 1px solid var(--paper-hairline);
  background: var(--paper-canvas);
  flex-shrink: 0;
}

.filter-btn {
  border: 1px solid var(--paper-hairline-strong);
  background: transparent;
  color: var(--ink-secondary);
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.08em;
  padding: 5px 13px;
  border-radius: 4px;
  cursor: pointer;
}

.filter-btn.active {
  background: var(--cinnabar);
  color: #fcf9f2;
  border-color: var(--cinnabar);
  font-weight: 500;
}

.wall-list {
  padding: 14px 22px 22px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: var(--paper-canvas);
}

.wall-card {
  padding: 14px 16px;
  border-radius: 4px;
  border: 1px solid var(--paper-hairline);
  background: var(--paper-surface);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.wall-card.friend {
  border-left: 2.5px solid var(--ink-primary);
}

.wall-card.pinned {
  border-color: var(--cinnabar-border);
  border-left: 3px solid var(--cinnabar);
  background: #ffffff;
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.author-wrap {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.tag-pin,
.tag-friend {
  font-family: var(--font-serif);
  font-size: 10px;
  letter-spacing: 0.08em;
  padding: 1px 6px;
  border-radius: 2px;
  font-weight: 600;
}

.tag-pin {
  background: var(--cinnabar);
  color: #fcf9f2;
}

.tag-friend {
  border: 1px solid var(--paper-hairline-strong);
  color: var(--ink-secondary);
}

.author {
  font-family: var(--font-serif);
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--ink-primary);
}

.short-chip {
  font-family: var(--font-serif);
  font-size: 11px;
  letter-spacing: 0.06em;
  color: var(--ink-muted);
}

.card-content {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 14px;
  line-height: 1.75;
  color: var(--ink-secondary);
}

.card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 8px;
  border-top: 1px solid var(--paper-hairline);
}

.mini-btn {
  border: none;
  background: transparent;
  color: var(--ink-muted);
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.04em;
  padding: 3px 7px;
  border-radius: 3px;
  cursor: pointer;
}

.mini-btn:hover {
  color: var(--cinnabar);
  background: var(--cinnabar-soft);
}

.admin-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 22px;
  font-family: var(--font-serif);
  font-size: 12px;
  color: var(--cinnabar);
  background: rgba(178, 44, 36, 0.08);
  border-bottom: 1px solid var(--cinnabar-border);
  flex-shrink: 0;
}

.admin-exit-btn {
  border: 1px solid var(--cinnabar-border);
  background: transparent;
  color: var(--cinnabar);
  font-family: var(--font-serif);
  font-size: 11px;
  padding: 2px 10px;
  border-radius: 3px;
  cursor: pointer;
}

.admin-exit-btn:hover {
  background: var(--cinnabar);
  color: #fcf9f2;
}

.foot-right {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.mini-btn.admin-op {
  color: var(--ink-primary);
  font-weight: 600;
}

.mini-btn.admin-del {
  color: var(--cinnabar);
}

.mini-btn.admin-del:hover {
  background: var(--cinnabar);
  color: #fcf9f2;
}
</style>
