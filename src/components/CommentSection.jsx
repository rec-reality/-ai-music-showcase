import { useState } from "react"

function timeAgo(dateStr) {
  const now = Date.now()
  const then = new Date(dateStr).getTime()
  const diff = Math.floor((now - then) / 1000)
  if (diff < 60) return "刚刚"
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`
  return `${Math.floor(diff / 86400)} 天前`
}

export default function CommentSection({ songId, comments = [], onAddComment }) {
  const [name, setName] = useState("")
  const [text, setText] = useState("")
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!text.trim() || !onAddComment) return
    setSubmitting(true)
    try {
      await onAddComment(songId, name.trim(), text.trim())
      setText("")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-1 overflow-y-auto min-h-0 pr-1 space-y-3 lyrics-scroll">
        {comments.length === 0 ? (
          <div className="text-center py-12">
            <p className="font-mono-num text-[11px] tracking-[0.2em] uppercase text-white/25">
              NO COMMENTS YET
            </p>
            <p className="text-white/35 text-xs mt-1.5">听完这首歌，写下你的第一句共鸣</p>
          </div>
        ) : (
          comments.map((c) => (
            <div
              key={c.id}
              className="bg-white/[0.04] border border-white/[0.07] rounded-2xl p-4 backdrop-blur-md"
            >
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-7 h-7 rounded-full bg-white/12 border border-white/15 flex items-center justify-center text-[11px] font-medium text-white/90 shrink-0">
                  {c.author_name?.[0] || "匿"}
                </div>
                <span className="text-xs text-white/85 font-medium truncate">
                  {c.author_name || "匿名听众"}
                </span>
                <span className="ml-auto font-mono-num text-[10px] text-white/30 shrink-0">
                  {timeAgo(c.created_at)}
                </span>
              </div>
              <p className="text-sm text-white/70 leading-relaxed pl-9">{c.content}</p>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSubmit} className="shrink-0 pt-3 mt-2 border-t border-white/[0.08] space-y-2">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="昵称（选填）"
            maxLength={20}
            className="flex-1 px-3.5 py-2 bg-white/[0.06] border border-white/[0.14] rounded-xl text-white/95 text-xs placeholder:text-white/55 focus:outline-none focus:border-white/40 transition-colors"
          />
          <span
            className={`font-mono-num text-[10px] shrink-0 ${
              text.length >= 260 ? "text-amber-300" : "text-white/55"
            }`}
          >
            {text.length} / 300
          </span>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="写下你的听感..."
            maxLength={300}
            className="flex-1 px-3.5 py-2 bg-white/[0.06] border border-white/[0.14] rounded-xl text-white/95 text-xs placeholder:text-white/55 focus:outline-none focus:border-white/40 transition-colors"
          />
          <button
            type="submit"
            disabled={!text.trim() || submitting}
            className="px-4 py-2 rounded-xl bg-white text-black text-xs font-semibold disabled:opacity-25 disabled:cursor-not-allowed hover:bg-white/90 transition shrink-0 cursor-pointer"
          >
            {submitting ? "..." : "发送"}
          </button>
        </div>
      </form>
    </div>
  )
}
