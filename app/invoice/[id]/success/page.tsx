import { redirect } from "next/navigation"
import Link from "next/link"
import { CheckCircle, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatCurrency } from "@/lib/utils"
import { db } from "@/lib/db"
import Stripe from "stripe"

export const dynamic = "force-dynamic"

// Initialize Stripe with the secret key
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2023-10-16",
})

export default async function SuccessPage({
  params,
  searchParams,
}: {
  params: { id: string }
  searchParams: { session_id?: string }
}) {
  const id = params.id
  const sessionId = searchParams.session_id

  if (!sessionId) {
    redirect(`/invoice/${id}`)
  }

  // Get invoice from database
  const invoice = await db.invoices.getById(id)

  if (!invoice) {
    return (
      <main className="container mx-auto py-10 px-4 max-w-md">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mb-4">
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Invoice Not Found</h1>
          <p className="text-gray-600 mb-6">We couldn't find the invoice you're looking for.</p>
          <Button asChild>
            <Link href="/">Return to Home</Link>
          </Button>
        </div>
      </main>
    )
  }

  try {
    // Verify payment with Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionId)

    // Check if payment was successful and update invoice if needed
    if (session.payment_status === "paid" && invoice.status !== "paid") {
      await db.invoices.updateStatus(id, "paid", session.metadata?.paymentType as "card" | "us_bank_account")

      // Record payment in payments table
      await db.payments.create({
        invoiceId: id,
        sessionId: session.id,
        paymentIntentId: session.payment_intent,
        status: "completed",
        paymentMethod: session.metadata?.paymentType,
      })

      // Refresh invoice data
      invoice.status = "paid"
      invoice.paid_at = new Date()
      invoice.payment_method = session.metadata?.paymentType as "card" | "us_bank_account"
    }

    if (session.payment_status !== "paid") {
      return (
        <main className="container mx-auto py-10 px-4 max-w-md">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-yellow-100 mb-4">
              <AlertCircle className="h-8 w-8 text-yellow-600" />
            </div>
            <h1 className="text-2xl font-bold mb-2">Payment Processing</h1>
            <p className="text-gray-600 mb-6">Your payment is still being processed. Please check back later.</p>
            <Button asChild>
              <Link href="/">Return to Home</Link>
            </Button>
          </div>
        </main>
      )
    }

    return (
      <main className="container mx-auto py-10 px-4 max-w-md">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Payment Successful!</h1>
          <p className="text-gray-600 mb-6">
            Thank you for your payment. Your transaction has been verified and completed successfully.
          </p>
          <div className="bg-gray-50 rounded-lg p-4 text-left mb-6">
            <p className="text-sm text-gray-500 mb-1">Order ID</p>
            <p className="font-medium mb-3">{invoice.order_id}</p>
            <p className="text-sm text-gray-500 mb-1">Amount Paid</p>
            <p className="font-medium mb-3">{formatCurrency(invoice.amount / 100)}</p>
            <p className="text-sm text-gray-500 mb-1">Payment Date</p>
            <p className="font-medium">
              {invoice.paid_at instanceof Date
                ? invoice.paid_at.toLocaleDateString()
                : invoice.paid_at
                  ? new Date(invoice.paid_at).toLocaleDateString()
                  : new Date().toLocaleDateString()}
            </p>
            <p className="text-sm text-gray-500 mb-1">Payment Method</p>
            <p className="font-medium">{invoice.payment_method === "card" ? "Credit Card" : "Bank Account"}</p>
          </div>
          <Button asChild>
            <Link href="/">Return to Home</Link>
          </Button>
        </div>
      </main>
    )
  } catch (error) {
    console.error("Error verifying payment:", error)

    return (
      <main className="container mx-auto py-10 px-4 max-w-md">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mb-4">
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Payment Verification Failed</h1>
          <p className="text-gray-600 mb-6">We couldn't verify your payment. Please contact support.</p>
          <div className="space-y-4">
            <Button asChild variant="outline" className="w-full">
              <Link href={`/invoice/${id}`}>Return to Invoice</Link>
            </Button>
            <Button asChild className="w-full">
              <Link href="/">Return to Home</Link>
            </Button>
          </div>
        </div>
      </main>
    )
  }
}
