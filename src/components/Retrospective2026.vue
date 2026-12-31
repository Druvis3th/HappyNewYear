<script setup lang="ts">
import { computed, ref } from 'vue';
import { RETROSPECTIVE_2026, type ChronicleVolume } from '../data/retrospective2026';
import { folkAudio } from '../audio/folkShortTune';
import ChineseOrnaments from './ChineseOrnaments.vue';

const emit = defineEmits<{
  (e: 'scroll-fortune'): void;
}>();

const activeVolumeId = ref<ChronicleVolume['id']>('ai');
const sectionRef = ref<HTMLElement | null>(null);

const activeVolume = computed(
  () => RETROSPECTIVE_2026.find((v) => v.id === activeVolumeId.value) ?? RETROSPECTIVE_2026[0]
);

function selectVolume(id: ChronicleVolume['id']) {
  if (activeVolumeId.value !== id) {
    activeVolumeId.value = id;
    folkAudio.playSfx('tab');
  }
}

function nextVolumeOrScroll() {
  folkAudio.playSfx('tab');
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
        @click="selectVolume(vol.id)"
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
/* 全幅宣纸白展厅：大面积留白 + 松墨正黑 + 朱砂点睛 */
.retro-section {
  position: relative;
  padding: clamp(52px, 6.5vw, 84px) 20px clamp(48px, 6vw, 76px);
  background: var(--paper-canvas);
  color: var(--ink-primary);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.section-intro {
  text-align: center;
  max-width: 600px;
  margin-bottom: 28px;
}

.chapter-kicker {
  display: inline-block;
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.3em;
  color: var(--cinnabar);
  margin-bottom: 10px;
}

.chapter-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: clamp(24px, 3.6vw, 34px);
  font-weight: 500;
  letter-spacing: 0.14em;
  color: var(--ink-primary);
}

.chapter-lead {
  margin: 12px 0 0;
  font-size: 14px;
  line-height: 1.9;
  color: var(--ink-secondary);
  letter-spacing: 0.03em;
}

/* 建筑感极简下划线标签（取代厚重棕色文件夹 tab） */
.volume-tabs {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px 28px;
  margin-bottom: 24px;
  border-bottom: 1px solid var(--paper-hairline);
  width: min(100%, 880px);
}

.volume-tab {
  position: relative;
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  padding: 10px 6px 12px;
  border: none;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  background: transparent;
  color: var(--ink-muted);
  font-family: var(--font-serif);
  cursor: pointer;
  transition: color 0.18s ease, border-color 0.18s ease;
}

.volume-tab:hover {
  color: var(--ink-primary);
}

.volume-tab.active {
  color: var(--ink-primary);
  border-bottom-color: var(--cinnabar);
  font-weight: 600;
}

.tab-num {
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--cinnabar);
  opacity: 0.78;
}

.tab-name {
  font-size: 14.5px;
  letter-spacing: 0.08em;
}

.tab-name-short {
  display: none;
  font-size: 13.5px;
  letter-spacing: 0.06em;
}

/* 素绢纸面展页：1px 极细墨线 + 克制微投影 */
.xuan-sheet {
  position: relative;
  width: min(100%, 880px);
  background: var(--paper-surface);
  color: var(--ink-primary);
  border: 1px solid var(--paper-hairline);
  border-radius: 6px;
  padding: clamp(28px, 4.5vw, 50px) clamp(22px, 4.5vw, 54px);
  box-shadow: var(--shadow-soft);
  overflow: hidden;
}

.lattice-watermark {
  position: absolute;
  right: -18px;
  top: -18px;
  width: 144px;
  height: 144px;
  color: rgba(29, 25, 23, 0.045);
  pointer-events: none;
}

.sheet-header {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--paper-hairline);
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
  font-size: clamp(20px, 2.8vw, 25px);
  font-weight: 600;
  letter-spacing: 0.1em;
  color: var(--ink-primary);
}

.sheet-preface {
  margin: 20px 0 28px;
  font-family: var(--font-serif);
  font-size: 14.5px;
  line-height: 1.95;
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
  grid-template-columns: 44px 1fr 200px;
  gap: 18px 26px;
  padding: 22px 0;
  border-top: 1px solid var(--paper-hairline);
  align-items: start;
}

.entry-index {
  font-family: var(--font-serif);
  font-size: 15px;
  font-weight: 600;
  color: var(--cinnabar);
  letter-spacing: 0.1em;
  padding-top: 3px;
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
  line-height: 1.9;
  color: var(--ink-secondary);
}

.entry-margin {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-family: var(--font-serif);
  font-size: 12.5px;
  line-height: 1.75;
  color: var(--ink-muted);
  padding-left: 16px;
  border-left: 1px solid var(--paper-hairline);
}

.margin-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--cinnabar);
  margin-top: 9px;
  flex-shrink: 0;
}

.sheet-footer {
  margin-top: 22px;
  padding-top: 18px;
  border-top: 1px solid var(--paper-hairline);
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
  border: 1px solid var(--cinnabar-border);
  background: transparent;
  color: var(--cinnabar);
  font-family: var(--font-serif);
  font-size: 13px;
  letter-spacing: 0.1em;
  padding: 7px 16px;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease;
}

.sheet-next-btn:hover {
  background: var(--cinnabar);
  border-color: var(--cinnabar);
  color: #fcf9f2;
}

@media (max-width: 760px) {
  .chronicle-item {
    grid-template-columns: 36px 1fr;
    gap: 10px 14px;
  }
  .entry-margin {
    grid-column: 2;
    padding-left: 12px;
    margin-top: 2px;
  }
  .volume-tabs {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 4px;
  }
  .volume-tab {
    justify-content: center;
    padding: 10px 4px;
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
