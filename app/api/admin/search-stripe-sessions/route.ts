import { NextResponse } from "next/server"
import Stripe from "stripe"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2023-10-16",
})

export async function POST(request: Request) {
  try {
    const { query, invoiceId } = await request.json()

    console.log(`Searching Stripe sessions for query: "${query}", invoice: ${invoiceId}`)

    // Search for checkout sessions
    const sessions = await stripe.checkout.sessions.list({
      limit: 20,
      expand: ["data.customer", "data.line_items"],
    })

    // Filter sessions based on the query
    const filteredSessions = sessions.data.filter((session) => {
      // Search in metadata
      const metadata = session.metadata || {}
      const metadataString = JSON.stringify(metadata).toLowerCase()

      // Search in customer email
      const customerEmail = session.customer_details?.email?.toLowerCase() || ""

      // Search in line items
      const lineItemsString =
        session.line_items?.data
          ?.map((item) => item.description || "")
          .join(" ")
          .toLowerCase() || ""

      const searchTerm = query.toLowerCase()

      return (
        metadataString.includes(searchTerm) ||
        customerEmail.includes(searchTerm) ||
        lineItemsString.includes(searchTerm) ||
        session.id.includes(searchTerm)
      )
    })

    console.log(`Found ${filteredSessions.length} matching sessions`)

    return NextResponse.json({
      success: true,
      sessions: filteredSessions.map((session) => ({
        id: session.id,
        payment_status: session.payment_status,
        amount_total: session.amount_total,
        currency: session.currency,
        customer_details: session.customer_details,
        metadata: session.metadata,
        created: session.created,
        url: session.url,
      })),
    })
  } catch (error) {
    console.error("Error searching Stripe sessions:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to search Stripe sessions",
      },
      { status: 500 },
    )
  }
}
