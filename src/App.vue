<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { SEED_BLESSINGS } from './data/seedBlessings';
import { THEMES } from './themes/themes';
import type { BlessingItem } from './types/blessing';
import {
  createBlessing,
  deleteBlessing,
  fetchBlessings,
  likeBlessing,
  setBlessingPinned,
} from './api/blessingsApi';
import { SheepScene, type SheepSceneController } from './three/SheepScene';
import { SheepFallback2D } from './three/SheepFallback2D';
import { folkAudio } from './audio/folkShortTune';
import type { CountdownParts } from './components/CountdownHeader.vue';
import MusicToggle from './components/MusicToggle.vue';
import OpeningCover from './components/OpeningCover.vue';
import Retrospective2026 from './components/Retrospective2026.vue';
import NewYearFestiveChapter from './components/NewYearFestiveChapter.vue';
import FortuneStickChapter from './components/FortuneStickChapter.vue';
import YearEndLetterChapter from './components/YearEndLetterChapter.vue';
import ChineseOrnaments from './components/ChineseOrnaments.vue';
import BlessingComposerDialog from './components/BlessingComposerDialog.vue';
import LinkBuilderDialog from './components/LinkBuilderDialog.vue';
import BlessingWallDialog from './components/BlessingWallDialog.vue';
import BlessingCardOverlay from './components/BlessingCardOverlay.vue';
import AdminAuthDialog from './components/AdminAuthDialog.vue';

const ADMIN_SESSION_KEY = 'hny2027_admin_token';
const TARGET_TIMESTAMP = new Date('2027-01-01T00:00:00+08:00').getTime();
const CRIMSON_THEME = THEMES.crimson;

type ChapterId =
  | 'chapter-cover'
  | 'chapter-2026'
  | 'chapter-festive'
  | 'chapter-fortune'
  | 'chapter-eve'
  | 'chapter-sheep';

const CHAPTER_NAV: Array<{ id: ChapterId; label: string }> = [
  { id: 'chapter-cover', label: '启封' },
  { id: 'chapter-2026', label: '丙午' },
  { id: 'chapter-festive', label: '翻历' },
  { id: 'chapter-fortune', label: '拾笺' },
  { id: 'chapter-eve', label: '灯下' },
  { id: 'chapter-sheep', label: '牧羊' },
];

function parseInitialParams() {
  const params = new URLSearchParams(window.location.search);
  const to = (params.get('to') || '').trim().slice(0, 20);
  const from = (params.get('from') || '我的朋友').trim().slice(0, 20) || '我的朋友';
  const wantAdmin = params.get('admin') === '1';
  return { to, from, wantAdmin };
}

function loadAdminToken(): string {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) || '';
  } catch {
    return '';
  }
}

const initial = parseInitialParams();
const toName = ref<string>(initial.to);
const fromName = ref<string>(initial.from);
const previewMidnight = ref(false);
const blessings = ref<BlessingItem[]>([...SEED_BLESSINGS]);
const selectedBlessing = ref<BlessingItem | null>(null);
const toastMessage = ref('');
const using2DFallback = ref(false);
const activeChapter = ref<ChapterId>('chapter-cover');
const submittingWish = ref(false);
const adminToken = ref<string>(loadAdminToken());
const isAdmin = computed(() => adminToken.value.length > 0);

const finaleSectionRef = ref<HTMLElement | null>(null);
const stageRef = ref<HTMLDivElement | null>(null);
const composerRef = ref<InstanceType<typeof BlessingComposerDialog> | null>(null);
const linkBuilderRef = ref<InstanceType<typeof LinkBuilderDialog> | null>(null);
const wallRef = ref<InstanceType<typeof BlessingWallDialog> | null>(null);
const adminAuthRef = ref<InstanceType<typeof AdminAuthDialog> | null>(null);

let sceneController: SheepSceneController | null = null;
let countdownTimer = 0;
let toastTimer = 0;
let chapterObserver: IntersectionObserver | null = null;
let finaleObserver: IntersectionObserver | null = null;
let hasGreetedFinale = false;

