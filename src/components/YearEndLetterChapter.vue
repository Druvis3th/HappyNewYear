<script setup lang="ts">
import { computed, ref } from 'vue';
import { NEW_YEAR_SCENES, TOAST_LINES } from '../data/newYearFestive';
import { folkAudio } from '../audio/folkShortTune';
import ChineseOrnaments from './ChineseOrnaments.vue';

defineProps<{
  toName: string;
  fromName: string;
}>();

const emit = defineEmits<{
  (e: 'scroll-finale'): void;
}>();

const activeSceneId = ref(NEW_YEAR_SCENES[0].id);
const toastStep = ref(0);
const clinkPulse = ref(false);

const activeScene = computed(
  () => NEW_YEAR_SCENES.find((t) => t.id === activeSceneId.value) ?? NEW_YEAR_SCENES[0]
);

const currentToastQuote = computed(() => {
  if (toastStep.value === 0) return null;
  return TOAST_LINES[Math.min(toastStep.value - 1, TOAST_LINES.length - 1)].quote;
});

const toastButtonLabel = computed(() => {
  if (toastStep.value < TOAST_LINES.length) {
    return TOAST_LINES[toastStep.value].btn;
  }
  return '三杯已尽 · 再敬一杯';
});

function selectScene(id: string) {
  if (activeSceneId.value !== id) {
    activeSceneId.value = id;
    folkAudio.playSfx('tab');
  }
}

function handleToast() {
  toastStep.value = toastStep.value >= TOAST_LINES.length ? 1 : toastStep.value + 1;
  folkAudio.playSfx('toast');
  clinkPulse.value = false;
  requestAnimationFrame(() => {
    clinkPulse.value = true;
  });
}
</script>

<template>
  <section id="chapter-eve" class="shousui-section" aria-labelledby="eve-heading">
    <ChineseOrnaments kind="cloud-divider" class="top-cloud" />

    <div class="section-intro">
      <span class="chapter-kicker">卷叁 · 跨年灯下</span>
      <h2 id="eve-heading" class="chapter-title">跨年四景，岁末短笺</h2>
      <p class="chapter-lead">
        元旦钟声敲响之前，不妨停下半分钟——看看辞旧迎新最动人的四重光景，再干了这杯跨年茶。
      </p>
    </div>

    <!-- 元旦跨年四景 -->
    <div class="taste-board">
      <div class="taste-tabs" role="tablist" aria-label="跨年四景">
        <button
          v-for="item in NEW_YEAR_SCENES"
          :key="item.id"
          type="button"
          role="tab"
          :aria-selected="activeSceneId === item.id"
          class="taste-pill"
          :class="{ active: activeSceneId === item.id }"
          @click="selectScene(item.id)"
        >
          <span class="taste-title">{{ item.title }}</span>
          <span class="taste-sub">{{ item.sub }}</span>
        </button>
      </div>

      <div class="taste-panel" role="tabpanel">
        <div class="taste-glyph" aria-hidden="true">{{ activeScene.title }}</div>
        <div class="taste-copy">
          <p class="taste-text">{{ activeScene.text }}</p>
          <p class="taste-detail">—— {{ activeScene.detail }}</p>
        </div>
      </div>
    </div>

    <!-- 一封灯下岁末短笺 + 举杯跨年互动 -->
    <article class="letter-card" aria-label="岁末短笺">
      <div class="letter-salutation">
        <span>{{ toName ? `${toName} 展信佳：` : '见字如晤：' }}</span>
        <ChineseOrnaments kind="seal" text="元旦" />
      </div>

      <div class="letter-paragraphs">
        <p>
          写下这几行字的时候，2026 年已经只剩下最后一点尾巴。这一年世界照旧很吵，技术跑得比日历还快，每个人手头都有一堆来不及细想的待办。
        </p>
        <p>
          但一到十二月底，街头亮起跨年的灯火、屋里热气腾腾地围坐吃一顿暖锅，还是会觉得——能和身边的人平平安安走到新年的门槛边，就已经是很了不起的事。
        </p>
        <p>
          前面翻过旧历、回望过丙午、摇过新年签；再往下走，就是由大家的祝福聚成的 2027 粒子祝福羊。愿你在新的一年里，有奔赴山海的锐气，也有随时停下来喝杯热茶的底气。
        </p>
      </div>

      <div class="toast-ceremony">
        <div class="cup-visual" :class="{ pulse: clinkPulse }" aria-hidden="true">
          <svg viewBox="0 0 80 44" fill="none" class="cup-svg">
            <path d="M12 24 C12 34 20 38 27 38 C34 38 38 32 38 24 Z" stroke="currentColor" stroke-width="1.3" fill="rgba(229,183,105,0.16)" />
            <path d="M68 24 C68 34 60 38 53 38 C46 38 42 32 42 24 Z" stroke="currentColor" stroke-width="1.3" fill="rgba(229,183,105,0.16)" />
            <path d="M22 18 Q25 12 23 7" stroke="currentColor" stroke-width="1" opacity="0.65" stroke-linecap="round" />
            <path d="M58 18 Q55 12 57 7" stroke="currentColor" stroke-width="1" opacity="0.65" stroke-linecap="round" />
            <circle cx="40" cy="14" r="2.2" fill="#e5b769" opacity="0.85" />
          </svg>
        </div>

        <p v-if="currentToastQuote" class="toast-quote">{{ currentToastQuote }}</p>
        <p v-else class="toast-quote muted">临近零点，不妨隔空碰一杯热茶或小酒，送走 2026、迎进 2027。</p>

        <div class="toast-actions">
          <button type="button" class="toast-btn" @click="handleToast">
            {{ toastButtonLabel }}
          </button>
          <button type="button" class="goto-finale-btn" @click="emit('scroll-finale')">
            步入终章 · 点亮 3D 祝福羊 ↓
          </button>
        </div>
      </div>

      <p class="letter-sign">{{ fromName }} · 2026 年 12 月写于灯下</p>
    </article>

    <div class="bottom-mountains">
      <ChineseOrnaments kind="mountains" />
    </div>
  </section>
