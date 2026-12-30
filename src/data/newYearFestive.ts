export interface AlmanacPage {
  id: string;
  tag: string;
  headline: string;
  quote: string;
  yi: string;
  ji: string;
}

export interface YearEndRitual {
  id: string;
  label: string;
  detail: string;
}

export interface NewYearScene {
  id: string;
  title: string;
  sub: string;
  text: string;
  detail: string;
}

export const NEW_YEAR_ALMANAC_PAGES: AlmanacPage[] = [
  {
    id: 'a1',
    tag: '元旦启新',
    headline: '新岁第一页，宜轻装上路',
    quote: '日历翻过十二月三十一日，所有旧账与疲惫就留在了上一本册子里。',
    yi: '晒一会冬日太阳、见想见的人',
    ji: '一早醒来就焦虑整年的安排',
  },
  {
    id: 'a2',
    tag: '冬日晴光',
    headline: '一月一日，清冽而明朗',
    quote: '北方寒风干爽，南方微雨带凉，推开窗迎进新年的第一阵空气，便是最好的开场。',
    yi: '冲一杯热茶或热美式、听一首老歌',
    ji: '把假期全耗在漫无目的的刷屏里',
  },
  {
    id: 'a3',
    tag: '岁始之愿',
    headline: '不必许宏愿，先过好眼下',
    quote: '2027 年有三百六十五天，不需要在第一天就把答案全部写完，慢慢展开就很好。',
    yi: '写下一两个真正想做的具体念头',
    ji: '立十个三天就会忘记的宏大目标',
  },
  {
    id: 'a4',
    tag: '灯火可亲',
    headline: '人间烟火，最抚年末人心',
    quote: '跨年的意义从来不在倒数那一秒有多盛大，而在身边有人说话、心里有处安放。',
    yi: '约三两好友吃一顿热气腾腾的锅',
    ji: '把问候拖成「改天再聊」',
  },
];

export const YEAR_END_RITUALS: YearEndRitual[] = [
  {
    id: 'r1',
    label: '吃一顿热气腾腾的跨年饭',
    detail: '一顿暖锅、一碗热面或一杯热饮，先把冬夜暖透。',
  },
  {
    id: 'r2',
    label: '给桌面和手机清一次灰',
    detail: '删掉积灰的截图与用不上的缓存，轻装进 2027。',
  },
  {
    id: 'r3',
    label: '发一条不群发的元旦问候',
    detail: '挑一两位真正在意的人，认真问一句近况。',
  },
  {
    id: 'r4',
    label: '给家里打通不赶时间的电话',
    detail: '聊聊今年吃了什么、天冷加没加衣。',
  },
  {
    id: 'r5',
    label: '挑一首今年最爱的歌单曲循环',
    detail: '把 2026 最后一晚的情绪交给旋律收尾。',
  },
  {
    id: 'r6',
    label: '认真洗个热水澡，换身舒服衣服',
    detail: '把一整年的奔波和灰尘留在旧日历里。',
  },
  {
    id: 'r7',
    label: '放过一件今年没做完的小事',
    detail: '允许它明年再慢慢做，或者干脆一笔勾销。',
  },
  {
    id: 'r8',
    label: '抬头看一眼跨年夜的天空',
    detail: '如果城市里听不见烟花声，卷尾可以亲手放几朵。',
  },
  {
    id: 'r9',
    label: '在终章的 3D 羊身上留一句话',
    detail: '把给 2027 的祝愿织进大家的星光里。',
  },
];

export const NEW_YEAR_SCENES: NewYearScene[] = [
  {
    id: 'chime',
    title: '钟声',
    sub: '零点将至的最后十秒',
    text: '城市里的屏幕、广场与手机同时跳向 00:00。哪怕只是一人在灯下听一声轻响，也能清楚地感觉到：旧的一年体面落幕了。',
    detail: '旧历翻尽，新秒起笔。',
  },
  {
    id: 'hearth',
    title: '暖锅',
    sub: '冬末夜里最实在的热气',
    text: '十二月底的风最硬，屋里汤锅滚着白汽。筷子碰碗的轻响、热茶升起的微雾、几句不用端着架子的闲聊，便是最踏实的跨年滋味。',
    detail: '天寒岁暮，唯灯火与热饭可亲。',
  },
  {
    id: 'morning',
    title: '晴雪',
    sub: '一月一日的清冽清晨',
    text: '元旦早上的光常常显得格外干净。不用急着赶早班车，拉开窗帘看见冬日晴空，世界像刚擦拭过的玻璃一样敞亮。',
    detail: '一元复始，万象清明。',
  },
  {
    id: 'newpage',
    title: '新页',
    sub: '换上二零二七的落款',
    text: '撕下旧日历最后一张、第一次把日期写成「2027.01.01」——人总需要这样安静而郑重的瞬间，告诉自己新的一轮开始了。',
    detail: '凡是过往，皆为序章。',
  },
];

export const TOAST_LINES = [
  {
    btn: '举杯敬 2026',
    quote: '第一杯，敬安稳走过 2026 的自己——赶过的路与熬过的夜，都算数。',
  },
  {
    btn: '再敬 2027 元旦',
    quote: '第二杯，敬即将翻开的 2027——愿轻舟过山，好消息接踵而至。',
  },
  {
    btn: '第三杯敬远方与身旁',
    quote: '第三杯，敬看到这页的你，以及所有在心里挂念着的人——新岁常相见。',
  },
];
