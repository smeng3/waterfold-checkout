import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function POST(request: Request) {
  try {
    const { id } = await request.json()

    console.log(`Attempting to disable invoice with ID: ${id}`)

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
      console.error(`Cannot disable paid invoice with ID ${id}`)
      return NextResponse.json({ success: false, error: "Cannot disable a paid invoice" }, { status: 400 })
    }

    // Check if the invoice is already disabled
    if (invoice.status === "disabled") {
      console.error(`Invoice with ID ${id} is already disabled`)
      return NextResponse.json({ success: false, error: "Invoice is already disabled" }, { status: 400 })
    }

    const updatedInvoice = await db.invoices.disableInvoice(id)

    if (!updatedInvoice) {
      console.error(`Failed to disable invoice with ID ${id}`)
      return NextResponse.json({ success: false, error: "Failed to disable invoice" }, { status: 500 })
    }

    console.log(`Successfully disabled invoice with ID ${id}`)
    return NextResponse.json({ success: true, invoice: updatedInvoice })
  } catch (error) {
    console.error("Error disabling invoice:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to disable invoice",
        details: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 },
    )
  }
}
