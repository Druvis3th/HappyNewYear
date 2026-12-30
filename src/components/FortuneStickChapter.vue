<script setup lang="ts">
import { ref } from 'vue';
import { FORTUNE_SLIPS, type FortuneSlip } from '../data/fortuneSlips';
import ChineseOrnaments from './ChineseOrnaments.vue';

const emit = defineEmits<{
  (e: 'carry-wish', draft: string): void;
  (e: 'scroll-finale'): void;
}>();

const currentSlip = ref<FortuneSlip | null>(null);
const shaking = ref(false);
let lastIndex = -1;

function drawSlip() {
  if (shaking.value) return;
  shaking.value = true;

  window.setTimeout(() => {
    let idx = Math.floor(Math.random() * FORTUNE_SLIPS.length);
    if (idx === lastIndex) {
      idx = (idx + 1) % FORTUNE_SLIPS.length;
    }
    lastIndex = idx;
    currentSlip.value = FORTUNE_SLIPS[idx];
    shaking.value = false;
  }, 560);
}
</script>

<template>
  <section id="chapter-fortune" class="fortune-section" aria-labelledby="fortune-heading">
    <ChineseOrnaments kind="cloud-divider" class="top-cloud" />

    <div class="section-intro">
      <span class="chapter-kicker">卷贰 · 丁未拾笺</span>
      <h2 id="fortune-heading" class="chapter-title">摇一支二零二七新年签</h2>
      <p class="chapter-lead">
        辞旧迎新，讨个好彩头。轻摇竹筒抽一支丁未笺诗，也可顺手把它带去终章写进祝福羊。
      </p>
    </div>

    <div class="fortune-stage">
      <!-- 左侧：苏式八角花窗 + 朱漆竹签筒 -->
      <div class="cylinder-wrap">
        <button
          type="button"
          class="cylinder-btn"
          :class="{ shaking }"
          aria-label="轻摇竹筒抽取丁未新年签"
          @click="drawSlip"
        >
          <svg class="cylinder-svg" viewBox="0 0 180 220" fill="none" aria-hidden="true">
            <!-- 苏式八角暗纹光环 -->
            <polygon
              points="90,12 146,34 168,90 146,146 90,168 34,146 12,90 34,34"
              stroke="rgba(229,183,105,0.22)"
              stroke-width="1"
            />
            <!-- 露出筒口的竹签 -->
            <g class="sticks">
              <rect x="66" y="42" width="7" height="58" rx="2" fill="#e5c78f" transform="rotate(-11 66 42)" />
              <rect x="78" y="34" width="7" height="64" rx="2" fill="#f0d9a8" transform="rotate(-4 78 34)" />
              <rect
                x="88"
                y="24"
                width="8"
                height="72"
                rx="2"
                fill="#f6dfb0"
                stroke="#a82921"
                stroke-width="0.9"
                class="hero-stick"
              />
              <rect x="100" y="36" width="7" height="62" rx="2" fill="#e2be82" transform="rotate(5 100 36)" />
              <rect x="110" y="44" width="7" height="56" rx="2" fill="#d9b272" transform="rotate(12 110 44)" />
            </g>
            <!-- 朱漆签筒主体 -->
            <path
              d="M52 88 H128 L121 194 C120 202 108 208 90 208 C72 208 60 202 59 194 L52 88 Z"
              fill="url(#lacquerCyl)"
              stroke="#e5b769"
              stroke-width="1.4"
            />
            <!-- 筒口金边 -->
            <ellipse cx="90" cy="88" rx="38" ry="8" fill="#4f1218" stroke="#e5b769" stroke-width="1.3" />
            <!-- 筒身金箍 -->
            <path d="M55 124 Q90 132 125 124" stroke="#e5b769" stroke-width="1.1" opacity="0.7" />
            <path d="M58 176 Q90 184 122 176" stroke="#e5b769" stroke-width="1.1" opacity="0.7" />
            <!-- 筒身菱形「签」牌 -->
            <polygon
              points="90,136 108,154 90,172 72,154"
              fill="#f3e9d6"
              stroke="#e5b769"
              stroke-width="1.1"
            />
            <text
              x="90"
              y="159"
              text-anchor="middle"
              font-family="serif"
              font-size="16"
              font-weight="600"
              fill="#9e241d"
            >
              签
            </text>
            <defs>
              <linearGradient id="lacquerCyl" x1="52" y1="88" x2="128" y2="208" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#8b1e22" />
                <stop offset="50%" stop-color="#5a1116" />
                <stop offset="100%" stop-color="#35080b" />
              </linearGradient>
            </defs>
          </svg>
        </button>

        <button type="button" class="draw-btn" :disabled="shaking" @click="drawSlip">
          {{ shaking ? '正在摇签…' : currentSlip ? '再摇一支' : '轻摇求签' }}
        </button>
      </div>

      <!-- 右侧：宣纸签文笺 -->
      <div class="slip-slot">
        <Transition name="slip-unfold" mode="out-in">
          <article v-if="currentSlip" :key="currentSlip.id" class="paper-slip">
            <div class="slip-head">
              <span class="slip-num">{{ currentSlip.number }}</span>
              <span class="slip-rank">{{ currentSlip.rank }}</span>
            </div>

            <h3 class="slip-title">{{ currentSlip.title }}</h3>
            <p class="slip-verse">「{{ currentSlip.verse }}」</p>
            <p class="slip-note">{{ currentSlip.note }}</p>

            <dl class="yiji-grid">
              <div>
                <dt>宜</dt>
                <dd>{{ currentSlip.yi }}</dd>
              </div>
              <div>
                <dt class="ji">忌</dt>
                <dd>{{ currentSlip.ji }}</dd>
              </div>
            </dl>

            <div class="slip-actions">
              <button
                type="button"
                class="carry-btn"
                @click="emit('carry-wish', currentSlip.wishDraft)"
              >
                把这句签诗写进祝福羊 →
              </button>
            </div>
          </article>

          <div v-else key="empty" class="slip-placeholder">
            <span class="placeholder-vertical" aria-hidden="true">丁未岁签</span>
            <p>
              点击左侧竹签筒，<br />
              抽一支属于你二零二七年的小笺。
            </p>
            <button type="button" class="skip-link" @click="emit('scroll-finale')">
              先跳过，直接去看 3D 祝福羊 ↓
            </button>
          </div>
        </Transition>
      </div>
    </div>
  </section>
