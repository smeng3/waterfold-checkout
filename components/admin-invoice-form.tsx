"use client"

import type React from "react"
import type { Invoice, InvoiceTag } from "@/lib/db"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/use-toast"
import { X } from "lucide-react"

interface AdminInvoiceFormProps {
  onInvoiceCreated?: (invoice: Invoice) => void
}

export default function AdminInvoiceForm({ onInvoiceCreated }: AdminInvoiceFormProps) {
  const [orderId, setOrderId] = useState("")
  const [amount, setAmount] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [generatedLink, setGeneratedLink] = useState<string | null>(null)
  const [createdInvoiceId, setCreatedInvoiceId] = useState<string | null>(null)
  const [availableTags, setAvailableTags] = useState<InvoiceTag[]>([])
  const [selectedTags, setSelectedTags] = useState<string[]>([])

  // Fetch available tags
  useEffect(() => {
    const fetchTags = async () => {
      try {
        const response = await fetch("/api/admin/tags")
        const data = await response.json()

        if (response.ok) {
          setAvailableTags(data.tags || [])
        }
      } catch (error) {
        console.error("Error fetching tags:", error)
      }
    }

    fetchTags()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      // Convert amount to cents (for Stripe)
      const amountInCents = Math.round(Number.parseFloat(amount) * 100)

      if (isNaN(amountInCents) || amountInCents <= 0) {
        throw new Error("Please enter a valid amount")
      }

      if (!orderId.trim()) {
        throw new Error("Please enter an Order ID")
      }

      // Create invoice via API
      const response = await fetch("/api/admin/create-invoice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          order_id: orderId.trim(),
          amount: amountInCents,
          tags: selectedTags,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to create invoice")
      }

      console.log("Invoice created:", data.invoice)
      setCreatedInvoiceId(data.invoice.id)

      // Generate payment link
      const baseUrl = window.location.origin
      const paymentLink = `${baseUrl}/invoice/${data.invoice.id}`

      setGeneratedLink(paymentLink)
      toast({
        title: "Invoice created",
        description: `The invoice has been created successfully with Transaction ID: ${data.invoice.id}`,
      })

      // Call the callback if provided
      if (onInvoiceCreated && data.invoice) {
        const processedInvoice = {
          ...data.invoice,
          created_at: new Date(data.invoice.created_at),
          paid_at: data.invoice.paid_at ? new Date(data.invoice.paid_at) : undefined,
        }
        onInvoiceCreated(processedInvoice)
      }

      // Reset form
      setOrderId("")
      setAmount("")
      setSelectedTags([])
    } catch (error) {
      console.error("Error creating invoice:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create invoice",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const copyToClipboard = () => {
    if (generatedLink) {
      navigator.clipboard.writeText(generatedLink)
      toast({
        title: "Copied to clipboard",
        description: "Payment link copied to clipboard",
      })
    }
  }

  const openPaymentLink = () => {
    if (generatedLink) {
      window.open(generatedLink, "_blank")
    }
  }

  const toggleTag = (tagId: string) => {
    setSelectedTags((prev) => (prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]))
  }

  const removeTag = (tagId: string) => {
    setSelectedTags((prev) => prev.filter((id) => id !== tagId))
  }

  const getTagById = (tagId: string) => availableTags.find((tag) => tag.id === tagId)

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="orderId">Order ID</Label>
            <Input
              id="orderId"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="Enter order ID from SmartSuite"
              required
            />
            <p className="text-xs text-muted-foreground">Please enter the accurate Order ID from SmartSuite</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Amount ($)</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required
            />
          </div>

          {/* Tag Selection */}
          <div className="space-y-2">
            <Label>Tags (Optional)</Label>
            <div className="space-y-3">
              {/* Selected Tags */}
              {selectedTags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {selectedTags.map((tagId) => {
                    const tag = getTagById(tagId)
                    if (!tag) return null
                    return (
                      <Badge
                        key={tagId}
                        style={{ backgroundColor: tag.color, color: "white" }}
                        className="flex items-center gap-1"
                      >
                        {tag.name}
                        <button
                          type="button"
                          onClick={() => removeTag(tagId)}
                          className="ml-1 hover:bg-black/20 rounded-full p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    )
                  })}
                </div>
              )}

              {/* Available Tags */}
              <div className="flex flex-wrap gap-2">
                {availableTags
                  .filter((tag) => !selectedTags.includes(tag.id))
                  .map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className="transition-opacity hover:opacity-80"
                    >
                      <Badge
                        variant="outline"
                        style={{
                          borderColor: tag.color,
                          color: tag.color,
                          backgroundColor: `${tag.color}10`,
                        }}
                      >
                        + {tag.name}
                      </Badge>
                    </button>
                  ))}
              </div>
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Creating..." : "Create Invoice"}
          </Button>
        </form>

        {generatedLink && (
          <div className="mt-6 p-4 bg-muted rounded-md">
            <p className="text-sm font-medium mb-2">Payment Link:</p>
            <div className="flex items-center gap-2">
              <Input value={generatedLink} readOnly />
              <Button variant="outline" size="sm" onClick={copyToClipboard}>
                Copy
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2 mb-4">
              Share this link with your customer to complete payment
            </p>

            <Button className="w-full" onClick={openPaymentLink}>
              Open Payment Page
            </Button>

            {createdInvoiceId && (
              <p className="text-xs text-muted-foreground mt-2">Transaction ID: {createdInvoiceId}</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
