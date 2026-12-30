<script setup lang="ts">
import { computed, ref } from 'vue';
import { RETROSPECTIVE_2026, type ChronicleVolume } from '../data/retrospective2026';
import ChineseOrnaments from './ChineseOrnaments.vue';

const emit = defineEmits<{
  (e: 'scroll-fortune'): void;
}>();

const activeVolumeId = ref<ChronicleVolume['id']>('ai');
const sectionRef = ref<HTMLElement | null>(null);

const activeVolume = computed(
  () => RETROSPECTIVE_2026.find((v) => v.id === activeVolumeId.value) ?? RETROSPECTIVE_2026[0]
);

function nextVolumeOrScroll() {
  const idx = RETROSPECTIVE_2026.findIndex((v) => v.id === activeVolumeId.value);
  if (idx >= 0 && idx < RETROSPECTIVE_2026.length - 1) {
    activeVolumeId.value = RETROSPECTIVE_2026[idx + 1].id;
    sectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
    emit('scroll-fortune');
  }
}

const nextLabel = computed(() => {
  if (activeVolumeId.value === 'ai') return '翻至卷中 · 格物科学 →';
  if (activeVolumeId.value === 'science') return '翻至卷下 · 人间烟火 →';
  return '继续向下 · 丁未求签 ↓';
});
</script>

<template>
  <section
    id="chapter-2026"
    ref="sectionRef"
    class="retro-section"
    aria-labelledby="retro-heading"
  >
    <div class="section-intro">
      <span class="chapter-kicker">卷壹 · 丙午记事</span>
      <h2 id="retro-heading" class="chapter-title">二零二六，合卷回望</h2>
      <p class="chapter-lead">
        这一年世界变化很快，我们挑出三折切面——关于智能、关于科学，也关于寻常日子本身。
      </p>
    </div>

    <!-- 书签式折页卷标 -->
    <div class="volume-tabs" role="tablist" aria-label="2026 回望三卷">
      <button
        v-for="vol in RETROSPECTIVE_2026"
        :key="vol.id"
        type="button"
        role="tab"
        :aria-selected="activeVolumeId === vol.id"
        class="volume-tab"
        :class="{ active: activeVolumeId === vol.id }"
        @click="activeVolumeId = vol.id"
      >
        <span class="tab-num">{{ vol.volumeNum }}</span>
        <span class="tab-name">{{ vol.title }}</span>
        <span class="tab-name-short">{{ vol.title.split(' · ')[0] }}</span>
      </button>
    </div>

    <!-- 宣纸书卷展页 -->
    <article class="xuan-sheet" role="tabpanel" :aria-label="activeVolume.title">
      <!-- 苏式菱花窗暗纹 -->
      <svg class="lattice-watermark" viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <rect x="6" y="6" width="108" height="108" stroke="currentColor" stroke-width="0.9" />
        <polygon points="60,12 108,60 60,108 12,60" stroke="currentColor" stroke-width="0.9" />
        <circle cx="60" cy="60" r="24" stroke="currentColor" stroke-width="0.8" />
        <line x1="60" y1="6" x2="60" y2="114" stroke="currentColor" stroke-width="0.6" />
        <line x1="6" y1="60" x2="114" y2="60" stroke="currentColor" stroke-width="0.6" />
      </svg>

      <header class="sheet-header">
        <div class="sheet-title-wrap">
          <span class="sheet-vol">{{ activeVolume.volumeNum }}</span>
          <h3 class="sheet-title">{{ activeVolume.title }}</h3>
        </div>
        <ChineseOrnaments kind="seal" :text="activeVolume.seal" />
      </header>

      <p class="sheet-preface">{{ activeVolume.preface }}</p>

      <ol class="chronicle-list">
        <li v-for="entry in activeVolume.entries" :key="entry.index" class="chronicle-item">
          <div class="entry-index" aria-hidden="true">{{ entry.index }}</div>
          <div class="entry-main">
            <h4 class="entry-title">{{ entry.title }}</h4>
            <p class="entry-body">{{ entry.body }}</p>
          </div>
          <aside class="entry-margin">
            <span class="margin-dot" aria-hidden="true" />
            <span>{{ entry.marginNote }}</span>
          </aside>
        </li>
      </ol>

      <footer class="sheet-footer">
        <span class="sheet-colophon">丙午年刊 · 二零二六年十二月记</span>
        <button type="button" class="sheet-next-btn" @click="nextVolumeOrScroll">
          {{ nextLabel }}
        </button>
      </footer>
    </article>
  </section>
</template>

<style scoped>
.retro-section {
  position: relative;
  padding: clamp(72px, 10vw, 118px) 20px clamp(64px, 8vw, 96px);
  background: linear-gradient(180deg, #160406 0%, #24080c 42%, #1a0508 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.section-intro {
  text-align: center;
  max-width: 640px;
  margin-bottom: 32px;
}

.chapter-kicker {
  display: inline-block;
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.3em;
  color: rgba(229, 183, 105, 0.82);
  margin-bottom: 10px;
}

.chapter-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: clamp(24px, 3.6vw, 34px);
  font-weight: 500;
  letter-spacing: 0.14em;
  color: #f8eedb;
}

