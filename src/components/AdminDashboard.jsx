import { useState, useEffect, useCallback, useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import { getPublicAudioUrl } from "../lib/supabase"

function getToken() {
  return sessionStorage.getItem("admin_password") || ""
}

function formatDuration(s) {
  const sec = Math.max(0, Math.floor(s || 0))
  const m = Math.floor(sec / 60)
  return `${m}:${(sec % 60).toString().padStart(2, "0")}`
}

/* Lightweight browser probe for the real MP3 duration (downloads metadata headers only) */
function probeAudioDuration(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(0)
    const audio = new Audio()
    audio.preload = "metadata"
    let done = false
    const finish = (val) => {
      if (done) return
      done = true
      audio.src = ""
      resolve(val)
    }
    const timer = setTimeout(() => finish(0), 7000)
    audio.onloadedmetadata = () => {
      clearTimeout(timer)
      const d = Number.isFinite(audio.duration) && audio.duration > 1 ? Math.round(audio.duration) : 0
      finish(d)
    }
    audio.onerror = () => {
      clearTimeout(timer)
      finish(0)
    }
    audio.src = url
  })
}

/* Diagnose lyric completeness & timestamp calibration health for each song */
function diagnoseLyrics(song, effectiveDuration) {
  const lyrics = Array.isArray(song?.lyrics) ? song.lyrics : []
  const dur = Number(effectiveDuration || song?.duration) || 0

  if (lyrics.length === 0) {
    return { status: "missing", label: "缺少歌词", detail: "0 行", needsFix: true }
  }

  const times = lyrics.map((l) => Number(l.time) || 0)
  const maxTime = Math.max(...times)
  const nonZeroCount = times.filter((t) => t > 0).length

  if (nonZeroCount === 0) {
    return { status: "uncalibrated", label: "时间轴全为 0", detail: `${lyrics.length} 行未校准`, needsFix: true }
  }

  // Detect out-of-order timestamps
  for (let i = 1; i < times.length; i++) {
    if (times[i] < times[i - 1]) {
      return { status: "uncalibrated", label: "时间轴乱序", detail: `${lyrics.length} 行`, needsFix: true }
    }
  }

  // Detect stuck duplicate timestamp clusters (e.g., AI jammed multiple lines onto 1:06)
  const tsCounts = new Map()
  for (const t of times) {
    const key = Math.round(t)
    tsCounts.set(key, (tsCounts.get(key) || 0) + 1)
  }
  let maxCluster = 0
  let clusterSec = 0
  for (const [sec, cnt] of tsCounts.entries()) {
    if (cnt > maxCluster) {
      maxCluster = cnt
      clusterSec = sec
    }
  }
  if (maxCluster >= 6) {
    return {
      status: "uncalibrated",
      label: "时间戳卡死堆积",
      detail: `${maxCluster} 行挤在 ${formatDuration(clusterSec)}`,
      needsFix: true,
    }
  }

  // Detect overshoot: timestamps reaching or exceeding song duration (song ends before lyrics finish!)
  if (dur > 10 && maxTime >= dur - 0.5) {
    return {
      status: "uncalibrated",
      label: "时间轴超出歌长",
      detail: `${lyrics.length} 行 · 排至 ${formatDuration(maxTime)} / ${formatDuration(dur)}`,
      needsFix: true,
    }
  }

  // Detect truncated / incomplete lyrics (ends before 65% of song duration or very few lines)
  if (dur > 60 && maxTime < dur * 0.65) {
    return {
      status: "incomplete",
      label: "歌词疑似不完整",
      detail: `${lyrics.length} 行 · 仅至 ${formatDuration(maxTime)} / ${formatDuration(dur)}`,
      needsFix: true,
    }
  }

  if (lyrics.length < 8 && dur > 90) {
    return {
      status: "incomplete",
      label: "歌词行数偏少",
      detail: `仅 ${lyrics.length} 行`,
      needsFix: true,
    }
  }

  // Detect mechanical uniform spacing (e.g. rough uncalibrated +4s / +6s / +8s intervals)
  if (times.length >= 6) {
    const diffs = []
    for (let i = 1; i < times.length; i++) {
      const d = Number((times[i] - times[i - 1]).toFixed(1))
      if (d > 0) diffs.push(d)
    }
    const uniqueDiffs = new Set(diffs)
    const allWholeIntegers = times.every((t) => Number.isInteger(t))
    if (allWholeIntegers && uniqueDiffs.size <= 3 && diffs.length >= 8) {
      return {
        status: "uncalibrated",
        label: "疑似粗略等距",
        detail: `${lyrics.length} 行整秒估算`,
        needsFix: true,
      }
    }
  }

  return {
    status: "ok",
    label: "已校准",
    detail: `${lyrics.length} 行 · 至 ${formatDuration(maxTime)}`,
    needsFix: false,
  }
}

