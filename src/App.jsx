import { useState, useEffect, useMemo, useRef } from "react"
import { Routes, Route, Link, useLocation } from "react-router-dom"
import { PlayerProvider, usePlayer } from "./context/PlayerContext"
import useSongs from "./hooks/useSongs"
import LoadingSpinner from "./components/LoadingSpinner"
import Header from "./components/Header"
import MusicCard from "./components/MusicCard"
import PlayerBar from "./components/PlayerBar"
import FullscreenPlayer from "./components/FullscreenPlayer"
import AdminLogin from "./components/AdminLogin"
import AdminDashboard from "./components/AdminDashboard"
import SongForm from "./components/SongForm"
import IssuesPage from "./pages/IssuesPage"
import LabPage from "./pages/LabPage"
import AboutPage from "./pages/AboutPage"
import NotFoundPage from "./pages/NotFoundPage"
import { getSongTheme } from "./artworks/themes"
import { CURATED_CHAPTERS, matchesChapter } from "./data/editorial"

const ROUTE_META = {
  "/": {
    title: "AUDIOVERSE · 声之维度 — 独立 AI 音乐声音画廊",
    description:
      "AUDIOVERSE 声之维度：融合文学、哲学与神经声学的独立 AI 原创音乐画廊。体验 3D 工业 Walkman 磁带机、60fps 动态矢量封面、双语滚动歌词与 Suno 声学配方档案。",
    robots: "index, follow",
  },
  "/issues": {
    title: "特辑企划 ISSUES · AUDIOVERSE 声之维度",
    description:
      "AUDIOVERSE 概念声音特辑：《荒诞与反抗》《世界诗选》《午夜节拍》，按文学与情绪母题连播整张 AI 音乐特辑。",
    robots: "index, follow",
  },
  "/lab": {
    title: "炼音志 LAB · Suno 声学配方档案 · AUDIOVERSE",
    description:
      "拆解 AUDIOVERSE 每首 AI 原创音乐的诗歌出处、BPM、调性 Key 与 Suno 提示词声学配方，支持一键复制。",
    robots: "index, follow",
  },
  "/about": {
    title: "关于厂牌与留声墙 · AUDIOVERSE 声之维度",
    description:
      "了解 AUDIOVERSE 独立 AI 音乐实验厂牌宣言，浏览听众明信片留声墙，或在点歌许愿台留下你想被谱成歌的诗。",
    robots: "index, follow",
  },
}

function safeDecode(str) {
  if (!str) return ""
  try {
    return decodeURIComponent(str)
  } catch {
    return str
  }
}

