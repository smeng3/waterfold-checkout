"use client"

import type React from "react"
import type { Invoice } from "@/lib/db"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { CreditCard, Building, AlertCircle } from "lucide-react"
import { formatCurrency } from "@/lib/utils"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface InvoicePaymentFormProps {
  invoice: Invoice
}

export default function InvoicePaymentForm({ invoice }: InvoicePaymentFormProps) {
  const [paymentType, setPaymentType] = useState<"card" | "us_bank_account">("card")
  const [isLoading, setIsLoading] = useState(false)
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)

  // Calculate the amount with fee for card payments
  const baseAmount = invoice.amount / 100 // Convert cents to dollars for display
  const cardAmount = baseAmount * 1.03 // Add 3% for card payments

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          paymentType,
          customerEmail: email,
          customerName: name,
          invoiceId: invoice.id,
          orderId: invoice.order_id,
          amount: paymentType === "card" ? Math.round(invoice.amount * 1.03) : invoice.amount,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong")
      }

      // Redirect to Stripe Checkout
      window.location.href = data.url
    } catch (error) {
      console.error("Error:", error)
      setError(error instanceof Error ? error.message : "Failed to create checkout session. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-6">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="john@example.com"
                  required
                />
              </div>
            </div>

            <div>
              <h2 className="text-lg font-medium mb-3">Select Payment Method</h2>
              <RadioGroup
                value={paymentType}
                onValueChange={(value) => setPaymentType(value as "card" | "us_bank_account")}
                className="grid grid-cols-2 gap-4"
              >
                <div className="relative">
                  <RadioGroupItem value="card" id="card" className="peer sr-only" />
                  <Label
                    htmlFor="card"
                    className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                  >
                    <CreditCard className="mb-3 h-6 w-6" />
                    <span className="text-sm font-medium">Credit Card</span>
                    <span className="mt-1 text-xs text-muted-foreground">{formatCurrency(cardAmount)}</span>
                    <span className="mt-1 text-xs text-muted-foreground text-red-500">+3% fee</span>
                  </Label>
                </div>

                <div className="relative">
                  <RadioGroupItem value="us_bank_account" id="bank" className="peer sr-only" />
                  <Label
                    htmlFor="bank"
                    className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                  >
                    <Building className="mb-3 h-6 w-6" />
                    <span className="text-sm font-medium">Bank Account</span>
                    <span className="mt-1 text-xs text-muted-foreground">{formatCurrency(baseAmount)}</span>
                    <span className="mt-1 text-xs text-muted-foreground text-green-500">No fee</span>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="pt-4">
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading
                  ? "Processing..."
                  : `Pay ${formatCurrency(paymentType === "card" ? cardAmount : baseAmount)}`}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </form>
  )
}
