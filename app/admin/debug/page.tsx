"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, RefreshCw } from "lucide-react"
import Link from "next/link"

export default function DebugPage() {
  const [dbInfo, setDbInfo] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchDbInfo = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const response = await fetch("/api/debug/db-check")
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch database information")
      }

      setDbInfo(data)
    } catch (err) {
      console.error("Error fetching DB info:", err)
      setError(err instanceof Error ? err.message : "Unknown error")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchDbInfo()
  }, [])

  return (
    <main className="container mx-auto py-10 px-4 max-w-4xl">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Database Debug</h1>
        <div className="space-x-2">
          <Button variant="outline" asChild>
            <Link href="/admin">Back to Admin</Link>
          </Button>
          <Button onClick={fetchDbInfo} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading...
              </>
            ) : (
              <>
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh
              </>
            )}
          </Button>
        </div>
      </div>

      {error && (
        <Card className="mb-6 bg-red-50 border-red-200">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold text-red-800 mb-2">Error</h2>
            <p className="text-red-700">{error}</p>
          </CardContent>
        </Card>
      )}

      {isLoading && !error ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
          <span className="ml-2">Checking database connection...</span>
        </div>
      ) : dbInfo ? (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Database Connection</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">Status</p>
                  <p className="font-medium text-green-600">Connected</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Tables Found</p>
                  <p className="font-medium">{dbInfo.tables.length}</p>
                </div>
              </div>

              <div className="mt-4">
                <p className="text-sm font-medium text-gray-500">Environment Variables</p>
                <div className="mt-2 space-y-2">
                  <div className="flex justify-between p-2 bg-gray-50 rounded">
                    <span>NEXT_PUBLIC_SUPABASE_URL</span>
                    <span className={dbInfo.environment.supabaseUrl === "Set" ? "text-green-600" : "text-red-600"}>
                      {dbInfo.environment.supabaseUrl}
                    </span>
                  </div>
                  <div className="flex justify-between p-2 bg-gray-50 rounded">
                    <span>NEXT_PUBLIC_SUPABASE_ANON_KEY</span>
                    <span className={dbInfo.environment.supabaseAnonKey === "Set" ? "text-green-600" : "text-red-600"}>
                      {dbInfo.environment.supabaseAnonKey}
                    </span>
                  </div>
                  <div className="flex justify-between p-2 bg-gray-50 rounded">
                    <span>SUPABASE_SERVICE_ROLE_KEY</span>
                    <span
                      className={dbInfo.environment.supabaseServiceKey === "Set" ? "text-green-600" : "text-red-600"}
                    >
                      {dbInfo.environment.supabaseServiceKey}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Invoices Table</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">Records Found</p>
                  <p className="font-medium">{dbInfo.invoiceCount}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Table Status</p>
                  <p
                    className={`font-medium ${dbInfo.tables.some((t: any) => t.table_name === "invoices") ? "text-green-600" : "text-red-600"}`}
                  >
                    {dbInfo.tables.some((t: any) => t.table_name === "invoices") ? "Available" : "Not Found"}
                  </p>
                </div>
              </div>

              {dbInfo.invoiceSample && (
                <div className="mt-4">
                  <p className="text-sm font-medium text-gray-500 mb-2">Sample Invoice</p>
                  <pre className="bg-gray-50 p-3 rounded text-xs overflow-auto">
                    {JSON.stringify(dbInfo.invoiceSample, null, 2)}
                  </pre>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Admin Access Table</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">Records Found</p>
                  <p className="font-medium">{dbInfo.adminAccessCount}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Table Status</p>
                  <p
                    className={`font-medium ${dbInfo.tables.some((t: any) => t.table_name === "admin_access") ? "text-green-600" : "text-red-600"}`}
                  >
                    {dbInfo.tables.some((t: any) => t.table_name === "admin_access") ? "Available" : "Not Found"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </main>
  )
}
