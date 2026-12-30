import type { ThemeId } from '../types/blessing';

export interface Theme3DConfig {
  bgClearHex: number;
  bgClearAlpha: number;
  woolColors: [string, string, string];
  hornColor: string;
  legColor: string;
  ambientDustColor: string;
  ambientDustCount: number;
  ambientMode: 'stars' | 'embers' | 'grid' | 'snow';
  groundRingColor: string;
  seedTextColor: string;
  seedTextGlow: string;
  userTextColor: string;
  userTextBg: string;
  userTextBorder: string;
  pinnedTextColor: string;
  pinnedTextBorder: string;
  fireworkPalette: string[];
  additiveBlending: boolean;
}

export interface ThemeSpec {
  id: ThemeId;
  name: string;
  shortName: string;
  tagline: string;
  colorScheme: 'dark' | 'light';
  sealText: string;
  yearEyebrow: string;
  midnightSubtitle: string;
  three: Theme3DConfig;
}

export const THEMES: Record<ThemeId, ThemeSpec> = {
  starry: {
    id: 'starry',
    name: '暗夜星空',
    shortName: '星空',
    tagline: '深蓝夜幕 · 香槟星尘 · 克制仪式感',
    colorScheme: 'dark',
    sealText: '丁未',
    yearEyebrow: '2027 · YEAR OF THE SHEEP',
    midnightSubtitle: '群星入怀，万事顺遂，愿新岁自有回响',
    three: {
      bgClearHex: 0x060a14,
      bgClearAlpha: 0,
      woolColors: ['#f6eedc', '#e8c987', '#9cb4e8'],
      hornColor: '#f0cf85',
      legColor: '#98a9cc',
      ambientDustColor: '#d9e4ff',
      ambientDustCount: 420,
      ambientMode: 'stars',
      groundRingColor: '#e8c987',
      seedTextColor: 'rgba(236, 241, 255, 0.88)',
      seedTextGlow: 'rgba(232, 201, 135, 0.45)',
      userTextColor: '#fff8e7',
      userTextBg: 'rgba(18, 25, 45, 0.78)',
      userTextBorder: 'rgba(232, 201, 135, 0.78)',
      pinnedTextColor: '#ffe7a8',
      pinnedTextBorder: 'rgba(245, 208, 122, 0.95)',
      fireworkPalette: ['#f3d692', '#ffe9ba', '#9fc1ff', '#e4a8ff', '#ffffff'],
      additiveBlending: true,
    },
  },
  crimson: {
    id: 'crimson',
    name: '现代新中式',
    shortName: '新中式',
    tagline: '朱砂漆底 · 宣纸鎏金 · 打铁花星火',
    colorScheme: 'dark',
    sealText: '丁未大吉',
    yearEyebrow: '岁次丁未 · 贰零贰柒元旦',
    midnightSubtitle: '岁序更新，烟火可亲，祝你新岁安稳丰盈',
    three: {
      bgClearHex: 0x100e0e,
      bgClearAlpha: 0,
      woolColors: ['#f6f0e4', '#d8c3a0', '#b55645'],
      hornColor: '#e0c79c',
      legColor: '#9e8d7c',
      ambientDustColor: '#d9c4a3',
      ambientDustCount: 300,
      ambientMode: 'embers',
      groundRingColor: '#c7b08a',
      seedTextColor: 'rgba(244, 238, 228, 0.84)',
      seedTextGlow: 'rgba(199, 176, 138, 0.35)',
      userTextColor: '#fcf8f0',
      userTextBg: 'rgba(24, 20, 20, 0.88)',
      userTextBorder: 'rgba(210, 189, 155, 0.56)',
      pinnedTextColor: '#fcf8f0',
      pinnedTextBorder: 'rgba(194, 62, 50, 0.92)',
      fireworkPalette: ['#f7ead0', '#e3c38d', '#cf4b3a', '#f2a58c', '#ffffff'],
      additiveBlending: true,
    },
  },
  cyber: {
    id: 'cyber',
    name: '赛博极客',
    shortName: '极客',
    tagline: '碳黑网格 · 荧光青脉 · 终端彩蛋',
    colorScheme: 'dark',
    sealText: 'v2027.0',
    yearEyebrow: 'SYS.CLOCK // 2027.01.01 +08:00',
    midnightSubtitle: 'RELEASE 2027.1.1 DEPLOYED — ZERO REGRESSIONS',
    three: {
      bgClearHex: 0x05090d,
      bgClearAlpha: 0,
      woolColors: ['#c8fff6', '#4de8d6', '#3a90c4'],
      hornColor: '#ffb84d',
      legColor: '#4c7b96',
      ambientDustColor: '#4de8d6',
      ambientDustCount: 360,
      ambientMode: 'grid',
      groundRingColor: '#4de8d6',
      seedTextColor: 'rgba(182, 248, 240, 0.86)',
      seedTextGlow: 'rgba(77, 232, 214, 0.5)',
      userTextColor: '#e8fffb',
      userTextBg: 'rgba(8, 22, 29, 0.86)',
      userTextBorder: 'rgba(77, 232, 214, 0.82)',
      pinnedTextColor: '#ffd480',
      pinnedTextBorder: 'rgba(255, 184, 77, 0.95)',
      fireworkPalette: ['#4de8d6', '#a8ffea', '#ffb84d', '#5eb6ff', '#ffffff'],
      additiveBlending: true,
    },
  },
  winter: {
    id: 'winter',
    name: '清冷冬日',
    shortName: '冬日',
    tagline: '雾白纸感 · 黛蓝墨点 · 慢雪明信片',
    colorScheme: 'light',
    sealText: '2027·01',
    yearEyebrow: 'WINTER POSTCARD · 2027',
    midnightSubtitle: '雪落无声，山河明朗，愿你新的一年自在从容',
    three: {
      bgClearHex: 0xeef2f6,
      bgClearAlpha: 0,
      woolColors: ['#243447', '#4a6b8a', '#8c6a52'],
      hornColor: '#9c6848',
      legColor: '#566b80',
      ambientDustColor: '#ffffff',
      ambientDustCount: 360,
      ambientMode: 'snow',
      groundRingColor: '#6f859b',
      seedTextColor: 'rgba(22, 34, 50, 0.94)',
      seedTextGlow: 'rgba(255, 255, 255, 0.95)',
      userTextColor: '#172230',
      userTextBg: 'rgba(255, 255, 255, 0.88)',
      userTextBorder: 'rgba(156, 104, 72, 0.62)',
      pinnedTextColor: '#7a4526',
      pinnedTextBorder: 'rgba(156, 104, 72, 0.9)',
      fireworkPalette: ['#3b6b9c', '#9c6848', '#5c85b0', '#c78c61', '#2d4661'],
      additiveBlending: false,
    },
  },
};

export const THEME_LIST: ThemeSpec[] = [
  THEMES.starry,
  THEMES.crimson,
  THEMES.cyber,
  THEMES.winter,
];
