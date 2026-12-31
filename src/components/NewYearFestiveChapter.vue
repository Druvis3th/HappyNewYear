<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  NEW_YEAR_ALMANAC_PAGES,
  YEAR_END_RITUALS,
  type AlmanacPage,
} from '../data/newYearFestive';
import { folkAudio } from '../audio/folkShortTune';
import ChineseOrnaments from './ChineseOrnaments.vue';

const RITUAL_STORAGE_KEY = 'hny2027_rituals_v1';

const emit = defineEmits<{
  (e: 'carry-wish', draft: string): void;
}>();

const torn2026 = ref(false);
const tearing = ref(false);
const pageIdx = ref(0);
const checkedIds = ref<string[]>([]);

const activePage = computed<AlmanacPage>(
  () => NEW_YEAR_ALMANAC_PAGES[pageIdx.value] ?? NEW_YEAR_ALMANAC_PAGES[0]
);

const checkedCount = computed(() => checkedIds.value.length);

const festiveMood = computed(() => {
  const n = checkedCount.value;
  if (n === 0) return '勾一勾你跨年前后想做的小事，把新年的仪式感一点点点亮。';
  if (n <= 3) return `已完成 ${n} 件 · 跨年的松弛感正在慢慢漫出来。`;
  if (n <= 6) return `已完成 ${n} 件 · 辞旧迎新的节奏恰到好处。`;
  if (n < YEAR_END_RITUALS.length) return `已完成 ${n} 件 · 今年的收尾已经相当体面。`;
  return '九件小事皆成 · 带着满格元旦仪式感，轻装迈进 2027 吧。';
});

function tearOldYear() {
  if (tearing.value || torn2026.value) return;
  tearing.value = true;
  folkAudio.playSfx('tear');
  window.setTimeout(() => {
    torn2026.value = true;
    tearing.value = false;
  }, 340);
}

function resetCalendar() {
  folkAudio.playSfx('tab');
  torn2026.value = false;
}

function nextAlmanacPage() {
  folkAudio.playSfx('tab');
  pageIdx.value = (pageIdx.value + 1) % NEW_YEAR_ALMANAC_PAGES.length;
}

function toggleRitual(id: string) {
  folkAudio.playSfx('tab');
  if (checkedIds.value.includes(id)) {
    checkedIds.value = checkedIds.value.filter((item) => item !== id);
  } else {
    checkedIds.value = [...checkedIds.value, id];
  }
  try {
    localStorage.setItem(RITUAL_STORAGE_KEY, JSON.stringify(checkedIds.value));
  } catch {
    // Ignore storage errors
  }
}

function sendAlmanacWish() {
  emit('carry-wish', `2027 元旦启新：${activePage.value.headline}，万事顺遂。`);
}

onMounted(() => {
  try {
    const raw = localStorage.getItem(RITUAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as string[];
      if (Array.isArray(parsed)) checkedIds.value = parsed;
    }
  } catch {
    // Ignore
  }
});
</script>

