import Link from "next/link"
import { formatCurrency } from "@/lib/utils"
import InvoicePaymentForm from "@/components/invoice-payment-form"
import PaymentStatusDisplay from "@/components/payment-status-display"
import { db } from "@/lib/db"
import { Ban, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { notFound } from "next/navigation"

export const dynamic = "force-dynamic"

export default async function InvoicePage({ params }: { params: { id: string } }) {
  const id = params.id
  const invoice = await db.invoices.getById(id)

  if (!invoice) {
    return notFound()
  }

  // Get tag details
  const allTags = await db.tags.listAll()
  const invoiceTags = allTags.filter((tag) => invoice.tags.includes(tag.id))

  // If the invoice is disabled, show a forbidden message
  if (invoice.status === "disabled") {
    return (
      <main className="container mx-auto py-10 px-4 max-w-md">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mb-4">
            <XCircle className="h-8 w-8 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Invoice Unavailable</h1>
          <p className="text-gray-600 mb-6">This invoice has been disabled and is no longer available for payment.</p>
          <div className="bg-gray-50 rounded-lg p-4 text-left mb-6">
            <p className="text-sm text-gray-500 mb-1">Order ID</p>
            <p className="font-medium mb-3">{invoice.order_id}</p>
            <p className="text-sm text-gray-500 mb-1">Amount</p>
            <p className="font-medium mb-3">{formatCurrency(invoice.amount / 100)}</p>
            <p className="text-sm text-gray-500 mb-1">Status</p>
            <p className="font-medium text-red-600">Disabled</p>
          </div>
          <p className="text-sm text-gray-500 mb-6">
            If you believe this is an error, please contact the invoice creator.
          </p>
          <Button asChild>
            <Link href="/">Return to Home</Link>
          </Button>
        </div>
      </main>
    )
  }

  // If the invoice is canceled, show a canceled message
  if (invoice.status === "canceled") {
    return (
      <main className="container mx-auto py-10 px-4 max-w-md">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-100 mb-4">
            <Ban className="h-8 w-8 text-amber-600" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Invoice Canceled</h1>
          <p className="text-gray-600 mb-6">This invoice has been canceled and is no longer available for payment.</p>
          <div className="bg-gray-50 rounded-lg p-4 text-left mb-6">
            <p className="text-sm text-gray-500 mb-1">Order ID</p>
            <p className="font-medium mb-3">{invoice.order_id}</p>
            <p className="text-sm text-gray-500 mb-1">Amount</p>
            <p className="font-medium mb-3">{formatCurrency(invoice.amount / 100)}</p>
            <p className="text-sm text-gray-500 mb-1">Status</p>
            <p className="font-medium text-amber-600">Canceled</p>
          </div>
          <Button asChild>
            <Link href="/">Return to Home</Link>
          </Button>
        </div>
      </main>
    )
  }

  // If the invoice is already paid, show a success message
  if (invoice.status === "paid") {
    return (
      <main className="container mx-auto py-10 px-4 max-w-md">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
            <svg
              className="w-8 h-8 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold mb-2">Payment Complete</h1>
          <p className="text-gray-600 mb-6">This invoice has already been paid. Thank you for your payment.</p>
          <div className="bg-gray-50 rounded-lg p-4 text-left mb-6">
            <p className="text-sm text-gray-500 mb-1">Order ID</p>
            <p className="font-medium mb-3">{invoice.order_id}</p>
            <p className="text-sm text-gray-500 mb-1">Amount Paid</p>
            <p className="font-medium mb-3">{formatCurrency(invoice.amount / 100)}</p>
            <p className="text-sm text-gray-500 mb-1">Payment Date</p>
            <p className="font-medium mb-3">
              {invoice.paid_at instanceof Date
                ? invoice.paid_at.toLocaleDateString()
                : invoice.paid_at
                  ? new Date(invoice.paid_at).toLocaleDateString()
                  : "Not paid yet"}
            </p>
            <p className="text-sm text-gray-500 mb-1">Payment Method</p>
            <p className="font-medium">{invoice.payment_method === "card" ? "Credit Card" : "Bank Account"}</p>
            {invoiceTags.length > 0 && (
              <>
                <p className="text-sm text-gray-500 mb-1 mt-3">Tags</p>
                <div className="flex flex-wrap gap-1">
                  {invoiceTags.map((tag) => (
                    <Badge key={tag.id} style={{ backgroundColor: tag.color, color: "white" }} className="text-xs">
                      {tag.name}
                    </Badge>
                  ))}
                </div>
              </>
            )}
          </div>
          <Button asChild>
            <Link href="/">Return to Home</Link>
          </Button>
        </div>
      </main>
    )
  }

  return (
    <main className="container mx-auto py-10 px-4 max-w-md">
      <h1 className="text-2xl font-bold mb-6 text-center">Invoice Payment</h1>

      {/* Payment Status */}
      <div className="mb-6">
        <PaymentStatusDisplay status={invoice.status} />
      </div>

      <div className="bg-gray-50 rounded-lg p-4 mb-6">
        <div className="flex justify-between mb-2">
          <span className="text-gray-500">Order ID:</span>
          <span className="font-medium font-mono">{invoice.order_id}</span>
        </div>
        <div className="flex justify-between mb-2">
          <span className="text-gray-500">Amount Due:</span>
          <span className="font-medium">{formatCurrency(invoice.amount / 100)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Transaction ID:</span>
          <span className="font-medium font-mono text-xs">{invoice.id}</span>
        </div>
        {invoiceTags.length > 0 && (
          <div className="mt-3">
            <span className="text-gray-500 text-sm">Tags:</span>
            <div className="flex flex-wrap gap-1 mt-1">
              {invoiceTags.map((tag) => (
                <Badge key={tag.id} style={{ backgroundColor: tag.color, color: "white" }} className="text-xs">
                  {tag.name}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>

      {(invoice.status === "pending" || invoice.status === "preparing" || invoice.status === "processing") && (
        <InvoicePaymentForm invoice={invoice} />
      )}
    </main>
  )
}
