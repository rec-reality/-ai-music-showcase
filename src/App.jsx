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
import { getSongTheme } from "./artworks/themes"
import { CURATED_CHAPTERS, matchesChapter } from "./data/editorial"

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
    <main className="relative z-10 max-w-7xl mx-auto px-5 sm:px-10 pb-36">
      {/* Slim Curated Editorial Chapter Strip (5 chapters max — crisp breathing room) */}
      <div className="mb-8 flex items-center justify-between gap-4 border-b border-white/[0.07] pb-3.5 overflow-x-auto lyrics-scroll">
        <div className="flex items-center gap-1.5 sm:gap-2">
          {CURATED_CHAPTERS.map((ch) => {
            const count = chapterCounts[ch.key] || 0
            if (ch.key !== "ALL" && count === 0) return null
            const active = ch.key === activeChapter
            return (
              <button
                key={ch.key}
                onClick={() => setActiveChapter(ch.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs tracking-wider transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? "bg-white text-black font-medium"
                    : "text-white/52 hover:text-white/90 hover:bg-white/[0.06]"
                }`}
              >
                <span>{ch.label}</span>
                <span
                  className={`font-mono-num text-[10px] ${
                    active ? "text-black/55" : "text-white/30"
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
        <div className="hidden lg:flex items-center gap-3 text-[11px] font-mono-num text-white/32 shrink-0">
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
      <section className="mt-16 sm:mt-20 pt-10 border-t border-white/[0.07] grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/issues"
          className="group p-5 rounded-2xl bg-white/[0.02] hover:bg-white/[0.045] border border-white/[0.07] hover:border-white/[0.16] transition"
        >
          <p className="font-mono-num text-[10px] tracking-[0.2em] uppercase text-white/35">
            01 · ISSUES
          </p>
          <h3 className="text-base font-medium text-white/90 mt-1.5 flex items-center justify-between">
            <span>声音特辑企划</span>
            <span className="text-white/35 group-hover:text-white group-hover:translate-x-0.5 transition">→</span>
          </h3>
          <p className="text-xs text-white/45 mt-1.5 leading-relaxed">
            《荒诞与反抗》《世界诗选》《午夜节拍》——按母题连播整张概念特辑。
          </p>
        </Link>

        <Link
          to="/lab"
          className="group p-5 rounded-2xl bg-white/[0.02] hover:bg-white/[0.045] border border-white/[0.07] hover:border-white/[0.16] transition"
        >
          <p className="font-mono-num text-[10px] tracking-[0.2em] uppercase text-white/35">
            02 · LAB ARCHIVE
          </p>
          <h3 className="text-base font-medium text-white/90 mt-1.5 flex items-center justify-between">
            <span>炼音志 · Prompt 配方</span>
            <span className="text-white/35 group-hover:text-white group-hover:translate-x-0.5 transition">→</span>
          </h3>
          <p className="text-xs text-white/45 mt-1.5 leading-relaxed">
            拆解每首作品的诗歌出处、BPM、调性与 Suno 提示词配方，支持一键复制。
          </p>
        </Link>

        <Link
          to="/about"
          className="group p-5 rounded-2xl bg-white/[0.02] hover:bg-white/[0.045] border border-white/[0.07] hover:border-white/[0.16] transition"
        >
          <p className="font-mono-num text-[10px] tracking-[0.2em] uppercase text-white/35">
            03 · MANIFESTO
          </p>
          <h3 className="text-base font-medium text-white/90 mt-1.5 flex items-center justify-between">
            <span>厂牌宣言与留声墙</span>
            <span className="text-white/35 group-hover:text-white group-hover:translate-x-0.5 transition">→</span>
          </h3>
          <p className="text-xs text-white/45 mt-1.5 leading-relaxed">
            阅读听众明信片，或在点歌许愿台留下你下一首想听被谱成歌的诗。
          </p>
        </Link>
      </section>
    </main>
  )
}

function EmptyState() {
  return (
    <main className="relative z-10 px-5 sm:px-10 pb-36 max-w-7xl mx-auto flex items-center justify-center min-h-[55vh]">
      <div className="text-center">
        <p className="font-mono-num text-xs tracking-[0.24em] uppercase text-white/30">
          ARCHIVE EMPTY
        </p>
        <p className="text-white/45 text-sm mt-2">请通过管理后台添加你的第一张 AI 音乐磁带</p>
      </div>
    </main>
  )
}

function MainView() {
  const { pathname } = useLocation()
  const { isFullscreen, songs, currentSong, openFullscreen } = usePlayer()
  const shareCheckedRef = useRef(false)
  const auraTheme = useMemo(() => getSongTheme(currentSong || songs[0]), [currentSong, songs])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" })
  }, [pathname])

  // Handle ?song= share deep link
  useEffect(() => {
    if (shareCheckedRef.current || songs.length === 0) return
    shareCheckedRef.current = true
    const params = new URLSearchParams(window.location.search)
    const songName = params.get("song")
    if (songName) {
      const idx = songs.findIndex((s) => s.title === decodeURIComponent(songName))
      if (idx >= 0) {
        setTimeout(() => openFullscreen(idx), 350)
        const url = new URL(window.location)
        url.searchParams.delete("song")
        window.history.replaceState({}, "", url)
      }
    }
  }, [songs, openFullscreen])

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

      <div className={`min-h-screen relative z-10 ${isFullscreen ? "hidden" : ""}`}>
        <Header />
        {songs.length === 0 ? (
          <EmptyState />
        ) : (
          <Routes>
            <Route index element={<Gallery />} />
            <Route path="issues" element={<IssuesPage />} />
            <Route path="lab" element={<LabPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="*" element={<Gallery />} />
          </Routes>
        )}
        {songs.length > 0 && <PlayerBar />}
      </div>

      <FullscreenPlayer />
    </>
  )
}

function PublicSite() {
  const { songs, loading, error, refetch, toggleLike, addComment } = useSongs()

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
    <PlayerProvider songs={songs} toggleLike={toggleLike} addComment={addComment}>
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