<template>
  <section id="chapter-festive" class="festive-section" aria-labelledby="festive-heading">
    <ChineseOrnaments kind="cloud-divider" class="top-cloud" />

    <div class="section-intro">
      <span class="chapter-kicker">卷外 · 岁末翻历</span>
      <h2 id="festive-heading" class="chapter-title">撕下旧历末页，点亮跨年九事</h2>
      <p class="chapter-lead">
        元旦最实在的仪式感，莫过于亲手翻过十二月三十一日的最后一页，再给自己留几件温暖的跨年小事。
      </p>
    </div>

    <!-- 一、现代新中式撕页日历（2026.12.31 → 2027.01.01 元旦） -->
    <div class="almanac-stage">
      <div class="almanac-board">
        <!-- 顶部铜钉装订条 -->
        <div class="almanac-binding" aria-hidden="true">
          <span class="brass-rivet" />
          <span class="binding-title">岁时日历 · 辞旧迎新</span>
          <span class="brass-rivet" />
        </div>

        <div class="almanac-pages-wrap">
          <!-- 底层：2027.01.01 元旦新页 -->
          <article class="cal-sheet new-year" :class="{ revealed: torn2026 }">
            <div class="cal-top">
              <span class="cal-ym">2027 · 一月</span>
              <span class="cal-festival">元旦 · 丁未羊年</span>
            </div>

            <div class="cal-date-row">
              <span class="cal-big-day">01</span>
              <div class="cal-day-meta">
                <span class="cal-weekday">星期五 · NEW YEAR'S DAY</span>
                <span class="cal-tag">{{ activePage.tag }}</span>
              </div>
            </div>

            <h3 class="cal-headline">{{ activePage.headline }}</h3>
            <p class="cal-quote">{{ activePage.quote }}</p>

            <dl class="cal-yiji">
              <div>
                <dt>宜</dt>
                <dd>{{ activePage.yi }}</dd>
              </div>
              <div>
                <dt class="ji">忌</dt>
                <dd>{{ activePage.ji }}</dd>
              </div>
            </dl>

            <div class="cal-actions">
              <button type="button" class="cal-btn-sub" @click="nextAlmanacPage">
                换一页元旦题辞
              </button>
              <button type="button" class="cal-btn-sub" @click="resetCalendar">
                重翻 2026 末页
              </button>
              <button type="button" class="cal-btn-accent" @click="sendAlmanacWish">
                带进祝福羊 →
              </button>
            </div>
          </article>

          <!-- 表层：2026.12.31 岁末旧页（点击撕下） -->
          <article
            v-if="!torn2026"
            class="cal-sheet old-year"
            :class="{ tearing }"
          >
            <div class="cal-top">
              <span class="cal-ym">2026 · 十二月</span>
              <span class="cal-festival muted">丙午岁末 · 第 365 天</span>
            </div>

            <div class="cal-date-row">
              <span class="cal-big-day old">31</span>
              <div class="cal-day-meta">
                <span class="cal-weekday">星期四 · YEAR END</span>
                <span class="cal-tag muted">旧岁收官</span>
              </div>
            </div>

            <h3 class="cal-headline">这一年，就写到这里吧</h3>
            <p class="cal-quote">
              三百六十五天的奔波、意外、收获与未完待续，都好好收进这一页。伸手一撕，便是二零二七年一月一日。
            </p>

            <div class="tear-cta-wrap">
              <button type="button" class="tear-btn" @click="tearOldYear">
                撕下 2026 最后一页，翻开元旦 →
              </button>
            </div>
          </article>
        </div>
      </div>
    </div>

    <!-- 二、跨年仪式感 · 岁末九件小事宣纸打卡笺 -->
    <article class="ritual-folio" aria-labelledby="ritual-title">
      <header class="ritual-head">
        <div>
          <span class="ritual-eyebrow">元旦仪式感 · 跨年小清单</span>
          <h3 id="ritual-title" class="ritual-title">岁末九事</h3>
        </div>
        <div class="ritual-progress">
          <span class="progress-num">{{ checkedCount }} / {{ YEAR_END_RITUALS.length }}</span>
          <ChineseOrnaments kind="seal" text="元旦记" />
        </div>
      </header>

      <p class="ritual-mood">{{ festiveMood }}</p>

      <ul class="ritual-grid">
        <li v-for="item in YEAR_END_RITUALS" :key="item.id">
          <button
            type="button"
            class="ritual-card"
            :class="{ done: checkedIds.includes(item.id) }"
            :aria-pressed="checkedIds.includes(item.id)"
            @click="toggleRitual(item.id)"
          >
            <div class="ritual-top">
              <span class="ritual-label">{{ item.label }}</span>
              <span class="ritual-stamp" aria-hidden="true">
                {{ checkedIds.includes(item.id) ? '已成' : '待启' }}
              </span>
            </div>
            <p class="ritual-detail">{{ item.detail }}</p>
          </button>
        </li>
      </ul>
    </article>
  </section>
</template>

