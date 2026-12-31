<script setup lang="ts">
import { computed } from 'vue';
import ChineseOrnaments from './ChineseOrnaments.vue';
import type { CountdownParts } from './CountdownHeader.vue';

const props = defineProps<{
  toName: string;
  fromName: string;
  countdown: CountdownParts;
  previewMidnight: boolean;
}>();

const emit = defineEmits<{
  (e: 'scroll-retro'): void;
  (e: 'scroll-finale'): void;
}>();

const isMidnight = computed(() => props.countdown.reached || props.previewMidnight);
</script>

<template>
  <section id="chapter-cover" class="cover-section" aria-label="序章：丙午辞岁，丁未启新">
    <!-- 鎏金双细线画框与回纹角饰 -->
    <div class="cover-frame" aria-hidden="true">
      <ChineseOrnaments kind="huiwen-corner" class="corner tl" />
      <ChineseOrnaments kind="huiwen-corner" class="corner tr" />
      <ChineseOrnaments kind="huiwen-corner" class="corner bl" />
      <ChineseOrnaments kind="huiwen-corner" class="corner br" />
    </div>

    <!-- 两侧微摆宫灯剪影 -->
    <div class="lantern-hang left" aria-hidden="true">
      <ChineseOrnaments kind="lantern" />
    </div>
    <div class="lantern-hang right" aria-hidden="true">
      <ChineseOrnaments kind="lantern" />
    </div>

    <div class="cover-inner">
      <div class="cover-top-meta">
        <span class="ganzhi-line">岁次丙午之末 · 丁未将临</span>
        <span v-if="toName" class="salutation">致 {{ toName }}</span>
      </div>

      <div class="title-lockup">
        <div class="vertical-accent" aria-hidden="true">贰零贰柒</div>
        <div class="title-core">
          <h1 class="cover-title">
            <template v-if="!isMidnight">丙午辞岁，丁未启新</template>
            <template v-else>丁未元旦，新岁长安</template>
          </h1>
          <p class="cover-epigraph">
            旧岁行至尽处，把这一年见过的星河、攻克的难题与寻常烟火收进卷里；<br class="br-desktop" />
            新岁将启，也请留下一句给二零二七的话，织进卷尾那只光影之羊。
          </p>
        </div>
        <ChineseOrnaments kind="seal" text="丁未大吉" class="cover-seal" />
      </div>

      <ChineseOrnaments kind="cloud-divider" class="cover-cloud" />

      <!-- 静谧倒计时横条 -->
      <div v-if="!isMidnight" class="cover-countdown" aria-label="距离 2027 年元旦倒计时">
        <span class="cd-prefix">距二零二七元旦</span>
        <div class="cd-digits">
          <span><strong>{{ countdown.days }}</strong><em>天</em></span>
          <i>·</i>
          <span><strong>{{ countdown.hours }}</strong><em>时</em></span>
          <i>·</i>
          <span><strong>{{ countdown.minutes }}</strong><em>分</em></span>
          <i>·</i>
          <span><strong>{{ countdown.seconds }}</strong><em>秒</em></span>
        </div>
      </div>
      <div v-else class="cover-countdown reached">
        <span class="cd-prefix">二零二七年一月一日</span>
        <span class="reached-text">岁序更新，烟火可亲</span>
      </div>

      <div class="cover-actions">
        <button type="button" class="btn-folio-primary" @click="emit('scroll-retro')">
          启乐展卷 · 回望丙午 ↓
        </button>
        <button type="button" class="btn-folio-ghost" @click="emit('scroll-finale')">
          直达 3D 祝福羊
        </button>
      </div>

      <p class="cover-sign">{{ fromName }} · 敬启</p>
    </div>

    <div class="cover-horizon">
      <ChineseOrnaments kind="mountains" />
    </div>
  </section>
</template>

