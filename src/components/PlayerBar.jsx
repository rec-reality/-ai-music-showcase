import { useState, useMemo } from "react"
import { usePlayer } from "../context/PlayerContext"
import SongArtwork from "../artworks/covers"
import WaveformScrubber from "./WaveformScrubber"
import { getSongTheme, getSongPeaks, splitBilingualLyric } from "../artworks/themes"

function fmt(sec) {
  const s = Math.max(0, Math.floor(sec || 0))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

function fmtTotal(sec) {
  const s = Math.max(0, Math.round(sec || 0))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

const MODES = [
  { key: "REPEAT_ALL", icon: "↻", label: "列表循环" },
  { key: "REPEAT_ONE", icon: "1", label: "单曲循环" },
  { key: "SHUFFLE",    icon: "⇋", label: "随机播放" },
  { key: "NORMAL",     icon: "→", label: "顺序播放" },
]

export default function PlayerBar() {
  const {
    currentSong, currentIndex, isPlaying, currentTime, duration,
    togglePlay, next, prev, seek, playMode, setPlayMode, openFullscreen,
  } = usePlayer()
  const [showLyrics, setShowLyrics] = useState(false)

  const peaks = useMemo(() => getSongPeaks(currentSong, 64), [currentSong])
  const theme = useMemo(() => getSongTheme(currentSong), [currentSong])

  if (!currentSong) return null

  const modeIdx = MODES.findIndex((m) => m.key === playMode)
  const mode = MODES[modeIdx >= 0 ? modeIdx : 0]
  const cycleMode = () => setPlayMode(MODES[(modeIdx + 1) % MODES.length].key)

  const lyrics = Array.isArray(currentSong.lyrics) ? currentSong.lyrics : []
  let activeLyric = null
  for (let i = lyrics.length - 1; i >= 0; i--) {
    if (currentTime >= lyrics[i].time) {
      activeLyric = lyrics[i]
      break
    }
  }
  const split = activeLyric ? splitBilingualLyric(activeLyric.text) : null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 pointer-events-none px-3 sm:px-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="max-w-3xl mx-auto pointer-events-auto">
        {/* Optional compact floating lyric strip above dock */}
        {showLyrics && split && (
          <div className="mb-2 px-4 py-2.5 rounded-2xl glass-dock flex items-center justify-between gap-3 animate-[fadeIn_0.2s_ease-out]">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-medium text-white/95 truncate">{split.primary}</p>
              {split.secondary && (
                <p className="text-[11px] text-white/55 truncate mt-0.5">{split.secondary}</p>
              )}
            </div>
            <button
              onClick={() => setShowLyrics(false)}
              className="p-1 text-white/35 hover:text-white/80 transition shrink-0 cursor-pointer"
              aria-label="关闭浮动歌词"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        )}

        {/* Floating Glass Dock Pill */}
        <div className="relative rounded-full glass-dock px-2.5 sm:px-3.5 py-2 flex items-center gap-2.5 sm:gap-3.5 overflow-hidden">
          {/* Top 1px crystal accent rim shimmer */}
          <div
            className="pointer-events-none absolute inset-x-10 top-0 h-px opacity-65 transition-all duration-700"
            style={{ background: `linear-gradient(90deg, transparent, ${theme.accent}, transparent)` }}
          />
          <div
            className="pointer-events-none absolute inset-0 rounded-full opacity-25 transition-all duration-700"
            style={{ background: `radial-gradient(circle at 18% 50%, ${theme.orb1}, transparent 72%)` }}
          />

          {/* Track thumb + info → click opens Walkman Stage */}
          <button
            onClick={() => openFullscreen(currentIndex)}
            className="relative z-10 flex items-center gap-2.5 sm:gap-3 min-w-0 text-left group cursor-pointer"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden border border-white/15 shrink-0 transition-transform duration-500 group-hover:scale-105">
              <SongArtwork song={currentSong} index={currentIndex} />
            </div>
            <div className="min-w-0">
              <div
                title={currentSong.title}
                className="text-xs sm:text-sm font-medium text-white truncate max-w-[110px] sm:max-w-[155px]"
              >
                {currentSong.title}
              </div>
              <div className="font-mono-num text-[10px] sm:text-[11px] text-white/60 truncate max-w-[110px] sm:max-w-[155px]">
                {currentSong.genre}
              </div>
            </div>
          </button>

          {/* Compact Transport Controls */}
          <div className="relative z-10 flex items-center gap-1 shrink-0">
            <button
              onClick={prev}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition flex items-center justify-center cursor-pointer"
              title="上一首"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
              </svg>
            </button>
            <button
              onClick={togglePlay}
              className="w-9 h-9 rounded-full bg-white text-black hover:scale-105 active:scale-95 transition flex items-center justify-center cursor-pointer"
              title={isPlaying ? "暂停" : "播放"}
            >
              {isPlaying ? (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
                </svg>
              ) : (
                <svg className="w-4 h-4 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.14v14l11-7-11-7z" />
                </svg>
              )}
            </button>
            <button
              onClick={next}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition flex items-center justify-center cursor-pointer"
              title="下一首"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
              </svg>
            </button>
          </div>

          {/* Live Mini Waveform Scrubber (desktop/tablet) */}
          <div className="relative z-10 hidden sm:flex items-center gap-2 flex-1 min-w-0 px-1">
            <span className="font-mono-num text-[10px] text-white/45 w-8 text-right shrink-0">
              {fmt(currentTime)}
            </span>
            <WaveformScrubber
              peaks={peaks}
              currentTime={currentTime}
              duration={duration}
              accent={theme.accent}
              onSeek={seek}
              compact
            />
            <span className="font-mono-num text-[10px] text-white/45 w-8 shrink-0">
              {fmtTotal(duration || currentSong.duration)}
            </span>
          </div>

          {/* Right Quick Actions: Mode, Mini Lyrics, Expand Walkman Stage */}
          <div className="relative z-10 ml-auto sm:ml-0 flex items-center gap-1 shrink-0">
            <button
              onClick={cycleMode}
              className="hidden md:flex w-7 h-7 rounded-full items-center justify-center text-white/45 hover:text-white hover:bg-white/10 transition text-xs font-mono-num cursor-pointer"
              title={mode.label}
              style={{ color: playMode !== "NORMAL" ? theme.accent : undefined }}
            >
              {mode.icon}
            </button>
            {lyrics.length > 0 && (
              <button
                onClick={() => setShowLyrics((v) => !v)}
                className={`hidden md:flex w-7 h-7 rounded-full items-center justify-center transition text-[11px] cursor-pointer ${
                  showLyrics ? "bg-white/15 text-white" : "text-white/45 hover:text-white hover:bg-white/10"
                }`}
                title="悬浮歌词"
              >
                词
              </button>
            )}
            <button
              onClick={() => openFullscreen(currentIndex)}
              className="px-2.5 sm:px-3 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.16] border border-white/10 text-[10px] sm:text-[11px] font-mono-num tracking-wider text-white/90 transition flex items-center gap-1.5 cursor-pointer"
              title="展开 Walkman 全屏舞台"
            >
              <span>STAGE</span>
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
