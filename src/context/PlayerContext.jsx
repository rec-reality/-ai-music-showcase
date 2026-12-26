import { createContext, useContext, useState, useRef, useCallback, useEffect } from "react"

const PlayerContext = createContext(null)

const SHUFFLE_HISTORY_MAX = 30
const FINISH_STORAGE_KEY = "audioverse_walkman_finish"

export function PlayerProvider({ children, songs = [], toggleLike, addComment, onDurationDetected }) {
  const [currentIndex, setCurrentIndex] = useState(-1)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.75)
  const [muted, setMuted] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [playMode, setPlayMode] = useState("REPEAT_ALL") // NORMAL | REPEAT_ONE | REPEAT_ALL | SHUFFLE
  const [walkmanFinish, setWalkmanFinishState] = useState(() => {
    try {
      const saved = localStorage.getItem(FINISH_STORAGE_KEY)
      return ["cream", "silver", "obsidian"].includes(saved) ? saved : "cream"
    } catch {
      return "cream"
    }
  })

  const playModeRef = useRef(playMode)
  const shuffleHistoryRef = useRef([])
  const audioRef = useRef(null)
  const currentIndexRef = useRef(currentIndex)
  const songsRef = useRef(songs)
  const onDurationDetectedRef = useRef(onDurationDetected)

  useEffect(() => { playModeRef.current = playMode }, [playMode])
  useEffect(() => { currentIndexRef.current = currentIndex }, [currentIndex])
  useEffect(() => { songsRef.current = songs }, [songs])
  useEffect(() => { onDurationDetectedRef.current = onDurationDetected }, [onDurationDetected])

  const currentSong = currentIndex >= 0 ? songs[currentIndex] : null

  const setWalkmanFinish = useCallback((finish) => {
    if (!["cream", "silver", "obsidian"].includes(finish)) return
    setWalkmanFinishState(finish)
    try {
      localStorage.setItem(FINISH_STORAGE_KEY, finish)
    } catch {
      // Ignore storage quota / private mode errors
    }
  }, [])

  const play = useCallback((index) => {
    const list = songsRef.current
    if (list.length === 0 || index < 0 || index >= list.length) return
    if (index === currentIndexRef.current && audioRef.current) {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {})
      return
    }
    currentIndexRef.current = index
    setCurrentIndex(index)
    setCurrentTime(0)
    setDuration(list[index]?.duration || 0)
  }, [])

  const pause = useCallback(() => {
    audioRef.current?.pause()
    setIsPlaying(false)
  }, [])

  const togglePlay = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    if (currentIndexRef.current < 0 && songsRef.current.length > 0) {
      play(0)
      return
    }
    if (!audio.paused) {
      audio.pause()
      setIsPlaying(false)
    } else {
      audio.play().then(() => setIsPlaying(true)).catch(() => {})
    }
  }, [play])

  const next = useCallback(() => {
    const list = songsRef.current
    if (list.length === 0) return
    const cur = currentIndexRef.current
    if (playModeRef.current === "SHUFFLE") {
      shuffleHistoryRef.current.push(cur)
      if (shuffleHistoryRef.current.length > SHUFFLE_HISTORY_MAX) shuffleHistoryRef.current.shift()
      const pool = list.map((_, i) => i).filter((i) => !shuffleHistoryRef.current.includes(i))
      if (pool.length === 0) {
        shuffleHistoryRef.current = [cur]
        const newPool = list.map((_, i) => i).filter((i) => i !== cur)
        const ri = newPool[Math.floor(Math.random() * newPool.length)]
        play(ri >= 0 ? ri : (cur + 1) % list.length)
      } else {
        play(pool[Math.floor(Math.random() * pool.length)])
      }
      return
    }
    play((cur + 1) % list.length)
  }, [play])

  const prev = useCallback(() => {
    const list = songsRef.current
    if (list.length === 0) return
    const cur = currentIndexRef.current
    if (playModeRef.current === "SHUFFLE" && shuffleHistoryRef.current.length > 0) {
      play(shuffleHistoryRef.current.pop())
      return
    }
    play((cur - 1 + list.length) % list.length)
  }, [play])

  const seek = useCallback((time) => {
    const audio = audioRef.current
    if (!audio) return
    const clamped = Math.max(0, Math.min(audio.duration || duration || time, time))
    audio.currentTime = clamped
    setCurrentTime(clamped)
  }, [duration])

  const changeVolume = useCallback((v) => {
    const clamped = Math.max(0, Math.min(1, v))
    setVolume(clamped)
    if (clamped > 0) setMuted(false)
    if (audioRef.current) {
      audioRef.current.volume = clamped
      audioRef.current.muted = false
    }
  }, [])

  const toggleMute = useCallback(() => {
    setMuted((prevMuted) => {
      const nextMuted = !prevMuted
      if (audioRef.current) audioRef.current.muted = nextMuted
      return nextMuted
    })
  }, [])

  const openFullscreen = useCallback((index) => {
    if (typeof index === "number" && index >= 0) {
      play(index)
    } else if (currentIndexRef.current < 0 && songsRef.current.length > 0) {
      play(0)
    }
    setIsFullscreen(true)
  }, [play])

  const closeFullscreen = useCallback(() => {
    setIsFullscreen(false)
  }, [])

  const startRadio = useCallback(() => {
    const list = songsRef.current
    if (list.length === 0) return
    const cur = currentIndexRef.current
    const pool = list.map((_, i) => i).filter((i) => i !== cur)
    const nextIdx = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : 0
    setPlayMode("SHUFFLE")
    play(nextIdx)
    setIsFullscreen(true)
  }, [play])

  // Create audio element once
  useEffect(() => {
    const audio = new Audio()
    audio.preload = "metadata"
    audio.volume = volume

    const onTimeUpdate = () => setCurrentTime(audio.currentTime)
    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration)
        const activeSong = songsRef.current[currentIndexRef.current]
        if (activeSong?.id) {
          onDurationDetectedRef.current?.(activeSong.id, audio.duration)
        }
      }
    }
    const onEnded = () => {
      setIsPlaying(false)
      const mode = playModeRef.current
      const cur = currentIndexRef.current
      const list = songsRef.current
      if (list.length === 0) return

      if (mode === "REPEAT_ONE") {
        audio.currentTime = 0
        audio.play().catch(() => {})
        return
      }
      if (mode === "SHUFFLE") {
        shuffleHistoryRef.current.push(cur)
        if (shuffleHistoryRef.current.length > SHUFFLE_HISTORY_MAX) shuffleHistoryRef.current.shift()
        const pool = list.map((_, i) => i).filter((i) => !shuffleHistoryRef.current.includes(i))
        if (pool.length === 0) {
          shuffleHistoryRef.current = [cur]
          const newPool = list.map((_, i) => i).filter((i) => i !== cur)
          const ri = newPool[Math.floor(Math.random() * newPool.length)]
          play(ri >= 0 ? ri : (cur + 1) % list.length)
        } else {
          play(pool[Math.floor(Math.random() * pool.length)])
        }
        return
      }
      const nextIndex = (cur + 1) % list.length
      if (mode === "NORMAL" && nextIndex === 0) return
      play(nextIndex)
    }
    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)

    audio.addEventListener("timeupdate", onTimeUpdate)
    audio.addEventListener("loadedmetadata", onLoadedMetadata)
    audio.addEventListener("ended", onEnded)
    audio.addEventListener("play", onPlay)
    audio.addEventListener("pause", onPause)

    audioRef.current = audio

    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate)
      audio.removeEventListener("loadedmetadata", onLoadedMetadata)
      audio.removeEventListener("ended", onEnded)
      audio.removeEventListener("play", onPlay)
      audio.removeEventListener("pause", onPause)
      audio.pause()
      audio.src = ""
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Load new song when index changes
  useEffect(() => {
    if (!currentSong || !audioRef.current) return
    const audio = audioRef.current
    audio.src = currentSong.audio
    audio.play().catch(() => {
      setIsPlaying(false)
    })
  }, [currentIndex]) // eslint-disable-line react-hooks/exhaustive-deps

  // Sync volume & mute
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume
      audioRef.current.muted = muted
    }
  }, [volume, muted])

  // System Media Session API (headphone buttons, lockscreen, macOS Control Center)
  useEffect(() => {
    if (!currentSong || typeof navigator === "undefined" || !("mediaSession" in navigator)) return
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentSong.title,
        artist: currentSong.artist || "LINING & SUNO AI",
        album: `AUDIOVERSE · ${currentSong.genre || "AI MUSIC"}`,
      })
      navigator.mediaSession.setActionHandler("play", () => togglePlay())
      navigator.mediaSession.setActionHandler("pause", () => pause())
      navigator.mediaSession.setActionHandler("previoustrack", () => prev())
      navigator.mediaSession.setActionHandler("nexttrack", () => next())
      navigator.mediaSession.setActionHandler("seekto", (d) => {
        if (typeof d.seekTime === "number") seek(d.seekTime)
      })
    } catch {
      // MediaSession not supported in this browser context
    }
  }, [currentSong, togglePlay, pause, prev, next, seek])

  // Global keyboard shortcuts (Space, ArrowLeft/Right, M, Escape)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName
      if (tag === "INPUT" || tag === "TEXTAREA" || e.target?.isContentEditable) return

      if (e.code === "Space") {
        if (currentIndexRef.current >= 0) {
          e.preventDefault()
          togglePlay()
        }
      } else if (e.code === "ArrowRight" && currentIndexRef.current >= 0) {
        e.preventDefault()
        if (e.shiftKey) next()
        else seek((audioRef.current?.currentTime || 0) + 5)
      } else if (e.code === "ArrowLeft" && currentIndexRef.current >= 0) {
        e.preventDefault()
        if (e.shiftKey) prev()
        else seek((audioRef.current?.currentTime || 0) - 5)
      } else if (e.key === "]" && currentIndexRef.current >= 0) {
        e.preventDefault()
        next()
      } else if (e.key === "[" && currentIndexRef.current >= 0) {
        e.preventDefault()
        prev()
      } else if (e.key?.toLowerCase() === "m" && currentIndexRef.current >= 0) {
        toggleMute()
      } else if (e.code === "Escape" && isFullscreen) {
        closeFullscreen()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [togglePlay, seek, next, prev, toggleMute, isFullscreen, closeFullscreen])

  return (
    <PlayerContext.Provider value={{
      currentSong,
      currentIndex,
      isPlaying,
      currentTime,
      duration,
      volume,
      muted,
      songs,
      audioRef,
      play,
      pause,
      togglePlay,
      next,
      prev,
      seek,
      changeVolume,
      toggleMute,
      isFullscreen,
      openFullscreen,
      closeFullscreen,
      startRadio,
      playMode,
      setPlayMode,
      walkmanFinish,
      setWalkmanFinish,
      toggleLike,
      addComment,
    }}>
      {children}
    </PlayerContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePlayer() {
  const ctx = useContext(PlayerContext)
  if (!ctx) throw new Error("usePlayer must be inside PlayerProvider")
  return ctx
}
