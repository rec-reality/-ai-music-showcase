import { Link, useLocation } from "react-router-dom"
import { usePlayer } from "../context/PlayerContext"

export default function NotFoundPage() {
  const { pathname } = useLocation()
  const { songs, startRadio } = usePlayer()

  return (
    <main className="relative z-10 max-w-3xl mx-auto px-5 sm:px-10 pt-16 sm:pt-24 pb-[calc(11.5rem+env(safe-area-inset-bottom))] text-center">
      <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.1] font-mono-num text-[11px] tracking-[0.22em] text-white/60 uppercase">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-300/80" />
        <span>SIDE B · 404 · TAPE NOT FOUND</span>
      </div>

      <h1
        className="mt-6 text-4xl sm:text-6xl font-bold tracking-[0.06em] text-white"
        style={{ fontFamily: "var(--font-display)" }}
      >
        未找到这盘磁带
      </h1>

      <p className="mt-4 text-sm sm:text-base text-white/65 leading-relaxed max-w-md mx-auto">
        你访问的路径{" "}
        <code className="font-mono-num text-xs px-2 py-0.5 rounded bg-white/[0.08] text-white/85 break-all">
          {pathname}
        </code>{" "}
        不在 AUDIOVERSE 的声音档案库中，可能已被移动或拼写有误。
      </p>

      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="px-6 py-2.5 rounded-full bg-white text-black text-xs sm:text-sm font-semibold tracking-wider hover:bg-white/90 transition"
        >
          返回展厅 GALLERY
        </Link>

        {songs.length > 0 && (
          <button
            type="button"
            onClick={startRadio}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs sm:text-sm text-white/90 tracking-wider transition cursor-pointer"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>启动漫游电台</span>
          </button>
        )}
      </div>
    </main>
  )
}