.chapter-lead {
  margin: 12px 0 0;
  font-size: 14px;
  line-height: 1.85;
  color: rgba(242, 224, 198, 0.76);
  letter-spacing: 0.04em;
}

.volume-tabs {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-bottom: -1px;
  z-index: 3;
}

.volume-tab {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  padding: 10px 20px;
  border: 1px solid rgba(229, 183, 105, 0.3);
  border-bottom: none;
  border-radius: 4px 4px 0 0;
  background: rgba(44, 11, 16, 0.72);
  color: rgba(244, 228, 200, 0.76);
  font-family: var(--font-serif);
  cursor: pointer;
  transition: background 0.18s ease, color 0.18s ease, transform 0.16s ease;
}

.volume-tab:hover {
  background: rgba(68, 17, 24, 0.9);
  color: #fbf3e4;
}

.volume-tab.active {
  background: var(--paper-bg);
  color: var(--ink-primary);
  border-color: rgba(229, 183, 105, 0.55);
  font-weight: 600;
}

.tab-num {
  font-size: 11px;
  letter-spacing: 0.14em;
  opacity: 0.7;
}

.tab-name {
  font-size: 14px;
  letter-spacing: 0.08em;
}

.tab-name-short {
  display: none;
  font-size: 13px;
  letter-spacing: 0.06em;
}

/* 宣纸展页主体 */
.xuan-sheet {
  position: relative;
  width: min(100%, 880px);
  background: linear-gradient(180deg, #f5ecd9 0%, #eee2cb 100%);
  color: var(--ink-primary);
  border: 1px solid rgba(229, 183, 105, 0.55);
  border-radius: 4px;
  padding: clamp(26px, 4.5vw, 48px) clamp(20px, 4.5vw, 52px);
  box-shadow:
    0 28px 64px rgba(8, 1, 2, 0.55),
    inset 0 0 0 6px rgba(168, 128, 76, 0.09);
  overflow: hidden;
}

.lattice-watermark {
  position: absolute;
  right: -18px;
  top: -18px;
  width: 150px;
  height: 150px;
  color: rgba(138, 92, 52, 0.1);
  pointer-events: none;
}

.sheet-header {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--paper-border);
}

.sheet-title-wrap {
  display: flex;
  align-items: baseline;
  gap: 12px;
  flex-wrap: wrap;
}

.sheet-vol {
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.2em;
  color: var(--cinnabar);
  font-weight: 600;
}

.sheet-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: clamp(20px, 2.8vw, 26px);
  font-weight: 600;
  letter-spacing: 0.1em;
  color: var(--ink-primary);
}

.sheet-preface {
  margin: 18px 0 26px;
  font-family: var(--font-serif);
  font-size: 14.5px;
  line-height: 1.9;
  color: var(--ink-secondary);
  padding-left: 14px;
  border-left: 2px solid var(--cinnabar);
}

.chronicle-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
}

.chronicle-item {
  display: grid;
  grid-template-columns: 44px 1fr 195px;
  gap: 18px 24px;
  padding: 20px 0;
  border-top: 1px solid rgba(126, 86, 46, 0.18);
  align-items: start;
}

.chronicle-item:first-child {
  border-top-style: dashed;
}

.entry-index {
  font-family: var(--font-serif);
  font-size: 16px;
  font-weight: 600;
  color: var(--cinnabar);
  letter-spacing: 0.1em;
  padding-top: 2px;
}

.entry-title {
  margin: 0 0 8px;
  font-family: var(--font-serif);
  font-size: 17px;
  font-weight: 600;
  color: var(--ink-primary);
  letter-spacing: 0.04em;
}

.entry-body {
  margin: 0;
  font-size: 14px;
  line-height: 1.85;
  color: var(--ink-secondary);
}

.entry-margin {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-family: var(--font-serif);
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--cinnabar);
  padding-left: 14px;
  border-left: 1px solid rgba(168, 41, 33, 0.22);
}

.margin-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--cinnabar);
  margin-top: 8px;
  flex-shrink: 0;
}

.sheet-footer {
  margin-top: 22px;
  padding-top: 18px;
  border-top: 1px solid var(--paper-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.sheet-colophon {
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.16em;
  color: var(--ink-muted);
}

.sheet-next-btn {
  border: 1px solid rgba(168, 41, 33, 0.45);
  background: transparent;
  color: var(--cinnabar);
  font-family: var(--font-serif);
  font-size: 13px;
  letter-spacing: 0.1em;
  padding: 7px 16px;
  border-radius: 3px;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease;
}

.sheet-next-btn:hover {
  background: var(--cinnabar);
  color: #f8eedb;
}

@media (max-width: 760px) {
  .chronicle-item {
    grid-template-columns: 36px 1fr;
    gap: 10px 14px;
  }
  .entry-margin {
    grid-column: 2;
    padding-left: 10px;
    margin-top: 2px;
  }
  .volume-tabs {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
  }
  .volume-tab {
    justify-content: center;
    padding: 9px 6px;
    gap: 4px;
  }
  .tab-name {
    display: none;
  }
  .tab-name-short {
    display: inline;
  }
}
</style>
