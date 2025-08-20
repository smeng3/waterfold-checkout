import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function POST(request: Request) {
  try {
    const { id } = await request.json()

    console.log(`Attempting to delete invoice with ID: ${id}`)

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
      console.error(`Cannot delete paid invoice with ID ${id}`)
      return NextResponse.json({ success: false, error: "Cannot delete a paid invoice" }, { status: 400 })
    }

    const success = await db.invoices.deleteInvoice(id)

    if (!success) {
      console.error(`Failed to delete invoice with ID ${id}`)
      return NextResponse.json({ success: false, error: "Failed to delete invoice" }, { status: 500 })
    }

    console.log(`Successfully deleted invoice with ID ${id}`)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting invoice:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to delete invoice",
        details: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 },
    )
  }
}
