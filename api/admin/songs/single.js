import { createClient } from "@supabase/supabase-js"

function auth(req) {
  const header = req.headers.authorization || ""
  const token = header.startsWith("Bearer ") ? header.slice(7) : ""
  return token === process.env.ADMIN_PASSWORD
}

async function replaceLyricsSafe(supabase, songId, lyrics) {
  await supabase.from("lyrics").delete().eq("song_id", songId)
  if (!Array.isArray(lyrics) || lyrics.length === 0) return null

  const floatRows = lyrics.map((l, i) => ({
    song_id: songId,
    time: Number(l.time) || 0,
    text: l.text,
    sort_order: i,
  }))

  let { error } = await supabase.from("lyrics").insert(floatRows)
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

  const { id } = req.query
  if (!id) return res.status(400).json({ error: "Missing id" })

  // PUT — update song metadata + lyrics
  if (req.method === "PUT") {
    const {
      title, artist, genre, duration, audio_path, cover, color, lyrics,
      peaks, bpm, musical_key, concept, prompt,
    } = req.body || {}

    const baseFields = {}
    if (title !== undefined) baseFields.title = title
    if (artist !== undefined) baseFields.artist = artist
    if (genre !== undefined) baseFields.genre = genre
    if (duration !== undefined) baseFields.duration = Math.round(Number(duration))
    if (audio_path !== undefined) baseFields.audio_path = audio_path
    if (cover !== undefined) baseFields.cover = cover
    if (color !== undefined) baseFields.color = color

    const extendedFields = { ...baseFields }
    if (peaks !== undefined) extendedFields.peaks = peaks
    if (bpm !== undefined && bpm !== "") extendedFields.bpm = Number(bpm)
    if (musical_key !== undefined) extendedFields.musical_key = musical_key
    if (concept !== undefined) extendedFields.concept = concept
    if (prompt !== undefined) extendedFields.prompt = prompt

    if (Object.keys(extendedFields).length > 0) {
      let { error: songErr } = await supabase
        .from("songs")
        .update(extendedFields)
        .eq("id", id)

      if (songErr && /column .* does not exist|schema cache/i.test(songErr.message || "")) {
        if (Object.keys(baseFields).length > 0) {
          const retry = await supabase.from("songs").update(baseFields).eq("id", id)
          songErr = retry.error
        } else {
          songErr = null
        }
      }
      if (songErr) return res.status(500).json({ error: songErr.message })
    }

    if (lyrics !== undefined) {
      const lyricErr = await replaceLyricsSafe(supabase, id, lyrics)
      if (lyricErr) return res.status(500).json({ error: lyricErr.message })
    }

    return res.status(200).json({ ok: true })
  }

  // DELETE — remove song + lyrics + storage file
  if (req.method === "DELETE") {
    const { data: song } = await supabase
      .from("songs")
      .select("audio_path")
      .eq("id", id)
      .single()

    if (song?.audio_path) {
      await supabase.storage.from("music").remove([song.audio_path])
    }

    const { error } = await supabase.from("songs").delete().eq("id", id)
    if (error) return res.status(500).json({ error: error.message })

    return res.status(200).json({ ok: true })
  }

  return res.status(405).json({ error: "Method not allowed" })
}
