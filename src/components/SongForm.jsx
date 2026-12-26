import { useState, useEffect, useRef, useMemo } from "react"
import { useNavigate, useParams, Link } from "react-router-dom"
import LyricEditor from "./LyricEditor"
import SongArtwork from "../artworks/covers"
import { ARTWORK_PRESETS, getArtworkPresetKey } from "../artworks/themes"
import { getPublicAudioUrl } from "../lib/supabase"

function getToken() {
  return sessionStorage.getItem("admin_password") || ""
}

const DEFAULT_COVER = "preset:auto"
const DEFAULT_COLOR = "#e8c85a"

/* Extract exact audio duration + 84-bar real waveform peaks right in the browser */
async function analyzeAudioFile(file) {
  const arrayBuffer = await file.arrayBuffer()
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  const ctx = new AudioCtx()
  try {
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer)
    const duration = Math.round(audioBuffer.duration)
    const channelData = audioBuffer.getChannelData(0)
    const bars = 84
    const blockSize = Math.floor(channelData.length / bars)
    const rawPeaks = []
    let maxAmp = 0.001

    for (let i = 0; i < bars; i++) {
      const start = i * blockSize
      let sumSq = 0
      const step = Math.max(1, Math.floor(blockSize / 256))
      let samples = 0
      for (let j = 0; j < blockSize; j += step) {
        const v = channelData[start + j] || 0
        sumSq += v * v
        samples++
      }
      const rms = Math.sqrt(sumSq / Math.max(1, samples))
      if (rms > maxAmp) maxAmp = rms
      rawPeaks.push(rms)
    }

    const peaks = rawPeaks.map((v) =>
      Number(Math.max(0.14, Math.min(1, v / maxAmp)).toFixed(3))
    )
    return { duration, peaks }
  } finally {
    ctx.close?.().catch(() => {})
  }
}