function computeCountdown(): CountdownParts {
  const diff = TARGET_TIMESTAMP - Date.now();
  if (diff <= 0) {
    return { days: '00', hours: '00', minutes: '00', seconds: '00', reached: true };
  }
  const totalSec = Math.floor(diff / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return {
    days: String(d).padStart(2, '0'),
    hours: String(h).padStart(2, '0'),
    minutes: String(m).padStart(2, '0'),
    seconds: String(s).padStart(2, '0'),
    reached: false,
  };
}

const countdown = ref<CountdownParts>(computeCountdown());
const isMidnightEffective = computed(() => countdown.value.reached || previewMidnight.value);

function showToast(msg: string) {
  toastMessage.value = msg;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastMessage.value = '';
  }, 2800);
}

function scrollToChapter(id: ChapterId, startMusic = false) {
  if (startMusic) {
    void folkAudio.startIfNotMuted();
  }
  const el = document.getElementById(id);
  el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function toggleMidnightPreview() {
  previewMidnight.value = !previewMidnight.value;
}

function handleCarryFortuneWish(draft: string) {
  scrollToChapter('chapter-sheep');
  window.setTimeout(() => {
    composerRef.value?.open(draft);
  }, 520);
}

async function syncBlessingsFromServer() {
  try {
    const remote = await fetchBlessings();
    if (remote.length > 0) {
      blessings.value = remote;
      sceneController?.setBlessings(remote);
    }
  } catch {
    // Keep pre-seeded blessings visible if API is temporarily unreachable
  }
}

async function handleSubmitBlessing(payload: { content: string; author: string }) {
  submittingWish.value = true;
  try {
    const created = await createBlessing(payload);
    blessings.value = [created, ...blessings.value.filter((b) => b.id !== created.id)];
    composerRef.value?.resetAndClose();
    selectedBlessing.value = null;
    folkAudio.playSfx('wish');
    sceneController?.flyInBlessing(created);
    showToast(`「${created.shortLabel}」已飞入二零二七祝福羊`);
  } catch (err) {
    composerRef.value?.setError(
      err instanceof Error ? err.message : '提交失败，请稍后再试。'
    );
  } finally {
    submittingWish.value = false;
  }
}

async function handleLike(id: string) {
  // Optimistic increment
  blessings.value = blessings.value.map((b) =>
    b.id === id ? { ...b, likes: b.likes + 1 } : b
  );
  if (selectedBlessing.value?.id === id) {
    selectedBlessing.value =
      blessings.value.find((b) => b.id === id) ?? selectedBlessing.value;
  }

  try {
    const updated = await likeBlessing(id);
    blessings.value = blessings.value.map((b) => (b.id === id ? updated : b));
    if (selectedBlessing.value?.id === id) {
      selectedBlessing.value = updated;
    }
  } catch (err) {
    showToast(err instanceof Error ? err.message : '点赞未同步，请稍后再试');
  }
}

function handleAdminAuthenticated(token: string) {
  adminToken.value = token;
  try {
    sessionStorage.setItem(ADMIN_SESSION_KEY, token);
  } catch {
    // Ignore
  }
  showToast('管理模式已解锁');
  wallRef.value?.open();
}

function handleLogoutAdmin() {
  adminToken.value = '';
  try {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // Ignore
  }
  showToast('已退出管理模式');
}

async function handleAdminPin(payload: { id: string; pinned: boolean }) {
  try {
    const updated = await setBlessingPinned(payload.id, payload.pinned, adminToken.value);
    blessings.value = blessings.value.map((b) => (b.id === payload.id ? updated : b));
    sceneController?.setBlessings(blessings.value);
    showToast(updated.pinned ? '已置顶该条祝福' : '已取消置顶');
  } catch (err) {
    showToast(err instanceof Error ? err.message : '置顶操作失败');
  }
}

async function handleAdminDelete(id: string) {
  try {
    await deleteBlessing(id, adminToken.value);
    blessings.value = blessings.value.filter((b) => b.id !== id);
    if (selectedBlessing.value?.id === id) {
      selectedBlessing.value = null;
    }
    sceneController?.setBlessings(blessings.value);
    showToast('已删除该条祝福');
  } catch (err) {
    showToast(err instanceof Error ? err.message : '删除失败');
  }
}

function handleLocateBlessing(item: BlessingItem) {
  selectedBlessing.value = item;
  sceneController?.focusBlessing(item.id);
}

function handleApplyCustomLink(payload: { to: string; from: string }) {
  toName.value = payload.to;
  fromName.value = payload.from;
  const url = new URL(window.location.href);
  if (payload.to) url.searchParams.set('to', payload.to);
  else url.searchParams.delete('to');
  if (payload.from && payload.from !== '我的朋友') {
    url.searchParams.set('from', payload.from);
  } else {
    url.searchParams.delete('from');
  }
  url.searchParams.delete('theme');
  window.history.replaceState({}, '', url.toString());
  document.title = payload.to
    ? `致 ${payload.to} · 2027 丁未羊年元旦快乐`
    : '2027 · 丁未羊年元旦快乐';
  showToast(payload.to ? `已切换为「致 ${payload.to}」专属视图` : '已恢复通用群发视图');
}

function launchFireworkSalvo() {
  folkAudio.playSfx('firework');
  sceneController?.triggerFirework();
  window.setTimeout(() => {
    folkAudio.playSfx('firework');
    sceneController?.triggerFirework();
  }, 260);
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && selectedBlessing.value) {
    selectedBlessing.value = null;
  }
}