function normalizeTitle(str) {
  return String(str || "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
}

function stripLoosePunctuation(str) {
  return normalizeTitle(str).replace(/[\s·•—–\-_《》「」『』()（）[\]'".,!?！？，。、:;：；]/g, "")
}

function findDeepLinkedSongIndex(songs, idParam, songParam) {
  if (!Array.isArray(songs) || songs.length === 0) return -1

  if (idParam) {
    const cleanId = safeDecode(idParam).trim()
    const byId = songs.findIndex((s) => String(s.id) === cleanId)
    if (byId >= 0) return byId
  }

  if (songParam) {
    const candidates = [songParam, safeDecode(songParam)].map(normalizeTitle).filter(Boolean)

    // 1. Exact normalized match
    for (const target of candidates) {
      const exact = songs.findIndex((s) => normalizeTitle(s.title) === target)
      if (exact >= 0) return exact
    }

    // 2. Loose punctuation-insensitive match
    const looseTargets = candidates.map(stripLoosePunctuation).filter(Boolean)
    for (const target of looseTargets) {
      const loose = songs.findIndex((s) => stripLoosePunctuation(s.title) === target)
      if (loose >= 0) return loose
    }

    // 3. Substring containment fallback (handles titles with subtitles or extra tags)
    for (const target of looseTargets) {
      if (target.length < 2) continue
      const partial = songs.findIndex((s) => {
        const hay = stripLoosePunctuation(s.title)
        return hay.includes(target) || target.includes(hay)
      })
      if (partial >= 0) return partial
    }
  }

  return -1
}

function setMetaTag(attrName, attrValue, content) {
  let el = document.querySelector(`meta[${attrName}="${attrValue}"]`)
  if (!el) {
    el = document.createElement("meta")
    el.setAttribute(attrName, attrValue)
    document.head.appendChild(el)
  }
  el.setAttribute("content", content)
}

function setCanonical(href) {
  let el = document.querySelector('link[rel="canonical"]')
  if (!el) {
    el = document.createElement("link")
    el.setAttribute("rel", "canonical")
    document.head.appendChild(el)
  }
  el.setAttribute("href", href)
}

function Gallery() {
  const { songs } = usePlayer()
  const [activeChapter, setActiveChapter] = useState("ALL")

  const chapterCounts = useMemo(() => {
    const counts = {}
    for (const ch of CURATED_CHAPTERS) {
      counts[ch.key] = songs.filter((s) => matchesChapter(s, ch.key)).length
    }
    return counts
  }, [songs])

  const filteredItems = useMemo(() => {
    return songs
      .map((song, originalIndex) => ({ song, originalIndex }))
      .filter(({ song }) => matchesChapter(song, activeChapter))
  }, [songs, activeChapter])

  return (
    <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-10 pb-[calc(12rem+env(safe-area-inset-bottom))]">
      {/* Slim Curated Editorial Chapter Strip (5 chapters max — crisp breathing room) */}
      <div className="mb-8 flex items-center justify-between gap-4 border-b border-white/[0.08] pb-3.5 overflow-x-auto lyrics-scroll">
        <div className="flex items-center gap-1.5 sm:gap-2">
          {CURATED_CHAPTERS.map((ch) => {
            const count = chapterCounts[ch.key] || 0
            if (ch.key !== "ALL" && count === 0) return null
            const active = ch.key === activeChapter
            return (
              <button
                key={ch.key}
                onClick={() => setActiveChapter(ch.key)}
                title={ch.key === "ALL" ? "查看全部馆藏作品" : "同一首作品可同时归入多个策展主题"}
                className={`px-3.5 py-1.5 rounded-full text-xs tracking-wider transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? "bg-white text-black font-medium"
                    : "text-white/68 hover:text-white hover:bg-white/[0.07]"
                }`}
              >
                <span>{ch.label}</span>
                <span
                  className={`font-mono-num text-[10px] ${
                    active ? "text-black/60" : "text-white/50"
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
        <div className="hidden lg:flex items-center gap-3 text-[11px] font-mono-num text-white/50 shrink-0">
          <span title="同一首作品可同时归入多个策展章节">多主题策展归类</span>
          <span>·</span>
          <span>SPACE 播放</span>
          <span>·</span>
          <span>CLICK COVER 装入磁带机</span>
        </div>
      </div>

      {/* Responsive Gallery Plaque Grid (2 cols on mobile, 3 on tablet, 4 on desktop) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-7 sm:gap-x-7 sm:gap-y-10">
        {filteredItems.map(({ song, originalIndex }) => (
          <MusicCard key={song.id} song={song} index={originalIndex} />
        ))}
      </div>

      {/* Subtle Editorial Discovery Strip */}
      <section className="mt-16 sm:mt-20 pt-10 border-t border-white/[0.08] grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/issues"
          className="group p-5 rounded-2xl bg-white/[0.025] hover:bg-white/[0.05] border border-white/[0.08] hover:border-white/[0.18] transition"
        >
          <p className="font-mono-num text-[10px] tracking-[0.2em] uppercase text-white/52">
            01 · ISSUES
          </p>
          <h3 className="text-base font-medium text-white/95 mt-1.5 flex items-center justify-between">
            <span>声音特辑企划</span>
            <span className="text-white/50 group-hover:text-white group-hover:translate-x-0.5 transition">→</span>
          </h3>
          <p className="text-xs text-white/62 mt-1.5 leading-relaxed">
            《荒诞与反抗》《世界诗选》《午夜节拍》——按母题连播整张概念特辑。
          </p>
        </Link>

        <Link
          to="/lab"
          className="group p-5 rounded-2xl bg-white/[0.025] hover:bg-white/[0.05] border border-white/[0.08] hover:border-white/[0.18] transition"
        >
          <p className="font-mono-num text-[10px] tracking-[0.2em] uppercase text-white/52">
            02 · LAB ARCHIVE
          </p>
          <h3 className="text-base font-medium text-white/95 mt-1.5 flex items-center justify-between">
            <span>炼音志 · Prompt 配方</span>
            <span className="text-white/50 group-hover:text-white group-hover:translate-x-0.5 transition">→</span>
          </h3>
          <p className="text-xs text-white/62 mt-1.5 leading-relaxed">
            拆解每首作品的诗歌出处、BPM、调性与 Suno 提示词配方，支持一键复制。
          </p>
        </Link>

        <Link
          to="/about"
          className="group p-5 rounded-2xl bg-white/[0.025] hover:bg-white/[0.05] border border-white/[0.08] hover:border-white/[0.18] transition"
        >
          <p className="font-mono-num text-[10px] tracking-[0.2em] uppercase text-white/52">
            03 · MANIFESTO
          </p>
          <h3 className="text-base font-medium text-white/95 mt-1.5 flex items-center justify-between">
            <span>厂牌宣言与留声墙</span>
            <span className="text-white/50 group-hover:text-white group-hover:translate-x-0.5 transition">→</span>
          </h3>
          <p className="text-xs text-white/62 mt-1.5 leading-relaxed">
            阅读听众明信片，或在点歌许愿台留下你下一首想听被谱成歌的诗。
          </p>
        </Link>
      </section>

      {/* Minimal Gallery Colophon Footer (also guarantees extra clearance above floating dock) */}
      <footer className="mt-14 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono-num text-white/42">
        <span>AUDIOVERSE · 声之维度 · INDEPENDENT NEURAL SOUND GALLERY</span>
        <span>CURATED BY LINING &amp; SUNO AI</span>
      </footer>
    </main>
  )
}

function EmptyState() {
  return (
    <main className="relative z-10 px-5 sm:px-10 pb-[calc(12rem+env(safe-area-inset-bottom))] max-w-7xl mx-auto flex items-center justify-center min-h-[55vh]">
      <div className="text-center">
        <p className="font-mono-num text-xs tracking-[0.24em] uppercase text-white/45">
          ARCHIVE EMPTY
        </p>
        <p className="text-white/60 text-sm mt-2">请通过管理后台添加你的第一张 AI 音乐磁带</p>
      </div>
    </main>
  )
}

function MainView() {
  const { pathname, search } = useLocation()
  const { isFullscreen, songs, currentSong, openFullscreen } = usePlayer()
  const shareHandledKeyRef = useRef("")
  const [deepLinkNotice, setDeepLinkNotice] = useState("")
  const auraTheme = useMemo(() => getSongTheme(currentSong || songs[0]), [currentSong, songs])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" })
  }, [pathname])

  // Dynamic per-route & per-track SEO document title, description, canonical, and robots meta
  useEffect(() => {
    const cleanPath = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname
    const routeMeta = ROUTE_META[cleanPath]
    const isKnownRoute = Boolean(routeMeta)

    if (isFullscreen && currentSong) {
      document.title = `♪ ${currentSong.title} · ${currentSong.artist} — AUDIOVERSE`
    } else if (isKnownRoute) {
      document.title = routeMeta.title
    } else {
      document.title = "404 未找到磁带档案 · AUDIOVERSE 声之维度"
    }

    const description = isKnownRoute
      ? routeMeta.description
      : "你访问的音频档案路径不存在，请返回 AUDIOVERSE 声之维度展厅浏览全部原创 AI 音乐。"
    const robots = isKnownRoute ? routeMeta.robots : "noindex, nofollow"
    const canonicalUrl = `https://www.audioverse.top${isKnownRoute ? cleanPath : "/"}`

    setMetaTag("name", "description", description)
    setMetaTag("name", "robots", robots)
    setMetaTag("property", "og:title", document.title)
    setMetaTag("property", "og:description", description)
    setMetaTag("property", "og:url", canonicalUrl)
    setCanonical(canonicalUrl)
  }, [pathname, isFullscreen, currentSong])

  // Handle ?song= and ?id= share deep links reliably (safe decoding + fuzzy title fallback)
  useEffect(() => {
    if (songs.length === 0) return
    const params = new URLSearchParams(search || window.location.search)
    const idParam = params.get("id")
    const songParam = params.get("song")
    if (!idParam && !songParam) return

    const key = `${idParam || ""}|${songParam || ""}`
    if (shareHandledKeyRef.current === key) return
    shareHandledKeyRef.current = key

    const idx = findDeepLinkedSongIndex(songs, idParam, songParam)
    const url = new URL(window.location.href)
    url.searchParams.delete("song")
    url.searchParams.delete("id")
    window.history.replaceState({}, "", url.pathname + url.search + url.hash)

    requestAnimationFrame(() => {
      if (idx >= 0) {
        openFullscreen(idx)
      } else {
        const label = safeDecode(songParam || idParam).trim()
        setDeepLinkNotice(label ? `未找到对应曲目「${label}」，已为你展示全部展厅作品` : "未找到分享的曲目，已为你展示全部展厅作品")
      }
    })
  }, [songs, search, openFullscreen])

  useEffect(() => {
    if (!deepLinkNotice) return
    const timer = setTimeout(() => setDeepLinkNotice(""), 4500)
    return () => clearTimeout(timer)
  }, [deepLinkNotice])

  return (
    <>
      <div className="film-grain" />

      {/* Subtle cover-reactive ambient orbs behind gallery */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div
          className="orb-a absolute -top-44 left-1/4 w-[520px] h-[520px] rounded-full blur-[160px] opacity-20 transition-colors duration-1000"
          style={{ background: auraTheme.orb1 }}
        />
        <div
          className="orb-b absolute top-1/3 right-1/6 w-[440px] h-[440px] rounded-full blur-[165px] opacity-15 transition-colors duration-1000"
          style={{ background: auraTheme.orb2 }}
        />
      </div>

      {deepLinkNotice && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] px-4 py-2.5 rounded-full bg-[rgba(20,20,26,0.94)] border border-white/15 backdrop-blur-xl shadow-2xl flex items-center gap-3 text-xs text-white/90 animate-[fadeIn_0.2s_ease-out]">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0" />
          <span className="truncate">{deepLinkNotice}</span>
          <button
            type="button"
            onClick={() => setDeepLinkNotice("")}
            className="text-white/50 hover:text-white cursor-pointer shrink-0"
            aria-label="关闭提示"
          >
            ✕
          </button>
        </div>
      )}

      <div className={`min-h-screen relative z-10 ${isFullscreen ? "hidden" : ""}`}>
        <Header />
        <Routes>
          <Route index element={songs.length === 0 ? <EmptyState /> : <Gallery />} />
          <Route path="issues" element={songs.length === 0 ? <EmptyState /> : <IssuesPage />} />
          <Route path="lab" element={songs.length === 0 ? <EmptyState /> : <LabPage />} />
          <Route path="about" element={songs.length === 0 ? <EmptyState /> : <AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        {songs.length > 0 && <PlayerBar />}
      </div>

      <FullscreenPlayer />
    </>
  )
}

function PublicSite() {
  const { songs, loading, error, refetch, toggleLike, addComment, updateSongDuration } = useSongs()

  if (loading) return <LoadingSpinner text="正在加载声音档案..." />
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#08080a]">
        <div className="text-center">
          <p className="text-rose-400 text-sm mb-4">加载失败: {error}</p>
          <button
            onClick={refetch}
            className="px-4 py-2 rounded-full bg-white/8 border border-white/15 text-white/80 hover:bg-white/15 transition text-xs cursor-pointer"
          >
            重试
          </button>
        </div>
      </div>
    )
  }

  return (
    <PlayerProvider
      songs={songs}
      toggleLike={toggleLike}
      addComment={addComment}
      onDurationDetected={updateSongDuration}
    >
      <MainView />
    </PlayerProvider>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/admin" element={<AdminLogin />} />
      <Route path="/admin/dashboard" element={<AdminDashboard />} />
      <Route path="/admin/songs/new" element={<SongForm />} />
      <Route path="/admin/songs/:id" element={<SongForm />} />
      <Route path="/*" element={<PublicSite />} />
    </Routes>
  )
}
