import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function POST(request: Request) {
  try {
    const { order_id, amount, tags } = await request.json()

    if (!order_id || !amount) {
      return NextResponse.json({ error: "Order ID and amount are required" }, { status: 400 })
    }

    // Create invoice in database
    const invoice = await db.invoices.create({
      order_id,
      amount,
      status: "pending",
      tags: tags || [],
    })

    return NextResponse.json({ success: true, invoice })
  } catch (error) {
    console.error("Error creating invoice:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create invoice" },
      { status: 500 },
    )
  }
}