watch(isMidnightEffective, (active) => {
  sceneController?.setMidnightMode(active);
});

onMounted(() => {
  document.documentElement.style.colorScheme = 'dark';
  if (toName.value) {
    document.title = `致 ${toName.value} · 2027 丁未羊年元旦快乐`;
  }

  // Strip ?admin=1 from address bar immediately and open hidden admin auth modal
  if (initial.wantAdmin) {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('admin');
    window.history.replaceState({}, '', cleanUrl.toString());
    window.setTimeout(() => {
      if (isAdmin.value) wallRef.value?.open();
      else adminAuthRef.value?.open();
    }, 220);
  }

  void syncBlessingsFromServer();

  // Initialize 3D Particle Sheep scene inside the Finale chapter
  if (stageRef.value) {
    try {
      sceneController = new SheepScene(stageRef.value, CRIMSON_THEME, (blessing) => {
        selectedBlessing.value = blessing;
      });
    } catch {
      using2DFallback.value = true;
      sceneController = new SheepFallback2D(stageRef.value, CRIMSON_THEME, (blessing) => {
        selectedBlessing.value = blessing;
      });
    }
    sceneController.setBlessings(blessings.value);
    sceneController.setMidnightMode(isMidnightEffective.value);
    sceneController.setVisible(false);
  }

  // Pause 3D loop when scrolled away from Finale; trigger welcome fireworks on first arrival
  if (finaleSectionRef.value) {
    finaleObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const visible = entry.isIntersecting;
        sceneController?.setVisible(visible);
        if (visible && !hasGreetedFinale) {
          hasGreetedFinale = true;
          window.setTimeout(() => {
            folkAudio.playSfx('firework');
            sceneController?.triggerFirework();
          }, 180);
          window.setTimeout(() => {
            folkAudio.playSfx('firework');
            sceneController?.triggerFirework();
          }, 480);
        }
      },
      { threshold: 0.12 }
    );
    finaleObserver.observe(finaleSectionRef.value);
  }

  // Track active chapter for right-side vertical scroll rail
  chapterObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          activeChapter.value = entry.target.id as ChapterId;
        }
      }
    },
    { threshold: 0.42 }
  );
  for (const ch of CHAPTER_NAV) {
    const el = document.getElementById(ch.id);
    if (el) chapterObserver.observe(el);
  }

  countdownTimer = window.setInterval(() => {
    countdown.value = computeCountdown();
  }, 1000);
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.clearInterval(countdownTimer);
  window.clearTimeout(toastTimer);
  window.removeEventListener('keydown', handleKeydown);
  chapterObserver?.disconnect();
  finaleObserver?.disconnect();
  sceneController?.dispose();
  sceneController = null;
  folkAudio.stop(false);
});
</script>

