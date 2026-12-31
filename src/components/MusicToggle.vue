<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { folkAudio } from '../audio/folkShortTune';

const playing = ref(folkAudio.isPlaying);
let unsubscribe = () => {};

onMounted(() => {
  unsubscribe = folkAudio.subscribe((state) => {
    playing.value = state;
  });
});

onBeforeUnmount(() => {
  unsubscribe();
});

async function handleToggle() {
  await folkAudio.toggle();
}
</script>

<template>
  <button
    type="button"
    class="music-pill"
    :class="{ active: playing }"
    :aria-pressed="playing"
    :aria-label="playing ? '关闭民乐短调背景音乐' : '开启民乐短调背景音乐'"
    :title="playing ? '丝竹短调播放中 · 点击静音' : '点击开启新年民乐短调'"
    @click="handleToggle"
  >
    <span class="music-bars" aria-hidden="true">
      <i class="bar b1" />
      <i class="bar b2" />
      <i class="bar b3" />
    </span>
    <span class="music-label">{{ playing ? '丝竹 · 鸣' : '启乐 · 短调' }}</span>
  </button>
</template>

<style scoped>
.music-pill {
  position: fixed;
  top: 18px;
  right: 18px;
  z-index: 42;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 13px;
  border-radius: 4px;
  border: 1px solid rgba(244, 239, 230, 0.22);
  background: rgba(18, 15, 15, 0.84);
  color: var(--text-ivory);
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.14em;
  cursor: pointer;
  backdrop-filter: blur(8px);
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.26);
  transition: border-color 0.16s ease, background 0.16s ease, transform 0.14s ease;
}

.music-pill:hover {
  border-color: var(--cinnabar);
  transform: translateY(-1px);
}

.music-pill.active {
  border-color: rgba(178, 44, 36, 0.85);
  background: rgba(24, 15, 15, 0.9);
}

.music-bars {
  display: inline-flex;
  align-items: flex-end;
  gap: 2.5px;
  height: 12px;
  width: 12px;
}

.bar {
  display: block;
  width: 2.2px;
  border-radius: 1px;
  background: rgba(244, 239, 230, 0.52);
  transition: background 0.18s ease, height 0.18s ease;
}

.b1 { height: 5px; }
.b2 { height: 9px; }
.b3 { height: 6px; }

.music-pill.active .bar {
  background: var(--cinnabar-bright);
  animation: folkPulse 0.62s ease-in-out infinite alternate;
}

.music-pill.active .b1 { animation-delay: 0s; }
.music-pill.active .b2 { animation-delay: 0.18s; }
.music-pill.active .b3 { animation-delay: 0.34s; }

@keyframes folkPulse {
  0% { height: 3px; }
  100% { height: 12px; }
}

@media (max-width: 720px) {
  .music-pill {
    top: max(12px, env(safe-area-inset-top));
    right: 12px;
    padding: 6px 10px;
    font-size: 11px;
    letter-spacing: 0.1em;
  }
}

@media (prefers-reduced-motion: reduce) {
  .music-pill.active .bar {
    animation: none;
    height: 9px;
  }
}
</style>
