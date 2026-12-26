import { useState, useRef, useEffect, useMemo } from "react"
import { usePlayer } from "../context/PlayerContext"
import SongArtwork from "../artworks/covers"
import WaveformScrubber from "./WaveformScrubber"
import CommentSection from "./CommentSection"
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

const FINISHES = [
  { key: "cream",    title: "复古奶白磨砂", bg: "#efeae0", border: "rgba(0,0,0,0.12)" },
  { key: "silver",   title: "阳极氧化银铝", bg: "#c9cdd4", border: "rgba(255,255,255,0.2)" },
  { key: "obsidian", title: "哑光黑胶碳灰", bg: "#1e1f24", border: "rgba(255,255,255,0.3)" },
]

export default function FullscreenPlayer() {
  const {
    currentSong, currentIndex, songs, isPlaying, currentTime, duration,
    volume, muted, isFullscreen, playMode, setPlayMode,
    walkmanFinish, setWalkmanFinish,
    togglePlay, next, prev, seek, changeVolume, toggleMute,
    closeFullscreen, toggleLike, addComment,
  } = usePlayer()

  const [tabSelection, setTabSelection] = useState({ songId: null, tab: null }) // "lyrics" | "notes" | "comments"
  const [mobileMode, setMobileMode] = useState("walkman") // "walkman" | "panel"
  const lyricsScrollRef = useRef(null)
  const userScrollingUntilRef = useRef(0)
  const lastScrolledIdxRef = useRef(-1)

  // Inertial reel physics refs & stationary-hitbox 3D tilt refs (60fps without React re-renders)
  const walkmanStageRef = useRef(null)
  const walkmanRef = useRef(null)
  const leftReelRef = useRef(null)
  const rightReelRef = useRef(null)
  const reelAngleRef = useRef(0)
  const reelSpeedRef = useRef(0)
  const isPlayingRef = useRef(isPlaying)
  const tiltTargetRef = useRef({ rx: 0, ry: 0, gx: 32, gy: 20 })
  const tiltCurrentRef = useRef({ rx: 0, ry: 0, gx: 32, gy: 20 })

  const handleWalkmanPointerMove = (e) => {
    if (e.pointerType !== "mouse") return
    const stage = walkmanStageRef.current
    if (!stage) return
    const rect = stage.getBoundingClientRect()
    const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2))
    const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2))
    tiltTargetRef.current = {
      rx: -ny * 4.2,
      ry: nx * 4.6,
      gx: 50 + nx * 30,
      gy: 45 + ny * 30,
    }
  }

  const handleWalkmanPointerLeave = () => {
    tiltTargetRef.current = { rx: 0, ry: 0, gx: 32, gy: 20 }
  }

  const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0
  useEffect(() => { isPlayingRef.current = isPlaying }, [isPlaying])

  const lyrics = useMemo(() => {
    const raw = currentSong?.lyrics
    if (typeof raw === "string") {
      const lines = raw.split("\n").filter((l) => l.trim())
      const dur = currentSong?.duration || 240
      const gap = dur / (lines.length + 1)
      return lines.map((t, i) => ({ time: gap * (i + 1), text: t }))
    }
    if (!Array.isArray(raw)) return []
    return raw
      .filter((l) => l && typeof l.text === "string" && l.text.trim())
      .map((l) => ({ ...l, time: Math.max(0, Number(l.time) || 0) }))
      .sort((a, b) => a.time - b.time)
  }, [currentSong?.lyrics, currentSong?.duration])

  const theme = useMemo(() => getSongTheme(currentSong), [currentSong])
  const peaks = useMemo(() => getSongPeaks(currentSong, 84), [currentSong])

  const rightTab =
    tabSelection.songId === currentSong?.id && tabSelection.tab
      ? tabSelection.tab
      : lyrics.length > 0
        ? "lyrics"
        : "notes"

  const setRightTab = (tab) => setTabSelection({ songId: currentSong?.id ?? null, tab })

  useEffect(() => {
    lastScrolledIdxRef.current = -1
    userScrollingUntilRef.current = 0
  }, [currentSong?.id])

  // Active lyric index
  const activeLyricIdx = useMemo(() => {
    if (!lyrics.length) return -1
    let idx = 0
    for (let i = 0; i < lyrics.length; i++) {
      if (currentTime >= lyrics[i].time) idx = i
    }
    return idx
  }, [lyrics, currentTime])

  // Smooth auto-scroll active lyric to golden 36% focal line (with 3s user-scroll override)
  useEffect(() => {
    if (!isFullscreen || rightTab !== "lyrics" || activeLyricIdx < 0) return
    if (Date.now() < userScrollingUntilRef.current) return
    const container = lyricsScrollRef.current
    if (!container) return
    const target = container.querySelector(`[data-lidx="${activeLyricIdx}"]`)
    if (!target) return

    const immediate = lastScrolledIdxRef.current === -1
    lastScrolledIdxRef.current = activeLyricIdx
    const containerRect = container.getBoundingClientRect()
    const targetRect = target.getBoundingClientRect()
    const scrollTop =
      container.scrollTop +
      (targetRect.top - containerRect.top) -
      container.clientHeight * 0.36
    container.scrollTo({
      top: Math.max(0, scrollTop),
      behavior: immediate ? "auto" : "smooth",
    })
  }, [activeLyricIdx, isFullscreen, rightTab, mobileMode, currentSong?.id, lyrics.length])

  // 60fps inertial cassette reel rotation + smooth damped 3D chassis tilt
  useEffect(() => {
    if (!isFullscreen) return
    let rafId = 0
    let lastTs = performance.now()

    const tick = (now) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000)
      lastTs = now
      const targetSpeed = isPlayingRef.current ? 82 : 0
      reelSpeedRef.current += (targetSpeed - reelSpeedRef.current) * Math.min(1, dt * 6)

      if (reelSpeedRef.current > 0.15) {
        reelAngleRef.current = (reelAngleRef.current + reelSpeedRef.current * dt) % 360
        const ang = reelAngleRef.current.toFixed(1)
        leftReelRef.current?.setAttribute("transform", `translate(56,37) rotate(${ang})`)
        rightReelRef.current?.setAttribute("transform", `translate(164,37) rotate(${ang})`)
      }

      const shell = walkmanRef.current
      if (shell) {
        const cur = tiltCurrentRef.current
        const tgt = tiltTargetRef.current
        const k = 1 - Math.exp(-dt * 9.5)
        const drx = tgt.rx - cur.rx
        const dry = tgt.ry - cur.ry
        const dgx = tgt.gx - cur.gx
        const dgy = tgt.gy - cur.gy
        if (Math.abs(drx) > 0.01 || Math.abs(dry) > 0.01 || Math.abs(dgx) > 0.05 || Math.abs(dgy) > 0.05) {
          cur.rx += drx * k
          cur.ry += dry * k
          cur.gx += dgx * k
          cur.gy += dgy * k
          shell.style.setProperty("--rx", `${cur.rx.toFixed(2)}deg`)
          shell.style.setProperty("--ry", `${cur.ry.toFixed(2)}deg`)
          shell.style.setProperty("--gx", `${cur.gx.toFixed(1)}%`)
          shell.style.setProperty("--gy", `${cur.gy.toFixed(1)}%`)
        }
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(rafId)
      tiltTargetRef.current = { rx: 0, ry: 0, gx: 32, gy: 20 }
      tiltCurrentRef.current = { rx: 0, ry: 0, gx: 32, gy: 20 }
    }
  }, [isFullscreen])

  if (!isFullscreen || !currentSong) return null

  const tapeCounter = String(Math.floor(currentTime * 1.6)).padStart(3, "0")
  const meterProgressX = +(94 + progress * 32).toFixed(2)

  const modeIdx = MODES.findIndex((m) => m.key === playMode)
  const mode = MODES[modeIdx >= 0 ? modeIdx : 0]
  const cycleMode = () => setPlayMode(MODES[(modeIdx + 1) % MODES.length].key)

  const currentLyricObj = activeLyricIdx >= 0 ? lyrics[activeLyricIdx] : null
  const currentSplit = currentLyricObj ? splitBilingualLyric(currentLyricObj.text) : null

  const selectTab = (tab) => {
    setRightTab(tab)
    setMobileMode("panel")
  }

  return (
    <div className="fixed inset-0 z-50 h-[100dvh] flex flex-col bg-[#08090b] overflow-hidden animate-[fadeIn_0.28s_ease-out]">
      {/* Dynamic Cover-Extracted Flowing Mesh Ambient Background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 transition-colors duration-1000"
          style={{ background: theme.ambientBg }}
        />
        <div
          className="orb-a absolute -top-24 -left-20 w-[560px] h-[560px] rounded-full blur-[150px] opacity-55 transition-colors duration-1000"
          style={{ background: theme.orb1 }}
        />
        <div
          className="orb-b absolute -bottom-32 right-0 w-[600px] h-[600px] rounded-full blur-[160px] opacity-45 transition-colors duration-1000"
          style={{ background: theme.orb2 }}
        />
        <div
          className="absolute top-1/2 left-[28%] -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full blur-[130px] transition-opacity duration-700"
          style={{ background: theme.accent, opacity: isPlaying ? 0.28 : 0.14 }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/72 via-black/30 to-black/45" />
      </div>

      {/* Stage Top Bar */}
      <div className="relative z-20 px-4 sm:px-10 pt-[max(1rem,env(safe-area-inset-top))] pb-2 flex items-center justify-between gap-2.5 shrink-0">
        <button
          onClick={closeFullscreen}
          className="group flex items-center gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] sm:text-xs text-white/85 transition cursor-pointer"
        >
          <svg className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          <span className="tracking-widest uppercase font-mono-num">GALLERY</span>
        </button>

        <div className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/25 border border-white/[0.08] backdrop-blur-md font-mono-num text-[11px] tracking-[0.18em] text-white/60">
          <button
            type="button"
            onClick={prev}
            className="w-6 h-6 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/12 transition cursor-pointer"
            title="上一首 ([)"
            aria-label="上一首"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
            </svg>
          </button>
          <span className="px-1.5">
            TRACK {String(currentIndex + 1).padStart(2, "0")} / {String(songs.length).padStart(2, "0")}
          </span>
          <span className="text-white/25">·</span>
          <span className="px-1 text-white/50">{currentSong.genre}</span>
          <button
            type="button"
            onClick={next}
            className="w-6 h-6 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/12 transition cursor-pointer"
            title="下一首 (])"
            aria-label="下一首"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
            </svg>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Walkman 3-Finish Chassis Switcher (Default: Cream) */}
          <div
            className="flex items-center gap-1 p-1 rounded-full bg-black/30 border border-white/10 backdrop-blur-md"
            title="切换 Walkman 机身材质"
          >
            {FINISHES.map((f) => {
              const selected = walkmanFinish === f.key
              return (
                <button
                  key={f.key}
                  onClick={() => setWalkmanFinish(f.key)}
                  title={f.title}
                  aria-label={f.title}
                  className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full transition cursor-pointer ${
                    selected ? "ring-2 ring-white/90 scale-105" : "opacity-65 hover:opacity-100"
                  }`}
                  style={{ background: f.bg, border: `1px solid ${f.border}` }}
                />
              )
            })}
          </div>

          {/* Right Panel Tabs (Also switches mobile stage/panel) */}
          <div className="flex items-center p-0.5 rounded-full bg-black/30 border border-white/10 backdrop-blur-md text-[10px] sm:text-[11px] font-mono-num">
            <button
              onClick={() => setMobileMode("walkman")}
              className={`lg:hidden px-2.5 py-1 rounded-full transition cursor-pointer ${
                mobileMode === "walkman" ? "bg-white/18 text-white" : "text-white/50"
              }`}
            >
              TAPE
            </button>
            <button
              onClick={() => selectTab("lyrics")}
              className={`px-2.5 sm:px-3 py-1 rounded-full transition cursor-pointer ${
                rightTab === "lyrics" && (mobileMode === "panel" || true)
                  ? (mobileMode === "walkman" ? "lg:bg-white/15 lg:text-white text-white/55" : "bg-white/15 text-white")
                  : "text-white/50 hover:text-white/85"
              }`}
            >
              歌词
            </button>
            <button
              onClick={() => selectTab("notes")}
              className={`px-2.5 sm:px-3 py-1 rounded-full transition cursor-pointer ${
                rightTab === "notes"
                  ? (mobileMode === "walkman" ? "lg:bg-white/15 lg:text-white text-white/55" : "bg-white/15 text-white")
                  : "text-white/50 hover:text-white/85"
              }`}
            >
              内页
            </button>
            <button
              onClick={() => selectTab("comments")}
              className={`px-2.5 sm:px-3 py-1 rounded-full transition cursor-pointer ${
                rightTab === "comments"
                  ? (mobileMode === "walkman" ? "lg:bg-white/15 lg:text-white text-white/55" : "bg-white/15 text-white")
                  : "text-white/50 hover:text-white/85"
              }`}
            >
              评论{currentSong.comments?.length > 0 ? `(${currentSong.comments.length})` : ""}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Split (Desktop: 2-Column Split | Mobile: Focused Tape Stage OR Fullscreen Lyrics/Panel) */}
      <div className="relative z-20 flex-1 min-h-0 max-w-6xl w-full mx-auto px-5 sm:px-10 py-2 sm:py-4 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center">

        {/* LEFT COLUMN: TACTILE INDUSTRIAL WALKMAN TPS-AI */}
        <div
          className={`relative lg:col-span-5 flex-col items-center justify-center ${
            mobileMode === "walkman" ? "flex" : "hidden lg:flex"
          }`}
        >
          {/* Soft sculptural Backlight Rim Aura separating Walkman chassis in 3D relief */}
          <div
            className="pointer-events-none absolute w-[320px] h-[360px] rounded-full blur-[90px] transition-all duration-700"
            style={{
              background: `radial-gradient(circle, ${theme.accent} 0%, ${theme.orb1} 55%, transparent 75%)`,
              opacity: isPlaying ? 0.34 : 0.2,
            }}
          />
          <div
            ref={walkmanStageRef}
            onPointerMove={handleWalkmanPointerMove}
            onPointerLeave={handleWalkmanPointerLeave}
            className="walkman-stage relative z-10 p-3 -m-3"
          >
            <div
              ref={walkmanRef}
              className={`walkman-shell finish-${walkmanFinish} relative w-[288px] sm:w-[330px] p-4 sm:p-5 select-none`}
            >
              {/* Machined Top & Side Physical Hardware Silhouettes */}
              <span className="hw-top-jack" aria-hidden="true" />
              <span className="hw-top-latch" aria-hidden="true" />
              <span className="hw-side-wheel" aria-hidden="true" />
              <span className="hw-side-switch" aria-hidden="true" />
              <span className="hw-left-lug" aria-hidden="true" />

              {/* Precision Machined Slotted Corner Screws */}
              <span className="hw-screw top-3 left-3" aria-hidden="true" />
              <span className="hw-screw top-3 right-3" aria-hidden="true" />
              <span className="hw-screw bottom-3 left-3" aria-hidden="true" />
              <span className="hw-screw bottom-3 right-3" aria-hidden="true" />

              {/* Top Silkscreen Header */}
              <div className="relative z-10 flex items-center justify-between px-1 mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-black italic tracking-[0.14em] opacity-92" style={{ fontFamily: "var(--font-display)" }}>
                    WALKMAN
                  </span>
                  <span className="font-mono-num text-[9px] tracking-[0.14em] opacity-68 uppercase">TPS-AI</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-1.5 h-1.5 rounded-full transition-all duration-300"
                    style={{
                      background: isPlaying ? theme.accent : "#787880",
                      boxShadow: isPlaying ? `0 0 10px ${theme.accent}` : "none",
                    }}
                  />
                  <span className="font-mono-num text-[9px] tracking-[0.16em] opacity-74 font-medium">
                    {isPlaying ? "PLAYING" : "PAUSED"}
                  </span>
                </div>
              </div>

              {/* Deep Recessed Acrylic Cassette Window */}
              <div className="cassette-window relative z-10 aspect-[1.24/1] w-full bg-[#121215] p-2.5 flex items-center justify-center">
                <div className="glass-sheen" />

                <div
                  key={currentSong.id}
                  className="tape-inserting cassette-shell relative w-full h-full rounded-[10px] p-2.5 flex flex-col justify-between transition-colors duration-500"
                  style={{ background: theme.tapeColor }}
                >
                  {/* Micro Cassette Cartridge Corner Screws */}
                  <span className="pointer-events-none absolute top-1.5 left-1.5 w-1 h-1 rounded-full bg-black/35 shadow-[0_0.5px_0_rgba(255,255,255,0.22)]" />
                  <span className="pointer-events-none absolute top-1.5 right-1.5 w-1 h-1 rounded-full bg-black/35 shadow-[0_0.5px_0_rgba(255,255,255,0.22)]" />
                  <span className="pointer-events-none absolute bottom-1.5 left-1.5 w-1 h-1 rounded-full bg-black/35 shadow-[0_0.5px_0_rgba(255,255,255,0.22)]" />
                  <span className="pointer-events-none absolute bottom-1.5 right-1.5 w-1 h-1 rounded-full bg-black/35 shadow-[0_0.5px_0_rgba(255,255,255,0.22)]" />

                  {/* Cassette Label Strip */}
                  <div className="bg-[#faf8f2]/92 rounded-[5px] px-2.5 py-1.5 flex items-center justify-between shadow-[0_2px_4px_rgba(0,0,0,0.22),inset_0_1px_0_rgba(255,255,255,0.9)]">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono-num text-[9px] font-bold px-1 rounded bg-black/85 text-white leading-tight">
                          A
                        </span>
                        <span className="text-[11px] font-semibold text-neutral-900 truncate">
                          {currentSong.title}
                        </span>
                      </div>
                      <div className="font-mono-num text-[8px] tracking-wider text-neutral-500 truncate mt-0.5">
                        {currentSong.artist} · 60 MIN
                      </div>
                    </div>
                    <div className="w-6 h-6 rounded-[4px] overflow-hidden border border-black/15 shrink-0 ml-2">
                      <SongArtwork song={currentSong} index={currentIndex} />
                    </div>
                  </div>

                  {/* Transparent Magnetic Tape Window (Strictly Symmetrical Precision Reels + Center Gauge) */}
                  <div className="relative mx-auto w-[86%] h-[64px] sm:h-[68px] rounded-[8px] bg-[#171618] border border-black/50 shadow-[inset_0_4px_10px_rgba(0,0,0,0.75),0_1px_0_rgba(255,255,255,0.16)] flex items-center justify-center overflow-hidden">
                    <svg viewBox="0 0 220 74" className="w-full h-full">
                      {/* Magnetic Tape Ribbon & Symmetrical Guide Rollers (tangent cleanly at y=59.5) */}
                      <line x1="22" y1="59.5" x2="198" y2="59.5" stroke="#452f25" strokeWidth="2.2" opacity="0.9" />
                      <circle cx="22" cy="59.5" r="2.2" fill="#2c2a2e" stroke="rgba(255,255,255,0.2)" strokeWidth="0.75" />
                      <circle cx="198" cy="59.5" r="2.2" fill="#2c2a2e" stroke="rgba(255,255,255,0.2)" strokeWidth="0.75" />

                      {/* Symmetrical Left & Right Magnetic Tape Spools (cx=56 & cx=164, r=22.5) */}
                      <g>
                        <circle cx="56" cy="37" r="22.5" fill="#2b1e18" stroke="#4d362b" strokeWidth="1" />
                        <circle cx="56" cy="37" r="19.5" fill="none" stroke="rgba(255,255,255,0.065)" strokeWidth="0.6" />
                        <circle cx="56" cy="37" r="16.8" fill="none" stroke="rgba(255,255,255,0.055)" strokeWidth="0.6" />
                      </g>
                      <g>
                        <circle cx="164" cy="37" r="22.5" fill="#2b1e18" stroke="#4d362b" strokeWidth="1" />
                        <circle cx="164" cy="37" r="19.5" fill="none" stroke="rgba(255,255,255,0.065)" strokeWidth="0.6" />
                        <circle cx="164" cy="37" r="16.8" fill="none" stroke="rgba(255,255,255,0.055)" strokeWidth="0.6" />
                      </g>

                      {/* Left Rotating Hub */}
                      <g ref={leftReelRef} transform="translate(56,37)">
                        <circle r="13.5" fill="#eceae4" stroke="#8f8d88" strokeWidth="0.9" />
                        <circle r="5.2" fill="#151518" />
                        <g fill="#18181b">
                          <rect x="-1.3" y="-11.5" width="2.6" height="4.5" rx="0.8" />
                          <rect x="-1.3" y="7" width="2.6" height="4.5" rx="0.8" />
                          <rect x="-1.3" y="-11.5" width="2.6" height="4.5" rx="0.8" transform="rotate(60)" />
                          <rect x="-1.3" y="7" width="2.6" height="4.5" rx="0.8" transform="rotate(60)" />
                          <rect x="-1.3" y="-11.5" width="2.6" height="4.5" rx="0.8" transform="rotate(120)" />
                          <rect x="-1.3" y="7" width="2.6" height="4.5" rx="0.8" transform="rotate(120)" />
                        </g>
                      </g>

                      {/* Right Rotating Hub */}
                      <g ref={rightReelRef} transform="translate(164,37)">
                        <circle r="13.5" fill="#eceae4" stroke="#8f8d88" strokeWidth="0.9" />
                        <circle r="5.2" fill="#151518" />
                        <g fill="#18181b">
                          <rect x="-1.3" y="-11.5" width="2.6" height="4.5" rx="0.8" />
                          <rect x="-1.3" y="7" width="2.6" height="4.5" rx="0.8" />
                          <rect x="-1.3" y="-11.5" width="2.6" height="4.5" rx="0.8" transform="rotate(60)" />
                          <rect x="-1.3" y="7" width="2.6" height="4.5" rx="0.8" transform="rotate(60)" />
                          <rect x="-1.3" y="-11.5" width="2.6" height="4.5" rx="0.8" transform="rotate(120)" />
                          <rect x="-1.3" y="7" width="2.6" height="4.5" rx="0.8" transform="rotate(120)" />
                        </g>
                      </g>

                      {/* Center Recessed Counter & Tape Progress Scale (strictly centered at x=110) */}
                      <rect x="88" y="21" width="44" height="32" rx="4" fill="#121113" stroke="rgba(255,255,255,0.09)" strokeWidth="0.75" />
                      <text x="110" y="34" textAnchor="middle" fill="rgba(255,255,255,0.68)" fontSize="7.5" letterSpacing="1.2" fontFamily="ui-monospace, monospace">
                        {tapeCounter}
                      </text>
                      <line x1="94" y1="42" x2="126" y2="42" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" strokeLinecap="round" />
                      <line x1="94" y1="42" x2={meterProgressX} y2="42" stroke={theme.accent} strokeWidth="1.5" strokeLinecap="round" />
                      <g stroke="rgba(255,255,255,0.22)" strokeWidth="0.7">
                        <line x1="94" y1="45" x2="94" y2="47.5" />
                        <line x1="102" y1="45.5" x2="102" y2="47.5" />
                        <line x1="110" y1="45" x2="110" y2="47.5" />
                        <line x1="118" y1="45.5" x2="118" y2="47.5" />
                        <line x1="126" y1="45" x2="126" y2="47.5" />
                      </g>
                    </svg>
                  </div>

                  {/* Trapezoidal 3D Cassette Bottom Bridge */}
                  <div className="cassette-bridge mx-auto w-[66%] h-4 bg-black/78 flex items-center justify-around px-5">
                    <span className="w-1.5 h-1.5 rounded-full bg-white/28 shadow-[inset_0_1px_1px_rgba(0,0,0,0.8)]" />
                    <span className="w-6 h-1 rounded-full bg-white/22 shadow-[inset_0_1px_1px_rgba(0,0,0,0.8)]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-white/28 shadow-[inset_0_1px_1px_rgba(0,0,0,0.8)]" />
                  </div>
                </div>
              </div>

              {/* Engraved Track Plaque */}
              <div className="relative z-10 mt-3.5 text-center px-2">
                <h2 title={currentSong.title} className="text-base sm:text-lg font-semibold tracking-tight truncate">
                  {currentSong.title}
                </h2>
                <p className="font-mono-num text-[10px] tracking-[0.16em] uppercase opacity-68 mt-0.5 truncate">
                  {currentSong.artist} · {currentSong.genre}
                </p>
              </div>

              {/* RECESSED TACTILE TRANSPORT DECK WELL */}
              <div className="relative z-10 mt-3.5 sm:mt-4 flex items-center justify-center">
                <div className="hw-deck-well">
                  <button
                    onClick={prev}
                    className="hw-btn hw-btn-sec w-11 h-11 rounded-full flex items-center justify-center cursor-pointer"
                    title="上一首"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
                    </svg>
                  </button>

                  <button
                    onClick={togglePlay}
                    className="hw-btn hw-btn-play w-14 h-14 rounded-full flex items-center justify-center cursor-pointer"
                    title="播放 / 暂停 (Space)"
                  >
                    {isPlaying ? (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M8 5.14v14l11-7-11-7z" />
                      </svg>
                    )}
                  </button>

                  <button
                    onClick={next}
                    className="hw-btn hw-btn-sec w-11 h-11 rounded-full flex items-center justify-center cursor-pointer"
                    title="下一首"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Micro Hardware Footer with Acoustic Vent Dots */}
              <div className="relative z-10 mt-3.5 pt-2.5 border-t border-current/10 flex items-center justify-between font-mono-num text-[9px] tracking-[0.15em] opacity-45">
                <span>HI-RES NEURAL</span>
                <span className="flex items-center gap-1 opacity-75" aria-hidden="true">
                  <i className="w-0.5 h-0.5 rounded-full bg-current" />
                  <i className="w-0.5 h-0.5 rounded-full bg-current" />
                  <i className="w-0.5 h-0.5 rounded-full bg-current" />
                  <i className="w-0.5 h-0.5 rounded-full bg-current" />
                  <i className="w-0.5 h-0.5 rounded-full bg-current" />
                </span>
                <span>{theme.bpm} BPM · {theme.musicalKey.toUpperCase()}</span>
              </div>
            </div>
          </div>

          {/* Mobile-Only 2-Line Live Mini Lyric Bar under Walkman (Tap to open Fullscreen Lyrics!) */}
          <button
            onClick={() => selectTab(lyrics.length > 0 ? "lyrics" : "notes")}
            className="lg:hidden mt-5 w-full max-w-[320px] px-4 py-2.5 rounded-2xl bg-white/[0.05] border border-white/[0.08] text-center active:scale-[0.98] transition cursor-pointer"
          >
            {currentSplit ? (
              <>
                <p className="text-sm font-medium text-white/95 truncate">{currentSplit.primary}</p>
                {currentSplit.secondary ? (
                  <p className="text-xs text-white/55 truncate mt-0.5">{currentSplit.secondary}</p>
                ) : (
                  <p className="font-mono-num text-[10px] text-white/35 mt-1 tracking-wider">点击展开完整景深歌词</p>
                )}
              </>
            ) : (
              <p className="font-mono-num text-[11px] text-white/50 tracking-wider">
                {lyrics.length > 0 ? "点击查看完整歌词" : "点击查看唱片内页与评论"}
              </p>
            )}
          </button>
        </div>

        {/* RIGHT COLUMN: SPATIAL DEPTH-OF-FIELD LYRICS / LINER NOTES / COMMENTS */}
        <div
          className={`relative lg:col-span-7 h-full max-h-[68dvh] lg:max-h-[64vh] lg:pl-8 flex-col justify-center min-h-0 ${
            mobileMode === "panel" ? "flex" : "hidden lg:flex"
          }`}
        >
          {/* Delicate Swiss architectural vertical divider hairline on desktop */}
          <div className="hidden lg:block pointer-events-none absolute left-0 top-[10%] bottom-[10%] w-px bg-gradient-to-b from-transparent via-white/12 to-transparent" />
          {/* Mobile compact header strip when viewing fullscreen lyrics/panel */}
          <div className="lg:hidden mb-3 flex items-center justify-between gap-3 px-3.5 py-2 rounded-2xl bg-white/[0.05] border border-white/[0.08] shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg overflow-hidden border border-white/15 shrink-0">
                <SongArtwork song={currentSong} index={currentIndex} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-white truncate">{currentSong.title}</p>
                <p className="font-mono-num text-[10px] text-white/45 truncate">{currentSong.genre}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={prev}
                className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/15 text-white/80 flex items-center justify-center cursor-pointer"
                title="上一首"
                aria-label="上一首"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
                </svg>
              </button>
              <button
                type="button"
                onClick={togglePlay}
                className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center cursor-pointer"
                title={isPlaying ? "暂停" : "播放"}
                aria-label={isPlaying ? "暂停" : "播放"}
              >
                {isPlaying ? (
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
                  </svg>
                ) : (
                  <svg className="w-3.5 h-3.5 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M8 5.14v14l11-7-11-7z" />
                  </svg>
                )}
              </button>
              <button
                type="button"
                onClick={next}
                className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/15 text-white/80 flex items-center justify-center cursor-pointer"
                title="下一首"
                aria-label="下一首"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
                </svg>
              </button>
            </div>
          </div>

          {/* TAB 1: SPATIAL BILINGUAL LYRICS */}
          {rightTab === "lyrics" && (
            lyrics.length > 0 ? (
              <div className="relative flex-1 min-h-0 lyrics-mask overflow-hidden">
                <div
                  ref={lyricsScrollRef}
                  onWheel={() => { userScrollingUntilRef.current = Date.now() + 3200 }}
                  onTouchStart={() => { userScrollingUntilRef.current = Date.now() + 3200 }}
                  className="lyrics-scroll relative h-full overflow-y-auto pt-[22vh] pb-[48vh] pr-3 space-y-6"
                >
                  {lyrics.map((line, i) => {
                    const dist = activeLyricIdx >= 0 ? Math.abs(i - activeLyricIdx) : 2
                    const stateClass = dist === 0 ? "is-active" : dist === 1 ? "is-near" : "is-far"
                    const { primary, secondary } = splitBilingualLyric(line.text)
                    return (
                      <div
                        key={i}
                        data-lidx={i}
                        onClick={() => {
                          userScrollingUntilRef.current = 0
                          seek(line.time)
                          if (!isPlaying) togglePlay()
                        }}
                        className={`lyric-line relative pl-4 cursor-pointer ${stateClass}`}
                      >
                        <span
                          className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full transition-opacity duration-500"
                          style={{
                            background: theme.accent,
                            boxShadow: dist === 0 ? `0 0 10px ${theme.accent}` : "none",
                            opacity: dist === 0 ? 0.95 : 0,
                          }}
                        />
                        <div className="text-xl sm:text-2xl font-medium tracking-tight text-white leading-snug">
                          {primary}
                        </div>
                        {secondary && (
                          <div className="text-sm sm:text-[15px] text-white/80 font-light mt-1.5 leading-relaxed">
                            {secondary}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
                <p className="font-mono-num text-xs tracking-[0.22em] uppercase text-white/35">
                  INSTRUMENTAL / NO LYRICS
                </p>
                <p className="text-sm text-white/50 mt-2">
                  此曲暂无同步歌词，已为你准备好唱片内页创作档案
                </p>
                <button
                  onClick={() => setRightTab("notes")}
                  className="mt-4 px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/18 text-xs text-white/85 transition cursor-pointer"
                >
                  查看唱片内页
                </button>
              </div>
            )
          )}

          {/* TAB 2: EDITORIAL AI LINER NOTES */}
          {rightTab === "notes" && (
            <div className="flex-1 min-h-0 overflow-y-auto lyrics-scroll py-2 pr-2 flex flex-col justify-center">
              <div className="max-w-xl space-y-6">
                <div>
                  <div className="font-mono-num text-[10px] tracking-[0.22em] uppercase text-white/40 mb-2">
                    LINER NOTES · NEURAL ARCHIVE
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-light text-white tracking-wide">
                    {currentSong.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/68">
                    {theme.concept}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-4 py-4 border-y border-white/10 font-mono-num">
                  <div>
                    <div className="text-[10px] tracking-[0.18em] text-white/35 uppercase">TEMPO</div>
                    <div className="text-sm text-white/90 mt-1">{theme.bpm} BPM</div>
                  </div>
                  <div>
                    <div className="text-[10px] tracking-[0.18em] text-white/35 uppercase">KEY</div>
                    <div className="text-sm text-white/90 mt-1">{theme.musicalKey}</div>
                  </div>
                  <div>
                    <div className="text-[10px] tracking-[0.18em] text-white/35 uppercase">CREDITS</div>
                    <div className="text-sm text-white/90 mt-1 truncate">{currentSong.artist}</div>
                  </div>
                </div>

                {theme.prompt && (
                  <div>
                    <div className="font-mono-num text-[10px] tracking-[0.2em] uppercase text-white/40 mb-2">
                      GENERATIVE PROMPT
                    </div>
                    <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.08] font-mono-num text-xs leading-relaxed text-white/75">
                      {theme.prompt}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {[currentSong.genre, `${fmtTotal(duration || currentSong.duration)}`, "STEREO TAPE", "AUDIOVERSE EDITION"]
                    .filter(Boolean)
                    .map((tag) => (
                      <span
                        key={tag}
                        className="px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 font-mono-num text-[11px] text-white/75"
                      >
                        {tag}
                      </span>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: COMMENTS (Bug Fixed: passes onAddComment={addComment}!) */}
          {rightTab === "comments" && (
            <div className="flex-1 min-h-0">
              <CommentSection
                songId={currentSong.id}
                comments={currentSong.comments || []}
                onAddComment={addComment}
              />
            </div>
          )}
        </div>
      </div>

      {/* MINIMAL BOTTOM WAVEFORM SCRUBBER BAR */}
      <div className="relative z-20 px-4 sm:px-10 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))] max-w-6xl w-full mx-auto shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-4 px-3 sm:px-5 py-2.5 sm:py-3 rounded-2xl bg-black/30 backdrop-blur-xl border border-white/[0.08]">
          {/* Quick Prev / Next Track Controls */}
          <div className="flex items-center gap-1 pr-2 border-r border-white/10 shrink-0">
            <button
              type="button"
              onClick={prev}
              className="w-7 h-7 rounded-full flex items-center justify-center text-white/65 hover:text-white hover:bg-white/12 transition cursor-pointer"
              title="上一首 ([)"
              aria-label="上一首"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={next}
              className="w-7 h-7 rounded-full flex items-center justify-center text-white/65 hover:text-white hover:bg-white/12 transition cursor-pointer"
              title="下一首 (])"
              aria-label="下一首"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
              </svg>
            </button>
          </div>

          <span className="font-mono-num text-[11px] sm:text-xs text-white/75 w-9 sm:w-10 text-right shrink-0">
            {fmt(currentTime)}
          </span>

          <div className="flex-1 min-w-0">
            <WaveformScrubber
              peaks={peaks}
              currentTime={currentTime}
              duration={duration}
              accent={theme.accent}
              onSeek={seek}
            />
          </div>

          <span className="font-mono-num text-[11px] sm:text-xs text-white/62 w-9 sm:w-10 shrink-0">
            {fmtTotal(duration || currentSong.duration)}
          </span>

          {/* Custom Monochrome Volume Control (Desktop/Tablet) */}
          <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-white/10 shrink-0">
            <button
              onClick={toggleMute}
              className={`transition cursor-pointer ${muted || volume === 0 ? "text-rose-400" : "text-white/65 hover:text-white"}`}
              title="静音 (M)"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                {!muted && volume > 0 && <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />}
                {!muted && volume > 0.5 && <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />}
                {(muted || volume === 0) && (
                  <>
                    <line x1="23" y1="9" x2="17" y2="15" />
                    <line x1="17" y1="9" x2="23" y2="15" />
                  </>
                )}
              </svg>
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={muted ? 0 : volume}
              onChange={(e) => changeVolume(parseFloat(e.target.value))}
              className="precision-range w-20"
            />
          </div>

          {/* Play Mode & Like */}
          <div className="flex items-center gap-2 pl-2 border-l border-white/10 shrink-0">
            <button
              onClick={cycleMode}
              className="w-7 h-7 rounded-full flex items-center justify-center text-white/55 hover:text-white hover:bg-white/10 transition font-mono-num text-xs cursor-pointer"
              title={mode.label}
              style={{ color: playMode !== "NORMAL" ? theme.accent : undefined }}
            >
              {mode.icon}
            </button>
            <button
              onClick={() => toggleLike?.(currentSong.id, currentSong.isLiked)}
              className={`w-7 h-7 rounded-full flex items-center justify-center transition cursor-pointer ${
                currentSong.isLiked ? "text-rose-400 bg-rose-500/12" : "text-white/50 hover:text-white hover:bg-white/10"
              }`}
              title="喜欢"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill={currentSong.isLiked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
