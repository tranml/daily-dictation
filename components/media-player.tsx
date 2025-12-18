"use client"

import type React from "react"

import { useRef, useState, useEffect } from "react"
import { Play, Pause, RotateCcw, Volume2, VolumeX } from "lucide-react"
import Image from "next/image"

interface MediaPlayerProps {
  type: "audio" | "video"
  mediaUrl: string
  thumbnailUrl: string
}

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2]

export function MediaPlayer({ type, mediaUrl, thumbnailUrl }: MediaPlayerProps) {
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [playbackSpeed, setPlaybackSpeed] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [volume, setVolume] = useState(1)

  useEffect(() => {
    const media = mediaRef.current
    if (!media) return

    const handleTimeUpdate = () => setCurrentTime(media.currentTime)
    const handleLoadedMetadata = () => setDuration(media.duration)
    const handleEnded = () => setIsPlaying(false)

    media.addEventListener("timeupdate", handleTimeUpdate)
    media.addEventListener("loadedmetadata", handleLoadedMetadata)
    media.addEventListener("ended", handleEnded)

    return () => {
      media.removeEventListener("timeupdate", handleTimeUpdate)
      media.removeEventListener("loadedmetadata", handleLoadedMetadata)
      media.removeEventListener("ended", handleEnded)
    }
  }, [])

  const togglePlay = () => {
    const media = mediaRef.current
    if (!media) return

    if (isPlaying) {
      media.pause()
    } else {
      media.play()
    }
    setIsPlaying(!isPlaying)
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const media = mediaRef.current
    if (!media) return

    const newTime = Number.parseFloat(e.target.value)
    media.currentTime = newTime
    setCurrentTime(newTime)
  }

  const handleSpeedChange = () => {
    const media = mediaRef.current
    if (!media) return

    const currentIndex = PLAYBACK_SPEEDS.indexOf(playbackSpeed)
    const nextIndex = (currentIndex + 1) % PLAYBACK_SPEEDS.length
    const newSpeed = PLAYBACK_SPEEDS[nextIndex]
    media.playbackRate = newSpeed
    setPlaybackSpeed(newSpeed)
  }

  const replaySegment = () => {
    const media = mediaRef.current
    if (!media) return

    media.currentTime = Math.max(0, media.currentTime - 5)
  }

  const toggleMute = () => {
    const media = mediaRef.current
    if (!media) return

    media.muted = !isMuted
    setIsMuted(!isMuted)
  }

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const media = mediaRef.current
    if (!media) return

    const newVolume = Number.parseFloat(e.target.value)
    media.volume = newVolume
    setVolume(newVolume)
    setIsMuted(newVolume === 0)
  }

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60)
    const secs = Math.floor(time % 60)
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  return (
    <div className="bg-[#181818] rounded-lg p-6">
      {/* Video Display or Audio Thumbnail */}
      {type === "video" ? (
        <div className="relative aspect-video rounded-lg overflow-hidden mb-6 bg-black">
          <video
            ref={mediaRef as React.RefObject<HTMLVideoElement>}
            src={mediaUrl}
            className="w-full h-full object-contain"
            playsInline
          />
        </div>
      ) : (
        <div className="relative aspect-video max-w-md mx-auto rounded-lg overflow-hidden mb-6">
          <Image src={thumbnailUrl || "/placeholder.svg"} alt="Audio thumbnail" fill className="object-cover" />
          <audio ref={mediaRef as React.RefObject<HTMLAudioElement>} src={mediaUrl} />
        </div>
      )}

      {/* Progress Bar */}
      <div className="mb-4">
        <input
          type="range"
          min={0}
          max={duration || 100}
          value={currentTime}
          onChange={handleSeek}
          className="w-full h-1 bg-[#4d4d4d] rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer"
          style={{
            background: `linear-gradient(to right, #1DB954 ${(currentTime / (duration || 1)) * 100}%, #4d4d4d ${(currentTime / (duration || 1)) * 100}%)`,
          }}
        />
        <div className="flex justify-between text-xs text-[#a7a7a7] mt-1">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Replay 5s */}
          <button
            onClick={replaySegment}
            className="w-10 h-10 rounded-full bg-[#282828] hover:bg-[#3e3e3e] flex items-center justify-center transition-colors"
            title="Replay 5 seconds"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Play/Pause */}
          <button
            onClick={togglePlay}
            className="w-14 h-14 rounded-full bg-[#1DB954] hover:bg-[#1ed760] flex items-center justify-center transition-colors"
          >
            {isPlaying ? <Pause className="w-6 h-6 text-black" /> : <Play className="w-6 h-6 text-black ml-1" />}
          </button>

          {/* Playback Speed */}
          <button
            onClick={handleSpeedChange}
            className="w-10 h-10 rounded-full bg-[#282828] hover:bg-[#3e3e3e] flex items-center justify-center transition-colors text-xs font-bold"
            title="Change playback speed"
          >
            {playbackSpeed}x
          </button>
        </div>

        {/* Volume */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleMute}
            className="w-8 h-8 flex items-center justify-center text-[#a7a7a7] hover:text-white transition-colors"
          >
            {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={isMuted ? 0 : volume}
            onChange={handleVolumeChange}
            className="w-24 h-1 bg-[#4d4d4d] rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer"
          />
        </div>
      </div>
    </div>
  )
}
