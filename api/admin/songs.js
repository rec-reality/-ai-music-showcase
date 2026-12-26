import { createClient } from "@supabase/supabase-js"

function auth(req) {
  const header = req.headers.authorization || ""
  const token = header.startsWith("Bearer ") ? header.slice(7) : ""
  return token === process.env.ADMIN_PASSWORD
}

async function insertLyricsSafe(supabase, songId, lyrics) {
  if (!Array.isArray(lyrics) || lyrics.length === 0) return null

  const floatRows = lyrics.map((l, i) => ({
    song_id: songId,
    time: Number(l.time) || 0,
    text: l.text,
    sort_order: i,
  }))

  let { error } = await supabase.from("lyrics").insert(floatRows)
  // Graceful fallback if DB column `lyrics.time` is still INTEGER (before running 002_upgrade_metadata.sql)
  if (error && /invalid input syntax for type integer/i.test(error.message || "")) {
    const intRows = floatRows.map((r) => ({ ...r, time: Math.round(r.time) }))
    const retry = await supabase.from("lyrics").insert(intRows)
    error = retry.error
  }
  return error
}

export default async function handler(req, res) {
  if (!auth(req)) return res.status(401).json({ error: "Unauthorized" })

  const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )

  // GET — list all songs with lyrics
  if (req.method === "GET") {
    const { data, error } = await supabase
      .from("songs")
      .select("*, lyrics(*)")
      .order("sort_order", { ascending: true })
      .order("sort_order", { foreignTable: "lyrics", ascending: true })

    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json(data)
  }

  // POST — create song with lyrics + optional extended metadata
  if (req.method === "POST") {
    const {
      title, artist, genre, duration, audio_path, cover, color, lyrics,
      peaks, bpm, musical_key, concept, prompt,
    } = req.body || {}

    if (!title || !artist || !genre || !duration || !audio_path) {
      return res.status(400).json({ error: "Missing required fields" })
    }

    const { data: last } = await supabase
      .from("songs")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
    const nextSort = last && last.length > 0 ? (last[0].sort_order || 0) + 1 : 0

    const basePayload = {
      title,
      artist,
      genre,
      duration: Math.round(Number(duration)),
      audio_path,
      cover: cover || "preset:auto",
      color: color || "#5c66f6",
      sort_order: nextSort,
    }

    const extendedPayload = { ...basePayload }
    if (Array.isArray(peaks) && peaks.length > 0) extendedPayload.peaks = peaks
    if (bpm) extendedPayload.bpm = Number(bpm)
    if (musical_key) extendedPayload.musical_key = musical_key
    if (concept) extendedPayload.concept = concept
    if (prompt) extendedPayload.prompt = prompt

    let { data: song, error: songErr } = await supabase
      .from("songs")
      .insert(extendedPayload)
      .select()
      .single()

    // Fallback to base columns if user hasn't executed 002_upgrade_metadata.sql yet
    if (songErr && /column .* does not exist|schema cache/i.test(songErr.message || "")) {
      const retry = await supabase
        .from("songs")
        .insert(basePayload)
        .select()
        .single()
      song = retry.data
      songErr = retry.error
    }

    if (songErr) return res.status(500).json({ error: songErr.message })

    const lyricErr = await insertLyricsSafe(supabase, song.id, lyrics)
    if (lyricErr) return res.status(500).json({ error: lyricErr.message })

    return res.status(201).json(song)
  }

  return res.status(405).json({ error: "Method not allowed" })
}