<style scoped>
/* 浅米宣纸画廊底：单向历极简翻历 + 素绢打卡九事 */
.festive-section {
  position: relative;
  padding: clamp(44px, 6vw, 72px) 20px clamp(52px, 7vw, 80px);
  background: linear-gradient(180deg, #f6f1e7 0%, #efe8db 100%);
  color: var(--ink-primary);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.top-cloud {
  margin-bottom: 24px;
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
}

/* 单向历式极简台历：松烟黑装订脊 + 素白纸面 + 矿石朱砂大号日期 */
.almanac-stage {
  width: min(100%, 540px);
  margin-bottom: 36px;
}

.almanac-board {
  border-radius: 6px;
  border: 1px solid var(--paper-hairline-strong);
  background: var(--paper-surface);
  box-shadow: 0 20px 48px rgba(29, 25, 23, 0.1);
  overflow: hidden;
}

.almanac-binding {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 13px 22px;
  background: #1b1817;
  border-bottom: 2px solid var(--cinnabar);
}

.brass-rivet {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--brass);
  opacity: 0.85;
}

.binding-title {
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.3em;
  color: rgba(244, 239, 230, 0.86);
}

.almanac-pages-wrap {
  position: relative;
  min-height: 368px;
}

.cal-sheet {
  padding: 28px 32px 28px;
  background: var(--paper-surface);
  color: var(--ink-primary);
  display: flex;
  flex-direction: column;
  min-height: 368px;
}

.cal-sheet.old-year {
  position: absolute;
  inset: 0;
  z-index: 3;
  background: #f3ece0;
  border-top: 1px dashed rgba(29, 25, 23, 0.18);
  transform-origin: top right;
  transition: transform 0.34s cubic-bezier(0.32, 0, 0.18, 1), opacity 0.32s ease;
}

.cal-sheet.old-year.tearing {
  transform: translate(26px, 52px) rotate(12deg);
  opacity: 0;
}

.cal-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--paper-hairline);
}

.cal-ym {
  font-family: var(--font-serif);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: var(--ink-primary);
}

.cal-festival {
  font-family: var(--font-serif);
  font-size: 11.5px;
  letter-spacing: 0.14em;
  color: #fcf9f2;
  background: var(--cinnabar);
  padding: 3px 10px;
  border-radius: 2px;
}

.cal-festival.muted {
  background: var(--paper-muted);
  color: var(--ink-secondary);
}

.cal-date-row {
  display: flex;
  align-items: center;
  gap: 20px;
  margin: 20px 0 16px;
}

.cal-big-day {
  font-family: var(--font-serif);
  font-size: clamp(66px, 10vw, 86px);
  font-weight: 600;
  line-height: 0.92;
  color: var(--cinnabar);
  letter-spacing: -0.02em;
}

.cal-big-day.old {
  color: var(--ink-primary);
}

.cal-day-meta {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cal-weekday {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--ink-muted);
}

.cal-tag {
  align-self: flex-start;
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.16em;
  color: var(--cinnabar);
  border: 1px solid var(--cinnabar-border);
  padding: 2px 10px;
  border-radius: 2px;
}

.cal-tag.muted {
  color: var(--ink-secondary);
  border-color: var(--paper-hairline-strong);
}

.cal-headline {
  margin: 0 0 8px;
  font-family: var(--font-serif);
  font-size: 19px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--ink-primary);
}

.cal-quote {
  margin: 0;
  font-size: 14px;
  line-height: 1.85;
  color: var(--ink-secondary);
}

