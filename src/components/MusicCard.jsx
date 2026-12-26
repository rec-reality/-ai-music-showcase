import { useState, useRef, useEffect, useMemo } from "react"
import QRCodeLib from "qrcode"
import { usePlayer } from "../context/PlayerContext"
import SongArtwork from "../artworks/covers"
import { getSongTheme } from "../artworks/themes"

function formatDuration(sec) {
  const s = Math.max(0, Math.round(sec || 0))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

/* Instant 100% local SVG QR Code (zero external API latency, reliable WeChat/Douyin scanning) */
function QRCode({ url }) {
  const svgData = useMemo(() => {
    try {
      const qr = QRCodeLib.create(url, { errorCorrectionLevel: "M" })
      const size = qr.modules.size
      const data = qr.modules.data
      let path = ""
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (data[y * size + x]) {
            path += `M${x} ${y}h1v1h-1z`
          }
        }
      }
      return { size, path }
    } catch {
      return null
    }
  }, [url])

  if (!svgData) return null

  const margin = 2
  const viewSize = svgData.size + margin * 2
  return (
    <svg
      viewBox={`${-margin} ${-margin} ${viewSize} ${viewSize}`}
      className="w-[128px] h-[128px] rounded-lg bg-white block"
      shapeRendering="crispEdges"
      role="img"
      aria-label="分享二维码"
    >
      <rect x={-margin} y={-margin} width={viewSize} height={viewSize} fill="#ffffff" />
      <path d={svgData.path} fill="#0e0e14" />
    </svg>
  )
}

function ShareMenu({ song, onClose }) {
  const [qrPlatform, setQrPlatform] = useState(null)
  const [copied, setCopied] = useState(false)
  const menuRef = useRef(null)
  const url = `${window.location.origin}/?song=${encodeURIComponent(song.title)}&id=${encodeURIComponent(song.id)}`
  const text = `${song.title} - ${song.artist} · AUDIOVERSE`

  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) onClose()
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [onClose])

  const platforms = [
    {
      name: copied ? "已复制链接" : "复制链接",
      icon: "⌘",
      color: "#27272a",
      action: () => {
        navigator.clipboard?.writeText(url).catch(() => {})
        setCopied(true)
        setTimeout(() => { setCopied(false); onClose() }, 900)
      },
    },
    {
      name: "Twitter / X",
      icon: "X",
      color: "#18181b",
      action: () => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, "_blank"),
    },
    {
      name: "Facebook",
      icon: "f",
      color: "#1877F2",
      action: () => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, "_blank"),
    },
    { name: "抖音扫码", icon: "♪", color: "#E11D48", action: () => setQrPlatform("抖音") },
    { name: "微信扫码", icon: "微", color: "#07C160", action: () => setQrPlatform("微信") },
  ]

  if (qrPlatform) {
    return (
      <div
        ref={menuRef}
        onClick={(e) => e.stopPropagation()}
        className="absolute bottom-9 right-0 z-30 w-44 rounded-xl overflow-hidden bg-[rgba(18,18,22,0.97)] backdrop-blur-2xl border border-white/[0.12] shadow-2xl shadow-black/70 animate-[fadeIn_0.15s_ease-out] p-4 text-center"
      >
        <button
          onClick={() => setQrPlatform(null)}
          className="absolute top-2 right-2 text-white/35 hover:text-white/75 p-1 cursor-pointer"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        <p className="text-[11px] text-white/50 mb-3">手机扫码分享到{qrPlatform}</p>
        <div className="inline-block rounded-lg overflow-hidden border border-white/[0.1]">
          <QRCode url={url} />
        </div>
      </div>
    )
  }

  return (
    <div
      ref={menuRef}
      onClick={(e) => e.stopPropagation()}
      className="absolute bottom-9 right-0 z-30 w-40 rounded-xl overflow-hidden bg-[rgba(18,18,22,0.96)] backdrop-blur-2xl border border-white/[0.12] shadow-2xl shadow-black/70 animate-[fadeIn_0.15s_ease-out] py-1"
    >
      {platforms.map((p) => (
        <button
          key={p.name}
          onClick={p.action}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-white/[0.07] transition-colors text-left cursor-pointer"
        >
          <span
            className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[11px] font-bold shrink-0 border border-white/10"
            style={{ background: p.color }}
          >
            {p.icon}
          </span>
          <span className="text-xs text-white/80 font-medium">{p.name}</span>
        </button>
      ))}
    </div>
  )
}

