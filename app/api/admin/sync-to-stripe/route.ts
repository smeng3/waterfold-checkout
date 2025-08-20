import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function POST(request: Request) {
  try {
    const { id } = await request.json()

    if (!id) {
      return NextResponse.json({ error: "Invoice ID is required" }, { status: 400 })
    }

    console.log(`Syncing invoice ${id} to Stripe...`)

    const result = await db.invoices.syncToStripe(id)

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      sessionId: result.sessionId,
    })
  } catch (error) {
    console.error("Error syncing to Stripe:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to sync to Stripe" },
      { status: 500 },
    )
  }
}
