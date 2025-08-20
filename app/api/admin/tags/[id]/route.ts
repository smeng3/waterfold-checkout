import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const { name, color } = await request.json()
    const { id } = params

    if (!name || !color) {
      return NextResponse.json({ success: false, error: "Name and color are required" }, { status: 400 })
    }

    const tag = await db.tags.update(id, { name, color })

    if (!tag) {
      return NextResponse.json({ success: false, error: "Tag not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true, tag })
  } catch (error) {
    console.error("Error updating tag:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to update tag",
      },
      { status: 500 },
    )
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params

    const success = await db.tags.delete(id)

    if (!success) {
      return NextResponse.json({ success: false, error: "Failed to delete tag or tag not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting tag:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to delete tag",
      },
      { status: 500 },
    )
  }
}
