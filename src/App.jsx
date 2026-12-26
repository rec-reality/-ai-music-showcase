import { useState, useEffect, useMemo, useRef } from "react"
import { Routes, Route } from "react-router-dom"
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
import { getSongTheme } from "./artworks/themes"

function Gallery() {
  const { songs } = usePlayer()
  const [activeGenre, setActiveGenre] = useState("ALL")

  const genres = useMemo(() => {
    const unique = Array.from(new Set(songs.map((s) => s.genre).filter(Boolean)))
    return ["ALL", ...unique]
  }, [songs])

  const filteredItems = useMemo(() => {
    return songs
      .map((song, originalIndex) => ({ song, originalIndex }))
      .filter(({ song }) => activeGenre === "ALL" || song.genre === activeGenre)
  }, [songs, activeGenre])

  return (
    <main className="relative z-10 max-w-7xl mx-auto px-5 sm:px-10 pb-36">
      {/* Minimal Editorial Genre Filter Strip */}
      <div className="mb-8 flex items-center justify-between gap-4 border-b border-white/[0.07] pb-3 overflow-x-auto lyrics-scroll">
        <div className="flex items-center gap-1.5 sm:gap-2">
          {genres.map((g) => {
            const active = g === activeGenre
            return (
              <button
                key={g}
                onClick={() => setActiveGenre(g)}
                className={`px-3.5 py-1.5 rounded-full text-xs tracking-wider transition whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-white text-black font-medium"
                    : "text-white/50 hover:text-white/90 hover:bg-white/[0.06]"
                }`}
              >
                {g === "ALL" ? `ALL (${songs.length})` : g}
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
  const { isFullscreen, songs, currentSong, openFullscreen } = usePlayer()
  const shareCheckedRef = useRef(false)
  const auraTheme = useMemo(() => getSongTheme(currentSong || songs[0]), [currentSong, songs])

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
        {songs.length === 0 ? <EmptyState /> : <Gallery />}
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
      <Route path="/" element={<PublicSite />} />
      <Route path="/admin" element={<AdminLogin />} />
      <Route path="/admin/dashboard" element={<AdminDashboard />} />
      <Route path="/admin/songs/new" element={<SongForm />} />
      <Route path="/admin/songs/:id" element={<SongForm />} />
    </Routes>
  )
}
