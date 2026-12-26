/* ═══════════════════════════════════════════════════════════════
   SINGLE SOURCE OF TRUTH: Song Themes, Presets & Deterministic Peaks
   Shared by MusicCard, PlayerBar, FullscreenPlayer & Admin SongForm
   ═══════════════════════════════════════════════════════════════ */

export const ARTWORK_PRESETS = [
  { key: "auto",        label: "智能匹配",     desc: "根据歌名或曲风自动生成专属视觉" },
  { key: "eclipse",     label: "几何日蚀",     desc: "极简日晷同心波与环蚀微光" },
  { key: "prism",       label: "北欧棱柱",     desc: "几何山峰棱柱与冰湖声波回响" },
  { key: "silk",        label: "虹彩丝绸",     desc: "东方留白流云与五声琴弦涟漪" },
  { key: "bauhaus",     label: "包豪斯构成",   desc: "新造型主义网格与动态雕塑球体" },
  { key: "chronometer", label: "精密计时",     desc: "瑞士刻度表盘与午夜扫秒扇区" },
  { key: "cymatic",     label: "克拉尼声纹",   desc: "多面体宝石核心与同心声场振纹" },
]

export const SONG_THEMES = {
  "不畏风雨": {
    ambientBg: "#0b161c",
    orb1: "#235e54",
    orb2: "#2d3b66",
    accent: "#f3d259",
    tapeColor: "#e8c85a",
    bpm: 84,
    musicalKey: "F# Minor",
    concept: "改编自宫泽贤治经典诗篇《雨ニモマケズ》。以温润的木吉他拨弦与轻雨采样为底，模拟黑胶磁带饱和感，呈现克制而坚韧的东方民谣诗意。",
  },
  "Right Where I'm Posed To Be": {
    ambientBg: "#1c090b",
    orb1: "#991b22",
    orb2: "#57121b",
    accent: "#e04848",
    tapeColor: "#b91c22",
    bpm: 94,
    musicalKey: "C Minor",
    concept: "致敬 90s 东海岸 Boom-Bap 与波普版画美学。厚重黑胶底噪与低切爵士钢琴采样，勾勒都市午夜的笃定气场。",
  },
  "Broken Forever": {
    ambientBg: "#1d1605",
    orb1: "#c49812",
    orb2: "#7a520a",
    accent: "#f5d22d",
    tapeColor: "#e2b617",
    bpm: 78,
    musicalKey: "A Major",
    concept: "高饱和暖黄视觉包裹极度克制的 Alternative R&B。细腻的电吉他泛音与耳语人声，像午后光影里一道微光闪烁的金继裂痕。",
  },
  "西西弗斯是幸福的": {
    ambientBg: "#0d1018",
    orb1: "#9e6b2e",
    orb2: "#263354",
    accent: "#e8b45a",
    tapeColor: "#c99542",
    bpm: 102,
    musicalKey: "G Major",
    concept: "灵感源于加缪哲学随笔。暮色山脊之上，逆光而行的巨石与背影定格推石上山的永恒瞬间——荒诞并非终点，迎向光明攀登本身就是自由与幸福。",
  },
  "西西弗斯幸福": {
    ambientBg: "#0d1018",
    orb1: "#9e6b2e",
    orb2: "#263354",
    accent: "#e8b45a",
    tapeColor: "#c99542",
    bpm: 102,
    musicalKey: "G Major",
    concept: "灵感源于加缪哲学随笔。暮色山脊之上，逆光而行的巨石与背影定格推石上山的永恒瞬间——荒诞并非终点，迎向光明攀登本身就是自由与幸福。",
  },
  "白昼将尽": {
    ambientBg: "#170706",
    orb1: "#c93b1e",
    orb2: "#6b1214",
    accent: "#fb923c",
    tapeColor: "#c23b22",
    bpm: 112,
    musicalKey: "D Minor",
    concept: "灵感源自狄兰·托马斯名诗《不要温和地走进那个良夜》。在白昼将尽的暮色地平线上，以灼热炽烈的日冕与流星撕裂黑暗，怒斥光明的消逝。",
  },
  "葬花吟": {
    ambientBg: "#160d19",
    orb1: "#6e325c",
    orb2: "#311a3d",
    accent: "#f2b8cc",
    tapeColor: "#945276",
    bpm: 86,
    musicalKey: "F Pentatonic",
    concept: "以宋代工笔留白诠释黛玉葬花的凄美词境。明月隔纱、落英逐水，五声古韵与现代电子氛围相融，收一盏清冷而柔婉的残春梦影。",
  },
  "裂痕之舞": {
    ambientBg: "#061519",
    orb1: "#146e75",
    orb2: "#1c404d",
    accent: "#5eead4",
    tapeColor: "#1d7a82",
    bpm: 96,
    musicalKey: "D Dorian",
    concept: "万物皆有裂痕，那是光照进来的地方。暗青玄石与碎裂瓷片在失重空间中随世界音乐律动翩然起舞，裂隙深处涌出青碧与暖金交织的光流。",
  },
  "二十亿光年的孤独": {
    ambientBg: "#090e21",
    orb1: "#233b87",
    orb2: "#181e4a",
    accent: "#60a5fa",
    tapeColor: "#25428f",
    bpm: 132,
    musicalKey: "E Minor",
    concept: "致敬谷川俊太郎同名诗作。通透切分的日式摇滚吉他如精密秒针跃动，向二十亿光年之外发出孤独而炽热的引力信号。",
  },
  "时之圆": {
    ambientBg: "#0c0f24",
    orb1: "#3b429f",
    orb2: "#1f2354",
    accent: "#93a5ff",
    tapeColor: "#464fa8",
    bpm: 88,
    musicalKey: "E Major",
    concept: "四季流转的氛围民谣叙事。同心声波与日晷轨道交叠，所谓永恒，不过是变化在时间的圆环里流浪。",
  },
  "莎莉花园": {
    ambientBg: "#0a1712",
    orb1: "#2d5e48",
    orb2: "#18382e",
    accent: "#d9c88a",
    tapeColor: "#5a8268",
    bpm: 76,
    musicalKey: "D Major",
    concept: "改编自叶芝经典爱尔兰民谣《Down by the Salley Gardens》。晨雾轻笼的翠色柳园、蜿蜒小河与随风拂动的垂柳枝叶，低吟年少爱恋与温柔追忆。",
  },
  "我想成为这样的人": {
    ambientBg: "#181408",
    orb1: "#8c7224",
    orb2: "#473710",
    accent: "#e8c85a",
    tapeColor: "#c9a63c",
    bpm: 82,
    musicalKey: "G Minor",
    concept: "宫泽贤治诗篇的另一段世界音乐变奏。在质朴的禅意波纹与原野律动中，安放一颗平静而辽阔的心。",
  },
  "破阵乐": {
    ambientBg: "#1c0606",
    orb1: "#a81c18",
    orb2: "#540c0a",
    accent: "#f97316",
    tapeColor: "#a81e1a",
    bpm: 128,
    musicalKey: "A Minor",
    concept: "辛弃疾《破阵子》豪放词境撞击国风重金属摇滚。古筝疾拨、战鼓轰鸣与炽烈电弧劈开铁马冰河。",
  },
  "破阵子": {
    ambientBg: "#1c0606",
    orb1: "#a81c18",
    orb2: "#540c0a",
    accent: "#f97316",
    tapeColor: "#a81e1a",
    bpm: 128,
    musicalKey: "A Minor",
    concept: "辛弃疾《破阵子》豪放词境撞击国风重金属摇滚。古筝疾拨、战鼓轰鸣与炽烈电弧劈开铁马冰河。",
  },
  "带着不服输的孤勇去和世界交手吧": {
    ambientBg: "#0a1424",
    orb1: "#254c7a",
    orb2: "#162642",
    accent: "#fbbf24",
    tapeColor: "#d9b458",
    bpm: 108,
    musicalKey: "C Major",
    concept: "献给孤勇前行者的灯塔之歌。暗海之上光束横扫迷雾，以温暖而坚定的旋律回应世界的风浪。",
  },
}

