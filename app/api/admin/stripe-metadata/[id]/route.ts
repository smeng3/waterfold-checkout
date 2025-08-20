import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params

    if (!id) {
      return NextResponse.json({ error: "Invoice ID is required" }, { status: 400 })
    }

    console.log(`Retrieving Stripe metadata for invoice ${id}...`)

    const result = await db.invoices.getStripeSessionMetadata(id)

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      metadata: result.metadata,
      message: result.message,
    })
  } catch (error) {
    console.error("Error retrieving Stripe metadata:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to retrieve Stripe metadata" },
      { status: 500 },
    )
  }
}
