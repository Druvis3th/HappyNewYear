<script setup lang="ts">
defineProps<{
  kind: 'huiwen-corner' | 'cloud-divider' | 'lantern' | 'mountains' | 'seal';
  text?: string;
  flip?: boolean;
}>();
</script>

<template>
  <!-- 传统回纹角饰 -->
  <svg
    v-if="kind === 'huiwen-corner'"
    class="orn-huiwen"
    :class="{ flipped: flip }"
    viewBox="0 0 48 48"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M2 46V2H46M2 12H36V2H12V36H2M18 18H28V28H18V22H24"
      stroke="currentColor"
      stroke-width="1.35"
      stroke-linecap="square"
    />
  </svg>

  <!-- 传统祥云横隔 -->
  <svg
    v-else-if="kind === 'cloud-divider'"
    class="orn-cloud"
    viewBox="0 0 360 28"
    fill="none"
    aria-hidden="true"
  >
    <line x1="0" y1="14" x2="122" y2="14" stroke="currentColor" stroke-width="0.8" opacity="0.45" />
    <path
      d="M132 18c6 0 9-4 13-7 3-2 8-3 12 0 3 2 5 5 10 5 5 0 8-6 13-9 4-3 10-3 14 0 5 3 8 9 13 9 5 0 7-3 10-5 4-3 9-2 12 0 4 3 7 7 13 7"
      stroke="currentColor"
      stroke-width="1.25"
      stroke-linecap="round"
    />
    <path
      d="M158 19c4 3 11 4 17 1 3-2 7-2 10 0 6 3 13 2 17-1"
      stroke="currentColor"
      stroke-width="0.95"
      stroke-linecap="round"
      opacity="0.72"
    />
    <circle cx="180" cy="14" r="2.2" fill="currentColor" opacity="0.85" />
    <line x1="238" y1="14" x2="360" y2="14" stroke="currentColor" stroke-width="0.8" opacity="0.45" />
  </svg>

  <!-- 纤细中式宫灯剪影（带柔缓垂摆） -->
  <svg
    v-else-if="kind === 'lantern'"
    class="orn-lantern"
    viewBox="0 0 64 156"
    fill="none"
    aria-hidden="true"
  >
    <!-- 挂绳 -->
    <line x1="32" y1="0" x2="32" y2="26" stroke="currentColor" stroke-width="1.2" opacity="0.75" />
    <!-- 顶盖 -->
    <path d="M22 26h20l3 5H19l3-5Z" stroke="currentColor" stroke-width="1.2" fill="rgba(229,183,105,0.22)" />
    <!-- 灯身骨架与暖光 -->
    <ellipse cx="32" cy="56" rx="18" ry="24" fill="url(#lanternGlow)" stroke="currentColor" stroke-width="1.25" />
    <ellipse cx="32" cy="56" rx="9" ry="24" stroke="currentColor" stroke-width="0.9" opacity="0.65" />
    <line x1="32" y1="32" x2="32" y2="80" stroke="currentColor" stroke-width="0.85" opacity="0.55" />
    <!-- 底座 -->
    <path d="M20 80h24l-3 5H23l-3-5Z" stroke="currentColor" stroke-width="1.2" fill="rgba(229,183,105,0.22)" />
    <!-- 盘长结与流苏 -->
    <circle cx="32" cy="91" r="3" stroke="currentColor" stroke-width="1.1" />
    <line x1="32" y1="94" x2="32" y2="148" stroke="currentColor" stroke-width="1.1" opacity="0.8" />
    <line x1="29" y1="98" x2="27" y2="136" stroke="currentColor" stroke-width="0.85" opacity="0.5" />
    <line x1="35" y1="98" x2="37" y2="136" stroke="currentColor" stroke-width="0.85" opacity="0.5" />
    <defs>
      <radialGradient id="lanternGlow" cx="50%" cy="46%" r="54%">
        <stop offset="0%" stop-color="#f8d284" stop-opacity="0.48" />
        <stop offset="65%" stop-color="#b83227" stop-opacity="0.58" />
        <stop offset="100%" stop-color="#5c0f14" stop-opacity="0.72" />
      </radialGradient>
    </defs>
  </svg>

  <!-- 远山层峦水墨剪影 -->
  <svg
    v-else-if="kind === 'mountains'"
    class="orn-mountains"
    viewBox="0 0 1440 160"
    preserveAspectRatio="none"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M0 160V108C140 82 260 44 410 66C560 88 670 30 850 56C1010 79 1160 36 1310 64C1375 76 1412 88 1440 94V160H0Z"
      fill="currentColor"
      opacity="0.14"
    />
    <path
      d="M0 160V124C190 92 340 112 510 82C690 50 840 108 1030 78C1190 52 1330 92 1440 108V160H0Z"
      fill="currentColor"
      opacity="0.22"
    />
    <path
      d="M0 124C190 92 340 112 510 82C690 50 840 108 1030 78C1190 52 1330 92 1440 108"
      stroke="rgba(229, 183, 105, 0.25)"
      stroke-width="1"
    />
  </svg>

  <!-- 朱砂篆印 -->
  <span v-else-if="kind === 'seal'" class="orn-seal" aria-hidden="true">
    {{ text || '丁未' }}
  </span>
</template>

<style scoped>
.orn-huiwen {
  width: 34px;
  height: 34px;
  color: rgba(229, 183, 105, 0.5);
  pointer-events: none;
}

.orn-cloud {
  width: min(82vw, 340px);
  height: 24px;
  color: rgba(229, 183, 105, 0.72);
  display: block;
}

.orn-lantern {
  width: 52px;
  height: 126px;
  color: rgba(232, 186, 108, 0.82);
  transform-origin: 50% 0%;
  animation: lanternSway 6.5s ease-in-out infinite;
  pointer-events: none;
}

@keyframes lanternSway {
  0%, 100% {
    transform: rotate(-2.2deg);
  }
  50% {
    transform: rotate(2.2deg);
  }
}

.orn-mountains {
  width: 100%;
  height: clamp(64px, 10vw, 130px);
  color: #100305;
  display: block;
  pointer-events: none;
}

.orn-seal {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  writing-mode: vertical-rl;
  font-family: var(--font-serif);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.18em;
  line-height: 1;
  padding: 7px 5px 5px;
  color: #f8eedb;
  background: #a3251f;
  border: 1px solid rgba(242, 200, 124, 0.65);
  border-radius: 3px;
  box-shadow: inset 0 0 0 1px rgba(248, 238, 219, 0.18);
  user-select: none;
}

@media (prefers-reduced-motion: reduce) {
  .orn-lantern {
    animation: none;
  }
}
</style>
