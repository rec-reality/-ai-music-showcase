/* ═══════════════════════════════════════════════════════════════
   AUDIOVERSE EDITORIAL CURATION
   Curated Chapters (replaces fragmented 1-song raw genres) & Concept Issues
   ═══════════════════════════════════════════════════════════════ */

export const CURATED_CHAPTERS = [
  { key: "ALL",    label: "全部馆藏",   en: "ALL" },
  { key: "poetry", label: "诗与文学",   en: "POETRY" },
  { key: "folk",   label: "民谣与静谧", en: "FOLK & CALM" },
  { key: "rock",   label: "史诗与摇滚", en: "ROCK & EPIC" },
  { key: "groove", label: "节拍与实验", en: "GROOVE & LAB" },
]

const POETRY_TITLES = [
  "不畏风雨",
  "白昼将尽",
  "二十亿光年的孤独",
  "葬花吟",
  "莎莉花园",
  "破阵乐",
  "破阵子",
  "我想成为这样的人",
  "西西弗斯是幸福的",
  "西西弗斯幸福",
]

const FOLK_TITLES = [
  "不畏风雨",
  "时之圆",
  "莎莉花园",
  "葬花吟",
  "我想成为这样的人",
  "带着不服输的孤勇去和世界交手吧",
]

const ROCK_TITLES = [
  "白昼将尽",
  "西西弗斯是幸福的",
  "西西弗斯幸福",
  "二十亿光年的孤独",
  "破阵乐",
  "破阵子",
  "带着不服输的孤勇去和世界交手吧",
]

const GROOVE_TITLES = [
  "Right Where I'm Posed To Be",
  "Broken Forever",
  "裂痕之舞",
  "西西弗斯是幸福的",
  "西西弗斯幸福",
  "我想成为这样的人",
]

export function matchesChapter(song, chapterKey) {
  if (!chapterKey || chapterKey === "ALL") return true
  const title = String(song?.title || "")
  const genre = String(song?.genre || "").toLowerCase()

  if (chapterKey === "poetry") {
    return (
      POETRY_TITLES.some((t) => title.includes(t)) ||
      /古风|诗|文学|破阵|词|国风/.test(genre)
    )
  }
  if (chapterKey === "folk") {
    return (
      FOLK_TITLES.some((t) => title.includes(t)) ||
      /民谣|氛围|folk|ambient|治愈|轻音乐|不插电/.test(genre)
    )
  }
  if (chapterKey === "rock") {
    return (
      ROCK_TITLES.some((t) => title.includes(t)) ||
      /摇滚|交响|金属|赛博|朋克|rock|metal|epic|破阵/.test(genre)
    )
  }
  if (chapterKey === "groove") {
    return (
      GROOVE_TITLES.some((t) => title.includes(t)) ||
      /hiphop|hip-hop|rap|说唱|布鲁斯|r&b|world|世界|电子|electronic|jazz|爵士|soul|funk/.test(genre)
    )
  }
  return true
}

export const EDITORIAL_ISSUES = [
  {
    id: "issue-01",
    number: "ISSUE 01",
    season: "VOL. 01 · AUTUMN / WINTER",
    title: "荒诞与反抗",
    subtitle: "THE ABSURD & THE DEFIANCE",
    tagline: "向死而生 · 迎向巨石与良夜的声浪",
    accent: "#fb923c",
    note: "面对时间流逝、荒诞重负与宿命的裂缝，人类从不温和退场。这期特辑汇集了厂牌最具哲学张力与声音烈度的作品——从加缪山脊上的推石者、狄兰·托马斯的良夜咆哮，到辛弃疾的铁马冰河与金继般发光的裂痕。",
    titles: [
      "白昼将尽",
      "西西弗斯是幸福的",
      "西西弗斯幸福",
      "破阵乐",
      "破阵子",
      "裂痕之舞",
      "带着不服输的孤勇去和世界交手吧",
    ],
  },
  {
    id: "issue-02",
    number: "ISSUE 02",
    season: "VOL. 02 · LITERARY ARCHIVE",
    title: "世界诗选 · 声音译本",
    subtitle: "WORLD POETRY IN SOUND",
    tagline: "跨越中日爱尔兰 · 当经典诗行化作磁带温度",
    accent: "#f3d259",
    note: "如果一首诗能被黑胶唱针读取，它会发出怎样的温度？从岩手县细雨中的宫泽贤治、仰望宇宙的谷川俊太郎，到爱尔兰雾色里的叶芝与红楼落英下的黛玉，用神经网络为经典诗篇谱写当代听觉译本。",
    titles: [
      "不畏风雨",
      "二十亿光年的孤独",
      "莎莉花园",
      "葬花吟",
      "我想成为这样的人",
    ],
  },
  {
    id: "issue-03",
    number: "ISSUE 03",
    season: "VOL. 03 · AFTER HOURS",
    title: "午夜节拍与自我对话",
    subtitle: "MIDNIGHT GROOVE & SOLITUDE",
    tagline: "凌晨两点 · 都市律动与失重时刻的自我安放",
    accent: "#e04848",
    note: "褪去宏大叙事，回到凌晨两点的耳机空间。东海岸 Boom-Bap 鼓点、碎裂琥珀般的 R&B 质感与四季轮回的氛围吉他，陪你在城市霓虹与静谧微光之间，确认自己此刻身在何处。",
    titles: [
      "Right Where I'm Posed To Be",
      "Broken Forever",
      "时之圆",
      "裂痕之舞",
    ],
  },
]

export function resolveIssueTracks(issue, songs = []) {
  const matched = []
  const seen = new Set()

  for (const targetTitle of issue.titles) {
    const idx = songs.findIndex(
      (s) => !seen.has(s.id) && (s.title === targetTitle || s.title.includes(targetTitle))
    )
    if (idx >= 0) {
      seen.add(songs[idx].id)
      matched.push({ song: songs[idx], index: idx })
    }
  }
  return matched
}

export function formatDurationCompact(sec) {
  const s = Math.max(0, Math.floor(sec || 0))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, "0")}`
}

export function formatTotalMinutes(totalSec) {
  const mins = Math.max(0, Math.round((totalSec || 0) / 60))
  return `${mins} MIN`
}
