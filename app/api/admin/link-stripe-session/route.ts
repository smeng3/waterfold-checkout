import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import Stripe from "stripe"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
})

export async function POST(request: NextRequest) {
  try {
    const { invoiceId, sessionId } = await request.json()

    if (!invoiceId || !sessionId) {
      return NextResponse.json({ error: "Invoice ID and Session ID are required" }, { status: 400 })
    }

    console.log(`Linking session ${sessionId} to invoice ${invoiceId}`)

    // First, get the invoice details
    const { data: invoice, error: fetchError } = await supabase
      .from("invoices")
      .select("*, invoice_tags(tag_id, invoice_tags(name, color))")
      .eq("id", invoiceId)
      .single()

    if (fetchError || !invoice) {
      console.error("Error fetching invoice:", fetchError)
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 })
    }

    // Get the Stripe session to verify it exists
    let stripeSession
    try {
      stripeSession = await stripe.checkout.sessions.retrieve(sessionId)
    } catch (stripeError) {
      console.error("Error retrieving Stripe session:", stripeError)
      return NextResponse.json({ error: "Stripe session not found" }, { status: 404 })
    }

    // Get all tags for this invoice
    const { data: invoiceTags } = await supabase
      .from("invoice_tags")
      .select("tags(id, name, color)")
      .eq("invoice_id", invoiceId)

    const tags = invoiceTags?.map((it) => it.tags).filter(Boolean) || []

    // Prepare metadata for Stripe
    const metadata = {
      order_id: invoice.order_id,
      invoice_id: invoiceId,
      sync_timestamp: new Date().toISOString(),
      smartsuite_ready: "true",
      // Add tag information
      tag_count: tags.length.toString(),
      ...tags.reduce(
        (acc, tag, index) => {
          acc[`tag_${index + 1}_id`] = tag.id
          acc[`tag_${index + 1}_name`] = tag.name
          acc[`tag_${index + 1}_color`] = tag.color
          return acc
        },
        {} as Record<string, string>,
      ),
    }

    // Update Stripe session metadata
    try {
      await stripe.checkout.sessions.update(sessionId, {
        metadata,
      })
      console.log("Successfully updated Stripe session metadata:", metadata)
    } catch (stripeError) {
      console.error("Error updating Stripe metadata:", stripeError)
      return NextResponse.json({ error: "Failed to update Stripe metadata" }, { status: 500 })
    }

    // Try to update the invoice with the stripe_session_id using raw SQL
    try {
      const { error: updateError } = await supabase.rpc("execute_sql", {
        sql: `UPDATE invoices SET stripe_session_id = $1, status = 'processing', updated_at = NOW() WHERE id = $2`,
        params: [sessionId, invoiceId],
      })

      if (updateError) {
        console.log("RPC method failed, trying direct update...")

        // Fallback: try direct update
        const { error: directUpdateError } = await supabase
          .from("invoices")
          .update({
            status: "processing",
            updated_at: new Date().toISOString(),
          })
          .eq("id", invoiceId)

        if (directUpdateError) {
          console.error("Direct update also failed:", directUpdateError)
          // Don't fail the entire operation since Stripe metadata was updated
        }
      }
    } catch (dbError) {
      console.error("Database update failed:", dbError)
      // Don't fail the entire operation since Stripe metadata was updated
    }

    // Create a record in a separate table to track the link
    try {
      await supabase.from("invoice_stripe_links").upsert({
        invoice_id: invoiceId,
        stripe_session_id: sessionId,
        metadata: metadata,
        linked_at: new Date().toISOString(),
      })
    } catch (linkError) {
      console.log("Could not create link record, but continuing...")
    }

    return NextResponse.json({
      success: true,
      message: "Successfully linked Stripe session and updated metadata",
      stripeMetadata: metadata,
      sessionId,
      invoiceId,
    })
  } catch (error) {
    console.error("Error in link-stripe-session:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