<template>
  <main class="folio-shell">
    <!-- 右上角新中式民乐短调开关 -->
    <MusicToggle />

    <!-- 右侧极简竖排章节导览 -->
    <nav class="chapter-rail" aria-label="长卷章节导航">
      <button
        v-for="item in CHAPTER_NAV"
        :key="item.id"
        type="button"
        class="rail-item"
        :class="{ active: activeChapter === item.id }"
        :aria-current="activeChapter === item.id ? 'true' : undefined"
        @click="scrollToChapter(item.id)"
      >
        <span class="rail-dot" aria-hidden="true" />
        <span class="rail-label">{{ item.label }}</span>
      </button>
    </nav>

    <!-- 序章 · 启封 -->
    <OpeningCover
      :to-name="toName"
      :from-name="fromName"
      :countdown="countdown"
      :preview-midnight="previewMidnight"
      @scroll-retro="scrollToChapter('chapter-2026', true)"
      @scroll-finale="scrollToChapter('chapter-sheep', true)"
    />

    <!-- 卷壹 · 丙午记事（2026 回望：智涌 AI / 格物科学 / 人间烟火） -->
    <Retrospective2026 @scroll-fortune="scrollToChapter('chapter-festive')" />

    <!-- 卷外 · 岁末翻历（撕下 2026 末页翻开元旦 + 跨年岁末九事打卡） -->
    <NewYearFestiveChapter @carry-wish="handleCarryFortuneWish" />

    <!-- 卷贰 · 丁未拾笺（摇签筒互动） -->
    <FortuneStickChapter
      @carry-wish="handleCarryFortuneWish"
      @scroll-finale="scrollToChapter('chapter-sheep')"
    />

    <!-- 卷叁 · 跨年灯下（元旦四景 + 岁末短笺与举杯） -->
    <YearEndLetterChapter
      :to-name="toName"
      :from-name="fromName"
      @scroll-finale="scrollToChapter('chapter-sheep')"
    />

    <!-- 终章 · 丁未祝福羊（全屏 3D 粒子文字羊 + 升级版中式拖尾烟花） -->
    <section
      id="chapter-sheep"
      ref="finaleSectionRef"
      class="finale-section"
      aria-label="终章：丁未 3D 粒子祝福羊与烟花"
    >
      <div class="finale-frame" aria-hidden="true">
        <ChineseOrnaments kind="huiwen-corner" class="f-corner tl" />
        <ChineseOrnaments kind="huiwen-corner" class="f-corner tr" />
        <ChineseOrnaments kind="huiwen-corner" class="f-corner bl" />
        <ChineseOrnaments kind="huiwen-corner" class="f-corner br" />
        <ChineseOrnaments kind="seal" text="三阳开泰" class="finale-seal" />
      </div>

      <!-- 3D 粒子文字羊与烟花舞台 -->
      <div
        ref="stageRef"
        class="sheep-stage"
        role="region"
        aria-label="3D 粒子文字祝福羊互动舞台，支持拖拽旋转、点击文字查看祝福、点击空白处放烟花"
      />

      <!-- 终章顶部克制标题栏 -->
      <header class="finale-header">
        <div class="finale-kicker-row">
          <span v-if="toName" class="finale-to">致 {{ toName }}</span>
          <span class="finale-kicker">终章 · 丁未祝福羊</span>
        </div>

        <h2 class="finale-title">
          <template v-if="!isMidnightEffective">
            <span>二零二七</span>
            <span class="sep" aria-hidden="true">·</span>
            <span>众语成羊</span>
          </template>
          <template v-else>
            <span>二零二七</span>
            <span class="sep" aria-hidden="true">·</span>
            <span>元旦快乐</span>
          </template>
        </h2>

        <div class="finale-meta">
          <span v-if="!isMidnightEffective" class="mini-cd">
            {{ countdown.days }}天 {{ countdown.hours }}:{{ countdown.minutes }}:{{ countdown.seconds }}
          </span>
          <span v-else class="mini-cd">岁序更新，烟火可亲</span>
          <span class="meta-sep" aria-hidden="true">·</span>
          <span class="mini-sign">{{ fromName }}</span>
          <button
            v-if="!countdown.reached"
            type="button"
            class="midnight-btn"
            :class="{ active: previewMidnight }"
            @click="toggleMidnightPreview"
          >
            {{ previewMidnight ? '返回倒计时' : '预览零点' }}
          </button>
          <button
            type="button"
            class="back-up-btn"
            title="回到上一章"
            @click="scrollToChapter('chapter-eve')"
          >
            ↑ 上卷
          </button>
        </div>
      </header>

      <!-- 单条祝福浮卡 -->
      <BlessingCardOverlay
        :blessing="selectedBlessing"
        @close="selectedBlessing = null"
        @like="handleLike"
        @firework="launchFireworkSalvo"
      />

      <!-- 终章底部操作栏 -->
      <footer class="finale-dock-wrap">
        <p class="gesture-hint">
          拖拽旋转 3D 羊 · 点文字看祝福 · 点夜空放中式烟花
          <span v-if="using2DFallback">（轻量 2D 兼容视图）</span>
        </p>

        <div class="action-dock">
          <button
            type="button"
            class="dock-btn primary"
            @click="composerRef?.open()"
          >
            <span class="lbl-full">写下 2027 祝福</span>
            <span class="lbl-short">写祝福</span>
          </button>

          <button
            type="button"
            class="dock-btn"
            @click="wallRef?.open()"
          >
            祝福墙 <span class="count-pill">{{ blessings.length }}</span>
          </button>

          <button
            type="button"
            class="dock-btn"
            @click="linkBuilderRef?.open()"
          >
            <span class="lbl-full">定制链接</span>
            <span class="lbl-short">定制</span>
          </button>

          <button
            type="button"
            class="dock-btn firework-btn"
            @click="launchFireworkSalvo"
          >
            <span class="lbl-full">放烟花</span>
            <span class="lbl-short">烟花</span>
          </button>
        </div>
      </footer>
    </section>

    <!-- 原生 <dialog> 弹窗 -->
    <BlessingComposerDialog
      ref="composerRef"
      :submitting="submittingWish"
      @submit="handleSubmitBlessing"
    />
    <LinkBuilderDialog
      ref="linkBuilderRef"
      :current-to="toName"
      :current-from="fromName"
      @apply="handleApplyCustomLink"
      @toast="showToast"
    />
    <BlessingWallDialog
      ref="wallRef"
      :blessings="blessings"
      :is-admin="isAdmin"
      @locate="handleLocateBlessing"
      @like="handleLike"
      @pin="handleAdminPin"
      @delete="handleAdminDelete"
      @request-admin="adminAuthRef?.open()"
      @logout-admin="handleLogoutAdmin"
    />
    <AdminAuthDialog
      ref="adminAuthRef"
      @authenticated="handleAdminAuthenticated"
    />

    <!-- 轻提示 -->
    <Transition name="toast-fade">
      <div v-if="toastMessage" class="toast" role="status" aria-live="polite">
        {{ toastMessage }}
      </div>
    </Transition>
  </main>
