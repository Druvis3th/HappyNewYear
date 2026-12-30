<script setup lang="ts">
import { computed, ref } from 'vue';
import { NEW_YEAR_SCENES, TOAST_LINES } from '../data/newYearFestive';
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

function handleToast() {
  toastStep.value = toastStep.value >= TOAST_LINES.length ? 1 : toastStep.value + 1;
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
          @click="activeSceneId = item.id"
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
.shousui-section {
  position: relative;
  padding: clamp(56px, 8vw, 96px) 20px clamp(92px, 11vw, 136px);
  background: linear-gradient(180deg, #190407 0%, #26080d 55%, #160406 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  overflow: hidden;
}

.top-cloud {
  margin-bottom: 34px;
}

.section-intro {
  text-align: center;
  max-width: 600px;
  margin-bottom: 34px;
}

.chapter-kicker {
  display: inline-block;
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.3em;
  color: rgba(229, 183, 105, 0.84);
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
  color: rgba(242, 224, 198, 0.78);
}

.taste-board {
  width: min(100%, 840px);
  margin-bottom: 34px;
}

.taste-tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-bottom: 14px;
}

.taste-pill {
  text-align: left;
  padding: 13px 16px;
  border-radius: 4px;
  border: 1px solid rgba(229, 183, 105, 0.25);
  background: rgba(36, 8, 12, 0.62);
  color: rgba(244, 228, 200, 0.76);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: border-color 0.16s ease, background 0.16s ease, color 0.16s ease;
}

.taste-pill:hover {
  border-color: rgba(229, 183, 105, 0.56);
  color: #fbf3e4;
}

.taste-pill.active {
  border-color: #e5b769;
  background: rgba(114, 25, 28, 0.52);
  color: #fbf3e4;
}

.taste-title {
  font-family: var(--font-serif);
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 0.16em;
  color: #f2ca82;
}

.taste-sub {
  font-size: 11.5px;
  opacity: 0.8;
}

.taste-panel {
  padding: 24px 28px;
  border-radius: 4px;
  border: 1px solid rgba(229, 183, 105, 0.34);
  background: rgba(26, 6, 9, 0.68);
  display: grid;
  grid-template-columns: 72px 1fr;
  gap: 22px;
  align-items: center;
}

.taste-glyph {
  writing-mode: vertical-rl;
  font-family: var(--font-serif);
  font-size: 28px;
  font-weight: 600;
  letter-spacing: 0.26em;
  color: #e5b769;
  border-right: 1px solid rgba(229, 183, 105, 0.28);
  padding-right: 18px;
  justify-self: center;
}

.taste-text {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 15px;
  line-height: 1.95;
  color: rgba(247, 235, 214, 0.9);
}

.taste-detail {
  margin: 10px 0 0;
  font-family: var(--font-serif);
  font-size: 12.5px;
  letter-spacing: 0.12em;
  color: rgba(229, 183, 105, 0.82);
}

.letter-card {
  position: relative;
  z-index: 3;
  width: min(100%, 840px);
  padding: clamp(26px, 4.5vw, 44px) clamp(20px, 4.5vw, 50px);
  border-radius: 4px;
  border: 1px solid rgba(229, 183, 105, 0.45);
  background: linear-gradient(180deg, rgba(48, 12, 17, 0.84) 0%, rgba(28, 6, 9, 0.92) 100%);
  box-shadow: 0 24px 56px rgba(8, 1, 2, 0.52);
}

.letter-salutation {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--font-serif);
  font-size: 17px;
  letter-spacing: 0.14em;
  color: #f3d293;
  padding-bottom: 14px;
  border-bottom: 1px solid rgba(229, 183, 105, 0.22);
}

.letter-paragraphs {
  margin: 20px 0 26px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.letter-paragraphs p {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 14.5px;
  line-height: 2;
  letter-spacing: 0.05em;
  color: rgba(246, 234, 212, 0.86);
  text-indent: 2em;
}

.toast-ceremony {
  padding: 20px 18px;
  border-top: 1px dashed rgba(229, 183, 105, 0.26);
  border-bottom: 1px dashed rgba(229, 183, 105, 0.26);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 12px;
}

.cup-visual {
  color: #e5b769;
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
  font-size: 14px;
  line-height: 1.8;
  color: #f5da9f;
  max-width: 520px;
}

.toast-quote.muted {
  color: rgba(235, 208, 172, 0.72);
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
  padding: 9px 20px;
  border-radius: 3px;
  cursor: pointer;
  transition: opacity 0.16s ease, background 0.16s ease, transform 0.15s ease;
}

.toast-btn {
  background: #e5b769;
  color: #24070b;
  border: 1px solid #f2ca82;
  font-weight: 600;
}

.toast-btn:hover {
  opacity: 0.92;
  transform: translateY(-1px);
}

.goto-finale-btn {
  background: transparent;
  color: #f5e6cc;
  border: 1px solid rgba(229, 183, 105, 0.46);
}

.goto-finale-btn:hover {
  background: rgba(229, 183, 105, 0.14);
}

.letter-sign {
  margin: 20px 0 0;
  text-align: right;
  font-family: var(--font-serif);
  font-size: 13px;
  letter-spacing: 0.14em;
  color: rgba(232, 204, 166, 0.78);
}

.bottom-mountains {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1;
}

@media (max-width: 720px) {
  .taste-tabs {
    grid-template-columns: repeat(2, 1fr);
  }
  .taste-panel {
    grid-template-columns: 1fr;
    gap: 12px;
    padding: 18px 20px;
  }
  .taste-glyph {
    writing-mode: horizontal-tb;
    border-right: none;
    border-bottom: 1px solid rgba(229, 183, 105, 0.24);
    padding-right: 0;
    padding-bottom: 8px;
    justify-self: start;
    font-size: 20px;
  }
}
</style>