<style scoped>
.cover-section {
  position: relative;
  min-height: 100vh;
  min-height: 100svh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 56px 24px 96px;
  /* 纯正松烟玄黑 + 极微弱宫墙烛影，彻底摒弃暗褐红泥感 */
  background:
    radial-gradient(ellipse 62% 42% at 50% 24%, rgba(178, 44, 36, 0.16) 0%, transparent 72%),
    linear-gradient(180deg, #100e0e 0%, #151212 68%, #181414 100%);
  overflow: hidden;
}

.cover-frame {
  position: absolute;
  inset: 20px;
  border: 1px solid rgba(244, 239, 230, 0.1);
  pointer-events: none;
}

.corner {
  position: absolute;
}
.corner.tl { top: 8px; left: 8px; }
.corner.tr { top: 8px; right: 8px; transform: rotate(90deg); }
.corner.br { bottom: 8px; right: 8px; transform: rotate(180deg); }
.corner.bl { bottom: 8px; left: 8px; transform: rotate(270deg); }

.lantern-hang {
  position: absolute;
  top: 20px;
  z-index: 2;
  opacity: 0.65;
}
.lantern-hang.left { left: clamp(26px, 7vw, 112px); }
.lantern-hang.right { right: clamp(26px, 7vw, 112px); }
.lantern-hang.right :deep(.orn-lantern) {
  animation-delay: -2.8s;
}

.cover-inner {
  position: relative;
  z-index: 4;
  max-width: 700px;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.cover-top-meta {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  margin-bottom: 26px;
}

.ganzhi-line {
  font-family: var(--font-serif);
  font-size: 12.5px;
  letter-spacing: 0.36em;
  color: rgba(244, 239, 230, 0.56);
}

.salutation {
  font-family: var(--font-serif);
  font-size: 14px;
  letter-spacing: 0.2em;
  color: var(--text-ivory);
  padding: 4px 16px;
  border-left: 2px solid var(--cinnabar);
  background: rgba(178, 44, 36, 0.14);
}

.title-lockup {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 24px;
}

.vertical-accent {
  writing-mode: vertical-rl;
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.34em;
  color: rgba(199, 176, 138, 0.62);
  padding: 8px 6px;
  border-right: 1px solid rgba(244, 239, 230, 0.14);
  user-select: none;
}

.title-core {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.cover-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: clamp(28px, 4.8vw, 46px);
  font-weight: 500;
  letter-spacing: 0.16em;
  color: var(--text-ivory);
  line-height: 1.32;
}

.cover-epigraph {
  margin: 20px 0 0;
  font-family: var(--font-serif);
  font-size: clamp(14px, 1.65vw, 15px);
  line-height: 2;
  color: var(--text-ivory-2);
  letter-spacing: 0.06em;
  max-width: 500px;
}

.cover-cloud {
  margin: 28px 0 24px;
  color: rgba(199, 176, 138, 0.42);
}

.cover-countdown {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: center;
  gap: 10px 20px;
  padding: 12px 26px;
  border: 1px solid var(--ink-hairline);
  background: rgba(255, 252, 245, 0.03);
  border-radius: 4px;
}

.cd-prefix {
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.2em;
  color: var(--brass);
}

.cd-digits {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  font-family: var(--font-serif);
  font-variant-numeric: tabular-nums;
}

.cd-digits strong {
  font-size: clamp(20px, 2.6vw, 25px);
  font-weight: 500;
  color: var(--text-ivory);
  letter-spacing: 0.05em;
}

.cd-digits em {
  font-style: normal;
  font-size: 11px;
  color: var(--text-ivory-3);
  margin-left: 3px;
}

.cd-digits i {
  font-style: normal;
  color: rgba(244, 239, 230, 0.24);
}

.reached-text {
  font-family: var(--font-serif);
  font-size: 15px;
  letter-spacing: 0.16em;
  color: var(--text-ivory);
}

.cover-actions {
  margin-top: 32px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}

.btn-folio-primary,
.btn-folio-ghost {
  font-family: var(--font-serif);
  font-size: 14px;
  letter-spacing: 0.14em;
  padding: 11px 26px;
  border-radius: 4px;
  cursor: pointer;
  transition: transform 0.16s ease, background 0.18s ease, border-color 0.18s ease, color 0.18s ease;
}

/* 矿石朱砂红主按钮：克制而有力 */
.btn-folio-primary {
  background: var(--cinnabar);
  color: #fcf9f2;
  border: 1px solid var(--cinnabar);
  font-weight: 500;
}

.btn-folio-primary:hover {
  background: var(--cinnabar-hover);
  border-color: var(--cinnabar-hover);
  transform: translateY(-1px);
}

.btn-folio-ghost {
  background: transparent;
  color: var(--text-ivory);
  border: 1px solid var(--ink-hairline-strong);
}

.btn-folio-ghost:hover {
  background: rgba(244, 239, 230, 0.06);
  border-color: rgba(244, 239, 230, 0.45);
}

.cover-sign {
  margin: 28px 0 0;
  font-family: var(--font-serif);
  font-size: 12.5px;
  letter-spacing: 0.22em;
  color: var(--text-ivory-3);
}

.cover-horizon {
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  z-index: 2;
}

@media (max-width: 720px) {
  .cover-frame {
    inset: 12px;
  }
  .lantern-hang {
    transform: scale(0.74);
    transform-origin: top center;
  }
  .lantern-hang.left { left: 16px; }
  .lantern-hang.right { right: 16px; }
  .vertical-accent,
  .cover-seal {
    display: none;
  }
  .br-desktop {
    display: none;
  }
  .cover-section {
    padding: 48px 18px 80px;
  }
}

@media (max-width: 480px) {
  .lantern-hang {
    display: none;
  }
  .cover-title {
    font-size: 24px;
    letter-spacing: 0.08em;
  }
  .cover-countdown {
    padding: 9px 14px;
    gap: 6px 10px;
  }
  .cd-digits {
    gap: 5px;
  }
}
</style>
