"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Search, ExternalLink, AlertCircle, RefreshCw, CheckCircle, Zap } from "lucide-react"
import { toast } from "@/components/ui/use-toast"

interface StripeSessionFinderProps {
  invoiceId: string
  orderId: string
}

export default function StripeSessionFinder({ invoiceId, orderId }: StripeSessionFinderProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [selectedSession, setSelectedSession] = useState<any>(null)
  const [isLinking, setIsLinking] = useState(false)

  const searchStripeSessions = async () => {
    setIsSearching(true)
    try {
      const response = await fetch("/api/admin/search-stripe-sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: searchQuery || orderId,
          invoiceId: invoiceId,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to search Stripe sessions")
      }

      setSearchResults(data.sessions || [])

      if (data.sessions?.length === 0) {
        toast({
          title: "No Sessions Found",
          description: `No Stripe sessions found for "${searchQuery || orderId}". The customer may not have started the payment process yet.`,
        })
      } else {
        toast({
          title: "Sessions Found",
          description: `Found ${data.sessions.length} Stripe session(s)`,
        })
      }
    } catch (error) {
      console.error("Error searching Stripe sessions:", error)
      toast({
        title: "Search Failed",
        description: error instanceof Error ? error.message : "Failed to search Stripe sessions",
        variant: "destructive",
      })
    } finally {
      setIsSearching(false)
    }
  }

  const linkSession = async (sessionId: string) => {
    setIsLinking(true)
    try {
      console.log(`Attempting to link session ${sessionId} to invoice ${invoiceId}`)

      const response = await fetch("/api/admin/link-stripe-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          invoiceId: invoiceId,
          sessionId: sessionId,
        }),
      })

      const data = await response.json()
      console.log("Link session response:", data)

      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}: Failed to link Stripe session`)
      }

      // Show success with details about what was updated
      toast({
        title: "🎉 Success! Session Linked & Stripe Updated",
        description: (
          <div className="space-y-2">
            <p className="font-medium">Session {sessionId.substring(0, 20)}... linked successfully!</p>
            <div className="text-sm space-y-1">
              <p className="flex items-center gap-1">
                <CheckCircle className="h-3 w-3 text-green-600" />
                Stripe metadata updated with Order ID and Tags
              </p>
              <p className="flex items-center gap-1">
                <CheckCircle className="h-3 w-3 text-green-600" />
                SmartSuite webhook data prepared
              </p>
              <p className="flex items-center gap-1">
                <CheckCircle className="h-3 w-3 text-green-600" />
                Invoice status updated to "processing"
              </p>
            </div>
          </div>
        ),
      })

      // Show the metadata that was sent to Stripe
      if (data.stripeMetadata) {
        console.log("Stripe metadata updated:", data.stripeMetadata)
      }

      // Refresh the page to show the updated invoice
      setTimeout(() => {
        window.location.reload()
      }, 3000)
    } catch (error) {
      console.error("Error linking Stripe session:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to link Stripe session"

      toast({
        title: "Link Failed",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsLinking(false)
    }
  }

  return (
    <Card className="mt-6 border-blue-200">
      <CardHeader className="bg-blue-50">
        <CardTitle className="flex items-center gap-2 text-blue-900">
          <Search className="h-5 w-5" />
          Find & Link Stripe Session
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 pt-6">
        <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-medium mb-1">What this does:</p>
            <ul className="space-y-1 text-sm">
              <li>• Searches for existing Stripe payment sessions</li>
              <li>• Links the session to this invoice</li>
              <li>• Updates Stripe metadata with Order ID and Tags</li>
              <li>• Prepares data for SmartSuite webhook integration</li>
            </ul>
          </div>
        </div>

        <div className="space-y-3">
          <Label htmlFor="searchQuery" className="text-base font-medium">
            Search for Stripe Sessions
          </Label>
          <div className="flex gap-3">
            <Input
              id="searchQuery"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search by Order ID (${orderId}) or customer email`}
              className="flex-1"
            />
            <Button onClick={searchStripeSessions} disabled={isSearching} className="px-6">
              {isSearching ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Searching...
                </>
              ) : (
                <>
                  <Search className="mr-2 h-4 w-4" />
                  Search
                </>
              )}
            </Button>
          </div>
          <p className="text-sm text-gray-600">
            Leave empty to search for sessions containing Order ID:{" "}
            <code className="bg-gray-100 px-1 rounded">{orderId}</code>
          </p>
        </div>

        {searchResults.length > 0 && (
          <div className="space-y-4">
            <h4 className="font-semibold text-lg">Found Stripe Sessions ({searchResults.length})</h4>
            <div className="space-y-4">
              {searchResults.map((session) => (
                <Card key={session.id} className="border-gray-200">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-3">
                          <p className="font-mono text-sm font-medium">{session.id}</p>
                          <Badge variant={session.payment_status === "paid" ? "default" : "outline"}>
                            {session.payment_status}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                          <div>
                            <p className="text-gray-600">Amount</p>
                            <p className="font-semibold text-lg">${(session.amount_total / 100).toFixed(2)}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Customer</p>
                            <p className="font-medium">{session.customer_details?.email || "N/A"}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Created</p>
                            <p className="font-medium">{new Date(session.created * 1000).toLocaleDateString()}</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedSession(selectedSession?.id === session.id ? null : session)}
                        >
                          {selectedSession?.id === session.id ? "Hide Details" : "View Details"}
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => linkSession(session.id)}
                          disabled={isLinking}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          {isLinking ? (
                            <>
                              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                              Linking...
                            </>
                          ) : (
                            <>
                              <Zap className="mr-2 h-4 w-4" />
                              Link & Update Stripe
                            </>
                          )}
                        </Button>
                      </div>
                    </div>

                    {selectedSession?.id === session.id && (
                      <div className="mt-4 pt-4 border-t space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="font-medium text-gray-700">Payment Status</p>
                            <p>{session.payment_status}</p>
                          </div>
                          <div>
                            <p className="font-medium text-gray-700">Session Mode</p>
                            <p>{session.mode}</p>
                          </div>
                        </div>

                        {session.metadata && Object.keys(session.metadata).length > 0 && (
                          <div>
                            <p className="font-medium text-gray-700 mb-2">Current Metadata</p>
                            <pre className="text-xs bg-gray-100 p-3 rounded border overflow-auto max-h-32">
                              {JSON.stringify(session.metadata, null, 2)}
                            </pre>
                          </div>
                        )}

                        <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                          <p className="font-medium text-green-800 mb-2">What will be updated in Stripe:</p>
                          <ul className="text-sm text-green-700 space-y-1">
                            <li>
                              • <strong>order_id:</strong> {orderId}
                            </li>
                            <li>
                              • <strong>invoice_id:</strong> {invoiceId}
                            </li>
                            <li>
                              • <strong>smartsuite_ready:</strong> true
                            </li>
                            <li>• All invoice tags with names and colors</li>
                            <li>• Sync timestamp for tracking</li>
                          </ul>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        <div className="border-t pt-6">
          <h4 className="font-medium mb-3">Alternative: Test the Payment Flow</h4>
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={() => window.open(`/invoice/${invoiceId}`, "_blank")}>
              <ExternalLink className="mr-2 h-4 w-4" />
              Open Payment Page
            </Button>
            <p className="text-sm text-gray-600">Use Stripe test cards to create a new session</p>
          </div>
        </div>

        <div className="border-t pt-6">
          <div className="flex items-start gap-3 p-4 bg-green-50 rounded-lg border border-green-200">
            <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
            <div className="text-sm text-green-800">
              <p className="font-medium mb-1">Stripe Integration Ready</p>
              <p>
                This system automatically updates Stripe metadata when you link sessions. Your SmartSuite webhooks will
                receive all the necessary data for automation.
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
