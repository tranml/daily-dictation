"use client"

import { useState } from "react"
import { Music, Video } from "lucide-react"
import Image from "next/image"
import Link from "next/link" // Added Link for navigation

interface FileItem {
  id: number
  name: string
  slug: string // Added slug to interface
  type: "audio" | "video"
  thumbnailUrl: string
  projectId: number | null // added projectId to interface
}

interface FileListProps {
  files: FileItem[]
}

export function FileList({ files }: FileListProps) {
  const [showOnlyNoProject, setShowOnlyNoProject] = useState(true)

  const filteredFiles = showOnlyNoProject
    ? files.filter((file) => file.projectId === null || file.projectId === 0)
    : files

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <span className="text-[#a7a7a7] text-sm">
          {filteredFiles.length} {filteredFiles.length === 1 ? "item" : "items"}
        </span>
        <button
          onClick={() => setShowOnlyNoProject(!showOnlyNoProject)}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            showOnlyNoProject ? "bg-[#1DB954] text-black" : "bg-[#282828] text-white hover:bg-[#3e3e3e]"
          }`}
        >
          {showOnlyNoProject ? "Standalone Only" : "Show All"}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {filteredFiles.map((file) => (
          <Link
            href={`/dictation-exercise/${file.slug}`}
            key={file.id}
            className="group bg-[#181818] hover:bg-[#282828] rounded-md p-4 transition-all duration-300 cursor-pointer"
          >
            <div className="relative aspect-square mb-4 rounded-md overflow-hidden shadow-lg">
              <Image src={file.thumbnailUrl || "/placeholder.svg"} alt={file.name} fill className="object-cover" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <div className="w-12 h-12 bg-[#1DB954] rounded-full flex items-center justify-center shadow-xl transform translate-y-2 group-hover:translate-y-0 transition-transform">
                  {file.type === "audio" ? (
                    <Music className="w-5 h-5 text-black" />
                  ) : (
                    <Video className="w-5 h-5 text-black" />
                  )}
                </div>
              </div>
            </div>

            <h3 className="text-white font-semibold text-sm truncate mb-1">{file.name}</h3>

            <div className="flex items-center gap-1.5 text-[#a7a7a7] text-xs">
              {file.type === "audio" ? <Music className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
              <span className="capitalize">{file.type}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
