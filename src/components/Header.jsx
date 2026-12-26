import { usePlayer } from "../context/PlayerContext"
import SongArtwork from "../artworks/covers"
import { getSongTheme } from "../artworks/themes"

export default function Header() {
  const { songs = [], currentSong, isPlaying, openFullscreen } = usePlayer()
  const featuredIndex = songs.findIndex((s) => s.title === "不畏风雨")
  const spotlightIdx = featuredIndex >= 0 ? featuredIndex : 0
  const spotlightSong = songs[spotlightIdx]
  const activeTheme = getSongTheme(currentSong || spotlightSong)

  return (
    <header className="relative z-10 max-w-7xl mx-auto px-5 sm:px-10">
      {/* Subtle overhead gallery ceiling spotlight */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[260px] rounded-full blur-[110px] opacity-25"
        style={{ background: "radial-gradient(ellipse at center, rgba(255,255,255,0.28) 0%, transparent 70%)" }}
      />

      {/* Top Archival Navigation Strip */}
      <div className="relative pt-6 pb-4 flex items-center justify-between border-b border-white/[0.07]">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-white/85" />
          <span className="text-xs tracking-[0.28em] uppercase text-white/90 font-medium">
            AUDIOVERSE
          </span>
          <span className="hidden sm:inline-block text-white/20">/</span>
          <span className="hidden sm:inline-block text-[11px] tracking-[0.2em] text-white/45">
            声之维度
          </span>
        </div>

        <div className="flex items-center gap-4">
          <span className="hidden md:inline-block font-mono-num text-[11px] tracking-[0.16em] text-white/38 uppercase">
            ARCHIVE VOL. 01 · LINING &amp; SUNO
          </span>
          {songs.length > 0 && (
            <button
              onClick={() => openFullscreen()}
              className="group flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] hover:border-white/30 transition-all text-[11px] font-mono-num tracking-wider text-white/85 cursor-pointer"
            >
              <span
                className="w-1.5 h-1.5 rounded-full transition-all"
                style={{
                  background: isPlaying ? activeTheme.accent : "rgba(255,255,255,0.45)",
                  boxShadow: isPlaying ? `0 0 8px ${activeTheme.accent}` : "none",
                }}
              />
              <span>WALKMAN STAGE</span>
              <svg
                className="w-3.5 h-3.5 text-white/45 group-hover:translate-x-0.5 transition-transform"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M5 12h14M13 5l7 7-7 7" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Editorial Hero Lockup */}
      <div className="pt-10 sm:pt-12 pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-7">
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
            每一段旋律由神经网络塑形，在风格的边界之外，收藏声音的质感与温度。点击任意封面装入 Walkman 磁带机，开启沉浸双语听觉空间。
          </p>
        </div>

        {spotlightSong && (
          <div className="flex items-center gap-3.5 p-2.5 pr-4 rounded-2xl border border-white/[0.08] bg-white/[0.025] backdrop-blur-md self-start lg:self-end max-w-full">
            <div
              onClick={() => openFullscreen(spotlightIdx)}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden border border-white/10 shrink-0 cursor-pointer"
            >
              <SongArtwork song={spotlightSong} index={spotlightIdx} />
            </div>
            <div className="min-w-0">
              <div className="font-mono-num text-[10px] tracking-[0.18em] uppercase text-white/40">
                EDITOR&apos;S TAPE · SIDE A
              </div>
              <div className="text-sm font-medium text-white/95 truncate mt-0.5 max-w-[160px] sm:max-w-[200px]">
                {spotlightSong.title}
              </div>
              <div className="text-[11px] text-white/45 truncate mt-0.5">
                {spotlightSong.genre} · {spotlightSong.artist}
              </div>
            </div>
            <button
              onClick={() => openFullscreen(spotlightIdx)}
              className="ml-1.5 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white text-black hover:scale-105 active:scale-95 transition-transform flex items-center justify-center shrink-0 cursor-pointer"
              title="播放主打磁带并进入 Walkman 舞台"
            >
              <svg className="w-4 h-4 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5.14v14l11-7-11-7z" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
