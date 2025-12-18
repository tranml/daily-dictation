import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params

    const res = await fetch(`https://cfw-dict-dict.developedbyluan.workers.dev/${slug}`, {
      next: { revalidate: 3600 }, // Cache for 1 hour
    })

    if (!res.ok) {
      return NextResponse.json({ error: "Failed to fetch phrases" }, { status: res.status })
    }

    const data = await res.json()

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error fetching phrases:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