</template>

<style scoped>
.folio-shell {
  position: relative;
  width: 100%;
  background: var(--lacquer-deep);
}

/* 右侧克制竖排章节导览（玄墨半透 + 朱砂菱形激活点，适配明暗双背景） */
.chapter-rail {
  position: fixed;
  right: 18px;
  top: 50%;
  transform: translateY(-50%);
  z-index: 35;
  display: flex;
  flex-direction: column;
  gap: 13px;
  padding: 13px 8px;
  border-radius: 4px;
  background: rgba(20, 17, 17, 0.82);
  border: 1px solid rgba(244, 239, 230, 0.14);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.25);
  backdrop-filter: blur(8px);
}

.rail-item {
  border: none;
  background: transparent;
  padding: 2px 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  color: rgba(244, 239, 230, 0.48);
  transition: color 0.18s ease;
}

.rail-item:hover,
.rail-item.active {
  color: var(--text-ivory);
}

.rail-dot {
  width: 6px;
  height: 6px;
  border-radius: 1px;
  transform: rotate(45deg);
  border: 1px solid currentColor;
  transition: background 0.18s ease, transform 0.18s ease, border-color 0.18s ease;
}

.rail-item.active .rail-dot {
  background: var(--cinnabar);
  border-color: var(--cinnabar);
  transform: rotate(45deg) scale(1.22);
}

