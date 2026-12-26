import { useState, useMemo } from "react"
import { Link } from "react-router-dom"
import { usePlayer } from "../context/PlayerContext"
import SongArtwork from "../artworks/covers"
import { formatTotalMinutes } from "../data/editorial"

function formatDate(iso) {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`
}

export default function AboutPage() {
  const { songs, openFullscreen, addComment, startRadio } = usePlayer()
  const [wishName, setWishName] = useState("")
  const [wishText, setWishText] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [submittedNotice, setSubmittedNotice] = useState("")

  const stats = useMemo(() => {
    const totalSec = songs.reduce((s, x) => s + (Number(x.duration) || 0), 0)
    const totalLikes = songs.reduce((s, x) => s + (Number(x.likeCount) || 0), 0)
    const totalComments = songs.reduce((s, x) => s + (x.comments?.length || 0), 0)
    return {
      tracks: songs.length,
      runtime: formatTotalMinutes(totalSec),
      likes: totalLikes,
      comments: totalComments,
    }
  }, [songs])

  // Aggregate real listener comments across all songs into a gallery postcard wall
  const postcards = useMemo(() => {
    const all = []
    songs.forEach((song, index) => {
      for (const c of song.comments || []) {
        all.push({
          id: c.id || `${song.id}-${c.created_at}-${all.length}`,
          author: c.author_name || "匿名听众",
          content: c.content || "",
          createdAt: c.created_at || "",
          song,
          songIndex: index,
        })
      }
    })
    return all.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
  }, [songs])

  async function handleWishSubmit(e) {
    e.preventDefault()
    if (!wishText.trim() || !songs.length) return
    setSubmitting(true)
    setSubmittedNotice("")
    try {
      // Persist wish cleanly into Supabase via the featured song's comment stream
      const targetSong = songs[0]
      await addComment?.(
        targetSong.id,
        wishName.trim() || "匿名点歌听众",
        `[点歌许愿] ${wishText.trim()}`
      )
      setWishText("")
      setSubmittedNotice("你的声音许愿已投递至留声墙，主理人会认真读到！")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-10 pt-9 sm:pt-12 pb-[calc(12rem+env(safe-area-inset-bottom))] space-y-14 sm:space-y-20">
      {/* Manifesto Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start pb-12 border-b border-white/[0.08]">
        <div className="lg:col-span-5">
          <p className="font-mono-num text-[10px] sm:text-[11px] tracking-[0.24em] uppercase text-white/40 mb-3">
            LABEL MANIFESTO · 厂牌宣言
          </p>
          <h1
            className="text-3xl sm:text-5xl font-light tracking-[0.14em] text-white/95 leading-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            AUDIOVERSE
            <span className="block text-lg sm:text-2xl text-white/45 tracking-[0.2em] mt-2">
              声之维度
            </span>
          </h1>
          <p className="mt-4 font-mono-num text-[11px] tracking-[0.18em] uppercase text-white/38">
            CURATED BY LINING · SYNTHESIZED WITH SUNO AI
          </p>
        </div>

        <div className="lg:col-span-7 space-y-4 text-sm sm:text-[15px] leading-relaxed text-white/62 font-light">
          <p>
            <strong className="text-white/92 font-medium">AUDIOVERSE（声之维度）</strong> 是一座面向 AI 时代的独立数字声音画廊。我们不把生成式音乐当作快消的背景噪音，而是将其视为一种全新的当代文学与视觉策展媒介。
          </p>
          <p>
            在这里，宫泽贤治、狄兰·托马斯、谷川俊太郎、叶芝、加缪与辛弃疾的字句被重新交给神经网络谱曲；每一首歌都配有独立设计的动态矢量封面与复古 Walkman 磁带机听觉舞台——希望你在算法喧嚣的时代里，依然能用一盘磁带的时间，安静地听完一首诗。
          </p>
          <div className="pt-3 flex flex-wrap items-center gap-3">
            <button
              onClick={startRadio}
              className="px-5 py-2.5 rounded-full bg-white text-black text-xs font-semibold tracking-wider hover:bg-white/90 transition cursor-pointer"
            >
              ● 开启漫游电台
            </button>
            <Link
              to="/issues"
              className="px-5 py-2.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/12 text-white/80 text-xs tracking-wider transition"
            >
              浏览声音特辑 →
            </Link>
          </div>
        </div>
      </section>

      {/* Architectural Archive Telemetry */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5">
        {[
          { label: "馆藏曲目", en: "CURATED TRACKS", value: String(stats.tracks).padStart(2, "0") },
          { label: "总计声景", en: "TOTAL RUNTIME",  value: stats.runtime },
          { label: "听众喜欢", en: "APPRECIATIONS",  value: String(stats.likes) },
          { label: "听众留声", en: "LISTENER NOTES", value: String(stats.comments) },
        ].map((item) => (
          <div
            key={item.en}
            className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.08] flex flex-col justify-between gap-3"
          >
            <span className="font-mono-num text-[10px] tracking-[0.18em] uppercase text-white/35">
              {item.en}
            </span>
            <div>
              <div
                className="text-2xl sm:text-3xl font-light text-white/95 font-mono-num"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {item.value}
              </div>
              <div className="text-xs text-white/45 mt-1">{item.label}</div>
            </div>
          </div>
        ))}
      </section>

      {/* Listener Postcards Wall + Song Wish Box */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left: Listener Postcard Wall */}
        <div className="lg:col-span-7 space-y-5">
          <div>
            <p className="font-mono-num text-[10px] tracking-[0.22em] uppercase text-white/38">
              LISTENER POSTCARDS · 全站听众留声墙
            </p>
            <h2 className="text-xl sm:text-2xl font-light text-white/95 mt-1.5">
              来自耳机的回响
            </h2>
          </div>

          {postcards.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-white/[0.12] bg-white/[0.015] text-center space-y-2">
              <p className="text-sm text-white/55">留声墙正在等待第一张明信片</p>
              <p className="text-xs text-white/35">
                你可以在任意歌曲的 Walkman 评论区留言，或在右侧投递想听的诗歌点歌许愿
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {postcards.slice(0, 12).map((card) => (
                <div
                  key={card.id}
                  onClick={() => openFullscreen(card.songIndex)}
                  className="group p-4 rounded-2xl bg-white/[0.025] hover:bg-white/[0.045] border border-white/[0.07] hover:border-white/[0.15] transition cursor-pointer flex items-start gap-3.5"
                >
                  <div className="w-11 h-11 rounded-lg overflow-hidden border border-white/10 shrink-0">
                    <SongArtwork song={card.song} index={card.songIndex} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-white/85 truncate">
                        {card.author}
                      </span>
                      <span className="font-mono-num text-[10px] text-white/32 shrink-0">
                        {formatDate(card.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs sm:text-[13px] text-white/70 leading-relaxed mt-1.5 break-words">
                      {card.content}
                    </p>
                    <p className="font-mono-num text-[10px] text-white/38 mt-2 group-hover:text-white/65 transition">
                      ♪ 留声于《{card.song.title}》 · 点击试听 →
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Song Wish / Request Box */}
        <div className="lg:col-span-5">
          <div className="p-6 rounded-2xl bg-white/[0.025] border border-white/[0.09] space-y-4 sticky top-8">
            <div>
              <p className="font-mono-num text-[10px] tracking-[0.22em] uppercase text-white/40">
                NEXT TAPE REQUEST · 点歌许愿台
              </p>
              <h3 className="text-lg font-light text-white/95 mt-1.5">
                下一首想听哪首诗？
              </h3>
              <p className="text-xs text-white/45 leading-relaxed mt-1.5">
                留下你喜欢的诗句、作家、电影对白或曲风灵感（例如“把海子的诗做成后摇”），也许它会成为 AUDIOVERSE 的下一盘磁带。
              </p>
            </div>

            <form onSubmit={handleWishSubmit} className="space-y-3">
              <input
                type="text"
                value={wishName}
                onChange={(e) => setWishName(e.target.value)}
                placeholder="你的署名（选填）"
                maxLength={24}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.09] text-xs text-white/85 placeholder:text-white/25 focus:outline-none focus:border-white/30 transition"
              />
              <textarea
                rows={4}
                value={wishText}
                onChange={(e) => setWishText(e.target.value)}
                placeholder="写下你想听被谱成歌的诗篇、主题或深夜此刻的感受..."
                maxLength={240}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.11] text-xs text-white/90 placeholder:text-white/40 focus:outline-none focus:border-white/35 transition resize-none leading-relaxed"
              />
              <div className="flex items-center justify-between text-[10px] font-mono-num px-0.5">
                <span className="text-white/42">署名最多 24 字 · 许愿内容最多 240 字</span>
                <span className={wishText.length >= 210 ? "text-amber-300" : "text-white/50"}>
                  {wishText.length} / 240
                </span>
              </div>
              {submittedNotice && (
                <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-3 py-2">
                  {submittedNotice}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting || !wishText.trim()}
                className="w-full py-2.5 rounded-xl bg-white text-black text-xs font-semibold tracking-wider hover:bg-white/90 disabled:opacity-35 transition cursor-pointer"
              >
                {submitting ? "投递中..." : "投递至声音许愿箱"}
              </button>
            </form>
          </div>
        </div>
      </section>
    </main>
  )
}