const FALLBACK_HUES = [215, 350, 38, 172, 275, 14, 196, 152]

function hashString(str = "") {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

export function getSongTheme(song) {
  const title = song?.title || ""
  if (SONG_THEMES[title]) {
    return {
      ...SONG_THEMES[title],
      bpm: song?.bpm || SONG_THEMES[title].bpm,
      musicalKey: song?.musicalKey || song?.musical_key || SONG_THEMES[title].musicalKey,
      concept: song?.concept || SONG_THEMES[title].concept,
      prompt: song?.prompt || "",
    }
  }

  const h = hashString(title || song?.id || "audioverse")
  const hue = FALLBACK_HUES[h % FALLBACK_HUES.length]
  const accent = song?.color && /^#[0-9a-fA-F]{6}$/.test(song.color)
    ? song.color
    : `hsl(${hue}, 74%, 64%)`

  return {
    ambientBg: `hsl(${hue}, 36%, 7%)`,
    orb1: `hsl(${hue}, 58%, 32%)`,
    orb2: `hsl(${(hue + 28) % 360}, 48%, 22%)`,
    accent,
    tapeColor: song?.color && /^#[0-9a-fA-F]{6}$/.test(song.color)
      ? song.color
      : `hsl(${hue}, 56%, 54%)`,
    bpm: song?.bpm || 96,
    musicalKey: song?.musicalKey || song?.musical_key || "A Minor",
    concept: song?.concept || `${song?.genre || "AI 音乐"}原创作品，由神经网络编曲与制作，探索声音质感与情绪张力的边界。`,
    prompt: song?.prompt || "",
  }
}

export function getArtworkPresetKey(song) {
  if (song?.artworkPreset) return song.artworkPreset
  if (song?.artwork_preset) return song.artwork_preset
  if (typeof song?.cover === "string" && song.cover.startsWith("preset:")) {
    return song.cover.slice(7)
  }
  return "auto"
}

/* Deterministic musical waveform silhouette when DB has no pre-computed peaks yet */
export function getSongPeaks(song, count = 84) {
  if (Array.isArray(song?.peaks) && song.peaks.length >= 24) {
    return song.peaks
  }
  const peaks = []
  let seed = (hashString(song?.id || song?.title || "av") % 99991) + 137
  for (let i = 0; i < count; i++) {
    seed = (seed * 16807) % 2147483647
    const r = (seed - 1) / 2147483646
    const env = Math.sin((i / count) * Math.PI) * 0.58 + 0.42
    const phrase = Math.sin(i * 0.31 + (seed % 7)) * 0.22 + 0.78
    peaks.push(Number(Math.max(0.16, Math.min(1, (0.26 + r * 0.74) * env * phrase)).toFixed(3)))
  }
  return peaks
}

/* Parse "Primary / Secondary" or "Primary | Secondary" bilingual lyric line */
export function splitBilingualLyric(text = "") {
  const clean = String(text || "").trim()
  const sepMatch = clean.match(/\s+(?:\/|\|)\s+/)
  if (sepMatch && sepMatch.index !== undefined) {
    const primary = clean.slice(0, sepMatch.index).trim()
    const secondary = clean.slice(sepMatch.index + sepMatch[0].length).trim()
    if (primary && secondary) return { primary, secondary }
  }
  return { primary: clean, secondary: "" }
}