.rail-label {
  font-family: var(--font-serif);
  font-size: 10px;
  letter-spacing: 0.1em;
}

/* 终章 3D 祝福羊舞台：深邃松烟夜空，让粒子羊与中式拖尾烟花极高对比绽放 */
.finale-section {
  position: relative;
  height: 100vh;
  height: 100svh;
  min-height: 520px;
  width: 100%;
  overflow: hidden;
  background:
    radial-gradient(ellipse 68% 50% at 50% 42%, rgba(178, 44, 36, 0.14) 0%, transparent 72%),
    linear-gradient(180deg, #100e0e 0%, #141111 60%, #0d0b0c 100%);
}

.finale-frame {
  position: absolute;
  inset: 16px;
  border: 1px solid rgba(244, 239, 230, 0.1);
  pointer-events: none;
  z-index: 3;
}

.f-corner {
  position: absolute;
}
.f-corner.tl { top: 8px; left: 8px; }
.f-corner.tr { top: 8px; right: 8px; transform: rotate(90deg); }
.f-corner.br { bottom: 8px; right: 8px; transform: rotate(180deg); }
.f-corner.bl { bottom: 8px; left: 8px; transform: rotate(270deg); }

.finale-seal {
  position: absolute;
  left: 26px;
  top: 26px;
}

.sheep-stage {
  position: absolute;
  inset: 0;
  z-index: 2;
  cursor: grab;
}

.sheep-stage:active {
  cursor: grabbing;
}

.finale-header {
  position: absolute;
  top: max(26px, env(safe-area-inset-top));
  left: 50%;
  transform: translateX(-50%);
  z-index: 12;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  width: min(92vw, 560px);
  pointer-events: none;
}

.finale-kicker-row {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 4px;
}

.finale-to {
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.14em;
  color: var(--text-ivory);
  padding: 1px 10px;
  border-left: 2px solid var(--cinnabar);
  background: rgba(178, 44, 36, 0.16);
}

.finale-kicker {
  font-family: var(--font-serif);
  font-size: 11.5px;
  letter-spacing: 0.28em;
  color: var(--brass);
}

.finale-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: clamp(22px, 3.2vw, 31px);
  font-weight: 500;
  letter-spacing: 0.16em;
  color: var(--text-ivory);
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
}

.finale-title .sep {
  color: var(--cinnabar);
}

.finale-meta {
  margin-top: 8px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
  pointer-events: auto;
  padding: 5px 14px;
  border-radius: 4px;
  background: rgba(20, 17, 17, 0.78);
  border: 1px solid var(--ink-hairline);
  backdrop-filter: blur(8px);
}

.mini-cd {
  font-family: var(--font-serif);
  font-variant-numeric: tabular-nums;
  font-size: 12.5px;
  letter-spacing: 0.08em;
  color: var(--text-ivory);
}

.meta-sep {
  opacity: 0.35;
  color: var(--text-ivory);
}

.mini-sign {
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.08em;
  color: var(--text-ivory-2);
}

.midnight-btn {
  border: 1px solid var(--ink-hairline-strong);
  background: transparent;
  color: var(--text-ivory);
  font-family: var(--font-serif);
  font-size: 11px;
  letter-spacing: 0.08em;
  padding: 2px 9px;
  border-radius: 3px;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease;
}