export default function SongForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const fileRef = useRef(null)

  const [form, setForm] = useState({
    title: "",
    artist: "LINING&SUNO AI",
    genre: "",
    duration: 0,
    audio_path: "",
    cover: DEFAULT_COVER,
    color: DEFAULT_COLOR,
    peaks: null,
    bpm: "",
    musical_key: "",
    concept: "",
    prompt: "",
  })
  const [lyrics, setLyrics] = useState([])
  const [file, setFile] = useState(null)
  const [localBlobUrl, setLocalBlobUrl] = useState("")
  const [analyzing, setAnalyzing] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [fetching, setFetching] = useState(isEdit)

  useEffect(() => {
    return () => {
      if (localBlobUrl) URL.revokeObjectURL(localBlobUrl)
    }
  }, [localBlobUrl])

  // Fetch song for edit mode
  useEffect(() => {
    if (!isEdit) return
    async function load() {
      try {
        const res = await fetch("/api/admin/songs", {
          headers: { Authorization: `Bearer ${getToken()}` },
        })
        if (res.status === 401) {
          sessionStorage.removeItem("admin_password")
          navigate("/admin")
          return
        }
        const all = await res.json()
        const song = all.find((s) => s.id === id)
        if (!song) {
          setError("歌曲未找到")
          setFetching(false)
          return
        }
        setForm({
          title: song.title || "",
          artist: song.artist || "",
          genre: song.genre || "",
          duration: song.duration || 0,
          audio_path: song.audio_path || "",
          cover: song.cover || DEFAULT_COVER,
          color: song.color || DEFAULT_COLOR,
          peaks: song.peaks || null,
          bpm: song.bpm || "",
          musical_key: song.musical_key || "",
          concept: song.concept || "",
          prompt: song.prompt || "",
        })
        setLyrics((song.lyrics || []).map((l) => ({ time: Number(l.time), text: l.text })))
      } catch {
        setError("加载失败")
      } finally {
        setFetching(false)
      }
    }
    load()
  }, [id, isEdit, navigate])

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSelectAudioFile(selectedFile) {
    if (!selectedFile) return
    setFile(selectedFile)
    updateField("audio_path", "")

    if (localBlobUrl) URL.revokeObjectURL(localBlobUrl)
    setLocalBlobUrl(URL.createObjectURL(selectedFile))

    // Auto-fill title if blank
    if (!form.title) {
      const baseTitle = selectedFile.name.replace(/\.[^/.]+$/, "")
      updateField("title", baseTitle)
    }

    // Auto-extract real duration + 84-point waveform peaks in browser
    setAnalyzing(true)
    try {
      const { duration, peaks } = await analyzeAudioFile(selectedFile)
      setForm((prev) => ({
        ...prev,
        duration: duration || prev.duration,
        peaks,
      }))
    } catch {
      // Fallback: read duration from lightweight Audio element
      const audio = new Audio(URL.createObjectURL(selectedFile))
      audio.addEventListener("loadedmetadata", () => {
        if (Number.isFinite(audio.duration)) {
          updateField("duration", Math.round(audio.duration))
        }
      })
    } finally {
      setAnalyzing(false)
    }
  }

  /* Returns uploaded storage path directly to prevent stale React state closure bug! */
  async function handleUpload() {
    if (!file) return form.audio_path
    setUploading(true)
    setError("")

    try {
      const urlRes = await fetch("/api/admin/upload-url", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ filename: file.name }),
      })
      if (!urlRes.ok) {
        const d = await urlRes.json().catch(() => ({}))
        throw new Error(d.error || "获取上传链接失败")
      }
      const { signedUrl, path: filePath } = await urlRes.json()

      const uploadRes = await fetch(signedUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "audio/mpeg" },
        body: file,
      })
      if (!uploadRes.ok) throw new Error("上传文件失败")

      updateField("audio_path", filePath)
      return filePath
    } catch (e) {
      setError(e.message)
      return ""
    } finally {
      setUploading(false)
    }
  }

  async function ensureUploadedAudioUrl() {
    let path = form.audio_path
    if (!path && file) {
      path = await handleUpload()
    }
    if (!path) return ""
    return getPublicAudioUrl(path)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.title || !form.artist || !form.genre || !form.duration) {
      setError("请填写标题、艺人、风格与时长")
      return
    }
    if (!isEdit && !form.audio_path && !file) {
      setError("请上传 MP3 文件")
      return
    }

    let resolvedAudioPath = form.audio_path
    if (file && !resolvedAudioPath) {
      resolvedAudioPath = await handleUpload()
      if (!resolvedAudioPath) return
    }

    setSaving(true)
    setError("")

    const body = {
      ...form,
      audio_path: resolvedAudioPath,
      duration: Math.round(Number(form.duration)),
      bpm: form.bpm ? Number(form.bpm) : undefined,
      lyrics,
    }

    try {
      const url = isEdit ? `/api/admin/songs/${id}` : "/api/admin/songs"
      const method = isEdit ? "PUT" : "POST"
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(body),
      })
      if (res.status === 401) {
        sessionStorage.removeItem("admin_password")
        navigate("/admin")
        return
      }
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        throw new Error(d.error || "保存失败")
      }
      navigate("/admin/dashboard")
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const previewSongObj = useMemo(() => ({
    id: id || "preview",
    title: form.title || "新曲预览",
    genre: form.genre || "AI MUSIC",
    cover: form.cover,
    color: form.color,
  }), [id, form.title, form.genre, form.cover, form.color])

  const previewAudioUrl = localBlobUrl || (form.audio_path ? getPublicAudioUrl(form.audio_path) : "")
  const selectedPreset = getArtworkPresetKey(previewSongObj)

  if (fetching) {
    return (
      <div className="min-h-screen bg-[#08080a] flex items-center justify-center">
        <p className="text-white/30 text-sm font-mono-num">LOADING...</p>
      </div>
    )
  }

  const inputClass =
    "w-full px-3.5 py-2 bg-white/[0.04] border border-white/[0.1] rounded-xl text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-white/35 transition-colors"

  return (
    <div className="min-h-screen bg-[#08080a] px-4 py-7">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link
            to="/admin/dashboard"
            className="p-2 rounded-full bg-white/[0.05] text-white/50 hover:text-white hover:bg-white/10 transition"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="15,18 9,12 15,6" />
            </svg>
          </Link>
          <div>
            <p className="font-mono-num text-[10px] tracking-[0.2em] uppercase text-white/35">
              AUDIOVERSE STUDIO
            </p>
            <h1 className="text-xl font-semibold text-white/95 tracking-tight">
              {isEdit ? "编辑曲目与时间轴" : "上传新曲目"}
            </h1>
          </div>
        </div>

        {error && (
          <div className="mb-6 px-4 py-3 bg-rose-500/10 border border-rose-500/25 rounded-xl text-rose-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-7">
          {/* Step 1: Audio Upload + Auto Duration & Waveform Extraction */}
          <div>
            <label className="text-xs text-white/50 mb-2 block">
              1. 上传音频文件 (MP3) {!isEdit && "*"}
              {form.audio_path && (
                <span className="text-emerald-400/80 ml-2 font-mono-num">已入库: {form.audio_path}</span>
              )}
            </label>
            <div
              className="relative border border-dashed border-white/[0.14] rounded-2xl p-6 text-center bg-white/[0.02] hover:border-white/35 transition cursor-pointer"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                const f = e.dataTransfer.files?.[0]
                if (f && f.type.startsWith("audio/")) handleSelectAudioFile(f)
              }}
            >
              <input
                ref={fileRef}
                type="file"
                accept="audio/mpeg,audio/mp3,audio/*"
                className="hidden"
                onChange={(e) => handleSelectAudioFile(e.target.files?.[0])}
              />

              {file ? (
                <div className="text-sm text-white/80">
                  <p className="font-medium">{file.name}</p>
                  <p className="font-mono-num text-white/40 text-xs mt-1">
                    {(file.size / (1024 * 1024)).toFixed(1)} MB
                    {analyzing ? " · 正在提取时长与声波..." : form.peaks ? ` · 已自动提取 ${form.duration}s 真实波形` : ""}
                  </p>
                  {!form.audio_path && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleUpload() }}
                      disabled={uploading}
                      className="mt-3 px-4 py-1.5 rounded-lg bg-white text-black text-xs font-semibold hover:bg-white/90 disabled:opacity-40 transition cursor-pointer"
                    >
                      {uploading ? "上传中..." : "立即上传至云端"}
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-white/35 text-sm">
                  拖拽 MP3 文件到此处，或点击选择（将自动识别时长与真实波形）
                </p>
              )}
            </div>
          </div>

          {/* Step 2: Core Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-white/45 mb-1.5 block">曲目标题 *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => updateField("title", e.target.value)}
                className={inputClass}
                placeholder="例如：不畏风雨"
              />
            </div>
            <div>
              <label className="text-xs text-white/45 mb-1.5 block">艺人 / 厂牌 *</label>
              <input
                type="text"
                value={form.artist}
                onChange={(e) => updateField("artist", e.target.value)}
                className={inputClass}
                placeholder="LINING&SUNO AI"
              />
            </div>
            <div>
              <label className="text-xs text-white/45 mb-1.5 block">曲风分类 *</label>
              <input
                type="text"
                value={form.genre}
                onChange={(e) => updateField("genre", e.target.value)}
                className={inputClass}
                placeholder="如：日本民谣 / HIPHOP / 香颂民谣"
              />
            </div>
            <div>
              <label className="text-xs text-white/45 mb-1.5 block">时长（秒，选文件自动填）*</label>
              <input
                type="number"
                value={form.duration}
                onChange={(e) => updateField("duration", e.target.value)}
                className={`${inputClass} font-mono-num`}
                placeholder="240"
                min="1"
              />
            </div>
          </div>

          {/* Step 3: Generative Vector Artwork Preset & Theme Color */}
          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.08] space-y-4">
            <div className="flex flex-col sm:flex-row gap-5 items-start">
              <div className="w-28 h-28 rounded-xl overflow-hidden border border-white/15 shrink-0">
                <SongArtwork song={previewSongObj} index={0} />
              </div>
              <div className="flex-1 min-w-0 space-y-3 w-full">
                <div className="flex items-center justify-between gap-3">
                  <label className="text-xs font-medium text-white/75">动态矢量封面母版</label>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-white/40">主题色</span>
                    <input
                      type="color"
                      value={form.color}
                      onChange={(e) => updateField("color", e.target.value)}
                      className="w-7 h-7 rounded-md border border-white/15 bg-transparent cursor-pointer"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ARTWORK_PRESETS.map((p) => {
                    const active = selectedPreset === p.key
                    return (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => updateField("cover", `preset:${p.key}`)}
                        className={`px-2.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                          active
                            ? "bg-white text-black border-white font-medium"
                            : "bg-white/[0.03] text-white/65 border-white/[0.08] hover:border-white/25"
                        }`}
                      >
                        <div className="text-xs">{p.label}</div>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Step 4: Optional AI Liner Notes (Shown in Walkman Stage "内页") */}
          <details className="rounded-2xl bg-white/[0.02] border border-white/[0.08] p-4">
            <summary className="text-xs font-medium text-white/65 cursor-pointer select-none">
              唱片内页扩展信息（选填：BPM / 调性 / 创作理念 / AI Prompt）
            </summary>
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-white/40 mb-1.5 block">BPM</label>
                  <input
                    type="number"
                    value={form.bpm}
                    onChange={(e) => updateField("bpm", e.target.value)}
                    className={`${inputClass} font-mono-num`}
                    placeholder="例如：84"
                  />
                </div>
                <div>
                  <label className="text-xs text-white/40 mb-1.5 block">调性 (Key)</label>
                  <input
                    type="text"
                    value={form.musical_key}
                    onChange={(e) => updateField("musical_key", e.target.value)}
                    className={inputClass}
                    placeholder="例如：F# Minor"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-white/40 mb-1.5 block">创作理念（唱片内页导语）</label>
                <textarea
                  rows={2}
                  value={form.concept}
                  onChange={(e) => updateField("concept", e.target.value)}
                  className={inputClass}
                  placeholder="介绍这首歌的灵感、诗意或声音质感..."
                />
              </div>
              <div>
                <label className="text-xs text-white/40 mb-1.5 block">Suno / AI Prompt</label>
                <textarea
                  rows={2}
                  value={form.prompt}
                  onChange={(e) => updateField("prompt", e.target.value)}
                  className={`${inputClass} font-mono-num text-xs`}
                  placeholder="Japanese indie folk ballad, warm acoustic fingerpicking..."
                />
              </div>
            </div>
          </details>

          {/* Step 5: Smart Lyric Studio (AI Complete + Align + Tap-to-Sync + LRC) */}
          <LyricEditor
            lyrics={lyrics}
            onChange={setLyrics}
            previewAudioUrl={previewAudioUrl}
            ensureUploadedAudioUrl={ensureUploadedAudioUrl}
            songTitle={form.title}
            songDuration={Number(form.duration) || 0}
            onDetectedDuration={(realDur) => {
              setForm((prev) =>
                Math.abs(realDur - (Number(prev.duration) || 0)) >= 2
                  ? { ...prev, duration: realDur }
                  : prev
              )
            }}
          />

          {/* Actions */}
          <div className="flex gap-3 pt-2 pb-10">
            <Link
              to="/admin/dashboard"
              className="flex-1 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-white/55 text-sm text-center hover:bg-white/[0.08] transition"
            >
              取消
            </Link>
            <button
              type="submit"
              disabled={saving || uploading}
              className="flex-1 py-3 rounded-xl bg-white text-black text-sm font-semibold tracking-wide hover:bg-white/90 disabled:opacity-35 transition cursor-pointer"
            >
              {saving ? "保存中..." : "保存并发布"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
