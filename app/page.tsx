import { FileList } from "@/components/file-list"

interface FileItem {
  id: number
  name: string
  slug: string
  description: string | null
  status: string
  author: string
  authorUrl: string
  mediaUrl: string
  jsonId: number
  type: "audio" | "video"
  thumbnailUrl: string
  allowedRoles: string
  downloadUrls: string
  projectId: number | null
  folderId: number
  order: number
  createdAt: string
  updatedAt: string
}

async function getFiles(): Promise<FileItem[]> {
  const res = await fetch("https://flucom-api-bun.developedbyluan.workers.dev/files?limit=1000", {
    next: { revalidate: 60 },
  })

  if (!res.ok) {
    throw new Error("Failed to fetch files")
  }

  return res.json()
}

export default async function Home() {
  const files = await getFiles()

  return (
    <main className="min-h-screen bg-[#121212] p-6 md:p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl md:text-3xl font-bold text-white mb-8">Daily Dictation</h1>
        <FileList files={files} />
      </div>
    </main>
  )
}
