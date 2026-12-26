export const config = {
  maxDuration: 60,
}

function auth(req) {
  const header = req.headers.authorization || ""
  const token = header.startsWith("Bearer ") ? header.slice(7) : ""
  return token === process.env.ADMIN_PASSWORD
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

  try {
    // 1. Fetch uploaded audio from Supabase public storage URL
    const audioRes = await fetch(audioUrl)
    if (!audioRes.ok) {
      return res.status(400).json({ error: `无法读取音频文件 (HTTP ${audioRes.status})` })
    }
    const contentType = audioRes.headers.get("content-type") || "audio/mpeg"
    const arrayBuffer = await audioRes.arrayBuffer()
    const sizeMB = arrayBuffer.byteLength / (1024 * 1024)
    if (sizeMB > 18) {
      return res.status(413).json({ error: `音频文件过大 (${sizeMB.toFixed(1)} MB)，请压缩至 18MB 以内再进行云端对齐` })
    }

    const base64Audio = Buffer.from(arrayBuffer).toString("base64")

    const bilingualInstruction = includeBilingual
      ? `For any lyric line sung in English, Japanese, French, or another non-Chinese language that is NOT already bilingual (no " / " or " | "), format it as "<original sung line> / <concise poetic Simplified Chinese translation>". If the song is already sung in Chinese, keep it in Chinese only (do not duplicate).`
      : `Keep each line in its original sung language (or preserve existing "original / translation" bilingual formatting if already present).`

    let prompt = ""
    if (mode === "complete") {
      prompt = [
        "You are an expert music transcription and lyric-to-audio forced alignment engineer.",
        songTitle ? `Song title: "${songTitle}"${duration ? ` (total duration ~${duration} seconds)` : ""}.` : "",
        "Listen carefully to the ENTIRE attached song from 0.0 seconds all the way to the very end.",
        cleanLines.length > 0
          ? "The user provided partial or uncalibrated reference lyrics below. Keep accurate lines/phrasing from this reference, AND transcribe ALL missing verses, pre-choruses, repeated choruses, bridges, rap bars, and outros that are actually sung in the audio so the output is 100% complete from start to finish."
          : "Transcribe EVERY sung lyric line cleanly from start to finish.",
        "Assign each line the exact start timestamp in seconds (decimal with 1 decimal place, e.g. 14.2) when the vocalist begins singing that line.",
        "If there is a long instrumental intro (>8s), you may optionally add a { \"time\": 0, \"text\": \"♪ 前奏 ♪\" } marker, and reflect instrumental interludes accurately in the gaps between vocal timestamps.",
        "Timestamps MUST be strictly non-decreasing and cover the full vocal span of the song (never stop halfway!).",
        bilingualInstruction,
        'Return ONLY a valid JSON object matching this exact schema: { "lyrics": [ { "time": 12.4, "text": "..." } ] }.',
        cleanLines.length > 0 ? "Existing reference lyrics (may be incomplete or have wrong timing):" : "",
        ...cleanLines.map((line, idx) => `${idx + 1}. ${line}`),
      ]
        .filter(Boolean)
        .join("\n")
    } else {
      prompt = [
        "You are an expert music audio-to-lyrics forced alignment engineer.",
        songTitle ? `Song title: "${songTitle}"${duration ? ` (total duration ~${duration} seconds)` : ""}.` : "",
        "Listen carefully to the entire attached song from 0.0 seconds to the end.",
        "Align every single lyric line below to the exact start timestamp (in seconds, decimal with 1 decimal place, e.g. 14.2) when the vocalist begins singing that line.",
        "Timestamps MUST be strictly non-decreasing and reflect instrumental intros/interludes accurately.",
        bilingualInstruction,
        "Preserve the exact text of every lyric line without dropping or inventing lines.",
        'Return ONLY a valid JSON object matching this exact schema: { "lyrics": [ { "time": 12.4, "text": "..." } ] }.',
        "Here are the lyric lines in exact order:",
        ...cleanLines.map((line, idx) => `${idx + 1}. ${line}`),
      ]
        .filter(Boolean)
        .join("\n")
    }

    const candidateModels = process.env.GEMINI_ALIGN_MODEL
      ? [process.env.GEMINI_ALIGN_MODEL]
      : ["gemini-3.5-flash-lite", "gemini-2.5-flash-lite", "gemini-2.5-pro"]

    let geminiRes = null
    let usedModel = candidateModels[0]
    let lastErrText = ""

    for (const candidate of candidateModels) {
      usedModel = candidate
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${candidate}:generateContent?key=${encodeURIComponent(apiKey)}`
      const attempt = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { inline_data: { mime_type: contentType.split(";")[0], data: base64Audio } },
                { text: prompt },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
      })

      if (attempt.ok) {
        geminiRes = attempt
        break
      }

      lastErrText = await attempt.text().catch(() => "")
      // Only fall back to next model if model is unavailable / 404
      if (attempt.status !== 404) {
        return res.status(502).json({
          error: `Gemini 对齐请求失败 (${candidate} · HTTP ${attempt.status})：${lastErrText.slice(0, 220)}`,
        })
      }
    }

    if (!geminiRes) {
      return res.status(502).json({
        error: `Gemini 模型不可用 (HTTP 404)：${lastErrText.slice(0, 220)}`,
      })
    }

    const model = usedModel

    const payload = await geminiRes.json()
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || ""
    const parsed = JSON.parse(rawText)
    const aligned = Array.isArray(parsed?.lyrics) ? parsed.lyrics : Array.isArray(parsed) ? parsed : []

    if (aligned.length === 0) {
      return res.status(500).json({ error: "模型未返回有效的时间轴结果，请重试" })
    }

    const sanitized = aligned
      .filter((item) => item && typeof item.text === "string" && item.text.trim())
      .map((item) => ({
        time: Math.max(0, Number(Number(item.time || 0).toFixed(1))),
        text: item.text.trim(),
      }))
      .sort((a, b) => a.time - b.time)

    return res.status(200).json({ lyrics: sanitized, model, mode })
  } catch (err) {
    return res.status(500).json({ error: `自动对齐异常: ${err.message || "Unknown error"}` })
  }
}