</template>

<style scoped>
/* 宣纸白阅读章：让跨年四景与长信读起来沉静透气，底部以远山过渡进终章松烟夜空 */
.shousui-section {
  position: relative;
  padding: clamp(48px, 6vw, 76px) 20px clamp(86px, 9.5vw, 120px);
  background: var(--paper-canvas);
  color: var(--ink-primary);
  display: flex;
  flex-direction: column;
  align-items: center;
  overflow: hidden;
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

.taste-board {
  width: min(100%, 840px);
  margin-bottom: 36px;
}

.taste-tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-bottom: 14px;
}

.taste-pill {
  text-align: left;
  padding: 14px 16px;
  border-radius: 4px;
  border: 1px solid var(--paper-hairline);
  background: var(--paper-surface);
  color: var(--ink-secondary);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: border-color 0.16s ease, background 0.16s ease, color 0.16s ease;
}

.taste-pill:hover {
  border-color: var(--paper-hairline-strong);
  color: var(--ink-primary);
}

.taste-pill.active {
  border-color: var(--cinnabar);
  background: var(--paper-surface);
  box-shadow: inset 0 2px 0 0 var(--cinnabar);
  color: var(--ink-primary);
}

.taste-title {
  font-family: var(--font-serif);
  font-size: 17px;
  font-weight: 600;
  letter-spacing: 0.16em;
  color: var(--ink-primary);
}

.taste-pill.active .taste-title {
  color: var(--cinnabar);
}

.taste-sub {
  font-size: 11.5px;
  color: var(--ink-muted);
}

.taste-panel {
  padding: 26px 30px;
  border-radius: 6px;
  border: 1px solid var(--paper-hairline);
  background: var(--paper-surface);
  box-shadow: var(--shadow-soft);
  display: grid;
  grid-template-columns: 72px 1fr;
  gap: 24px;
  align-items: center;
}

