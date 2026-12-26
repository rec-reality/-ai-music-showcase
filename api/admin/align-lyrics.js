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
      // Strip existing LRC [mm:ss.xx] or leading numeric seconds if user re-aligns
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

  const { audioUrl, rawLyrics, includeBilingual = false } = req.body || {}
  if (!audioUrl) return res.status(400).json({ error: "请先上传 MP3 音频文件后再执行 AI 对齐" })

  const cleanLines = normalizeLyrics(rawLyrics)
  if (cleanLines.length === 0) {
    return res.status(400).json({ error: "请先输入至少一行纯文本歌词" })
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

    // 2. Ask Gemini 2.5 Flash to align each lyric line to its exact vocal entrance timestamp
    const bilingualInstruction = includeBilingual
      ? `If a lyric line is NOT already bilingual (does not contain " / " or " | ") and is in Japanese, English, French, or another foreign language, append " / " followed by a poetic, concise Simplified Chinese translation. If a line is already Chinese or already bilingual, keep its exact text.`
      : `Preserve the exact text of every lyric line without changing or translating any words.`

    const prompt = [
      "You are an expert music audio-to-lyrics forced alignment engineer.",
      "Listen carefully to the entire attached song from 0.0 seconds to the end.",
      "Align every single lyric line below to the exact start timestamp (in seconds, decimal with 1 decimal place, e.g. 14.2) when the vocalist begins singing that line.",
      "Timestamps MUST be strictly non-decreasing and reflect instrumental intros/interludes accurately.",
      bilingualInstruction,
      'Return ONLY a valid JSON object matching this exact schema: { "lyrics": [ { "time": 12.4, "text": "..." } ] }.',
      "Here are the lyric lines in exact order:",
      ...cleanLines.map((line, idx) => `${idx + 1}. ${line}`),
    ].join("\n")

    const model = process.env.GEMINI_ALIGN_MODEL || "gemini-2.5-flash"
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`

    const geminiRes = await fetch(endpoint, {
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

    if (!geminiRes.ok) {
      const errText = await geminiRes.text().catch(() => "")
      return res.status(502).json({
        error: `Gemini 对齐请求失败 (HTTP ${geminiRes.status})：${errText.slice(0, 200)}`,
      })
    }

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

    return res.status(200).json({ lyrics: sanitized, model })
  } catch (err) {
    return res.status(500).json({ error: `自动对齐异常: ${err.message || "Unknown error"}` })
  }
}