.cal-yiji {
  margin: 18px 0 0;
  padding: 12px 0;
  border-top: 1px solid var(--paper-hairline);
  border-bottom: 1px solid var(--paper-hairline);
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.cal-yiji div {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.cal-yiji dt {
  font-family: var(--font-serif);
  font-size: 11.5px;
  font-weight: 600;
  color: #fcf9f2;
  background: #3d5245;
  padding: 2px 6px;
  border-radius: 2px;
  flex-shrink: 0;
}

.cal-yiji dt.ji {
  background: var(--cinnabar);
}

.cal-yiji dd {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--ink-secondary);
}

.tear-cta-wrap {
  margin-top: auto;
  padding-top: 24px;
}

.tear-btn {
  width: 100%;
  font-family: var(--font-serif);
  font-size: 14.5px;
  font-weight: 500;
  letter-spacing: 0.14em;
  padding: 13px 20px;
  border-radius: 4px;
  border: none;
  background: var(--cinnabar);
  color: #fcf9f2;
  cursor: pointer;
  transition: background 0.16s ease, transform 0.15s ease;
}

.tear-btn:hover {
  background: var(--cinnabar-hover);
  transform: translateY(-1px);
}

.cal-actions {
  margin-top: 16px;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.cal-btn-sub,
.cal-btn-accent {
  font-family: var(--font-serif);
  font-size: 12.5px;
  letter-spacing: 0.08em;
  padding: 6px 13px;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease;
}

.cal-btn-sub {
  border: 1px solid var(--paper-hairline-strong);
  background: transparent;
  color: var(--ink-secondary);
}

.cal-btn-sub:hover {
  background: var(--paper-muted);
  color: var(--ink-primary);
}

.cal-btn-accent {
  border: 1px solid var(--cinnabar);
  background: var(--cinnabar);
  color: #fcf9f2;
}

.cal-btn-accent:hover {
  background: var(--cinnabar-hover);
}

/* 素绢岁末九事打卡笺 */
.ritual-folio {
  width: min(100%, 880px);
  background: var(--paper-surface);
  color: var(--ink-primary);
  border: 1px solid var(--paper-hairline);
  border-radius: 6px;
  padding: clamp(26px, 4vw, 44px) clamp(20px, 4vw, 46px);
  box-shadow: var(--shadow-soft);
}

.ritual-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--paper-hairline);
}

.ritual-eyebrow {
  display: block;
  font-family: var(--font-serif);
  font-size: 11.5px;
  letter-spacing: 0.24em;
  color: var(--cinnabar);
  margin-bottom: 4px;
}

.ritual-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: clamp(20px, 2.6vw, 25px);
  font-weight: 600;
  letter-spacing: 0.12em;
}

.ritual-progress {
  display: inline-flex;
  align-items: center;
  gap: 12px;
}

.progress-num {
  font-family: var(--font-serif);
  font-variant-numeric: tabular-nums;
  font-size: 16px;
  font-weight: 600;
  color: var(--cinnabar);
}

.ritual-mood {
  margin: 14px 0 22px;
  font-family: var(--font-serif);
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--ink-secondary);
}

.ritual-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.ritual-card {
  width: 100%;
  height: 100%;
  text-align: left;
  padding: 15px 15px 14px;
  border-radius: 4px;
  border: 1px solid var(--paper-hairline);
  background: var(--paper-canvas);
  color: var(--ink-primary);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 7px;
  transition: border-color 0.16s ease, background 0.16s ease;
}

.ritual-card:hover {
  border-color: var(--paper-hairline-strong);
  background: #ffffff;
}

.ritual-card.done {
  border-color: var(--cinnabar-border);
  background: rgba(178, 44, 36, 0.05);
}

.ritual-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.ritual-label {
  font-family: var(--font-serif);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.45;
  color: var(--ink-primary);
}

.ritual-stamp {
  font-family: var(--font-serif);
  font-size: 10px;
  letter-spacing: 0.1em;
  padding: 2px 6px;
  border-radius: 2px;
  border: 1px solid var(--paper-hairline-strong);
  color: var(--ink-muted);
  flex-shrink: 0;
}

.ritual-card.done .ritual-stamp {
  background: var(--cinnabar);
  border-color: var(--cinnabar);
  color: #fcf9f2;
  font-weight: 500;
}

.ritual-detail {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--ink-secondary);
}

@media (max-width: 780px) {
  .ritual-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 540px) {
  .ritual-grid,
  .cal-yiji {
    grid-template-columns: 1fr;
  }
  .cal-sheet {
    padding: 22px 20px;
  }
}
</style>
