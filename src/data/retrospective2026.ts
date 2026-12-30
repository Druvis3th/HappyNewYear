export interface ChronicleEntry {
  index: string;
  title: string;
  body: string;
  marginNote: string;
}

export interface ChronicleVolume {
  id: 'ai' | 'science' | 'life';
  volumeNum: string;
  title: string;
  seal: string;
  preface: string;
  entries: ChronicleEntry[];
}

export const RETROSPECTIVE_2026: ChronicleVolume[] = [
  {
    id: 'ai',
    volumeNum: '卷上',
    title: '智涌 · 人工智能',
    seal: '观智',
    preface: '丙午这一年，屏幕里的对话窗口往后退了一步，真正上场的是会推理、能动手、也开始触碰现实物理世界的系统。',
    entries: [
      {
        index: '〇一',
        title: '从「回答问题」走到「把事办完」',
        body: '模型不再只停留在聊天框里给建议，而是能跨文件读懂整座代码库、规划步骤、自己验证并收尾。我们和工具的关系，悄悄从「一问一答」变成了「分工与校对」。',
        marginNote: '工具变顺手了，判断力反而更值钱。',
      },
      {
        index: '〇二',
        title: '推理探入纯数学与生命图谱',
        body: '深度推理模型协助证伪了悬置八十年的 Erdős 单位距离猜想；AlphaGenome 等模型把 DNA 变异解读推进到数十亿尺度，AI 发现的新药分子也在今年迈进三期临床。',
        marginNote: '不止写诗写代码，开始啃最硬的骨头。',
      },
      {
        index: '〇三',
        title: '开源平权，以及算力的背面',
        body: '国内外开源权重交替领跑，顶尖能力不再是少数实验室的孤岛；人形机器人开始走出演示视频进入产线试跑。与此同时，机房的用电账单与内容水印溯源，也成了绕不开的新课。',
        marginNote: '跑得越快，越得看清脚下的路。',
      },
    ],
  },
  {
    id: 'science',
    volumeNum: '卷中',
    title: '格物 · 科学凝视',
    seal: '格物',
    preface: '喧嚣之外，望远镜依然在看更远的星，加速器依然在找更小的粒子，实验室依然在为具体的人找解药。',
    entries: [
      {
        index: '〇一',
        title: '两只新的眼睛望向深空',
        body: '智利鲁宾天文台（Vera C. Rubin）正式开启十年全天巡天，拍下前所未有的动态夜空；罗曼太空望远镜也发回首批十亿像素深空图。人类抬头的理由，今年又多了一点。',
        marginNote: '宇宙很大，刚好用来稀释一点焦虑。',
      },
      {
        index: '〇二',
        title: '人造太阳与看不见的「胶球」',
        body: '合肥 EAST 托卡马克再度刷新高约束等离子体稳态运行时长；北京谱仪 BESIII 为寻找多年的「胶球」给出了强有力新证据。最宏大的能源与最微小的强力，同一年往前迈了半步。',
        marginNote: '极巨与极微，都在安静推进。',
      },
      {
        index: '〇三',
        title: '宏大的科学，落回具体的人',
        body: '定制基因疗法让原本难以站立的罕见病患儿迈出独立行走的第一步，个体化 mRNA 肿瘤疫苗稳步向前。所有论文与算力，最动人的终点始终是某一个普通人的好转。',
        marginNote: '技术最好的归宿，是让人活得更轻一点。',
      },
    ],
  },
  {
    id: 'life',
    volumeNum: '卷下',
    title: '烟火 · 人间切片',
    seal: '烟火',
    preface: '大时代的年份写在新闻里，属于我们自己的 2026，其实藏在琐碎、安静、无人鼓掌的日子里。',
    entries: [
      {
        index: '〇一',
        title: '在更吵的一年里留住安静',
        body: '信息流越刷越快，热点三天就换一轮。年底回想起来，真正留在脑海里的，往往还是某个下过雨的傍晚、一杯刚萃好的热美式，或者凌晨终于跑通的那一行日志。',
        marginNote: '低噪音，本身就是一种福气。',
      },
      {
        index: '〇二',
        title: '分清哪些事不能外包',
        body: '再聪明的工具，也只能替你起草、检索、改错。约老友吃一顿热锅、完整读完一本厚书、允许自己在某个周末什么也不干——这些事，还是得自己亲手过一遍。',
        marginNote: '把效率留给机器，把感受留给自己。',
      },
      {
        index: '〇三',
        title: '敬安稳走到岁末的你',
        body: '丙午这一年未必事事顺心，大抵也有赶路、犹豫、改方案和推倒重来。合上这一页之前，不必急着给自己打分——能平平安安走到 12 月 31 日，已经很值得举一杯。',
        marginNote: '旧岁已尽，轻装过关。',
      },
    ],
  },
];