export default function MusicCard({ song, index }) {
  const { play, togglePlay, openFullscreen, currentIndex, isPlaying, toggleLike } = usePlayer()
  const isCurrent = currentIndex === index
  const active = isCurrent && isPlaying
  const [showShare, setShowShare] = useState(false)
  const theme = getSongTheme(song)

  function handleQuickPlay(e) {
    e.stopPropagation()
    if (isCurrent) {
      togglePlay()
    } else {
      play(index)
    }
  }

  function handleLike(e) {
    e.stopPropagation()
    toggleLike?.(song.id, song.isLiked)
  }

  return (
    <article
      className={`album-card group relative ${active ? "is-playing" : ""} ${isCurrent ? "is-current" : ""}`}
      style={{ "--card-glow": theme.orb1 }}
    >
      {/* Desktop hover cassette-edge peek behind cover */}
      <div
        className="cassette-peek pointer-events-none absolute top-4 right-0 w-9 h-[calc(100%-82px)] rounded-r-xl border border-white/15 flex flex-col items-center justify-center gap-3 shadow-xl"
        style={{ background: theme.tapeColor }}
      >
        <span className="w-3.5 h-3.5 rounded-full bg-black/55 border border-white/25" />
        <span className="w-3.5 h-3.5 rounded-full bg-black/55 border border-white/25" />
      </div>

      {/* 100% UNOCCLUDED PURE GALLERY ARTWORK COVER (with vinyl top specular lip & dynamic hover spotlight) */}
      <div
        onClick={() => openFullscreen(index)}
        className={`cover-surface relative z-10 aspect-square rounded-2xl overflow-hidden border cursor-pointer bg-[#121216] ${
          isCurrent ? "border-white/35" : "border-white/[0.1] group-hover:border-white/25"
        }`}
        style={isCurrent ? { borderColor: `${theme.accent}70` } : undefined}
      >
        <div className="w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.03]">
          <SongArtwork song={song} index={index} />
        </div>
        {/* Delicate vinyl sleeve top glass sheen */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />

        {/* Frosted-glass quick play trigger (bottom-right only) */}
        <button
          onClick={handleQuickPlay}
          className="hover-play absolute bottom-3 right-3 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/25 text-white flex items-center justify-center shadow-2xl transition cursor-pointer"
          title={active ? "暂停" : "快速试听"}
          aria-label={active ? "暂停" : "快速试听"}
        >
          {active ? (
            <div className="flex items-end gap-[2.5px] h-3.5">
              <span className="eq-1 w-[2.5px] h-full bg-white rounded-full" />
              <span className="eq-2 w-[2.5px] h-full bg-white rounded-full" />
              <span className="eq-3 w-[2.5px] h-full bg-white rounded-full" />
            </div>
          ) : (
            <svg className="w-4 h-4 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5.14v14l11-7-11-7z" />
            </svg>
          )}
        </button>
      </div>

      {/* GALLERY PLAQUE BELOW ARTWORK (Crisp contrast on every song) */}
      <div className="mt-3 px-0.5 flex items-start justify-between gap-2">
        <div onClick={() => openFullscreen(index)} className="min-w-0 cursor-pointer flex-1">
          <div className="flex items-center gap-2 min-w-0">
            {isCurrent && (
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${active ? "animate-pulse" : ""}`}
                style={{ background: theme.accent, boxShadow: `0 0 8px ${theme.accent}` }}
              />
            )}
            <h3
              title={song.title}
              className="text-[14px] sm:text-[15px] font-medium text-white/95 truncate group-hover:text-white transition"
            >
              {song.title}
            </h3>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] font-mono-num text-white/62 truncate">
            <span className="truncate">{song.genre}</span>
            <span className="opacity-65">·</span>
            <span className="shrink-0">{formatDuration(song.duration)}</span>
          </div>
        </div>

        {/* Subtle Share & Like Micro Actions */}
        <div className="flex items-center gap-1 shrink-0 pt-0.5 relative">
          <div className="relative">
            <button
              onClick={(e) => { e.stopPropagation(); setShowShare((s) => !s) }}
              className="w-7 h-7 rounded-full flex items-center justify-center text-white/58 hover:text-white hover:bg-white/[0.09] transition cursor-pointer"
              title="分享歌曲"
              aria-label="分享歌曲"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                <polyline points="16 6 12 2 8 6" />
                <line x1="12" y1="2" x2="12" y2="15" />
              </svg>
            </button>
            {showShare && <ShareMenu song={song} onClose={() => setShowShare(false)} />}
          </div>

          <button
            onClick={handleLike}
            className={`flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-mono-num transition cursor-pointer ${
              song.isLiked
                ? "text-rose-400 bg-rose-500/15"
                : "text-white/58 hover:text-white hover:bg-white/[0.09]"
            }`}
            title="喜欢"
            aria-label="喜欢"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill={song.isLiked ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            <span>{song.likeCount || 0}</span>
          </button>
        </div>
      </div>
    </article>
  )
}
