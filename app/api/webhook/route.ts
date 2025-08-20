import { NextResponse } from "next/server"
import Stripe from "stripe"
import { headers } from "next/headers"
import { db } from "@/lib/db"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2023-10-16",
})

// Use the webhook secret from environment variables
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

export async function POST(request: Request) {
  const body = await request.text()
  const signature = headers().get("stripe-signature") as string

  let event: Stripe.Event

  try {
    // Verify the event came from Stripe using the webhook secret
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret!)
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "Unknown error"
    console.log(`❌ Error message: ${errorMessage}`)
    return NextResponse.json({ error: `Webhook Error: ${errorMessage}` }, { status: 400 })
  }

  // Handle the event
  console.log(`✅ Webhook received: ${event.type}`)

  // Handle specific event types
  switch (event.type) {
    case "checkout.session.completed":
      const checkoutSession = event.data.object as Stripe.Checkout.Session

      // Log the successful payment with comprehensive metadata
      console.log(`💰 Payment successful for session: ${checkoutSession.id}`)
      console.log(`Transaction ID: ${checkoutSession.metadata?.transaction_id}`)
      console.log(`Order ID: ${checkoutSession.metadata?.order_id}`)
      console.log(`Payment status: ${checkoutSession.payment_status}`)
      console.log(`Tags: ${checkoutSession.metadata?.tag_names}`)
      console.log(`Full metadata for SmartSuite:`, checkoutSession.metadata)

      // Update invoice status in database
      if (checkoutSession.metadata?.transaction_id && checkoutSession.payment_status === "paid") {
        await db.invoices.updateStatus(
          checkoutSession.metadata.transaction_id,
          "paid",
          checkoutSession.metadata.payment_type as "card" | "us_bank_account",
        )

        // Record payment in payments table
        await db.payments.create({
          invoiceId: checkoutSession.metadata.transaction_id,
          sessionId: checkoutSession.id,
          paymentIntentId: checkoutSession.payment_intent,
          status: "completed",
          paymentMethod: checkoutSession.metadata.payment_type,
        })

        // Log metadata for SmartSuite webhook processing
        console.log(`📊 SmartSuite Sync Data:`, {
          transaction_id: checkoutSession.metadata.transaction_id,
          order_id: checkoutSession.metadata.order_id,
          amount_cents: checkoutSession.metadata.amount_cents,
          customer_name: checkoutSession.metadata.customer_name,
          customer_email: checkoutSession.metadata.customer_email,
          tag_names: checkoutSession.metadata.tag_names,
          tag_ids: checkoutSession.metadata.tag_ids,
          tag_colors: checkoutSession.metadata.tag_colors,
          payment_status: "paid",
          paid_at: new Date().toISOString(),
        })
      }
      break

    case "checkout.session.async_payment_succeeded":
      const asyncSession = event.data.object as Stripe.Checkout.Session
      console.log(`💰 Async payment succeeded for session: ${asyncSession.id}`)
      console.log(`SmartSuite metadata:`, asyncSession.metadata)

      // Update invoice status in database
      if (asyncSession.metadata?.transaction_id) {
        await db.invoices.updateStatus(
          asyncSession.metadata.transaction_id,
          "paid",
          asyncSession.metadata.payment_type as "card" | "us_bank_account",
        )

        // Record payment in payments table
        await db.payments.create({
          invoiceId: asyncSession.metadata.transaction_id,
          sessionId: asyncSession.id,
          paymentIntentId: asyncSession.payment_intent,
          status: "completed",
          paymentMethod: asyncSession.metadata.payment_type,
        })
      }
      break

    case "checkout.session.async_payment_failed":
      const failedSession = event.data.object as Stripe.Checkout.Session
      console.log(`❌ Async payment failed for session: ${failedSession.id}`)
      console.log(`SmartSuite metadata:`, failedSession.metadata)

      // Update invoice status in database
      if (failedSession.metadata?.transaction_id) {
        await db.invoices.updateStatus(failedSession.metadata.transaction_id, "failed")

        // Record payment in payments table
        await db.payments.create({
          invoiceId: failedSession.metadata.transaction_id,
          sessionId: failedSession.id,
          paymentIntentId: failedSession.payment_intent,
          status: "failed",
          paymentMethod: failedSession.metadata.payment_type,
        })
      }
      break

    case "checkout.session.expired":
      // Handle expired checkout sessions
      const expiredSession = event.data.object as Stripe.Checkout.Session
      console.log(`⏰ Checkout session expired: ${expiredSession.id}`)
      console.log(`SmartSuite metadata:`, expiredSession.metadata)
      break

    default:
      console.log(`Unhandled event type: ${event.type}`)
  }

  return NextResponse.json({ received: true })
}

// To handle the raw body for Stripe webhook verification
export const config = {
  api: {
    bodyParser: false,
  },
}