.midnight-btn:hover,
.midnight-btn.active {
  background: var(--cinnabar);
  border-color: var(--cinnabar);
  color: #fcf9f2;
}

.back-up-btn {
  border: 1px solid var(--ink-hairline);
  background: transparent;
  color: var(--text-ivory-2);
  font-family: var(--font-serif);
  font-size: 11px;
  letter-spacing: 0.06em;
  padding: 2px 8px;
  border-radius: 3px;
  cursor: pointer;
}

.back-up-btn:hover {
  border-color: var(--ink-hairline-strong);
  color: var(--text-ivory);
}

.lbl-short {
  display: none;
}

/* 终章底部悬浮操作栏 */
.finale-dock-wrap {
  position: absolute;
  left: 50%;
  bottom: max(20px, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  z-index: 15;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: min(94vw, 560px);
  pointer-events: none;
}

.gesture-hint {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 11.5px;
  letter-spacing: 0.08em;
  color: var(--text-ivory-3);
  text-align: center;
  user-select: none;
}

/* 终章底部玄墨极简底座条 + 纯矿石朱砂主操作 */
.action-dock {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px;
  border-radius: 5px;
  background: rgba(22, 19, 19, 0.9);
  border: 1px solid rgba(244, 239, 230, 0.14);
  box-shadow: var(--shadow-lg);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.dock-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-ivory);
  font-family: var(--font-serif);
  font-size: 13px;
  letter-spacing: 0.08em;
  padding: 8px 14px;
  border-radius: 3px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease, transform 0.14s ease;
}

.dock-btn:hover {
  background: rgba(244, 239, 230, 0.08);
}

.dock-btn:active {
  transform: scale(0.97);
}

.dock-btn.primary {
  background: var(--cinnabar);
  color: #fcf9f2;
  border-color: var(--cinnabar);
  font-weight: 500;
  padding: 8px 18px;
}

.dock-btn.primary:hover {
  background: var(--cinnabar-hover);
  border-color: var(--cinnabar-hover);
}

.dock-btn.firework-btn {
  color: var(--brass);
  border-color: rgba(199, 176, 138, 0.28);
}

.dock-btn.firework-btn:hover {
  background: rgba(199, 176, 138, 0.12);
  border-color: rgba(199, 176, 138, 0.52);
}

.count-pill {
  font-family: var(--font-serif);
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 2px;
  background: rgba(244, 239, 230, 0.1);
  color: var(--text-ivory-2);
  font-variant-numeric: tabular-nums;
}

.toast {
  position: fixed;
  left: 50%;
  top: max(18px, env(safe-area-inset-top));
  transform: translateX(-50%);
  z-index: 50;
  padding: 9px 20px;
  border-radius: 4px;
  background: var(--paper-surface);
  border: 1px solid var(--paper-hairline-strong);
  border-left: 3px solid var(--cinnabar);
  color: var(--ink-primary);
  font-family: var(--font-serif);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.08em;
  box-shadow: var(--shadow-lg);
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, -6px);
}

@media (max-width: 760px) {
  .chapter-rail,
  .finale-seal {
    display: none;
  }
  .finale-frame {
    inset: 10px;
  }
  .dock-btn {
    padding: 8px 11px;
    font-size: 12px;
  }
  .dock-btn.primary {
    padding: 8px 13px;
  }
}

@media (max-width: 480px) {
  .action-dock {
    gap: 4px;
    padding: 5px;
    max-width: calc(100vw - 20px);
  }
  .dock-btn {
    padding: 8px 10px;
    font-size: 12px;
    gap: 4px;
  }
  .dock-btn.primary {
    padding: 8px 13px;
  }
  .lbl-full {
    display: none;
  }
  .lbl-short {
    display: inline;
  }
  .finale-meta {
    gap: 6px;
    padding: 4px 10px;
  }
  .mini-sign,
  .meta-sep {
    display: none;
  }
}
</style>
