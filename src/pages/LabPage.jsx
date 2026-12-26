import { useState, useMemo } from "react"
import { usePlayer } from "../context/PlayerContext"
import SongArtwork from "../artworks/covers"
import { getSongTheme } from "../artworks/themes"
import { CURATED_CHAPTERS, matchesChapter, formatDurationCompact } from "../data/editorial"

export default function LabPage() {
  const { songs, currentSong, isPlaying, play, togglePlay, openFullscreen } = usePlayer()
  const [chapter, setChapter] = useState("ALL")
  const [query, setQuery] = useState("")
  const [copiedId, setCopiedId] = useState(null)

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase()
    return songs
      .map((song, index) => ({ song, index, theme: getSongTheme(song) }))
      .filter(({ song, theme }) => {
        if (!matchesChapter(song, chapter)) return false
        if (!q) return true
        return (
          song.title.toLowerCase().includes(q) ||
          (song.genre || "").toLowerCase().includes(q) ||
          (theme.origin || "").toLowerCase().includes(q) ||
          (theme.concept || "").toLowerCase().includes(q) ||
          (theme.prompt || "").toLowerCase().includes(q)
        )
      })
  }, [songs, chapter, query])

  function handleCopyPrompt(songId, promptText) {
    if (!promptText) return
    navigator.clipboard?.writeText(promptText).catch(() => {})
    setCopiedId(songId)
    setTimeout(() => setCopiedId((prev) => (prev === songId ? null : prev)), 2000)
  }

  return (
    <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-10 pt-9 sm:pt-12 pb-[calc(12rem+env(safe-area-inset-bottom))]">
      {/* Page Editorial Header */}
      <div className="pb-8 mb-8 border-b border-white/[0.08] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <p className="font-mono-num text-[10px] sm:text-[11px] tracking-[0.24em] uppercase text-white/40 mb-3">
            NEURAL SOUND ARCHIVE · 声学炼金笔记
          </p>
          <h1
            className="text-3xl sm:text-5xl font-light tracking-[0.14em] text-white/95"
            style={{ fontFamily: "var(--font-display)" }}
          >
            炼音志
          </h1>
          <p className="mt-3 max-w-2xl text-xs sm:text-sm text-white/50 leading-relaxed font-light">
            公开每一首 AI 作品背后的文学出处、编曲理念、声学参数与 Suno 提示词配方。可一键复制 Prompt 灵感，或行内直接试听成品。
          </p>
        </div>

        {/* Search Input */}
        <div className="w-full lg:w-72 shrink-0">
          <div className="relative">
            <svg
              className="w-3.5 h-3.5 text-white/35 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索歌名、诗人、乐器或 Prompt..."
              className="w-full pl-9 pr-4 py-2 rounded-full bg-white/[0.04] border border-white/[0.1] text-xs text-white/85 placeholder:text-white/30 focus:outline-none focus:border-white/30 transition"
            />
          </div>
        </div>
      </div>

      {/* Curated Chapter Filter Bar */}
      <div className="mb-8 flex items-center justify-between gap-4 overflow-x-auto lyrics-scroll pb-1">
        <div className="flex items-center gap-1.5 sm:gap-2">
          {CURATED_CHAPTERS.map((ch) => {
            const active = ch.key === chapter
            return (
              <button
                key={ch.key}
                onClick={() => setChapter(ch.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs tracking-wider transition whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-white text-black font-medium"
                    : "text-white/50 hover:text-white/90 hover:bg-white/[0.06]"
                }`}
              >
                {ch.label}
              </button>
            )
          })}
        </div>
        <span className="hidden sm:inline-block font-mono-num text-[11px] text-white/35 shrink-0">
          SHOWING {entries.length} / {songs.length} ARCHIVES
        </span>
      </div>

      {/* Archival Spec Sheet List */}
      {entries.length === 0 ? (
        <div className="py-20 text-center text-white/40 text-sm">
          没有匹配「{query}」的声学档案
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
          {entries.map(({ song, index, theme }) => {
            const isCurrent = currentSong?.id === song.id
            const activePlaying = isCurrent && isPlaying
            const isCopied = copiedId === song.id

            return (
              <section
                key={song.id}
                className="group relative rounded-2xl border border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.032] hover:border-white/[0.15] p-5 sm:p-6 transition flex flex-col justify-between gap-4"
              >
                {/* Top Metadata Row */}
                <div className="flex items-start gap-4">
                  <div
                    onClick={() => (isCurrent ? togglePlay() : play(index))}
                    className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-white/12 shrink-0 cursor-pointer group/art"
                  >
                    <SongArtwork song={song} index={index} />
                    <div
                      className={`absolute inset-0 flex items-center justify-center transition ${
                        activePlaying
                          ? "bg-black/35"
                          : "bg-black/0 group-hover/art:bg-black/40"
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-full bg-white text-black flex items-center justify-center transition ${
                          activePlaying ? "opacity-100 scale-100" : "opacity-0 group-hover/art:opacity-100 scale-90 group-hover/art:scale-100"
                        }`}
                      >
                        {activePlaying ? (
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
                          </svg>
                        ) : (
                          <svg className="w-3.5 h-3.5 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M8 5.14v14l11-7-11-7z" />
                          </svg>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num text-[10px] tracking-[0.18em] text-white/35">
                        ARCHIVE #{String(index + 1).padStart(2, "0")}
                      </span>
                      <button
                        onClick={() => openFullscreen(index)}
                        className="font-mono-num text-[10px] tracking-wider px-2.5 py-0.5 rounded-full bg-white/[0.05] hover:bg-white text-white/55 hover:text-black transition cursor-pointer"
                      >
                        WALKMAN ↗
                      </button>
                    </div>
                    <h2 className="text-base sm:text-lg font-medium text-white/95 truncate mt-1">
                      {song.title}
                    </h2>
                    <p className="text-[11px] text-white/48 truncate mt-0.5">
                      {theme.origin}
                    </p>

                    {/* Technical Specs Strip */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono-num text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-white/[0.05] text-white/65 border border-white/[0.07]">
                        {song.genre}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white/[0.04] text-white/50">
                        {theme.bpm} BPM
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white/[0.04] text-white/50">
                        {theme.musicalKey}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white/[0.04] text-white/45">
                        {formatDurationCompact(song.duration)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Curator Concept Note */}
                <p className="text-xs leading-relaxed text-white/58 font-light">
                  {theme.concept}
                </p>

                {/* Suno Prompt Recipe Box */}
                {theme.prompt && (
                  <div className="rounded-xl bg-black/40 border border-white/[0.07] p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num text-[10px] tracking-[0.18em] uppercase text-white/38 flex items-center gap-1.5">
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ background: theme.accent }}
                        />
                        SUNO ACOUSTIC PROMPT
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyPrompt(song.id, theme.prompt)}
                        className={`px-2.5 py-0.5 rounded-md font-mono-num text-[10px] transition cursor-pointer ${
                          isCopied
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                            : "bg-white/[0.06] hover:bg-white/[0.15] text-white/65 hover:text-white border border-white/[0.08]"
                        }`}
                      >
                        {isCopied ? "已复制 ✓" : "复制配方"}
                      </button>
                    </div>
                    <p className="font-mono-num text-[11px] leading-relaxed text-white/75 select-all">
                      {theme.prompt}
                    </p>
                  </div>
                )}
              </section>
            )
          })}
        </div>
      )}
    </main>
  )
}
