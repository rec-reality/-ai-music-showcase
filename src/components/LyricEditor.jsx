import { useState, useCallback, useRef, useEffect } from "react"

function getToken() {
  return sessionStorage.getItem("admin_password") || ""
}

function fmt(sec) {
  const s = Math.max(0, Number(sec) || 0)
  const m = Math.floor(s / 60)
  const r = (s % 60).toFixed(1).padStart(4, "0")
  return `${m}:${r}`
}

/* Parse standard .lrc [mm:ss.xx], legacy "12.5 text", or plain untimed lines */
function parseSmartLyrics(rawText = "") {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const parsed = []
  let hasTimestamps = false

  for (const line of lines) {
    // Skip LRC metadata headers like [ar:...], [ti:...], [al:...]
    if (/^\[(?:ar|ti|al|by|offset):/i.test(line)) continue

    // 1. Standard LRC format: [01:23.45] lyric text (supports multiple timestamps per line)
    const lrcMatches = [...line.matchAll(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g)]
    if (lrcMatches.length > 0) {
      const text = line.replace(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g, "").trim()
      if (!text) continue
      hasTimestamps = true
      for (const m of lrcMatches) {
        const min = Number(m[1])
        const sec = Number(m[2])
        const frac = m[3] ? Number(`0.${m[3]}`) : 0
        parsed.push({ time: Number((min * 60 + sec + frac).toFixed(1)), text })
      }
      continue
    }

    // 2. Legacy format: "36.5 lyric text"
    const numMatch = line.match(/^(\d+(?:\.\d+)?)\s+(.+)$/)
    if (numMatch) {
      hasTimestamps = true
      parsed.push({ time: Number(Number(numMatch[1]).toFixed(1)), text: numMatch[2].trim() })
      continue
    }

    // 3. Plain untimed lyric line
    parsed.push({ time: 0, text: line })
  }

  if (hasTimestamps) {
    parsed.sort((a, b) => a.time - b.time)
  }
  return { parsed, hasTimestamps }
}

export default function LyricEditor({
  lyrics = [],
  onChange,
  previewAudioUrl = "",
  ensureUploadedAudioUrl,
  songTitle = "",
  songDuration = 0,
  onDetectedDuration,
}) {
  const [bulkText, setBulkText] = useState("")
  const [showBulk, setShowBulk] = useState(false)
  const [includeBilingual, setIncludeBilingual] = useState(false)
  const [aligning, setAligning] = useState(false)
  const [alignNotice, setAlignNotice] = useState("")
  const [alignError, setAlignError] = useState("")

  // Built-in preview player + Tap-to-Sync spacebar calibration
  const audioRef = useRef(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [curTime, setCurTime] = useState(0)
  const [audioDuration, setAudioDuration] = useState(0)
  const [tapMode, setTapMode] = useState(false)
  const [tapCursor, setTapCursor] = useState(0)

  const effectiveDuration = audioDuration > 1 ? audioDuration : Number(songDuration) || 0

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const onTime = () => setCurTime(audio.currentTime)
    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)
    const onMeta = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 1) {
        const real = Math.round(audio.duration)
        setAudioDuration(real)
        if (Math.abs(real - (Number(songDuration) || 0)) >= 2) {
          onDetectedDuration?.(real)
        }
      }
    }
    audio.addEventListener("timeupdate", onTime)
    audio.addEventListener("play", onPlay)
    audio.addEventListener("pause", onPause)
    audio.addEventListener("loadedmetadata", onMeta)
    return () => {
      audio.removeEventListener("timeupdate", onTime)
      audio.removeEventListener("play", onPlay)
      audio.removeEventListener("pause", onPause)
      audio.removeEventListener("loadedmetadata", onMeta)
    }
  }, [previewAudioUrl, songDuration, onDetectedDuration])

  function updateLine(index, field, value) {
    const next = lyrics.map((l, i) => (i === index ? { ...l, [field]: value } : l))
    onChange(next)
  }

  function removeLine(index) {
    onChange(lyrics.filter((_, i) => i !== index))
  }

  function addLine() {
    onChange([...lyrics, { time: Number(curTime.toFixed(1)), text: "" }])
  }

  function shiftAll(delta) {
    const shifted = lyrics.map((l) => ({
      ...l,
      time: Math.max(0, Number(((Number(l.time) || 0) + delta).toFixed(1))),
    }))
    onChange(shifted)
  }

  function scaleAll(factor) {
    const scaled = lyrics.map((l) => ({
      ...l,
      time: Math.max(0, Number(((Number(l.time) || 0) * factor).toFixed(1))),
    }))
    onChange(scaled)
  }

  function fitToDuration() {
    if (!effectiveDuration || effectiveDuration <= 5 || lyrics.length === 0) return
    const maxT = Math.max(0, ...lyrics.map((l) => Number(l.time) || 0))
    if (maxT <= 0) return
    const targetEnd = Math.max(5, effectiveDuration - 4)
    const factor = targetEnd / maxT
    scaleAll(factor)
    setAlignNotice(`已按比例适配全曲时长，末行调整至 ${fmt(targetEnd)}，请试听确认后保存`)
  }

  const stampLineAtCurrent = useCallback((index) => {
    const t = Number((audioRef.current?.currentTime || curTime || 0).toFixed(1))
    const next = lyrics.map((l, i) => (i === index ? { ...l, time: t } : l))
    onChange(next)
    if (index + 1 < lyrics.length) {
      setTapCursor(index + 1)
    } else {
      setTapMode(false)
    }
  }, [curTime, lyrics, onChange])

  // Spacebar Tap-to-Sync listener when Tap Mode is active
  useEffect(() => {
    if (!tapMode) return
    const onKeyDown = (e) => {
      if (e.code === "Space") {
        e.preventDefault()
        if (tapCursor < lyrics.length) {
          stampLineAtCurrent(tapCursor)
        }
      } else if (e.code === "Escape") {
        setTapMode(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [tapMode, tapCursor, lyrics.length, stampLineAtCurrent])

  function handleBulkImport() {
    const { parsed } = parseSmartLyrics(bulkText)
    if (parsed.length > 0) {
      onChange(parsed)
      setBulkText("")
      setShowBulk(false)
      setAlignError("")
    }
  }

  function handleLrcFileUpload(e) {
    const f = e.target.files?.[0]
    if (!f) return
    const reader = new FileReader()
    reader.onload = () => {
      const content = String(reader.result || "")
      const { parsed } = parseSmartLyrics(content)
      if (parsed.length > 0) {
        onChange(parsed)
        setShowBulk(false)
        setAlignNotice(`已从 ${f.name} 导入 ${parsed.length} 行歌词`)
      }
    }
    reader.readAsText(f)
    e.target.value = ""
  }

  async function handleAutoAlign(mode = "align") {
    setAlignError("")
    setAlignNotice("")

    const rawSource = showBulk && bulkText.trim()
      ? bulkText.trim()
      : lyrics.map((l) => l.text).filter(Boolean).join("\n")

    if (mode === "align" && !rawSource) {
      setAlignError("请先粘贴歌词，或直接点击「✨ AI 听歌补全并校准」从音频自动识别完整歌词")
      return
    }

    setAligning(true)
    try {
      const publicUrl = await ensureUploadedAudioUrl?.()
      if (!publicUrl) {
        throw new Error("请先上传 MP3 音频文件后再使用云端 AI 对齐")
      }

      const res = await fetch("/api/admin/align-lyrics", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          audioUrl: publicUrl,
          rawLyrics: rawSource,
          mode,
          songTitle,
          duration: effectiveDuration,
          includeBilingual,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || "AI 自动对齐失败")
      }

      if (data.detectedDuration > 5) {
        setAudioDuration(data.detectedDuration)
        onDetectedDuration?.(data.detectedDuration)
      }

      onChange(data.lyrics || [])
      setBulkText("")
      setShowBulk(false)
      const maxT =
        typeof data.maxTime === "number"
          ? data.maxTime
          : Math.max(0, ...(data.lyrics || []).map((l) => Number(l.time) || 0))
      const displayDur = data.detectedDuration || effectiveDuration
      const covStr = displayDur > 0 ? ` · 覆盖至 ${fmt(maxT)} / ${fmt(displayDur)}` : ` · 覆盖至 ${fmt(maxT)}`
      setAlignNotice(
        mode === "complete"
          ? `已完成 AI 听歌补全与全曲校准（共 ${data.lyrics?.length || 0} 行${covStr} · ${data.model || "Gemini"}${data.continued ? " · 已自动续写后半段" : ""}），请点底部「保存并发布」入库`
          : `已完成 AI 精确对齐（${data.lyrics?.length || 0} 行${covStr} · ${data.model || "Gemini"}），可使用下方微调条复核`
      )
    } catch (err) {
      setAlignError(err.message || "AI 自动对齐失败")
    } finally {
      setAligning(false)
    }
  }

  return (
    <div className="space-y-3 p-4 rounded-2xl bg-white/[0.02] border border-white/[0.08]">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <label className="text-xs font-medium text-white/75 tracking-wider uppercase">
            歌词时间轴工作台
          </label>
          <span className="font-mono-num text-[10px] px-2 py-0.5 rounded-full bg-white/[0.06] text-white/50">
            {lyrics.length} 行
          </span>
          {lyrics.length > 0 && (() => {
            const maxT = Math.max(0, ...lyrics.map((l) => Number(l.time) || 0))
            const overshoot = effectiveDuration > 10 && maxT >= effectiveDuration - 0.5
            const incomplete = !overshoot && effectiveDuration > 60 && maxT < effectiveDuration * 0.65
            return (
              <>
                <span
                  className={`font-mono-num text-[10px] px-2 py-0.5 rounded-full border ${
                    overshoot
                      ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                      : incomplete
                        ? "bg-amber-400/15 text-amber-300 border-amber-400/25"
                        : "bg-emerald-500/12 text-emerald-300 border-emerald-500/20"
                  }`}
                >
                  {overshoot ? "超出歌长 · " : "覆盖至 "}
                  {fmt(maxT)}{effectiveDuration > 0 ? ` / ${fmt(effectiveDuration)}` : ""}
                </span>
                {overshoot && (
                  <button
                    type="button"
                    onClick={fitToDuration}
                    className="font-mono-num text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 transition cursor-pointer"
                  >
                    压缩适配歌长
                  </button>
                )}
              </>
            )
          })()}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-[11px] text-white/70 cursor-pointer transition">
            导入 .lrc
            <input type="file" accept=".lrc,.txt" className="hidden" onChange={handleLrcFileUpload} />
          </label>
          <button
            type="button"
            onClick={() => setShowBulk((v) => !v)}
            className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-[11px] text-white/75 transition cursor-pointer"
          >
            {showBulk ? "返回逐行视图" : "批量粘贴 / 纯文本"}
          </button>
        </div>
      </div>

      {/* AI Auto-Align Action Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-white/[0.03] border border-white/[0.07]">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => handleAutoAlign("complete")}
            disabled={aligning}
            className="px-3.5 py-1.5 rounded-lg bg-white text-black text-xs font-semibold hover:bg-white/90 disabled:opacity-40 transition cursor-pointer"
          >
            {aligning ? "正在听歌处理中..." : "✨ AI 听歌补全并校准"}
          </button>
          <button
            type="button"
            onClick={() => handleAutoAlign("align")}
            disabled={aligning}
            className="px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/12 text-white/85 text-xs font-medium disabled:opacity-40 transition cursor-pointer"
          >
            仅对齐现有歌词
          </button>
          <label className="flex items-center gap-1.5 text-[11px] text-white/60 cursor-pointer select-none ml-1">
            <input
              type="checkbox"
              checked={includeBilingual}
              onChange={(e) => setIncludeBilingual(e.target.checked)}
              className="rounded border-white/25 bg-transparent accent-white"
            />
            外语顺手补中文双语
          </label>
        </div>
      </div>

      {alignNotice && (
        <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs">
          {alignNotice}
        </div>
      )}
      {alignError && (
        <div className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs leading-relaxed">
          {alignError}
        </div>
      )}

      {/* Built-in Audio Preview + Tap-to-Sync + Global Offset Fine-Tuning */}
      {previewAudioUrl && !showBulk && (
        <div className="p-3 rounded-xl bg-black/30 border border-white/[0.07] space-y-2.5">
          <audio ref={audioRef} src={previewAudioUrl} controls className="w-full h-8 opacity-90" />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const nextMode = !tapMode
                  setTapMode(nextMode)
                  if (nextMode) {
                    setTapCursor(0)
                    audioRef.current?.play().catch(() => {})
                  }
                }}
                className={`px-3 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer ${
                  tapMode
                    ? "bg-amber-400 text-black border-amber-300"
                    : "bg-white/[0.06] text-white/80 border-white/10 hover:bg-white/[0.12]"
                }`}
              >
                {tapMode ? `打点中：按空格标记第 ${tapCursor + 1} 行 (Esc 退出)` : "⌨️ 边听边按空格一键打点"}
              </button>
              {tapMode && tapCursor < lyrics.length && (
                <button
                  type="button"
                  onClick={() => stampLineAtCurrent(tapCursor)}
                  className="px-2.5 py-1 rounded-lg bg-white text-black text-[11px] font-semibold cursor-pointer"
                >
                  标记此句 ({fmt(curTime)})
                </button>
              )}
            </div>

            {lyrics.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 font-mono-num text-[10px]">
                <span className="text-white/35 mr-1">平移:</span>
                {[-2, -0.5, 0.5, 2].map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => shiftAll(delta)}
                    className="px-2 py-0.5 rounded bg-white/[0.06] hover:bg-white/[0.14] text-white/75 transition cursor-pointer"
                  >
                    {delta > 0 ? `+${delta}s` : `${delta}s`}
                  </button>
                ))}
                <span className="text-white/35 ml-2 mr-1">速率:</span>
                {[
                  { f: 0.96, label: "更快" },
                  { f: 1.04, label: "更慢" },
                ].map((opt) => (
                  <button
                    key={opt.f}
                    type="button"
                    onClick={() => scaleAll(opt.f)}
                    className="px-2 py-0.5 rounded bg-white/[0.06] hover:bg-white/[0.14] text-white/75 transition cursor-pointer"
                    title={`按 ×${opt.f} 比例缩放全部时间戳`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bulk Paste Mode vs Line-by-Line Studio */}
      {showBulk ? (
        <div className="space-y-2">
          <p className="text-[11px] text-white/40">
            支持粘贴标准 <code className="text-white/70">[01:23.45] 歌词</code>、旧格式 <code className="text-white/70">36 歌词</code>，或直接粘贴**纯文本歌词**后点上方「AI 自动对齐」。双语请用 <code className="text-white/70">原文 / 译文</code>。
          </p>
          <textarea
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={"雨ニモマケズ 風ニモマケズ / 不畏风雨 也不畏风\n雪ニモ夏ノ暑サニモマケヌ / 亦不畏冬雪与夏日的酷暑"}
            rows={10}
            className="w-full px-3.5 py-2.5 bg-white/[0.04] border border-white/[0.1] rounded-xl text-white/85 text-xs placeholder:text-white/20 focus:outline-none focus:border-white/30 transition resize-y font-mono-num leading-relaxed"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleBulkImport}
              disabled={!bulkText.trim()}
              className="flex-1 py-2 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-white text-xs font-medium disabled:opacity-25 transition cursor-pointer"
            >
              解析并填入列表
            </button>
            <button
              type="button"
              onClick={() => { setShowBulk(false); setBulkText("") }}
              className="px-4 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white/45 text-xs hover:text-white/80 transition cursor-pointer"
            >
              取消
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1 lyrics-scroll">
            {lyrics.map((line, i) => {
              const isTapTarget = tapMode && i === tapCursor
              return (
                <div
                  key={i}
                  className={`flex items-center gap-2 group rounded-lg px-1.5 py-1 transition ${
                    isTapTarget ? "bg-amber-400/15 ring-1 ring-amber-400/40" : ""
                  }`}
                >
                  <span className="font-mono-num text-[10px] text-white/25 w-5 text-right shrink-0">
                    {i + 1}
                  </span>
                  <input
                    type="number"
                    value={line.time}
                    onChange={(e) => updateLine(i, "time", e.target.value)}
                    placeholder="秒"
                    step="0.1"
                    min="0"
                    className="w-16 px-2 py-1.5 bg-white/[0.05] border border-white/[0.09] rounded-lg text-white/80 font-mono-num text-xs focus:outline-none focus:border-white/30 shrink-0"
                  />
                  <input
                    type="text"
                    value={line.text}
                    onChange={(e) => updateLine(i, "text", e.target.value)}
                    placeholder="歌词文本（双语用 / 分隔）"
                    className="flex-1 px-3 py-1.5 bg-white/[0.05] border border-white/[0.09] rounded-lg text-white/85 text-xs placeholder:text-white/20 focus:outline-none focus:border-white/30"
                  />
                  {previewAudioUrl && (
                    <button
                      type="button"
                      onClick={() => stampLineAtCurrent(i)}
                      className="shrink-0 px-2 py-1 rounded bg-white/[0.06] hover:bg-white/15 font-mono-num text-[10px] text-white/60 hover:text-white transition cursor-pointer"
                      title={`设为当前试听时间 (${fmt(curTime)})`}
                    >
                      打点
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeLine(i)}
                    className="shrink-0 text-white/20 hover:text-rose-400 transition p-1 cursor-pointer"
                    title="删除此行"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              )
            })}
          </div>

          <button
            type="button"
            onClick={addLine}
            className="w-full py-2 rounded-xl border border-dashed border-white/[0.12] text-white/40 text-xs hover:border-white/30 hover:text-white/75 transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            添加歌词行 {isPlaying ? `（当前 ${fmt(curTime)}）` : ""}
          </button>
        </>
      )}
    </div>
  )
}
