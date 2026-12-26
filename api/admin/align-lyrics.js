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

/* Parse exact MP3 playback duration (CBR & VBR) directly from MPEG frame headers */
function getMp3DurationSeconds(buf) {
  if (!buf || buf.length < 16) return 0
  let offset = 0

  // Skip ID3v2 tag if present
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) {
    const size =
      ((buf[6] & 0x7f) << 21) |
      ((buf[7] & 0x7f) << 14) |
      ((buf[8] & 0x7f) << 7) |
      (buf[9] & 0x7f)
    offset = 10 + size
  }

  const bitratesV1L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0]
  const bitratesV2L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0]
  const sampleRates = {
    3: [44100, 48000, 32000], // MPEG 1
    2: [22050, 24000, 16000], // MPEG 2
    0: [11025, 12000, 8000],  // MPEG 2.5
  }

  let totalDuration = 0
  let frames = 0
  while (offset + 4 <= buf.length) {
    if (buf[offset] !== 0xff || (buf[offset + 1] & 0xe0) !== 0xe0) {
      offset++
      continue
    }
    const b1 = buf[offset + 1]
    const b2 = buf[offset + 2]
    const version = (b1 >> 3) & 0x03
    const layer = (b1 >> 1) & 0x03
    const bitrateIdx = (b2 >> 4) & 0x0f
    const sampleIdx = (b2 >> 2) & 0x03
    const padding = (b2 >> 1) & 0x01

    if (version === 1 || layer !== 1 || bitrateIdx === 0 || bitrateIdx === 15 || sampleIdx === 3) {
      offset++
      continue
    }
    const sr = sampleRates[version]?.[sampleIdx]
    const br = (version === 3 ? bitratesV1L3[bitrateIdx] : bitratesV2L3[bitrateIdx]) * 1000
    if (!sr || !br) {
      offset++
      continue
    }

    const samplesPerFrame = version === 3 ? 1152 : 576
    const frameLen = Math.floor((samplesPerFrame / 8) * (br / sr)) + padding
    if (frameLen < 24 || offset + frameLen > buf.length + 4) {
      offset++
      continue
    }
    totalDuration += samplesPerFrame / sr
    frames++
    offset += frameLen
  }

  return frames > 10 ? Number(totalDuration.toFixed(1)) : 0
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
  const cleaned = (Array.isArray(rawList) ? rawList : [])
    .filter((item) => item && typeof item.text === "string" && item.text.trim())
    .map((item) => {
      const rawTs = item.timestamp !== undefined ? item.timestamp : item.time
      const sec = parseTimestampToSeconds(rawTs)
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

  const rawMaxTime = deduped.length > 0 ? deduped[deduped.length - 1].time : 0
  const overflowCount = duration > 0 ? deduped.filter((r) => r.time >= duration - 0.5).length : 0

  return { items: deduped, rawMaxTime, overflowCount }
}

function clampMinorTailOverflow(items, duration) {
  if (!duration || duration <= 2 || items.length === 0) return items
  const safeEnd = Math.max(0, Number((duration - 1.2).toFixed(1)))
  return items.map((row) => ({
    ...row,
    time: Math.min(safeEnd, row.time),
  }))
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

    const audioBuf = Buffer.from(arrayBuffer)
    const parsedMp3Duration = getMp3DurationSeconds(audioBuf)
    const effectiveDur = parsedMp3Duration > 5 ? parsedMp3Duration : durNum
    const base64Audio = audioBuf.toString("base64")

    const bilingualInstruction = includeBilingual
      ? `For any lyric line sung in English, Japanese, French, or another non-Chinese language that is NOT already bilingual (no " / " or " | "), format it as "<original sung line> / <concise natural Simplified Chinese translation>". If the song is already sung in Chinese, keep it in Chinese only (do not duplicate).`
      : `Keep each line in its original sung language (or preserve existing "original / translation" bilingual formatting if already present).`

    const durationHint = effectiveDur > 0 ? `${fmtMMSS(effectiveDur)} (${Math.round(effectiveDur)} seconds)` : "the full audio length"
    const upperBoundHint = effectiveDur > 2
      ? `STRICT BOUNDARY: Every single timestamp MUST be strictly less than ${fmtMMSS(effectiveDur - 1)} (the song ends at ${fmtMMSS(effectiveDur)}). NEVER drift slower than the real vocals or output any timestamp >= ${fmtMMSS(effectiveDur)}!`
      : "Match the real vocal timing accurately without drifting slower than the audio."

    let prompt = ""
    if (mode === "complete") {
      prompt = [
        "You are an expert music transcription and audio-to-lyrics forced alignment engineer.",
        songTitle ? `Song title: "${songTitle}" | Total audio duration: ${durationHint}.` : `Total audio duration: ${durationHint}.`,
        `CRITICAL REQUIREMENT: Listen carefully to the ENTIRE audio track from 00:00.0 all the way to ${effectiveDur > 0 ? fmtMMSS(effectiveDur) : "the very end"}.`,
        "NEVER stop after the first verse or chorus! Transcribe EVERY SINGLE sung or rapped section across the entire song (all verses, pre-choruses, repeated choruses, rap bars, bridges, and outros) until the final vocal ends.",
        upperBoundHint,
        cleanLines.length > 0
          ? "Partial reference lyrics are provided below. Preserve accurate phrasing where it matches the audio, fix any wrong timing, AND transcribe ALL missing sections sung in the rest of the track. Do NOT invent extra verses that are not sung."
          : "Transcribe EVERY sung or rapped lyric line cleanly from start to finish without inventing lines.",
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
        `Listen carefully to the ENTIRE attached song from 00:00.0 to ${effectiveDur > 0 ? fmtMMSS(effectiveDur) : "the very end"}.`,
        upperBoundHint,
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
    let result = sanitizeItems(list1, effectiveDur)

    if (result.items.length === 0) {
      return res.status(500).json({ error: "模型未返回有效的时间轴结果，请重试" })
    }

    let sanitized = result.items
    let maxTime = result.rawMaxTime
    let continued = false

    // Pass 2A: Automatic drift-correction pass if timestamps drifted past the actual song end (> 104% of duration)
    if (effectiveDur > 10 && maxTime > effectiveDur * 1.04) {
      const fixOvershootPrompt = [
        "You are fixing a music lyric alignment whose timestamps drifted too slow and went PAST the actual end of the audio.",
        songTitle ? `Song title: "${songTitle}" | EXACT total audio duration: ${durationHint}.` : `EXACT total audio duration: ${durationHint}.`,
        `Your previous output reached ${fmtMMSS(maxTime)}, which is IMPOSSIBLE because the song ends at ${fmtMMSS(effectiveDur)}.`,
        `Re-listen carefully to the audio and re-align ALL lyric lines below accurately so EVERY timestamp matches the real singing moment and finishes strictly BEFORE ${fmtMMSS(Math.max(1, effectiveDur - 1))}.`,
        "Remove any hallucinated lines that are NOT actually sung in the audio.",
        'Return ONLY a valid JSON object matching this exact schema: { "lyrics": [ { "timestamp": "00:14.2", "text": "..." } ] }.',
        "Lyrics to re-align accurately:",
        ...sanitized.map((l, idx) => `${idx + 1}. ${l.text}`),
      ].join("\n")

      const retryModels = [pass1.model, ...candidateModels.filter((m) => m !== pass1.model)]
      const passFix = await callGeminiWithFallback({
        apiKey,
        candidateModels: retryModels,
        mimeType: contentType,
        base64Audio,
        prompt: fixOvershootPrompt,
      })

      if (passFix.ok) {
        try {
          const rawTextFix = extractJsonText(passFix.payload)
          const parsedFix = JSON.parse(rawTextFix)
          const listFix = Array.isArray(parsedFix?.lyrics) ? parsedFix.lyrics : Array.isArray(parsedFix) ? parsedFix : []
          const fixedRes = sanitizeItems(listFix, effectiveDur)
          if (fixedRes.items.length > 0 && fixedRes.rawMaxTime < maxTime) {
            sanitized = fixedRes.items
            maxTime = fixedRes.rawMaxTime
          }
        } catch {
          // Fall through to overshoot guard below
        }
      }
    }

    // Pass 2B: Automatic continuation pass if a long song stopped early (< 65% of duration) in complete mode
    if (mode === "complete" && effectiveDur > 90 && maxTime < effectiveDur * 0.65) {
      const tailContext = sanitized
        .slice(-6)
        .map((l) => `[${fmtMMSS(l.time)}] ${l.text}`)
        .join("\n")

      const continuationPrompt = [
        "You are continuing a music lyric transcription and timestamp alignment task.",
        songTitle ? `Song title: "${songTitle}" | Total audio duration: ${durationHint}.` : `Total audio duration: ${durationHint}.`,
        `The previous transcription stopped early at ${fmtMMSS(maxTime)}, while this song continues until ${fmtMMSS(effectiveDur)}.`,
        "Here are the last lines already transcribed (DO NOT repeat these):",
        tailContext,
        `CRITICAL: Listen closely to the audio strictly AFTER ${fmtMMSS(maxTime)} up to ${fmtMMSS(Math.max(1, effectiveDur - 1))}.`,
        `Transcribe EVERY remaining sung or rapped lyric line strictly between ${fmtMMSS(maxTime)} and ${fmtMMSS(Math.max(1, effectiveDur - 1))}. Do NOT invent lines if the rest of the track is purely instrumental.`,
        bilingualInstruction,
        'Return ONLY a valid JSON object matching this exact schema: { "lyrics": [ { "timestamp": "02:15.4", "text": "..." } ] }.',
      ].join("\n")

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
          const extra = sanitizeItems(list2, effectiveDur).items.filter(
            (item) => item.time > maxTime + 0.3 && (effectiveDur <= 0 || item.time < effectiveDur)
          )
          if (extra.length > 0) {
            const merged = sanitizeItems([...sanitized, ...extra], effectiveDur)
            sanitized = merged.items
            maxTime = merged.rawMaxTime
            continued = true
          }
        } catch {
          // Keep pass1 results if continuation JSON parsing failed
        }
      }
    }

    // Hard safety guard 1: refuse to silently overwrite with severe overshoot (> 106% of song duration)
    if (effectiveDur > 10 && maxTime > effectiveDur * 1.06) {
      return res.status(422).json({
        error: `AI (${pass1.model}) 时间轴漂移超出真实歌长（排到了 ${fmtMMSS(maxTime)} / 真实歌长 ${fmtMMSS(effectiveDur)}），已自动拦截避免导致歌完歌词还没滚完。请重试一次，或进单曲编辑页用「压缩适配歌长」微调。`,
        model: pass1.model,
        maxTime,
        duration: effectiveDur,
        detectedDuration: Math.round(effectiveDur),
      })
    }

    // Gently clamp tiny tail rounding so the last line always activates before audio finishes
    if (effectiveDur > 2 && maxTime >= effectiveDur - 0.5) {
      sanitized = clampMinorTailOverflow(sanitized, effectiveDur)
      maxTime = sanitized[sanitized.length - 1]?.time || maxTime
    }

    // Hard safety guard 2: refuse to silently overwrite with severely truncated lyrics
    if (mode === "complete" && effectiveDur > 90 && maxTime < effectiveDur * 0.55) {
      const pct = Math.round((maxTime / effectiveDur) * 100)
      return res.status(422).json({
        error: `AI (${pass1.model}) 仅识别到 ${fmtMMSS(maxTime)} / ${fmtMMSS(effectiveDur)}（仅覆盖 ${pct}%），已自动拦截避免覆盖原歌词。请再点一次重试，或进入单曲编辑页查看。`,
        model: pass1.model,
        maxTime,
        duration: effectiveDur,
        detectedDuration: Math.round(effectiveDur),
      })
    }

    return res.status(200).json({
      lyrics: sanitized,
      model: pass1.model,
      mode,
      maxTime,
      detectedDuration: Math.round(effectiveDur),
      continued,
    })
  } catch (err) {
    return res.status(500).json({ error: `自动对齐异常: ${err.message || "Unknown error"}` })
  }
}
