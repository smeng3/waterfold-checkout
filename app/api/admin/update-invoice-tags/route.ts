import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function POST(request: Request) {
  try {
    const { id, tags } = await request.json()

    if (!id || !Array.isArray(tags)) {
      return NextResponse.json({ error: "Invoice ID and tags array are required" }, { status: 400 })
    }

    const updatedInvoice = await db.invoices.updateTags(id, tags)

    if (!updatedInvoice) {
      return NextResponse.json({ error: "Invoice not found or update failed" }, { status: 404 })
    }

    return NextResponse.json({ success: true, invoice: updatedInvoice })
  } catch (error) {
    console.error("Error updating invoice tags:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update invoice tags" },
      { status: 500 },
    )
  }
}