export default function AdminDashboard() {
  const [songs, setSongs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [deleteId, setDeleteId] = useState(null)
  const [includeBilingual, setIncludeBilingual] = useState(true)
  const [fixingId, setFixingId] = useState(null)
  const [batchProgress, setBatchProgress] = useState("")
  const [realDurations, setRealDurations] = useState({})
  const navigate = useNavigate()

  const fetchSongs = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const res = await fetch("/api/admin/songs", {
        headers: { Authorization: `Bearer ${getToken()}` },
      })
      if (res.status === 401) {
        sessionStorage.removeItem("admin_password")
        navigate("/admin")
        return
      }
      if (!res.ok) throw new Error("Failed to fetch")
      const data = await res.json()
      setSongs(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [navigate])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const res = await fetch("/api/admin/songs", {
          headers: { Authorization: `Bearer ${getToken()}` },
        })
        if (!active) return
        if (res.status === 401) {
          sessionStorage.removeItem("admin_password")
          navigate("/admin")
          return
        }
        if (!res.ok) throw new Error("Failed to fetch")
        const data = await res.json()
        if (active) setSongs(data)
      } catch (e) {
        if (active) setError(e.message)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, [navigate])

  // Silently probe real MP3 durations in the browser so stale DB durations (e.g. 5:19 vs 3:48) are immediately caught
  useEffect(() => {
    if (!songs.length) return
    let active = true
    ;(async () => {
      const entries = await Promise.all(
        songs.map(async (s) => {
          const url = getPublicAudioUrl(s.audio_path)
          const d = await probeAudioDuration(url)
          return [s.id, d]
        })
      )
      if (!active) return
      const next = {}
      for (const [id, d] of entries) {
        if (d > 0) next[id] = d
      }
      setRealDurations(next)
    })()
    return () => { active = false }
  }, [songs])

  const healthMap = useMemo(() => {
    const map = {}
    for (const s of songs) map[s.id] = diagnoseLyrics(s, realDurations[s.id] || s.duration)
    return map
  }, [songs, realDurations])

  const flaggedSongs = useMemo(
    () => songs.filter((s) => healthMap[s.id]?.needsFix),
    [songs, healthMap]
  )

  const mismatchedDurationSongs = useMemo(
    () =>
      songs.filter((s) => {
        const real = realDurations[s.id]
        return real > 0 && Math.abs(real - (Number(s.duration) || 0)) >= 1
      }),
    [songs, realDurations]
  )

  async function handleSyncRealDurations() {
    if (!mismatchedDurationSongs.length) return
    setError("")
    setNotice("")
    setBatchProgress(`正在同步修正 ${mismatchedDurationSongs.length} 首歌曲的真实音频时长...`)
    let fixed = 0
    try {
      for (const s of mismatchedDurationSongs) {
        const real = realDurations[s.id]
        const res = await fetch(`/api/admin/songs/${s.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify({ duration: real }),
        })
        if (res.ok) fixed++
      }
      await fetchSongs()
      setNotice(`已同步修正 ${fixed} 首歌曲的真实时长到数据库！`)
    } catch (e) {
      setError(`修正时长失败: ${e.message}`)
    } finally {
      setBatchProgress("")
    }
  }

  async function runAiFixForSong(song, mode = "complete") {
    const audioUrl = getPublicAudioUrl(song.audio_path)
    if (!audioUrl) throw new Error(`《${song.title}》缺少音频路径`)

    const effectiveDur = realDurations[song.id] || (await probeAudioDuration(audioUrl)) || song.duration
    const rawLyrics = (song.lyrics || []).map((l) => l.text).filter(Boolean).join("\n")
    const alignRes = await fetch("/api/admin/align-lyrics", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify({
        audioUrl,
        rawLyrics,
        mode,
        songTitle: song.title,
        duration: effectiveDur,
        includeBilingual,
      }),
    })
    const alignData = await alignRes.json().catch(() => ({}))
    if (!alignRes.ok) {
      throw new Error(`《${song.title}》${alignData.error || "AI 对齐失败"}`)
    }

    const finalDuration = alignData.detectedDuration || effectiveDur
    const updatePayload = { lyrics: alignData.lyrics }
    if (finalDuration > 5 && Math.abs(finalDuration - (Number(song.duration) || 0)) >= 1) {
      updatePayload.duration = finalDuration
    }

    const saveRes = await fetch(`/api/admin/songs/${song.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify(updatePayload),
    })
    if (!saveRes.ok) {
      const d = await saveRes.json().catch(() => ({}))
      throw new Error(`《${song.title}》保存失败: ${d.error || saveRes.status}`)
    }

    return {
      count: alignData.lyrics?.length || 0,
      maxTime:
        typeof alignData.maxTime === "number"
          ? alignData.maxTime
          : Math.max(0, ...(alignData.lyrics || []).map((l) => Number(l.time) || 0)),
      duration: finalDuration,
      durationCorrected: Boolean(updatePayload.duration),
      model: alignData.model || "Gemini",
      continued: Boolean(alignData.continued),
    }
  }

  async function handleFixSingle(song, mode = "complete") {
    setError("")
    setNotice("")
    setFixingId(song.id)
    try {
      const result = await runAiFixForSong(song, mode)
      const cov = result.duration
        ? ` · 覆盖至 ${formatDuration(result.maxTime)} / ${formatDuration(result.duration)}`
        : ` · 覆盖至 ${formatDuration(result.maxTime)}`
      const durNote = result.durationCorrected ? ` · 已修正真实歌长 ${formatDuration(result.duration)}` : ""
      setNotice(
        `《${song.title}》已完成 AI 听歌补全与时间轴校准（共 ${result.count} 行${cov}${durNote} · ${result.model}${result.continued ? " · 自动续写后半段" : ""}，已自动保存）`
      )
      await fetchSongs()
    } catch (e) {
      setError(e.message)
    } finally {
      setFixingId(null)
    }
  }

  async function handleBatchFixAll(targets) {
    if (!targets.length) return
    setError("")
    setNotice("")
    let successCount = 0
    const failures = []

    for (let i = 0; i < targets.length; i++) {
      const song = targets[i]
      setFixingId(song.id)
      setBatchProgress(`正在 AI 听歌补全并校准 (${i + 1}/${targets.length})：《${song.title}》...`)
      try {
        await runAiFixForSong(song, "complete")
        successCount++
      } catch (e) {
        failures.push(e.message)
      }
    }

    setFixingId(null)
    setBatchProgress("")
    await fetchSongs()

    if (failures.length > 0) {
      setError(`部分歌曲失败：${failures.join("；")}`)
    }
    if (successCount > 0) {
      setNotice(`已完成 ${successCount} 首歌曲的歌词补全与时间轴自动校准并保存！`)
    }
  }

  async function handleMove(id, direction) {
    try {
      const res = await fetch("/api/admin/songs/reorder", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ id, direction }),
      })
      if (!res.ok) throw new Error("Reorder failed")
      fetchSongs()
    } catch {
      setError("排序失败")
    }
  }

  async function handleDelete(id) {
    try {
      const res = await fetch(`/api/admin/songs/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      })
      if (!res.ok) throw new Error("Delete failed")
      setSongs((prev) => prev.filter((s) => s.id !== id))
      setDeleteId(null)
    } catch {
      setError("删除失败")
    }
  }

  const busy = Boolean(fixingId || batchProgress)

  return (
    <div className="min-h-screen bg-[#08080a] px-4 py-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <p className="font-mono-num text-[10px] tracking-[0.2em] uppercase text-white/35">
              AUDIOVERSE STUDIO
            </p>
            <h1 className="text-xl font-semibold text-white/95 tracking-tight">
              AudioVerse Admin
            </h1>
            <p className="font-mono-num text-white/35 text-xs mt-0.5">
              {songs.length} 首歌曲 · {flaggedSongs.length > 0 ? `${flaggedSongs.length} 首建议补全/校准歌词` : "全库歌词时间轴状态良好"}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.09] text-white/60 text-xs hover:text-white hover:bg-white/[0.08] transition"
            >
              查看网站
            </Link>
            <Link
              to="/admin/songs/new"
              className="px-4 py-2 rounded-xl bg-white text-black text-xs font-semibold tracking-wide hover:bg-white/90 transition"
            >
              + 添加歌曲
            </Link>
          </div>
        </div>

        {/* Full-Library Lyric Health & One-Click AI Batch Calibration Panel */}
        {songs.length > 0 && (
          <div className="mb-6 p-4 rounded-2xl bg-white/[0.025] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-medium text-white/90 flex items-center gap-2">
                <span>✨ 全库歌词健康巡检 &amp; AI 自动补全校准</span>
                {flaggedSongs.length > 0 && (
                  <span className="font-mono-num text-[10px] px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/25">
                    发现 {flaggedSongs.length} 首异常
                  </span>
                )}
              </div>
              <label className="flex items-center gap-1.5 text-[11px] text-white/50 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeBilingual}
                  onChange={(e) => setIncludeBilingual(e.target.checked)}
                  disabled={busy}
                  className="rounded border-white/25 bg-transparent accent-white"
                />
                外语歌曲自动补齐优雅中文双语译文
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {mismatchedDurationSongs.length > 0 && (
                <button
                  onClick={handleSyncRealDurations}
                  disabled={busy}
                  className="px-3 py-2 rounded-xl bg-sky-400/15 hover:bg-sky-400/25 border border-sky-400/30 text-sky-200 text-xs font-medium disabled:opacity-40 transition cursor-pointer"
                  title="检测到部分歌曲数据库中记录的时长与实际 MP3 文件不符，点击一键同步修正"
                >
                  🔧 修正真实时长 ({mismatchedDurationSongs.length} 首)
                </button>
              )}
              {flaggedSongs.length > 0 && (
                <button
                  onClick={() => handleBatchFixAll(flaggedSongs)}
                  disabled={busy}
                  className="px-3.5 py-2 rounded-xl bg-white text-black text-xs font-semibold hover:bg-white/90 disabled:opacity-40 transition cursor-pointer"
                >
                  {batchProgress ? "批量修复中..." : `✨ 一键修复全部异常 (${flaggedSongs.length} 首)`}
                </button>
              )}
              <button
                onClick={() => handleBatchFixAll(songs)}
                disabled={busy}
                className="px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white/75 text-xs disabled:opacity-40 transition cursor-pointer"
                title="对全部歌曲逐首重新听歌补全并精准校准时间轴"
              >
                全库 13 首重校
              </button>
            </div>
          </div>
        )}

        {batchProgress && (
          <div className="mb-4 px-4 py-3 bg-white/[0.06] border border-white/15 rounded-xl text-white/90 text-xs font-mono-num">
            {batchProgress}
          </div>
        )}
        {notice && (
          <div className="mb-4 px-4 py-3 bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-emerald-300 text-xs">
            {notice}
          </div>
        )}
        {error && (
          <div className="mb-4 px-4 py-3 bg-rose-500/10 border border-rose-500/25 rounded-xl text-rose-300 text-xs leading-relaxed">
            {error}
          </div>
        )}

        {/* Song list */}
        {loading ? (
          <div className="text-center py-20 text-white/30 text-xs font-mono-num">LOADING...</div>
        ) : songs.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-white/30 text-sm">还没有歌曲</p>
            <Link to="/admin/songs/new" className="text-white/70 text-xs hover:text-white mt-2 inline-block underline">
              添加第一首歌曲
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {songs.map((song, idx) => {
              const health = healthMap[song.id]
              const isFixingThis = fixingId === song.id
              const badgeClass =
                health?.status === "missing"
                  ? "bg-rose-500/15 text-rose-300 border-rose-500/25"
                  : health?.needsFix
                    ? "bg-amber-400/15 text-amber-300 border-amber-400/25"
                    : "bg-emerald-500/12 text-emerald-300 border-emerald-500/20"

              return (
                <div
                  key={song.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-3 bg-white/[0.025] border border-white/[0.06] rounded-2xl hover:bg-white/[0.045] transition"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono-num text-[10px] text-white/30">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <p className="text-white/90 text-sm font-medium truncate">{song.title}</p>
                      <span className={`font-mono-num text-[10px] px-2 py-0.5 rounded-full border ${badgeClass}`}>
                        {health?.label} · {health?.detail}
                      </span>
                    </div>
                    <p className="font-mono-num text-white/35 text-[11px] truncate mt-1">
                      {song.artist} · {song.genre} ·{" "}
                      {realDurations[song.id] && Math.abs(realDurations[song.id] - (Number(song.duration) || 0)) >= 1 ? (
                        <span className="text-sky-300">
                          真实时长 {formatDuration(realDurations[song.id])}（库中误记为 {formatDuration(song.duration)}）
                        </span>
                      ) : (
                        formatDuration(realDurations[song.id] || song.duration)
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* One-click AI complete & align button per song */}
                    <button
                      onClick={() => handleFixSingle(song, "complete")}
                      disabled={busy}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition cursor-pointer disabled:opacity-40 ${
                        health?.needsFix
                          ? "bg-amber-400/15 border-amber-400/35 text-amber-200 hover:bg-amber-400/25"
                          : "bg-white/[0.04] border-white/[0.08] text-white/55 hover:text-white hover:bg-white/[0.1]"
                      }`}
                      title="让 AI 完整听歌、补全缺失歌词并重新校准时间轴"
                    >
                      {isFixingThis ? "对齐中..." : health?.needsFix ? "✨ 补全校准" : "重校"}
                    </button>

                    {/* Up/Down arrows */}
                    <div className="flex flex-col gap-0.5 mx-0.5">
                      <button
                        onClick={() => handleMove(song.id, "up")}
                        disabled={busy}
                        className="w-5 h-5 flex items-center justify-center rounded bg-white/[0.04] border border-white/[0.06] text-white/35 hover:text-white/80 hover:bg-white/[0.1] transition cursor-pointer"
                      >
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="18,15 12,9 6,15" /></svg>
                      </button>
                      <button
                        onClick={() => handleMove(song.id, "down")}
                        disabled={busy}
                        className="w-5 h-5 flex items-center justify-center rounded bg-white/[0.04] border border-white/[0.06] text-white/35 hover:text-white/80 hover:bg-white/[0.1] transition cursor-pointer"
                      >
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6,9 12,15 18,9" /></svg>
                      </button>
                    </div>

                    <Link
                      to={`/admin/songs/${song.id}`}
                      className="px-2.5 py-1.5 rounded-lg text-white/70 bg-white/[0.04] border border-white/[0.08] hover:text-white hover:bg-white/[0.1] transition text-xs"
                    >
                      编辑
                    </Link>
                    <button
                      onClick={() => setDeleteId(song.id)}
                      disabled={busy}
                      className="px-2.5 py-1.5 rounded-lg text-rose-300/65 bg-white/[0.04] border border-white/[0.08] hover:text-rose-300 hover:bg-rose-500/15 hover:border-rose-500/25 transition text-xs cursor-pointer"
                    >
                      删除
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Delete confirmation modal */}
        {deleteId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
            <div className="bg-[#121216] border border-white/[0.1] rounded-2xl p-6 w-full max-w-sm">
              <p className="text-white/90 text-sm text-center mb-1">确认删除这首歌？</p>
              <p className="text-white/35 text-xs text-center mb-5">此操作不可撤销，MP3 文件也会被删除</p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteId(null)}
                  className="flex-1 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white/60 text-sm hover:bg-white/[0.1] transition cursor-pointer"
                >
                  取消
                </button>
                <button
                  onClick={() => handleDelete(deleteId)}
                  className="flex-1 py-2 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 text-sm font-medium hover:bg-rose-500/30 transition cursor-pointer"
                >
                  删除
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
