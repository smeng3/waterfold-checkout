"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/use-toast"
import { Save, RefreshCw, X, Eye, ExternalLink } from "lucide-react"
import type { Invoice, InvoiceTag } from "@/lib/db"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import StripeSessionFinder from "./stripe-session-finder"

interface InvoiceEditorProps {
  invoice: Invoice | null
  isOpen: boolean
  onClose: () => void
  onSave: () => void
}

export default function InvoiceEditor({ invoice, isOpen, onClose, onSave }: InvoiceEditorProps) {
  const [orderId, setOrderId] = useState("")
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [availableTags, setAvailableTags] = useState<InvoiceTag[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [isViewingMetadata, setIsViewingMetadata] = useState(false)
  const [stripeMetadata, setStripeMetadata] = useState<any>(null)

  // Initialize form when invoice changes
  useEffect(() => {
    if (invoice) {
      setOrderId(invoice.order_id)
      setSelectedTags(invoice.tags || [])
    }
  }, [invoice])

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

    if (isOpen) {
      fetchTags()
    }
  }, [isOpen])

  const handleSave = async () => {
    if (!invoice) return

    setIsLoading(true)

    try {
      let hasChanges = false

      // Update order ID
      if (orderId !== invoice.order_id) {
        const response = await fetch("/api/admin/update-invoice", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id: invoice.id,
            order_id: orderId,
          }),
        })

        if (!response.ok) {
          const data = await response.json()
          throw new Error(data.error || "Failed to update order ID")
        }
        hasChanges = true
      }

      // Update tags
      if (JSON.stringify(selectedTags.sort()) !== JSON.stringify(invoice.tags.sort())) {
        const response = await fetch("/api/admin/update-invoice-tags", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id: invoice.id,
            tags: selectedTags,
          }),
        })

        if (!response.ok) {
          const data = await response.json()
          throw new Error(data.error || "Failed to update tags")
        }
        hasChanges = true
      }

      if (hasChanges) {
        toast({
          title: "Success",
          description: "Invoice updated successfully. Click 'Sync to Stripe' to update Stripe metadata.",
        })
      } else {
        toast({
          title: "No Changes",
          description: "No changes were made to the invoice.",
        })
      }

      onSave()
      onClose()
    } catch (error) {
      console.error("Error updating invoice:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update invoice",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSyncToStripe = async () => {
    if (!invoice) return

    setIsSyncing(true)

    try {
      const response = await fetch("/api/admin/sync-to-stripe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: invoice.id,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to sync to Stripe")
      }

      toast({
        title: "Success",
        description: "Invoice metadata synced to Stripe successfully. SmartSuite webhooks will receive updated data.",
      })
    } catch (error) {
      console.error("Error syncing to Stripe:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to sync to Stripe",
        variant: "destructive",
      })
    } finally {
      setIsSyncing(false)
    }
  }

  const handleViewMetadata = async () => {
    if (!invoice) return

    setIsViewingMetadata(true)

    try {
      const response = await fetch(`/api/admin/stripe-metadata/${invoice.id}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to retrieve Stripe metadata")
      }

      setStripeMetadata(data.metadata)
    } catch (error) {
      console.error("Error retrieving Stripe metadata:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to retrieve Stripe metadata",
        variant: "destructive",
      })
    } finally {
      setIsViewingMetadata(false)
    }
  }

  const toggleTag = (tagId: string) => {
    setSelectedTags((prev) => (prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]))
  }

  const removeTag = (tagId: string) => {
    setSelectedTags((prev) => prev.filter((id) => id !== tagId))
  }

  const getTagById = (tagId: string) => availableTags.find((tag) => tag.id === tagId)

  if (!invoice) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Invoice</DialogTitle>
          <DialogDescription>
            Transaction ID: {invoice.id}
            {invoice.stripe_session_id && (
              <span className="ml-4 text-xs text-green-600">
                ✓ Stripe Session: {invoice.stripe_session_id.substring(0, 20)}...
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="edit" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="edit">Edit Invoice</TabsTrigger>
            <TabsTrigger value="stripe">Stripe Integration</TabsTrigger>
          </TabsList>

          <TabsContent value="edit" className="space-y-6">
            {/* Order ID */}
            <div className="space-y-2">
              <Label htmlFor="editOrderId">Order ID</Label>
              <Input
                id="editOrderId"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="Enter order ID from SmartSuite"
              />
              <p className="text-xs text-muted-foreground">
                This Order ID will be stored in Stripe metadata for SmartSuite webhook synchronization
              </p>
            </div>

            {/* Tags */}
            <div className="space-y-2">
              <Label>Tags</Label>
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
              <p className="text-xs text-muted-foreground">
                Tags will be included in Stripe metadata for SmartSuite webhook processing
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button onClick={handleSave} disabled={isLoading} className="flex-1">
                {isLoading ? (
                  <>
                    <Save className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="stripe" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ExternalLink className="h-5 w-5" />
                  Stripe Integration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {invoice.stripe_session_id ? (
                  <>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="font-medium text-gray-500">Stripe Session ID</p>
                        <p className="font-mono text-xs bg-gray-100 p-2 rounded">{invoice.stripe_session_id}</p>
                      </div>
                      <div>
                        <p className="font-medium text-gray-500">Status</p>
                        <p className="text-green-600">✓ Connected to Stripe</p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <Button onClick={handleSyncToStripe} disabled={isSyncing} variant="default">
                        {isSyncing ? (
                          <>
                            <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                            Syncing to Stripe...
                          </>
                        ) : (
                          <>
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Sync to Stripe
                          </>
                        )}
                      </Button>

                      <Button onClick={handleViewMetadata} disabled={isViewingMetadata} variant="outline">
                        {isViewingMetadata ? (
                          <>
                            <Eye className="mr-2 h-4 w-4 animate-spin" />
                            Loading...
                          </>
                        ) : (
                          <>
                            <Eye className="mr-2 h-4 w-4" />
                            View Stripe Metadata
                          </>
                        )}
                      </Button>
                    </div>

                    <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-md">
                      <p className="font-medium mb-1">SmartSuite Integration:</p>
                      <p>
                        When you sync to Stripe, the Order ID and Tags will be stored in Stripe's metadata. Your
                        SmartSuite webhooks can then use this data to update records automatically.
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <p className="mb-2">No Stripe session found for this invoice.</p>
                    <p className="text-sm mb-4">
                      Stripe integration is only available for invoices that have been used for payment.
                    </p>

                    {/* Add the Stripe Session Finder component */}
                    <StripeSessionFinder invoiceId={invoice.id} orderId={invoice.order_id} />
                  </div>
                )}

                {/* Stripe Metadata Display */}
                {stripeMetadata && (
                  <Card className="mt-4">
                    <CardHeader>
                      <CardTitle className="text-sm">Current Stripe Metadata</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <pre className="text-xs bg-gray-100 p-3 rounded overflow-auto max-h-60">
                        {JSON.stringify(stripeMetadata, null, 2)}
                      </pre>
                    </CardContent>
                  </Card>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
