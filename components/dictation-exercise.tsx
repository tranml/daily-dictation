"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import {
  Check,
  X,
  RotateCcw,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Volume2,
  List,
  AlignJustify,
  VolumeX,
} from "lucide-react"

interface TranscriptLine {
  id: number
  start: number
  end: number
  target: string
  ipa: string
  mine: string
  speaker: string
}

interface DictationExerciseProps {
  type: "audio" | "video"
  mediaUrl: string
  transcript: TranscriptLine[]
  slug: string
}

function WordWithIpa({ words, ipaWords }: { words: string[]; ipaWords: string[] }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-2">
      {words.map((word, index) => (
        <div key={index} className="flex flex-col items-center">
          <span className="text-xs text-[#1DB954] font-mono">{ipaWords[index] || ""}</span>
          <span className="text-sm text-white">{word}</span>
        </div>
      ))}
    </div>
  )
}

export function DictationExercise({
  slug,
  mediaUrl,
  transcript,
}: {
  slug: string
  mediaUrl: string
  transcript: TranscriptLine[]
}) {
  const [userInput, setUserInput] = useState("")
  const [isChecked, setIsChecked] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  const [currentLineIndex, setCurrentLineIndex] = useState(() => {
    if (typeof window === "undefined" || !slug) return 0
    const saved = localStorage.getItem(`dictation-progress-${slug}`)
    return saved ? Number.parseInt(saved, 10) : 0
  })
  const [isPlaying, setIsPlaying] = useState(false)
  const [completedLines, setCompletedLines] = useState<number[]>(() => {
    if (typeof window === "undefined" || !slug) return []
    const saved = localStorage.getItem(`dictation-completed-${slug}`)
    return saved ? JSON.parse(saved) : []
  })
  const [showTranscript, setShowTranscript] = useState(false)
  const [transcriptViewMode, setTranscriptViewMode] = useState<"list" | "paragraph">("list")
  const [playingTranscriptLine, setPlayingTranscriptLine] = useState<number | null>(null)
  const [highlightedLineIndex, setHighlightedLineIndex] = useState<number | null>(null)
  const [isAudioPlaybackEnabled, setIsAudioPlaybackEnabled] = useState(true)
  const [playbackRate, setPlaybackRate] = useState(1.0)
  const [selectedText, setSelectedText] = useState<string>("")
  const [popoverPosition, setPopoverPosition] = useState<{ x: number; y: number } | null>(null)
  const [selectedLineIndex, setSelectedLineIndex] = useState<number | null>(null)
  const [selectionOffset, setSelectionOffset] = useState<{ start: number; end: number } | null>(null)
  const [isCopied, setIsCopied] = useState<boolean>(false)
  const [showMineText, setShowMineText] = useState(false)
  const [showPhrases, setShowPhrases] = useState(false)
  const [phrasesData, setPhrasesData] = useState<Record<string, { explanation: string; examples: Array<{ en: string; vi: string }> }> | null>(null)
  const [selectedPhrase, setSelectedPhrase] = useState<string | null>(null)
  const [isLoadingPhrases, setIsLoadingPhrases] = useState(false)

  const audioRef = useRef<HTMLAudioElement>(null)
  const listContainerRef = useRef<HTMLDivElement>(null)
  const paragraphContainerRef = useRef<HTMLDivElement>(null)
  const transcriptLineRefs = useRef<{ [key: number]: HTMLDivElement | null }>({})

  const currentLine = transcript[currentLineIndex]
  const totalLines = transcript.length
  const progress = totalLines > 0 ? (completedLines.length / totalLines) * 100 : 0

  const normalizeText = (text: string) => {
    return text
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ")
      .replace(/[^\w\s]/g, "")
  }

  const playCurrentLine = () => {
    if (!audioRef.current || !currentLine) return

    audioRef.current.currentTime = currentLine.start
    audioRef.current.playbackRate = playbackRate
    audioRef.current.play()
    setIsPlaying(true)
  }

  const playTranscriptLine = (line: TranscriptLine, index: number) => {
    if (!audioRef.current) return

    audioRef.current.currentTime = line.start
    audioRef.current.playbackRate = playbackRate
    audioRef.current.play()
    setPlayingTranscriptLine(index)
    setIsPlaying(true)
  }

  const handleTranscriptLineClick = (line: TranscriptLine, index: number) => {
    if (transcriptViewMode === "paragraph" && !isAudioPlaybackEnabled) {
      return
    }
    playTranscriptLine(line, index)
  }

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === "p") {
        e.preventDefault()
        togglePlay()
      }

      // Decrease playback rate with J key
      if (e.ctrlKey && e.key === "j") {
        e.preventDefault()
        setPlaybackRate((prev) => Math.max(0.5, Math.round((prev - 0.1) * 10) / 10))
      }

      // Increase playback rate with K key
      if (e.ctrlKey && e.key === "k") {
        e.preventDefault()
        setPlaybackRate((prev) => Math.min(1.0, Math.round((prev + 0.1) * 10) / 10))
      }
    }

    window.addEventListener("keydown", handleGlobalKeyDown)
    return () => window.removeEventListener("keydown", handleGlobalKeyDown)
  }, [isPlaying, currentLine])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const handleTimeUpdate = () => {
      if (playingTranscriptLine !== null) {
        const line = transcript[playingTranscriptLine]
        if (line && audio.currentTime >= line.end) {
          audio.pause()
          setIsPlaying(false)
          setPlayingTranscriptLine(null)
        }
      } else if (currentLine && audio.currentTime >= currentLine.end) {
        audio.pause()
        setIsPlaying(false)
      }
    }

    audio.addEventListener("timeupdate", handleTimeUpdate)
    return () => audio.removeEventListener("timeupdate", handleTimeUpdate)
  }, [currentLine, playingTranscriptLine, transcript])

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate
    }
  }, [playbackRate])

  const handleCheck = () => {
    if (!currentLine) return

    const normalizedInput = normalizeText(userInput)
    const normalizedAnswer = normalizeText(currentLine.target)
    const correct = normalizedInput === normalizedAnswer

    setIsCorrect(correct)
    setIsChecked(true)

    if (correct && !completedLines.includes(currentLineIndex)) {
      const updatedCompleted = [...completedLines, currentLineIndex]
      setCompletedLines(updatedCompleted)
      localStorage.setItem(`dictation-completed-${slug}`, JSON.stringify(updatedCompleted))
    }
  }

  const handleReset = () => {
    setUserInput("")
    setIsChecked(false)
    setIsCorrect(false)
  }

  const handleNextLine = () => {
    if (currentLineIndex < totalLines - 1) {
      const nextIndex = currentLineIndex + 1
      setCurrentLineIndex(nextIndex)
      localStorage.setItem(`dictation-progress-${slug}`, nextIndex.toString())
      handleReset()
    }
  }

  const handlePrevLine = () => {
    if (currentLineIndex > 0) {
      setCurrentLineIndex((prev) => prev - 1)
      handleReset()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      if (!isChecked) {
        handleCheck()
      } else if (isCorrect) {
        handleNextLine()
      }
    }
  }

  const togglePlay = () => {
    if (!audioRef.current || !currentLine) return

    if (isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
    } else {
      playCurrentLine()
    }
  }

  const scrollToCurrentLine = () => {
    const currentRef = transcriptLineRefs.current[currentLineIndex]
    if (currentRef) {
      currentRef.scrollIntoView({ behavior: "smooth", block: "center" })

      // Highlight the line
      setHighlightedLineIndex(currentLineIndex)

      // Remove highlight after 3 seconds
      setTimeout(() => {
        setHighlightedLineIndex(null)
      }, 3000)
    }
  }

  const getWordPairs = () => {
    if (!currentLine) return { words: [], ipaWords: [] }
    const words = currentLine.target.trim().split(/\s+/)
    const ipaWords = currentLine.ipa ? currentLine.ipa.split(/\s+/) : []
    return { words, ipaWords }
  }

  const { words, ipaWords } = getWordPairs()

  const highlightPhrasesInText = (text: string): React.ReactNode => {
    if (!showPhrases || !phrasesData) {
      return text
    }

    const phrases = Object.keys(phrasesData).sort((a, b) => b.length - a.length)
    const parts: React.ReactNode[] = []
    let remainingText = text
    let currentIndex = 0

    while (remainingText.length > 0) {
      let foundPhrase = false

      for (const phrase of phrases) {
        const lowerRemaining = remainingText.toLowerCase()
        const lowerPhrase = phrase.toLowerCase()
        const phraseIndex = lowerRemaining.indexOf(lowerPhrase)

        if (phraseIndex === 0) {
          const actualPhrase = remainingText.substring(0, phrase.length)
          parts.push(
            <span
              key={currentIndex}
              className="bg-[#1DB954]/20 border-b-2 border-[#1DB954] cursor-pointer hover:bg-[#1DB954]/30 transition-colors px-0.5"
              onClick={(e) => {
                e.stopPropagation()
                setSelectedPhrase(phrase)
              }}
            >
              {actualPhrase}
            </span>
          )
          remainingText = remainingText.substring(phrase.length)
          currentIndex += phrase.length
          foundPhrase = true
          break
        }
      }

      if (!foundPhrase) {
        parts.push(remainingText[0])
        remainingText = remainingText.substring(1)
        currentIndex++
      }
    }

    return <>{parts}</>
  }

  const handleTextSelection = () => {
    const selection = window.getSelection()
    const selectedStr = selection?.toString().trim() || ""

    if (selectedStr && showTranscript && transcriptViewMode === "paragraph") {
      setSelectedText(selectedStr)

      // Find the sentence element that contains the selection
      let node = selection?.anchorNode
      let sentenceElement: HTMLElement | null = null

      if (node) {
        while (node) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            const element = node as HTMLElement
            if (element.hasAttribute("data-line-id")) {
              sentenceElement = element
              break
            }
          }
          node = node.parentNode
        }
      }

      if (sentenceElement) {
        const lineId = Number.parseInt(sentenceElement.getAttribute("data-line-id") || "0", 10)
        const containingSentence = transcript.find((line) => line.id === lineId)
        const lineIndex = transcript.findIndex((line) => line.id === lineId)

        if (containingSentence && lineIndex !== -1) {
          const range = selection?.getRangeAt(0)
          const rect = range?.getBoundingClientRect()

          if (rect && range) {
            // Calculate the offset of the selection within the sentence element
            const preRange = document.createRange()
            preRange.selectNodeContents(sentenceElement)
            preRange.setEnd(range.startContainer, range.startOffset)
            const startOffset = preRange.toString().length
            const endOffset = startOffset + selectedStr.length

            setSelectedLineIndex(lineIndex)
            setSelectionOffset({ start: startOffset, end: endOffset })
            setPopoverPosition({
              x: rect.left + rect.width / 2,
              y: rect.top - 10,
            })
          }
        }
      }
    } else {
      setPopoverPosition(null)
    }
  }

  useEffect(() => {
    document.addEventListener("mouseup", handleTextSelection)
    document.addEventListener("keyup", handleTextSelection)

    return () => {
      document.removeEventListener("mouseup", handleTextSelection)
      document.removeEventListener("keyup", handleTextSelection)
    }
  }, [transcript, transcriptViewMode])

  useEffect(() => {
    const fetchPhrases = async () => {
      if (showPhrases && !phrasesData && slug) {
        setIsLoadingPhrases(true)
        try {
          const res = await fetch(`/api/phrases/${slug}`)
          if (res.ok) {
            const data = await res.json()
            setPhrasesData(data)
          }
        } catch (error) {
          console.error("Failed to fetch phrases:", error)
        } finally {
          setIsLoadingPhrases(false)
        }
      }
    }

    fetchPhrases()
  }, [showPhrases, slug, phrasesData])

  if (transcript.length === 0 || !currentLine) {
    return (
      <div className="bg-[#181818] rounded-lg p-6 text-center">
        <p className="text-[#a7a7a7]">No transcript available for this exercise.</p>
      </div>
    )
  }

  return (
    <div className="bg-[#181818] rounded-lg p-6 space-y-6">
      <audio ref={audioRef} src={mediaUrl} preload="auto" />

      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setShowTranscript(false)}
          className={`flex-1 py-2 px-4 rounded-full text-sm font-medium transition-colors ${
            !showTranscript ? "bg-[#1DB954] text-black" : "bg-[#282828] text-white hover:bg-[#3e3e3e]"
          }`}
        >
          Dictation Mode
        </button>
        <button
          onClick={() => setShowTranscript(true)}
          className={`flex-1 py-2 px-4 rounded-full text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
            showTranscript ? "bg-[#1DB954] text-black" : "bg-[#282828] text-white hover:bg-[#3e3e3e]"
          }`}
        >
          <List className="w-4 h-4" />
          Full Transcript
        </button>
      </div>

      {showTranscript ? (
        <div className="space-y-4">
          <div className="flex gap-2">
            <button
              onClick={() => setTranscriptViewMode("list")}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                transcriptViewMode === "list"
                  ? "bg-[#3e3e3e] text-white"
                  : "bg-[#282828] text-[#a7a7a7] hover:bg-[#3e3e3e]"
              }`}
            >
              <List className="w-4 h-4" />
              List View
            </button>
            <button
              onClick={() => setTranscriptViewMode("paragraph")}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                transcriptViewMode === "paragraph"
                  ? "bg-[#3e3e3e] text-white"
                  : "bg-[#282828] text-[#a7a7a7] hover:bg-[#3e3e3e]"
              }`}
            >
              <AlignJustify className="w-4 h-4" />
              Paragraph View
            </button>
          </div>

          {transcriptViewMode === "list" ? (
            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2" ref={listContainerRef}>
              <button
                onClick={scrollToCurrentLine}
                className="w-full mb-3 py-2 px-4 bg-[#1DB954] hover:bg-[#1ed760] text-black font-medium rounded-lg transition-colors text-sm"
              >
                Go to Current Line
              </button>

              <div className="flex items-center justify-end gap-2 mb-4">
                <button
                  onClick={() => setShowMineText(!showMineText)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    showMineText ? "bg-[#1DB954] text-black" : "bg-[#282828] text-[#b3b3b3] hover:bg-[#3e3e3e]"
                  }`}
                >
                  {showMineText ? "Hide Translation" : "Show Translation"}
                </button>
              </div>

              {transcript.map((line, index) => (
                <div
                  key={line.id}
                  ref={(el) => {
                    if (el) transcriptLineRefs.current[index] = el
                  }}
                  onClick={() => playTranscriptLine(line, index)}
                  className={`group relative p-4 rounded-lg cursor-pointer transition-colors ${
                    playingTranscriptLine === index
                      ? "bg-[#1DB954]/20 border border-[#1DB954]/50"
                      : highlightedLineIndex === index
                        ? "bg-[#1DB954]/30 border border-[#1DB954]"
                        : "bg-[#282828] hover:bg-[#3e3e3e]"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                        playingTranscriptLine === index ? "bg-[#1DB954]" : "bg-[#3e3e3e] group-hover:bg-[#1DB954]"
                      }`}
                    >
                      {playingTranscriptLine === index ? (
                        <Pause className="w-4 h-4 text-black" />
                      ) : (
                        <Play className="w-4 h-4 text-black ml-0.5" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      {line.speaker && <span className="text-xs text-[#1DB954] font-medium">{line.speaker}</span>}

                      <p className="text-white text-sm leading-relaxed">{line.target.trim()}</p>

                      {showMineText && line.mine && <p className="text-[#a7a7a7] text-xs mt-2 italic">{line.mine}</p>}
                    </div>

                    <span className="text-xs text-[#a7a7a7] flex-shrink-0">{(line.end - line.start).toFixed(1)}s</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2" ref={paragraphContainerRef}>
              <div className="flex gap-2 mb-3">
                <button
                  onClick={scrollToCurrentLine}
                  className="flex-1 py-2 px-4 bg-[#1DB954] hover:bg-[#1ed760] text-black font-medium rounded-lg transition-colors text-sm"
                >
                  Go to Current Line
                </button>
                <button
                  onClick={() => setIsAudioPlaybackEnabled(!isAudioPlaybackEnabled)}
                  className={`py-2 px-4 font-medium rounded-lg transition-colors text-sm flex items-center gap-2 ${
                    isAudioPlaybackEnabled
                      ? "bg-[#1DB954] hover:bg-[#1ed760] text-black"
                      : "bg-[#282828] hover:bg-[#3e3e3e] text-[#a7a7a7]"
                  }`}
                >
                  {isAudioPlaybackEnabled ? (
                    <>
                      <Volume2 className="w-4 h-4" />
                      Audio On
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-4 h-4" />
                      Audio Off
                    </>
                  )}
                </button>
                <button
                  onClick={() => setShowPhrases(!showPhrases)}
                  disabled={isLoadingPhrases}
                  className={`py-2 px-4 font-medium rounded-lg transition-colors text-sm ${
                    showPhrases
                      ? "bg-[#1DB954] hover:bg-[#1ed760] text-black"
                      : "bg-[#282828] hover:bg-[#3e3e3e] text-[#a7a7a7]"
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {isLoadingPhrases ? "Loading..." : "Phrases"}
                </button>
              </div>

              <div className="bg-[#282828] rounded-lg p-4">
                <div className="text-white text-sm leading-relaxed space-y-4">
                  {transcript
                    .reduce((paragraphs: { speaker: string; lines: React.ReactNode[] }[], line, index) => {
                      const startsWithNewline = line.target.startsWith("\n")
                      const hasSpeaker = line.speaker && line.speaker.trim() !== ""
                      const cleanTarget = line.target.replace(/^\n/, "").trim()

                      const lineElement = (
                        <span key={line.id} data-line-id={line.id}>
                          <span
                            ref={(el) => {
                              transcriptLineRefs.current[index] = el
                            }}
                            onClick={() => handleTranscriptLineClick(line, index)}
                            className={`relative transition-colors ${
                              isAudioPlaybackEnabled ? "cursor-pointer hover:text-[#1DB954]" : "cursor-default"
                            } ${
                              playingTranscriptLine === index
                                ? "text-[#1DB954] underline font-medium"
                                : highlightedLineIndex === index
                                  ? "text-[#1DB954] bg-[#1DB954]/10"
                                  : ""
                            }`}
                          >
                            {highlightPhrasesInText(cleanTarget)}
                          </span>{" "}
                        </span>
                      )

                      if ((startsWithNewline || hasSpeaker) && index > 0) {
                        paragraphs.push({ speaker: line.speaker, lines: [lineElement] })
                      } else if (paragraphs.length === 0) {
                        paragraphs.push({ speaker: line.speaker, lines: [lineElement] })
                      } else {
                        paragraphs[paragraphs.length - 1].lines.push(lineElement)
                      }

                      return paragraphs
                    }, [])
                    .map((paragraph, pIndex) => (
                      <div key={pIndex}>
                        {paragraph.speaker && paragraph.speaker.trim() !== "" && (
                          <span className="text-xs text-[#1DB954] font-medium block mb-1">{paragraph.speaker}</span>
                        )}
                        <p>{paragraph.lines}</p>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="mb-6">
            <div className="flex justify-between text-xs text-[#a7a7a7] mb-2">
              <span>Progress</span>
              <span>
                {completedLines.length} / {totalLines} lines
              </span>
            </div>
            <div className="h-1 bg-[#282828] rounded-full overflow-hidden">
              <div className="h-full bg-[#1DB954] transition-all duration-300" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-[#a7a7a7]">
              Line {currentLineIndex + 1} of {totalLines}
            </span>
            <div className="flex gap-2">
              <button
                onClick={handlePrevLine}
                disabled={currentLineIndex === 0}
                className="p-2 bg-[#282828] hover:bg-[#3e3e3e] disabled:opacity-50 disabled:cursor-not-allowed rounded-full transition-colors"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                onClick={handleNextLine}
                disabled={currentLineIndex === totalLines - 1}
                className="p-2 bg-[#282828] hover:bg-[#3e3e3e] disabled:opacity-50 disabled:cursor-not-allowed rounded-full transition-colors"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>
          </div>

          {currentLine?.speaker && (
            <div className="mb-3">
              <span className="text-xs text-[#1DB954] font-medium">{currentLine.speaker}</span>
            </div>
          )}

          <button
            onClick={togglePlay}
            className="w-full mb-6 py-4 bg-[#282828] hover:bg-[#3e3e3e] rounded-lg flex items-center justify-center gap-3 transition-colors group"
          >
            <div className="w-12 h-12 rounded-full bg-[#1DB954] group-hover:bg-[#1ed760] flex items-center justify-center transition-colors">
              {isPlaying ? <Pause className="w-5 h-5 text-black" /> : <Play className="w-5 h-5 text-black ml-1" />}
            </div>
            <div className="text-left">
              <p className="font-medium">{isPlaying ? "Playing..." : "Play Line"}</p>
              <p className="text-xs text-[#a7a7a7]">{(currentLine.end - currentLine.start).toFixed(1)}s segment</p>
            </div>
            <Volume2 className="w-5 h-5 text-[#a7a7a7] ml-auto" />
          </button>

          <div className="mb-6 flex items-center justify-center gap-2">
            <span className="text-sm text-[#a7a7a7]">Speed:</span>
            <span className="text-sm font-medium text-[#1DB954]">{playbackRate.toFixed(1)}x</span>
            <span className="text-xs text-[#6a6a6a]">(J/K to adjust)</span>
          </div>

          <div className="space-y-4">
            <div className="relative">
              <textarea
                value={userInput}
                onChange={(e) => {
                  setUserInput(e.target.value)
                  if (isChecked) setIsChecked(false)
                }}
                onKeyDown={handleKeyDown}
                placeholder="Type what you hear..."
                className={`w-full h-32 px-4 py-3 bg-[#282828] rounded-lg text-white placeholder:text-[#6a6a6a] focus:outline-none focus:ring-2 resize-none ${
                  isChecked
                    ? isCorrect
                      ? "focus:ring-[#1DB954] ring-2 ring-[#1DB954]"
                      : "focus:ring-red-500 ring-2 ring-red-500"
                    : "focus:ring-[#1DB954]"
                }`}
              />

              {isChecked && (
                <div
                  className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center ${
                    isCorrect ? "bg-[#1DB954]" : "bg-red-500"
                  }`}
                >
                  {isCorrect ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}
                </div>
              )}
            </div>

            {isChecked && !isCorrect && (
              <div className="p-4 bg-[#282828] rounded-lg border border-red-500/30 space-y-3">
                <div>
                  <p className="text-xs text-[#a7a7a7] mb-2">Correct answer:</p>
                  <WordWithIpa words={words} ipaWords={ipaWords} />
                </div>
                {currentLine.mine && (
                  <div>
                    <p className="text-xs text-[#a7a7a7] mb-1">Translation:</p>
                    <p className="text-sm text-[#a7a7a7]">{currentLine.mine}</p>
                  </div>
                )}
              </div>
            )}

            {isChecked && isCorrect && (
              <div className="p-4 bg-[#282828] rounded-lg border border-[#1DB954]/30 space-y-3">
                <p className="text-sm text-[#1DB954] font-medium">Correct! Press Enter to continue.</p>
                {currentLine.ipa && <WordWithIpa words={words} ipaWords={ipaWords} />}
                {currentLine.mine && (
                  <div>
                    <p className="text-xs text-[#a7a7a7] mb-1">Translation:</p>
                    <p className="text-sm text-[#a7a7a7]">{currentLine.mine}</p>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={isChecked && isCorrect ? handleNextLine : handleCheck}
                disabled={!userInput.trim() || (isChecked && isCorrect && currentLineIndex === totalLines - 1)}
                className="flex-1 py-3 px-6 bg-[#1DB954] hover:bg-[#1ed760] disabled:bg-[#1DB954]/50 disabled:cursor-not-allowed text-black font-semibold rounded-full transition-colors flex items-center justify-center gap-2"
              >
                {isChecked && isCorrect ? (
                  <>
                    <SkipForward className="w-5 h-5" />
                    Next Line
                  </>
                ) : (
                  <>
                    <Check className="w-5 h-5" />
                    Check Answer
                  </>
                )}
              </button>

              <button
                onClick={handleReset}
                className="py-3 px-6 bg-[#282828] hover:bg-[#3e3e3e] text-white font-semibold rounded-full transition-colors flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-5 h-5" />
                Reset
              </button>
            </div>
          </div>
        </>
      )}

      {/* Phrases Sidebar */}
      {selectedPhrase && phrasesData && phrasesData[selectedPhrase] && (
        <div className="fixed right-0 top-0 h-screen w-96 bg-[#181818] border-l border-white/10 z-50 overflow-y-auto shadow-2xl">
          <div className="sticky top-0 bg-[#181818] border-b border-white/10 p-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">Phrase Details</h3>
            <button
              onClick={() => setSelectedPhrase(null)}
              className="w-8 h-8 rounded-full bg-[#282828] hover:bg-[#3e3e3e] flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4 text-white" />
            </button>
          </div>

          <div className="p-4 space-y-6">
            {/* Phrase Title */}
            <div>
              <h4 className="text-2xl font-bold text-[#1DB954] mb-2">{selectedPhrase}</h4>
            </div>

            {/* Explanation */}
            <div>
              <h5 className="text-sm font-semibold text-[#a7a7a7] uppercase tracking-wider mb-2">Explanation</h5>
              <p className="text-white text-sm leading-relaxed">{phrasesData[selectedPhrase].explanation}</p>
            </div>

            {/* Examples */}
            <div>
              <h5 className="text-sm font-semibold text-[#a7a7a7] uppercase tracking-wider mb-3">Examples</h5>
              <div className="space-y-4">
                {phrasesData[selectedPhrase].examples.map((example, index) => (
                  <div key={index} className="bg-[#282828] rounded-lg p-4 space-y-2">
                    <p className="text-white text-sm leading-relaxed">{example.en}</p>
                    <p className="text-[#a7a7a7] text-sm italic">{example.vi}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Text Selection Popover with Adjacent Sentences */}
      {popoverPosition && selectionOffset && selectedLineIndex !== null && (
        <div
          className="fixed z-50 bg-[#282828] border border-[#1DB954]/50 rounded-lg p-4 shadow-lg max-w-lg"
          style={{
            left: `${popoverPosition.x}px`,
            top: `${popoverPosition.y}px`,
            transform: "translate(-50%, -100%)",
          }}
          onClick={() => setPopoverPosition(null)}
        >
          <div className="text-white text-sm leading-relaxed space-y-2">
            {/* Previous sentence */}
            {selectedLineIndex > 0 && (
              <div className="text-gray-400">{transcript[selectedLineIndex - 1].target.replace(/^\n/, "").trim()}</div>
            )}

            {/* Current sentence with highlighted selection */}
            <div>
              <span>
                {transcript[selectedLineIndex].target.replace(/^\n/, "").trim().slice(0, selectionOffset.start)}
              </span>
              <span className="bg-[#1DB954] text-black px-1 rounded font-medium">
                {transcript[selectedLineIndex].target
                  .replace(/^\n/, "")
                  .trim()
                  .slice(selectionOffset.start, selectionOffset.end)}
              </span>
              <span>{transcript[selectedLineIndex].target.replace(/^\n/, "").trim().slice(selectionOffset.end)}</span>
            </div>

            {/* Next sentence */}
            {selectedLineIndex < transcript.length - 1 && (
              <div className="text-gray-400">{transcript[selectedLineIndex + 1].target.replace(/^\n/, "").trim()}</div>
            )}
          </div>

          <div className="mt-3 pt-3 border-t border-gray-600 flex gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation()
                const selectedText = transcript[selectedLineIndex].target
                  .replace(/^\n/, "")
                  .trim()
                  .slice(selectionOffset.start, selectionOffset.end)

                const prevText =
                  selectedLineIndex > 0 ? transcript[selectedLineIndex - 1].target.replace(/^\n/, "").trim() : ""

                const currentText = transcript[selectedLineIndex].target.replace(/^\n/, "").trim()
                const currentTextWithQuotes = currentText.replace(selectedText, `"""${selectedText}"""`)

                const nextText =
                  selectedLineIndex < transcript.length - 1
                    ? transcript[selectedLineIndex + 1].target.replace(/^\n/, "").trim()
                    : ""

                const startTime = transcript[selectedLineIndex].start

                const copyText = [
                  prevText,
                  currentTextWithQuotes,
                  nextText,
                  "",
                  `Slug: ${slug}`,
                  `Start Time: ${startTime}s`,
                ]
                  .filter(Boolean)
                  .join("\n")

                navigator.clipboard.writeText(copyText)
                setIsCopied(true)
                setTimeout(() => setIsCopied(false), 3000)
              }}
              disabled={isCopied}
              className="flex-1 px-3 py-1.5 bg-[#1DB954] hover:bg-[#1DB954]/80 text-black text-xs font-medium rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCopied ? "Copied to Clipboard!" : "Copy with Info"}
            </button>
          </div>

          <button
            onClick={() => setPopoverPosition(null)}
            className="absolute top-2 right-2 text-gray-400 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  )
}