</template>

<style scoped>
.fortune-section {
  position: relative;
  padding: clamp(56px, 8vw, 96px) 20px clamp(72px, 10vw, 116px);
  background: linear-gradient(180deg, #1a0508 0%, #2a0a0f 55%, #190407 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.top-cloud {
  margin-bottom: 36px;
}

.section-intro {
  text-align: center;
  max-width: 580px;
  margin-bottom: 38px;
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
}

.fortune-stage {
  width: min(100%, 840px);
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 32px;
  align-items: center;
}

.cylinder-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.cylinder-btn {
  border: none;
  background: transparent;
  padding: 0;
  cursor: pointer;
  transition: transform 0.2s ease;
}

.cylinder-btn:hover {
  transform: translateY(-3px);
}

.cylinder-svg {
  width: 176px;
  height: 214px;
  display: block;
}

.cylinder-btn.shaking .cylinder-svg {
  animation: shakeCyl 0.56s ease-in-out;
}

.cylinder-btn.shaking .hero-stick {
  animation: stickRise 0.56s ease-out;
}

@keyframes shakeCyl {
  0%, 100% { transform: rotate(0deg); }
  18% { transform: rotate(-9deg) translateY(-3px); }
  36% { transform: rotate(8deg) translateY(-2px); }
  54% { transform: rotate(-7deg) translateY(-4px); }
  72% { transform: rotate(6deg) translateY(-2px); }
  88% { transform: rotate(-3deg); }
}

@keyframes stickRise {
  0% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
  100% { transform: translateY(-16px); }
}

.draw-btn {
  font-family: var(--font-serif);
  font-size: 14px;
  letter-spacing: 0.16em;
  padding: 10px 26px;
  border-radius: 3px;
  background: #e5b769;
  color: #24070b;
  border: 1px solid #f2ca82;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.16s ease, transform 0.15s ease;
}

.draw-btn:hover:not(:disabled) {
  opacity: 0.92;
  transform: translateY(-1px);
}

.draw-btn:disabled {
  opacity: 0.65;
  cursor: wait;
}

.slip-slot {
  min-height: 290px;
  display: flex;
  align-items: center;
}

.paper-slip {
  width: 100%;
  background: linear-gradient(180deg, #f5ecd9 0%, #ede0c8 100%);
  color: var(--ink-primary);
  border: 1px solid rgba(229, 183, 105, 0.55);
  border-radius: 4px;
  padding: 26px 30px;
  box-shadow:
    0 20px 48px rgba(8, 1, 2, 0.45),
    inset 0 0 0 5px rgba(168, 41, 33, 0.08);
}

.slip-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px dashed rgba(126, 86, 46, 0.3);
}

.slip-num {
  font-family: var(--font-serif);
  font-size: 13px;
  letter-spacing: 0.18em;
  color: var(--ink-muted);
}

.slip-rank {
  font-family: var(--font-serif);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.18em;
  color: #f8eedb;
  background: var(--cinnabar);
  padding: 3px 10px;
  border-radius: 2px;
}

.slip-title {
  margin: 16px 0 6px;
  font-family: var(--font-serif);
  font-size: 24px;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: var(--ink-primary);
}

.slip-verse {
  margin: 0 0 12px;
  font-family: var(--font-serif);
  font-size: 15px;
  letter-spacing: 0.08em;
  color: var(--cinnabar);
}

.slip-note {
  margin: 0;
  font-size: 14px;
  line-height: 1.8;
  color: var(--ink-secondary);
}

.yiji-grid {
  margin: 18px 0 0;
  padding: 12px 0;
  border-top: 1px solid rgba(126, 86, 46, 0.18);
  border-bottom: 1px solid rgba(126, 86, 46, 0.18);
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.yiji-grid div {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.yiji-grid dt {
  font-family: var(--font-serif);
  font-size: 12px;
  font-weight: 600;
  color: #f8eedb;
  background: #3d5a45;
  padding: 2px 6px;
  border-radius: 2px;
  flex-shrink: 0;
}

.yiji-grid dt.ji {
  background: var(--cinnabar);
}

.yiji-grid dd {
  margin: 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--ink-secondary);
}

.slip-actions {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}

.carry-btn {
  border: 1px solid rgba(168, 41, 33, 0.5);
  background: transparent;
  color: var(--cinnabar);
  font-family: var(--font-serif);
  font-size: 13px;
  letter-spacing: 0.08em;
  padding: 7px 15px;
  border-radius: 3px;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease;
}

.carry-btn:hover {
  background: var(--cinnabar);
  color: #f8eedb;
}

.slip-placeholder {
  width: 100%;
  min-height: 250px;
  border: 1px dashed rgba(229, 183, 105, 0.34);
  border-radius: 4px;
  background: rgba(24, 5, 8, 0.42);
  padding: 28px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 14px;
}

.placeholder-vertical {
  font-family: var(--font-serif);
  font-size: 13px;
  letter-spacing: 0.28em;
  color: rgba(229, 183, 105, 0.72);
}

.slip-placeholder p {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 14px;
  line-height: 1.9;
  color: rgba(244, 228, 200, 0.76);
}

.skip-link {
  border: none;
  background: transparent;
  color: rgba(229, 183, 105, 0.85);
  font-family: var(--font-serif);
  font-size: 12.5px;
  letter-spacing: 0.1em;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 4px;
}

.slip-unfold-enter-active,
.slip-unfold-leave-active {
  transition: opacity 0.24s ease, transform 0.24s ease;
}

.slip-unfold-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.slip-unfold-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (max-width: 720px) {
  .fortune-stage {
    grid-template-columns: 1fr;
    gap: 24px;
  }
  .yiji-grid {
    grid-template-columns: 1fr;
  }
  .paper-slip {
    padding: 20px;
  }
}
</style>
