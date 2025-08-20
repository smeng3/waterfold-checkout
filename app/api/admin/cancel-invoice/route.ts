import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function POST(request: Request) {
  try {
    const { id } = await request.json()

    console.log(`Attempting to cancel invoice with ID: ${id}`)

    if (!id) {
      console.error("No invoice ID provided")
      return NextResponse.json({ success: false, error: "Invoice ID is required" }, { status: 400 })
    }

    // First check if the invoice exists
    const invoice = await db.invoices.getById(id)
    if (!invoice) {
      console.error(`Invoice with ID ${id} not found`)
      return NextResponse.json({ success: false, error: "Invoice not found" }, { status: 404 })
    }

    // Check if the invoice is already paid
    if (invoice.status === "paid") {
      console.error(`Cannot cancel paid invoice with ID ${id}`)
      return NextResponse.json({ success: false, error: "Cannot cancel a paid invoice" }, { status: 400 })
    }

    // Check if the invoice is already canceled
    if (invoice.status === "canceled") {
      console.error(`Invoice with ID ${id} is already canceled`)
      return NextResponse.json({ success: false, error: "Invoice is already canceled" }, { status: 400 })
    }

    const updatedInvoice = await db.invoices.cancelInvoice(id)

    if (!updatedInvoice) {
      console.error(`Failed to cancel invoice with ID ${id}`)
      return NextResponse.json({ success: false, error: "Failed to cancel invoice" }, { status: 500 })
    }

    console.log(`Successfully canceled invoice with ID ${id}`)
    return NextResponse.json({ success: true, invoice: updatedInvoice })
  } catch (error) {
    console.error("Error canceling invoice:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to cancel invoice",
        details: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 },
    )
  }
}
