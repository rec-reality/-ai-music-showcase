import { Link, useLocation } from "react-router-dom"
import { usePlayer } from "../context/PlayerContext"
import SongArtwork from "../artworks/covers"
import { getSongTheme } from "../artworks/themes"

const NAV_ITEMS = [
  { to: "/",       label: "展厅",   en: "GALLERY" },
  { to: "/issues", label: "特辑",   en: "ISSUES" },
  { to: "/lab",    label: "炼音志", en: "LAB" },
  { to: "/about",  label: "关于",   en: "ABOUT" },
]

export default function Header() {
  const { pathname } = useLocation()
  const {
    songs = [],
    currentSong,
    currentIndex,
    isPlaying,
    togglePlay,
    openFullscreen,
    startRadio,
  } = usePlayer()

  // Daily rotating pick (avoids duplicating Card #1 when songs.length > 1)
  const dailyIdx = (() => {
    if (songs.length <= 1) return 0
    const now = new Date()
    const daySeed = now.getFullYear() * 372 + now.getMonth() * 31 + now.getDate()
    return 1 + (daySeed % (songs.length - 1))
  })()

  const isLive = Boolean(currentSong && currentIndex >= 0)
  const displaySong = isLive ? currentSong : songs[dailyIdx]
  const displayIdx = isLive ? currentIndex : dailyIdx
  const activeTheme = getSongTheme(displaySong)

  const isHome = pathname === "/"

  return (
    <header className="relative z-10 max-w-7xl mx-auto px-4 sm:px-10">
      {/* Subtle overhead gallery ceiling spotlight */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[260px] rounded-full blur-[110px] opacity-25"
        style={{ background: "radial-gradient(ellipse at center, rgba(255,255,255,0.28) 0%, transparent 70%)" }}
      />

      {/* Top Archival Masthead + Editorial Navigation (Ergonomic down to 360px/375px) */}
      <div className="relative pt-4 sm:pt-5 pb-3.5 sm:pb-4 flex items-center justify-between gap-2 sm:gap-3 border-b border-white/[0.08]">
        {/* Brand Lockup */}
        <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
          <span
            className="w-2 h-2 rounded-full transition-colors duration-500"
            style={{
              background: isPlaying ? activeTheme.accent : "rgba(255,255,255,0.85)",
              boxShadow: isPlaying ? `0 0 10px ${activeTheme.accent}` : "none",
            }}
          />
          <span className="text-[11px] sm:text-xs tracking-[0.18em] sm:tracking-[0.28em] uppercase text-white/95 font-medium group-hover:text-white transition">
            AUDIOVERSE
          </span>
          <span className="hidden xl:inline-block text-white/25">/</span>
          <span className="hidden xl:inline-block text-[11px] tracking-[0.2em] text-white/55">
            声之维度
          </span>
        </Link>

        {/* Desktop Editorial Channel Nav */}
        <nav aria-label="主导航" className="hidden md:flex items-center gap-1 p-1 rounded-full bg-white/[0.03] border border-white/[0.08]">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.to
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`px-3.5 py-1.5 rounded-full text-xs tracking-wider transition-all flex items-center gap-1.5 ${
                  active
                    ? "bg-white text-black font-medium shadow-sm"
                    : "text-white/68 hover:text-white hover:bg-white/[0.07]"
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`font-mono-num text-[9px] tracking-[0.14em] ${
                    active ? "text-black/60" : "text-white/45"
                  }`}
                >
                  {item.en}
                </span>
              </Link>
            )
          })}
        </nav>

        {/* Right Controls: ON AIR Radio + Walkman Stage */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {songs.length > 0 && (
            <>
              <button
                onClick={startRadio}
                className="group flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full border border-white/14 bg-white/[0.04] hover:bg-white/[0.1] hover:border-white/28 transition-all text-[11px] tracking-wider text-white/85 hover:text-white cursor-pointer"
                title="随机漫游 · 打开深夜随身听电台模式"
              >
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
                </span>
                <span className="hidden sm:inline">漫游电台</span>
                <span className="sm:hidden">漫游</span>
              </button>

              <button
                onClick={() => openFullscreen()}
                className="group flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-full border border-white/18 bg-white/[0.06] hover:bg-white/[0.13] hover:border-white/32 transition-all text-[11px] font-mono-num tracking-wider text-white/92 cursor-pointer"
              >
                <span
                  className="w-1.5 h-1.5 rounded-full transition-all"
                  style={{
                    background: isPlaying ? activeTheme.accent : "rgba(255,255,255,0.55)",
                    boxShadow: isPlaying ? `0 0 8px ${activeTheme.accent}` : "none",
                  }}
                />
                <span className="hidden sm:inline">WALKMAN STAGE</span>
                <span className="sm:hidden font-sans">磁带机</span>
                <svg
                  className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white/55 group-hover:translate-x-0.5 transition-transform"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M5 12h14M13 5l7 7-7 7" />
                </svg>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile Compact Editorial Nav Bar */}
      <nav
        aria-label="移动端主导航"
        className="md:hidden pt-3 pb-1 flex items-center gap-1.5 overflow-x-auto lyrics-scroll"
      >
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.to
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`px-3.5 py-1.5 rounded-full text-xs tracking-wider whitespace-nowrap transition ${
                active
                  ? "bg-white text-black font-medium"
                  : "bg-white/[0.04] border border-white/[0.08] text-white/60"
              }`}
            >
              {item.label}
              <span className={`ml-1.5 font-mono-num text-[9px] ${active ? "text-black/55" : "text-white/30"}`}>
                {item.en}
              </span>
            </Link>
          )
        })}
      </nav>

      {/* Editorial Hero Lockup (Home Gallery only) */}
      {isHome && (
        <div className="pt-8 sm:pt-12 pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-7">
          <div>
            <p className="font-mono-num text-[10px] sm:text-[11px] tracking-[0.24em] uppercase text-white/40 mb-3.5">
              NEURAL SOUND EXHIBITION · CURATED EDITION
            </p>
            <h1
              className="text-4xl sm:text-6xl font-light tracking-[0.22em] leading-none select-none bg-gradient-to-b from-white via-white/95 to-white/55 bg-clip-text text-transparent"
              style={{ fontFamily: "var(--font-display)" }}
            >
              AUDIOVERSE
            </h1>
            <p className="mt-4 max-w-xl text-xs sm:text-[15px] leading-relaxed text-white/50 font-light">
              文学、哲学与神经声学的独立声音画廊。每一段旋律由 AI 塑形，在风格的边界之外收藏声音的质感与温度。点击任意封面装入 Walkman 磁带机。
            </p>
          </div>

          {displaySong && (
            <div
              className="flex items-center gap-3.5 p-2.5 pr-4 rounded-2xl border backdrop-blur-md self-start lg:self-end max-w-full transition-colors duration-500"
              style={{
                borderColor: isLive && isPlaying ? `${activeTheme.accent}44` : "rgba(255,255,255,0.08)",
                background: isLive ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.025)",
              }}
            >
              <div
                onClick={() => openFullscreen(displayIdx)}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden border border-white/10 shrink-0 cursor-pointer"
                title="进入 Walkman 全屏舞台"
              >
                <SongArtwork song={displaySong} index={displayIdx} />
              </div>
              <div
                onClick={() => openFullscreen(displayIdx)}
                className="min-w-0 cursor-pointer"
                title="进入 Walkman 全屏舞台"
              >
                <div className="font-mono-num text-[10px] tracking-[0.18em] uppercase text-white/45 flex items-center gap-1.5">
                  {isLive ? (
                    <>
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${isPlaying ? "animate-pulse" : ""}`}
                        style={{
                          background: isPlaying ? activeTheme.accent : "rgba(255,255,255,0.4)",
                          boxShadow: isPlaying ? `0 0 8px ${activeTheme.accent}` : "none",
                        }}
                      />
                      <span>{isPlaying ? "NOW PLAYING · 正在播放" : "PAUSED · 已暂停"}</span>
                    </>
                  ) : (
                    <span>TODAY&apos;S TAPE · 今日一盘</span>
                  )}
                </div>
                <div
                  title={displaySong.title}
                  className="text-sm font-medium text-white/95 truncate mt-0.5 max-w-[160px] sm:max-w-[210px]"
                >
                  {displaySong.title}
                </div>
                <div className="text-[11px] text-white/60 truncate mt-0.5">
                  {displaySong.genre} · {displaySong.artist}
                </div>
              </div>
              <button
                onClick={() => (isLive ? togglePlay() : openFullscreen(displayIdx))}
                className="ml-1.5 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white text-black hover:scale-105 active:scale-95 transition-transform flex items-center justify-center shrink-0 cursor-pointer"
                title={isLive ? (isPlaying ? "暂停播放" : "继续播放") : "播放今日推荐并进入 Walkman"}
              >
                {isLive && isPlaying ? (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M8 5.14v14l11-7-11-7z" />
                  </svg>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  )
}
