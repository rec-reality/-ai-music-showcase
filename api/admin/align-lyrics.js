export const config = {
  maxDuration: 60,
}

function auth(req) {
  const header = req.headers.authorization || ""
  const token = header.startsWith("Bearer ") ? header.slice(7) : ""
  return token === process.env.ADMIN_PASSWORD
}

function fmtMMSS(sec) {
  const s = Math.max(0, Number(sec) || 0)
  const m = Math.floor(s / 60)
  const r = Math.floor(s % 60)
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`
}

function parseTimestampToSeconds(val) {
  if (typeof val === "number" && Number.isFinite(val)) {
    return Math.max(0, Number(val.toFixed(1)))
  }
  const str = String(val ?? "").trim()
  if (!str) return 0

  // Handle HH:MM:SS.d or MM:SS.d
  const parts = str.replace(/^\[|\]$/g, "").split(":")
  if (parts.length === 2) {
    const min = Number(parts[0])
    const sec = Number(parts[1])
    if (Number.isFinite(min) && Number.isFinite(sec)) {
      return Math.max(0, Number((min * 60 + sec).toFixed(1)))
    }
  } else if (parts.length === 3) {
    const hr = Number(parts[0])
    const min = Number(parts[1])
    const sec = Number(parts[2])
    if (Number.isFinite(hr) && Number.isFinite(min) && Number.isFinite(sec)) {
      return Math.max(0, Number((hr * 3600 + min * 60 + sec).toFixed(1)))
    }
  }

  const num = Number(str)
  return Number.isFinite(num) ? Math.max(0, Number(num.toFixed(1))) : 0
}

function normalizeLyrics(rawLyrics = "") {
  return String(rawLyrics)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const lrcStripped = line.replace(/^\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*/, "")
      return lrcStripped.replace(/^\d+(?:\.\d+)?\s+/, "").trim()
    })
    .filter(Boolean)
}

function extractJsonText(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts || []
  // Skip thinking parts if a reasoning-capable model returns them
  const primary = parts.find((p) => !p.thought && typeof p.text === "string" && p.text.trim())
  const raw = (primary?.text || parts.map((p) => p.text || "").join("")).trim()
  return raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim()
}

function sanitizeItems(rawList, duration = 0) {
  const cap = duration > 0 ? duration + 3 : Infinity
  const cleaned = (Array.isArray(rawList) ? rawList : [])
    .filter((item) => item && typeof item.text === "string" && item.text.trim())
    .map((item) => {
      const rawTs = item.timestamp !== undefined ? item.timestamp : item.time
      const sec = Math.min(cap, parseTimestampToSeconds(rawTs))
      return {
        time: Math.max(0, Number(sec.toFixed(1))),
        text: item.text.trim(),
      }
    })
    .sort((a, b) => a.time - b.time)

  // De-duplicate exact (time, text) pairs
  const deduped = []
  for (const row of cleaned) {
    const prev = deduped[deduped.length - 1]
    if (prev && Math.abs(prev.time - row.time) < 0.2 && prev.text === row.text) continue
    deduped.push(row)
  }
  return deduped
}

async function callGeminiWithFallback({ apiKey, candidateModels, mimeType, base64Audio, prompt }) {
  let lastStatus = 502
  let lastModel = candidateModels[0]
  let lastErrText = ""

  for (const candidate of candidateModels) {
    lastModel = candidate
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${candidate}:generateContent?key=${encodeURIComponent(apiKey)}`
    const attempt = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { inline_data: { mime_type: mimeType, data: base64Audio } },
              { text: prompt },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 16384,
          responseMimeType: "application/json",
        },
      }),
    })

    if (attempt.ok) {
      const payload = await attempt.json()
      return { ok: true, payload, model: candidate }
    }

    lastStatus = attempt.status
    lastErrText = await attempt.text().catch(() => "")

    // Fall back to next candidate model on 404 (not found/deprecated), 429 (quota), 503 (overloaded)
    if (![404, 429, 503].includes(attempt.status)) {
      return { ok: false, status: attempt.status, model: candidate, errText: lastErrText }
    }
  }

  return { ok: false, status: lastStatus, model: lastModel, errText: lastErrText }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" })
  if (!auth(req)) return res.status(401).json({ error: "Unauthorized" })

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return res.status(503).json({
      error: "尚未在 Vercel 环境变量中配置 GEMINI_API_KEY（可在 Google AI Studio 免费获取）。你也可以直接使用下方的「边听边按空格打点」免费校准时间轴。",
    })
  }

  const {
    audioUrl,
    rawLyrics = "",
    mode = "align", // "align" (preserve exact lines) | "complete" (transcribe missing parts + full calibration)
    songTitle = "",
    duration = 0,
    includeBilingual = false,
  } = req.body || {}

  if (!audioUrl) return res.status(400).json({ error: "请先上传 MP3 音频文件后再执行 AI 对齐" })

  const cleanLines = normalizeLyrics(rawLyrics)
  if (mode === "align" && cleanLines.length === 0) {
    return res.status(400).json({ error: "纯对齐模式需要先输入歌词，或切换为「AI 听歌补全并校准」模式" })
  }

  const durNum = Math.max(0, Number(duration) || 0)

  try {
    // 1. Fetch uploaded audio from Supabase public storage URL
    const audioRes = await fetch(audioUrl)
    if (!audioRes.ok) {
      return res.status(400).json({ error: `无法读取音频文件 (HTTP ${audioRes.status})` })
    }
    const contentType = (audioRes.headers.get("content-type") || "audio/mpeg").split(";")[0]
    const arrayBuffer = await audioRes.arrayBuffer()
    const sizeMB = arrayBuffer.byteLength / (1024 * 1024)
    if (sizeMB > 18) {
      return res.status(413).json({ error: `音频文件过大 (${sizeMB.toFixed(1)} MB)，请压缩至 18MB 以内再进行云端对齐` })
    }

    const base64Audio = Buffer.from(arrayBuffer).toString("base64")

    const bilingualInstruction = includeBilingual
      ? `For any lyric line sung in English, Japanese, French, or another non-Chinese language that is NOT already bilingual (no " / " or " | "), format it as "<original sung line> / <concise natural Simplified Chinese translation>". If the song is already sung in Chinese, keep it in Chinese only (do not duplicate).`
      : `Keep each line in its original sung language (or preserve existing "original / translation" bilingual formatting if already present).`

    const durationHint = durNum > 0 ? `${fmtMMSS(durNum)} (${Math.round(durNum)} seconds)` : "the full audio length"

    let prompt = ""
    if (mode === "complete") {
      prompt = [
        "You are an expert music transcription and audio-to-lyrics forced alignment engineer.",
        songTitle ? `Song title: "${songTitle}" | Total audio duration: ${durationHint}.` : `Total audio duration: ${durationHint}.`,
        `CRITICAL REQUIREMENT: Listen carefully to the ENTIRE audio track from 00:00.0 all the way to ${durNum > 0 ? fmtMMSS(durNum) : "the very end"}.`,
        "NEVER stop after the first verse or chorus! Transcribe EVERY SINGLE sung or rapped section across the entire song (all verses, pre-choruses, repeated choruses, rap bars, bridges, and outros) until the final vocal ends.",
        cleanLines.length > 0
          ? "Partial reference lyrics are provided below. Preserve accurate phrasing where it matches the audio, fix any wrong timing, AND transcribe ALL missing sections sung in the rest of the track."
          : "Transcribe EVERY sung or rapped lyric line cleanly from start to finish.",
        'Timestamp format: ALWAYS use exact "MM:SS.d" strings (e.g., "00:14.2", "01:06.5", "02:48.0", "04:55.3") representing the exact moment the vocalist begins each line. Timestamps MUST be strictly increasing and match the real audio timeline.',
        "For long instrumental intros or interludes (>10s), you may add a brief marker like \"♪ 前奏 ♪\" or \"♪ 间奏 ♪\".",
        bilingualInstruction,
        'Return ONLY a valid JSON object matching this exact schema: { "lyrics": [ { "timestamp": "00:14.2", "text": "..." } ] }.',
        cleanLines.length > 0 ? "Existing reference lyrics (incomplete / uncalibrated):" : "",
        ...cleanLines.map((line, idx) => `${idx + 1}. ${line}`),
      ]
        .filter(Boolean)
        .join("\n")
    } else {
      prompt = [
        "You are an expert music audio-to-lyrics forced alignment engineer.",
        songTitle ? `Song title: "${songTitle}" | Total audio duration: ${durationHint}.` : `Total audio duration: ${durationHint}.`,
        `Listen carefully to the ENTIRE attached song from 00:00.0 to ${durNum > 0 ? fmtMMSS(durNum) : "the very end"}.`,
        'Align every single lyric line below to its exact vocal start time using "MM:SS.d" string format (e.g. "00:14.2", "01:06.5", "03:42.0").',
        "Timestamps MUST be strictly increasing and accurately reflect instrumental intros/interludes across the full track.",
        bilingualInstruction,
        "Preserve the exact text of every lyric line without dropping or inventing lines.",
        'Return ONLY a valid JSON object matching this exact schema: { "lyrics": [ { "timestamp": "00:14.2", "text": "..." } ] }.',
        "Here are the lyric lines in exact order:",
        ...cleanLines.map((line, idx) => `${idx + 1}. ${line}`),
      ]
        .filter(Boolean)
        .join("\n")
    }

    const candidateModels = process.env.GEMINI_ALIGN_MODEL
      ? [process.env.GEMINI_ALIGN_MODEL]
      : ["gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-2.5-pro"]

    const pass1 = await callGeminiWithFallback({
      apiKey,
      candidateModels,
      mimeType: contentType,
      base64Audio,
      prompt,
    })

    if (!pass1.ok) {
      return res.status(502).json({
        error: `Gemini 对齐请求失败 (${pass1.model} · HTTP ${pass1.status})：${(pass1.errText || "").slice(0, 220)}`,
      })
    }

    const rawText1 = extractJsonText(pass1.payload)
    const parsed1 = JSON.parse(rawText1)
    const list1 = Array.isArray(parsed1?.lyrics) ? parsed1.lyrics : Array.isArray(parsed1) ? parsed1 : []
    let sanitized = sanitizeItems(list1, durNum)

    if (sanitized.length === 0) {
      return res.status(500).json({ error: "模型未返回有效的时间轴结果，请重试" })
    }

    let maxTime = sanitized[sanitized.length - 1]?.time || 0
    let continued = false

    // Automatic continuation pass if a long song stopped early (< 65% of duration) in complete mode
    if (mode === "complete" && durNum > 90 && maxTime < durNum * 0.65) {
      const tailContext = sanitized
        .slice(-6)
        .map((l) => `[${fmtMMSS(l.time)}] ${l.text}`)
        .join("\n")

      const continuationPrompt = [
        "You are continuing a music lyric transcription and timestamp alignment task.",
        songTitle ? `Song title: "${songTitle}" | Total audio duration: ${durationHint}.` : `Total audio duration: ${durationHint}.`,
        `The previous transcription stopped early at ${fmtMMSS(maxTime)}, while this song continues all the way to ${fmtMMSS(durNum)}.`,
        "Here are the last lines already transcribed (DO NOT repeat these):",
        tailContext,
        `CRITICAL: Listen closely to the audio strictly AFTER ${fmtMMSS(maxTime)} all the way until ${fmtMMSS(durNum)}.`,
        `Transcribe EVERY remaining sung or rapped lyric line from ${fmtMMSS(maxTime)} to ${fmtMMSS(durNum)}, assigning each line its exact "MM:SS.d" timestamp strictly greater than ${fmtMMSS(maxTime)}.`,
        bilingualInstruction,
        'Return ONLY a valid JSON object matching this exact schema: { "lyrics": [ { "timestamp": "02:15.4", "text": "..." } ] }.',
      ].join("\n")

      // Prefer the same working model first, then fall back
      const contModels = [pass1.model, ...candidateModels.filter((m) => m !== pass1.model)]
      const pass2 = await callGeminiWithFallback({
        apiKey,
        candidateModels: contModels,
        mimeType: contentType,
        base64Audio,
        prompt: continuationPrompt,
      })

      if (pass2.ok) {
        try {
          const rawText2 = extractJsonText(pass2.payload)
          const parsed2 = JSON.parse(rawText2)
          const list2 = Array.isArray(parsed2?.lyrics) ? parsed2.lyrics : Array.isArray(parsed2) ? parsed2 : []
          const extra = sanitizeItems(list2, durNum).filter((item) => item.time > maxTime + 0.3)
          if (extra.length > 0) {
            sanitized = sanitizeItems([...sanitized, ...extra], durNum)
            maxTime = sanitized[sanitized.length - 1]?.time || maxTime
            continued = true
          }
        } catch {
          // Keep pass1 results if continuation JSON parsing failed
        }
      }
    }

    // Hard safety guard: refuse to silently overwrite with severely truncated lyrics
    if (mode === "complete" && durNum > 90 && maxTime < durNum * 0.55) {
      const pct = Math.round((maxTime / durNum) * 100)
      return res.status(422).json({
        error: `AI (${pass1.model}) 仅识别到 ${fmtMMSS(maxTime)} / ${fmtMMSS(durNum)}（仅覆盖 ${pct}%），已自动拦截避免覆盖原歌词。请再点一次重试，或进入单曲编辑页查看。`,
        model: pass1.model,
        maxTime,
        duration: durNum,
      })
    }

    return res.status(200).json({
      lyrics: sanitized,
      model: pass1.model,
      mode,
      maxTime,
      continued,
    })
  } catch (err) {
    return res.status(500).json({ error: `自动对齐异常: ${err.message || "Unknown error"}` })
  }
}
