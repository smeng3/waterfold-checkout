import { NextResponse } from "next/server"
import Stripe from "stripe"
import { db } from "@/lib/db"

// Initialize Stripe with the secret key
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2023-10-16",
})

export async function POST(request: Request) {
  try {
    const { paymentType, customerEmail, customerName, invoiceId, orderId, amount } = await request.json()

    console.log("Creating checkout session for invoice:", invoiceId)

    // Get invoice details including tags
    const invoice = await db.invoices.getById(invoiceId)
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 })
    }

    // Get tag details for metadata
    const allTags = await db.tags.listAll()
    const invoiceTags = allTags.filter((tag) => invoice.tags.includes(tag.id))

    // Update invoice with customer information and set status to preparing
    await db.invoices.updateStatus(invoiceId, "preparing", undefined, customerName, customerEmail)

    // Prepare comprehensive metadata for Stripe
    const metadata: Record<string, string> = {
      // Core identifiers
      transaction_id: invoice.id,
      order_id: invoice.order_id,
      invoice_id: invoiceId, // Keep for backward compatibility

      // Customer information
      customer_name: customerName,
      customer_email: customerEmail,
      payment_type: paymentType,

      // Tag information for SmartSuite sync
      tag_count: invoiceTags.length.toString(),
      tag_ids: invoice.tags.join(","),
      tag_names: invoiceTags.map((tag) => tag.name).join(","),
      tag_colors: invoiceTags.map((tag) => tag.color).join(","),

      // Additional metadata for webhook processing
      created_at: invoice.created_at.toISOString(),
      amount_cents: invoice.amount.toString(),

      // SmartSuite sync flags
      sync_to_smartsuite: "true",
      last_updated: new Date().toISOString(),
    }

    // If we have many tags, we might hit Stripe's metadata limits (500 chars per key, 40 keys max)
    // So let's create a structured approach
    if (invoiceTags.length > 0) {
      // Store individual tag details (up to 10 tags to stay within limits)
      invoiceTags.slice(0, 10).forEach((tag, index) => {
        metadata[`tag_${index + 1}_id`] = tag.id
        metadata[`tag_${index + 1}_name`] = tag.name
        metadata[`tag_${index + 1}_color`] = tag.color
        metadata[`tag_${index + 1}_is_system`] = tag.is_system.toString()
      })
    }

    console.log("Stripe metadata to be stored:", metadata)

    // Create Stripe checkout session with comprehensive metadata
    const session = await stripe.checkout.sessions.create({
      payment_method_types: paymentType === "card" ? ["card"] : ["us_bank_account"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `Payment for Order #${invoice.order_id}`,
              description:
                invoiceTags.length > 0
                  ? `Tags: ${invoiceTags.map((tag) => tag.name).join(", ")}`
                  : `Transaction ID: ${invoice.id}`,
            },
            unit_amount: amount,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/invoice/${invoiceId}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/invoice/${invoiceId}?canceled=true`,
      customer_email: customerEmail,
      metadata,
    })

    console.log("Checkout session created with ID:", session.id)
    console.log("Metadata stored in Stripe:", session.metadata)

    // Update invoice with stripe session ID and set status to processing
    await db.invoices.updateStatus(invoiceId, "processing", undefined, undefined, undefined, session.id)

    // Return the checkout URL
    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error("Error creating checkout session:", error)

    // Update invoice status to failed if there was an error
    if (request.body) {
      try {
        const { invoiceId } = await request.json()
        if (invoiceId) {
          await db.invoices.updateStatus(invoiceId, "failed")
        }
      } catch (e) {
        // Ignore errors in error handling
      }
    }

    return NextResponse.json({ error: "Error creating checkout session" }, { status: 500 })
  }
}