.taste-glyph {
  writing-mode: vertical-rl;
  font-family: var(--font-serif);
  font-size: 26px;
  font-weight: 600;
  letter-spacing: 0.28em;
  color: var(--cinnabar);
  border-right: 1px solid var(--paper-hairline);
  padding-right: 18px;
  justify-self: center;
}

.taste-text {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 15px;
  line-height: 2;
  color: var(--ink-primary);
}

.taste-detail {
  margin: 10px 0 0;
  font-family: var(--font-serif);
  font-size: 12.5px;
  letter-spacing: 0.12em;
  color: var(--ink-muted);
}

/* 素绢灯下短笺 */
.letter-card {
  position: relative;
  z-index: 3;
  width: min(100%, 840px);
  padding: clamp(28px, 4.5vw, 48px) clamp(22px, 4.5vw, 52px);
  border-radius: 6px;
  border: 1px solid var(--paper-hairline);
  border-top: 3px solid var(--cinnabar);
  background: var(--paper-surface);
  box-shadow: var(--shadow-soft);
}

.letter-salutation {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--font-serif);
  font-size: 17px;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: var(--ink-primary);
  padding-bottom: 14px;
  border-bottom: 1px solid var(--paper-hairline);
}

.letter-paragraphs {
  margin: 22px 0 28px;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.letter-paragraphs p {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 15px;
  line-height: 2.05;
  letter-spacing: 0.04em;
  color: var(--ink-secondary);
  text-indent: 2em;
}

.toast-ceremony {
  padding: 22px 18px;
  border-top: 1px solid var(--paper-hairline);
  border-bottom: 1px solid var(--paper-hairline);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 12px;
}

.cup-visual {
  color: var(--cinnabar);
}

.cup-visual.pulse {
  animation: clinkPop 0.45s ease-out;
}

@keyframes clinkPop {
  0% { transform: scale(1); }
  40% { transform: scale(1.12) translateY(-3px); }
  100% { transform: scale(1); }
}

.cup-svg {
  width: 78px;
  height: 42px;
  display: block;
}

.toast-quote {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 14.5px;
  line-height: 1.85;
  color: var(--cinnabar);
  max-width: 520px;
}

.toast-quote.muted {
  color: var(--ink-muted);
}

.toast-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  margin-top: 4px;
}

.toast-btn,
.goto-finale-btn {
  font-family: var(--font-serif);
  font-size: 13.5px;
  letter-spacing: 0.12em;
  padding: 10px 22px;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease, transform 0.15s ease;
}

.toast-btn {
  background: var(--cinnabar);
  color: #fcf9f2;
  border: 1px solid var(--cinnabar);
  font-weight: 500;
}

.toast-btn:hover {
  background: var(--cinnabar-hover);
  transform: translateY(-1px);
}

.goto-finale-btn {
  background: transparent;
  color: var(--ink-primary);
  border: 1px solid var(--paper-hairline-strong);
}

.goto-finale-btn:hover {
  background: var(--paper-muted);
  border-color: var(--ink-primary);
}

.letter-sign {
  margin: 22px 0 0;
  text-align: right;
  font-family: var(--font-serif);
  font-size: 13px;
  letter-spacing: 0.14em;
  color: var(--ink-muted);
}

.bottom-mountains {
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  z-index: 1;
}

.bottom-mountains :deep(.orn-mountains) {
  color: #100e0e;
}

@media (max-width: 720px) {
  .taste-tabs {
    grid-template-columns: repeat(2, 1fr);
  }
  .taste-panel {
    grid-template-columns: 1fr;
    gap: 12px;
    padding: 20px;
  }
  .taste-glyph {
    writing-mode: horizontal-tb;
    border-right: none;
    border-bottom: 1px solid var(--paper-hairline);
    padding-right: 0;
    padding-bottom: 8px;
    justify-self: start;
    font-size: 20px;
  }
}
</style>
