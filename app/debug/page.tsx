"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils"
import type { Invoice } from "@/lib/db"

export default function DebugPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [baseUrl, setBaseUrl] = useState<string>("")

  useEffect(() => {
    // Get the base URL
    setBaseUrl(window.location.origin)

    // Get invoices from localStorage
    const storedInvoices = localStorage.getItem("invoices")
    if (storedInvoices) {
      try {
        const parsedInvoices = JSON.parse(storedInvoices)
        setInvoices(parsedInvoices)
      } catch (error) {
        console.error("Error parsing stored invoices:", error)
      }
    }
  }, [])

  const clearInvoices = () => {
    localStorage.removeItem("invoices")
    setInvoices([])
  }

  return (
    <main className="container mx-auto py-10 px-4 max-w-4xl">
      <h1 className="text-3xl font-bold mb-8">Debug Information</h1>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Environment</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="font-medium">Base URL:</span>
                <span>{baseUrl}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">NEXT_PUBLIC_BASE_URL:</span>
                <span>{process.env.NEXT_PUBLIC_BASE_URL || "Not set"}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Stored Invoices ({invoices.length})</CardTitle>
            <Button variant="destructive" size="sm" onClick={clearInvoices}>
              Clear All
            </Button>
          </CardHeader>
          <CardContent>
            {invoices.length === 0 ? (
              <p className="text-muted-foreground">No invoices stored in localStorage</p>
            ) : (
              <div className="space-y-4">
                {invoices.map((invoice) => (
                  <div key={invoice.id} className="p-4 border rounded-md">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-sm text-muted-foreground">ID</p>
                        <p className="font-medium">{invoice.id}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Order ID</p>
                        <p className="font-medium">{invoice.orderId}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Amount</p>
                        <p className="font-medium">{formatCurrency(invoice.amount / 100)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Status</p>
                        <p className="font-medium">{invoice.status}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Created</p>
                        <p className="font-medium">{new Date(invoice.createdAt).toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Payment Method</p>
                        <p className="font-medium">{invoice.paymentMethod || "Not paid"}</p>
                      </div>
                    </div>
                    <div className="mt-4">
                      <p className="text-sm text-muted-foreground">Payment Link</p>
                      <a
                        href={`${baseUrl}/invoice/${invoice.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        {`${baseUrl}/invoice/${invoice.id}`}
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
