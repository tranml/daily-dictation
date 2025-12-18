import { ArrowLeft, User, ExternalLink } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { DictationExercise } from "@/components/dictation-exercise"

interface FileData {
  id: number
  name: string
  slug: string
  description: string | null
  status: string
  author: string
  authorUrl: string
  mediaUrl: string
  jsonId: number | null
  type: "audio" | "video"
  thumbnailUrl: string
  downloadUrls: string
}

interface TranscriptLine {
  id: number
  start: number
  end: number
  target: string
  ipa: string
  mine: string
  speaker: string
}

interface PageProps {
  params: Promise<{ slug: string }>
}

async function getFileBySlug(slug: string): Promise<FileData | null> {
  try {
    const res = await fetch(`https://flucom-api-bun.developedbyluan.workers.dev/files/by-slug/${slug}`, {
      next: { revalidate: 60 },
    })
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

async function getTranscript(jsonId: number): Promise<TranscriptLine[]> {
  try {
    const res = await fetch(`https://flucom-api-bun.developedbyluan.workers.dev/json/${jsonId}`, {
      next: { revalidate: 60 },
    })
    if (!res.ok) return []
    return res.json()
  } catch {
    return []
  }
}

export default async function DictationExercisePage({ params }: PageProps) {
  const { slug } = await params
  const file = await getFileBySlug(slug)

  if (!file) {
    return (
      <div className="min-h-screen bg-[#121212] text-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">File not found</h1>
          <Link href="/" className="text-[#1DB954] hover:underline">
            Go back to library
          </Link>
        </div>
      </div>
    )
  }

  const transcript = file.jsonId ? await getTranscript(file.jsonId) : []

  const downloadUrls = JSON.parse(file.downloadUrls || "[]") as { name: string; url: string }[]

  return (
    <div className="min-h-screen bg-[#121212] text-white">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-[#121212]/95 backdrop-blur-sm border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link
            href={`https://speakfc.com/media/${file.slug}`}
            className="w-10 h-10 rounded-full bg-[#282828] hover:bg-[#3e3e3e] flex items-center justify-center transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-lg font-semibold truncate">{file.name}</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* File Info Section */}
        <div className="flex flex-col sm:flex-row gap-6 mb-8">
          <div className="relative w-full sm:w-48 aspect-square rounded-lg overflow-hidden shadow-2xl flex-shrink-0">
            <Image src={file.thumbnailUrl || "/placeholder.svg"} alt={file.name} fill className="object-cover" />
          </div>

          <div className="flex flex-col justify-end">
            <span className="text-xs uppercase tracking-wider text-[#a7a7a7] mb-2">
              {file.type === "audio" ? "Audio" : "Video"} Exercise
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold mb-4 text-balance">{file.name}</h2>

            <div className="flex items-center gap-2 text-sm text-[#a7a7a7]">
              <User className="w-4 h-4" />
              <span>By</span>
              <a
                href={file.authorUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white hover:underline flex items-center gap-1"
              >
                {file.author}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {downloadUrls.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {downloadUrls.map((dl, idx) => (
                  <a
                    key={idx}
                    href={dl.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-[#282828] hover:bg-[#3e3e3e] rounded-full text-xs font-medium transition-colors"
                  >
                    {dl.name}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <DictationExercise type={file.type} mediaUrl={file.mediaUrl} transcript={transcript.json} slug={slug} />
      </main>
    </div>
  )
}
