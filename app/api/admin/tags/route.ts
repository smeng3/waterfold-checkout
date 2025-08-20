import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET() {
  try {
    console.log("GET /api/admin/tags - Starting request")

    // Initialize system tags if they don't exist
    await db.tags.initializeSystemTags()

    const tags = await db.tags.listAll()
    console.log(`GET /api/admin/tags - Retrieved ${tags.length} tags`)

    return NextResponse.json({ success: true, tags })
  } catch (error) {
    console.error("GET /api/admin/tags - Error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch tags",
        details: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  try {
    console.log("POST /api/admin/tags - Starting request")

    const body = await request.json()
    console.log("POST /api/admin/tags - Request body:", body)

    const { name, color, is_system } = body

    if (!name || !color) {
      console.log("POST /api/admin/tags - Missing required fields")
      return NextResponse.json({ success: false, error: "Name and color are required" }, { status: 400 })
    }

    const tag = await db.tags.create({
      name: name.trim(),
      color: color.trim(),
      is_system: is_system || false,
    })

    console.log("POST /api/admin/tags - Tag created:", tag)

    return NextResponse.json({ success: true, tag })
  } catch (error) {
    console.error("POST /api/admin/tags - Error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to create tag",
        details: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 },
    )
  }
}
