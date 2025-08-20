import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function POST(request: Request) {
  try {
    const { id, order_id } = await request.json()

    if (!id || !order_id) {
      return NextResponse.json({ error: "Invoice ID and Order ID are required" }, { status: 400 })
    }

    const updatedInvoice = await db.invoices.updateOrderId(id, order_id)

    if (!updatedInvoice) {
      return NextResponse.json({ error: "Invoice not found or update failed" }, { status: 404 })
    }

    return NextResponse.json({ success: true, invoice: updatedInvoice })
  } catch (error) {
    console.error("Error updating invoice:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update invoice" },
      { status: 500 },
    )
  }
}
