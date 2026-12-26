import { useMemo } from "react"
import { usePlayer } from "../context/PlayerContext"
import SongArtwork from "../artworks/covers"
import { getSongTheme } from "../artworks/themes"
import {
  EDITORIAL_ISSUES,
  resolveIssueTracks,
  formatDurationCompact,
  formatTotalMinutes,
} from "../data/editorial"

export default function IssuesPage() {
  const { songs, currentSong, isPlaying, play, togglePlay, openFullscreen, setPlayMode } = usePlayer()

  const resolvedIssues = useMemo(() => {
    return EDITORIAL_ISSUES.map((issue) => {
      const tracks = resolveIssueTracks(issue, songs)
      const totalSec = tracks.reduce((sum, item) => sum + (Number(item.song.duration) || 0), 0)
      return { ...issue, tracks, totalSec }
    }).filter((issue) => issue.tracks.length > 0)
  }, [songs])

  function handlePlayIssue(tracks) {
    if (!tracks.length) return
    setPlayMode("REPEAT_ALL")
    openFullscreen(tracks[0].index)
  }

  return (
    <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-10 pt-9 sm:pt-12 pb-[calc(12rem+env(safe-area-inset-bottom))]">
      {/* Page Editorial Header */}
      <div className="pb-8 mb-10 border-b border-white/[0.08] flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div>
          <p className="font-mono-num text-[10px] sm:text-[11px] tracking-[0.24em] uppercase text-white/40 mb-3">
            CURATED CONCEPT ISSUES · 声音季刊
          </p>
          <h1
            className="text-3xl sm:text-5xl font-light tracking-[0.14em] text-white/95"
            style={{ fontFamily: "var(--font-display)" }}
          >
            特辑企划
          </h1>
          <p className="mt-3 max-w-2xl text-xs sm:text-sm text-white/50 leading-relaxed font-light">
            将单曲编织成叙事。每一期特辑围绕一个文学或情绪母题策展，点击即可按辑装入 Walkman 连续聆听。
          </p>
        </div>
        <div className="font-mono-num text-[11px] tracking-[0.18em] uppercase text-white/38">
          {resolvedIssues.length} CURATED VOLUMES · {songs.length} TRACKS
        </div>
      </div>

      {/* Magazine Issue Cards */}
      <div className="space-y-10 sm:space-y-14">
        {resolvedIssues.map((issue) => {
          const collageTracks = issue.tracks.slice(0, 4)
          return (
            <article
              key={issue.id}
              className="group relative rounded-3xl border border-white/[0.08] bg-white/[0.02] overflow-hidden backdrop-blur-sm transition-colors hover:border-white/[0.15]"
            >
              {/* Subtle issue accent ambient wash */}
              <div
                className="pointer-events-none absolute -top-24 -right-24 w-[360px] h-[360px] rounded-full blur-[130px] opacity-15 group-hover:opacity-25 transition-opacity duration-700"
                style={{ background: issue.accent }}
              />
              {/* Crisp top accent hairline */}
              <div
                className="h-px w-full opacity-50"
                style={{ background: `linear-gradient(90deg, transparent, ${issue.accent}, transparent)` }}
              />

              <div className="relative p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
                {/* LEFT: 2x2 Animated Vinyl Cover Collage */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="relative rounded-2xl overflow-hidden border border-white/[0.1] bg-[#090a0d] p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
                    <div className="grid grid-cols-2 gap-2">
                      {collageTracks.map(({ song, index }) => (
                        <div
                          key={song.id}
                          onClick={() => openFullscreen(index)}
                          className="aspect-square rounded-xl overflow-hidden border border-white/[0.08] cursor-pointer relative group/tile"
                          title={`播放《${song.title}》`}
                        >
                          <SongArtwork song={song} index={index} />
                          <div className="absolute inset-0 bg-black/0 group-hover/tile:bg-black/35 transition-colors flex items-center justify-center">
                            <span className="opacity-0 group-hover/tile:opacity-100 transition-opacity w-9 h-9 rounded-full bg-white text-black flex items-center justify-center shadow-lg">
                              <svg className="w-3.5 h-3.5 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M8 5.14v14l11-7-11-7z" />
                              </svg>
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between px-1 font-mono-num text-[11px] text-white/40">
                    <span>{issue.season}</span>
                    <span>
                      {issue.tracks.length} TRACKS · {formatTotalMinutes(issue.totalSec)}
                    </span>
                  </div>
                </div>

                {/* RIGHT: Editorial Preface + Interactive Tracklist */}
                <div className="lg:col-span-7 flex flex-col justify-between h-full">
                  <div>
                    <div className="flex items-center gap-3 mb-2.5">
                      <span
                        className="font-mono-num text-[10px] tracking-[0.22em] uppercase px-2.5 py-0.5 rounded-full border"
                        style={{
                          color: issue.accent,
                          borderColor: `${issue.accent}44`,
                          background: `${issue.accent}12`,
                        }}
                      >
                        {issue.number}
                      </span>
                      <span className="font-mono-num text-[10px] tracking-[0.2em] uppercase text-white/38">
                        {issue.subtitle}
                      </span>
                    </div>

                    <h2 className="text-2xl sm:text-3xl font-light text-white tracking-wide">
                      《{issue.title}》
                    </h2>
                    <p className="text-xs sm:text-sm text-white/70 mt-1.5 font-light">
                      {issue.tagline}
                    </p>

                    <p className="mt-4 text-xs sm:text-[13px] leading-relaxed text-white/50 border-l-2 border-white/12 pl-4">
                      {issue.note}
                    </p>

                    {/* Tracklist */}
                    <div className="mt-6 divide-y divide-white/[0.06] border-y border-white/[0.07]">
                      {issue.tracks.map(({ song, index }, trackNum) => {
                        const isCurrent = currentSong?.id === song.id
                        const activePlaying = isCurrent && isPlaying
                        const theme = getSongTheme(song)
                        return (
                          <div
                            key={song.id}
                            onClick={() => {
                              if (isCurrent) togglePlay()
                              else play(index)
                            }}
                            className={`group/row flex items-center gap-3.5 py-3 px-2 -mx-2 rounded-xl transition cursor-pointer ${
                              isCurrent ? "bg-white/[0.05]" : "hover:bg-white/[0.035]"
                            }`}
                          >
                            <span className="w-6 text-center font-mono-num text-[11px] text-white/35 shrink-0">
                              {activePlaying ? (
                                <span
                                  className="inline-block w-2 h-2 rounded-full animate-pulse"
                                  style={{ background: theme.accent, boxShadow: `0 0 8px ${theme.accent}` }}
                                />
                              ) : (
                                String(trackNum + 1).padStart(2, "0")
                              )}
                            </span>

                            <div className="flex-1 min-w-0">
                              <p
                                className={`text-sm truncate transition ${
                                  isCurrent ? "text-white font-medium" : "text-white/85 group-hover/row:text-white"
                                }`}
                              >
                                {song.title}
                              </p>
                              <p className="text-[11px] text-white/38 truncate mt-0.5">
                                {theme.origin}
                              </p>
                            </div>

                            <span className="hidden sm:inline-block font-mono-num text-[10px] px-2 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.07] text-white/45 shrink-0">
                              {song.genre}
                            </span>

                            <span className="font-mono-num text-[11px] text-white/38 w-10 text-right shrink-0">
                              {formatDurationCompact(song.duration)}
                            </span>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                openFullscreen(index)
                              }}
                              className="px-2.5 py-1 rounded-full bg-white/[0.05] hover:bg-white text-white/60 hover:text-black font-mono-num text-[10px] transition shrink-0 cursor-pointer"
                              title="装入 Walkman 全屏播放"
                            >
                              TAPE
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Issue CTA */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                    <button
                      onClick={() => handlePlayIssue(issue.tracks)}
                      className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-white text-black text-xs font-semibold tracking-wider hover:bg-white/90 hover:scale-[1.02] active:scale-[0.98] transition cursor-pointer"
                    >
                      <svg className="w-3.5 h-3.5 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M8 5.14v14l11-7-11-7z" />
                      </svg>
                      <span>连播本期特辑</span>
                    </button>

                    <span className="font-mono-num text-[10px] tracking-[0.16em] uppercase text-white/30">
                      CURATED BY AUDIOVERSE EDITORIAL
                    </span>
                  </div>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </main>
  )
}
