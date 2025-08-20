"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle, XCircle, AlertCircle, Loader2 } from "lucide-react"
import Link from "next/link"

interface HealthCheck {
  overall_status: string
  checks: {
    supabase_connection: { status: string; error?: string }
    invoice_tags_table: { status: string; error?: string; exists: boolean }
    invoices_tags_column: { status: string; error?: string; exists: boolean }
    environment: {
      supabase_url: boolean
      supabase_anon_key: boolean
      supabase_service_key: boolean
      stripe_secret_key: boolean
    }
  }
  timestamp: string
}

export default function SetupPage() {
  const [healthCheck, setHealthCheck] = useState<HealthCheck | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const runHealthCheck = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const response = await fetch("/api/admin/db-health")
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Health check failed")
      }

      setHealthCheck(data)
    } catch (error) {
      console.error("Health check error:", error)
      setError(error instanceof Error ? error.message : "Unknown error")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    runHealthCheck()
  }, [])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "ok":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "error":
        return <XCircle className="h-5 w-5 text-red-500" />
      default:
        return <AlertCircle className="h-5 w-5 text-yellow-500" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ok":
        return "text-green-700 bg-green-50 border-green-200"
      case "error":
        return "text-red-700 bg-red-50 border-red-200"
      default:
        return "text-yellow-700 bg-yellow-50 border-yellow-200"
    }
  }

  return (
    <main className="container mx-auto py-10 px-4 max-w-4xl">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">Database Setup</h1>
          <p className="text-gray-600 mt-2">Check and configure your database setup</p>
        </div>
        <div className="space-x-2">
          <Button variant="outline" asChild>
            <Link href="/admin">Back to Admin</Link>
          </Button>
          <Button onClick={runHealthCheck} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Checking...
              </>
            ) : (
              "Run Health Check"
            )}
          </Button>
        </div>
      </div>

      {error && (
        <Card className="mb-6 border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-500" />
              <p className="text-red-700 font-medium">Health Check Failed</p>
            </div>
            <p className="text-red-600 mt-2">{error}</p>
          </CardContent>
        </Card>
      )}

      {healthCheck && (
        <div className="space-y-6">
          {/* Overall Status */}
          <Card className={`border-2 ${getStatusColor(healthCheck.overall_status === "healthy" ? "ok" : "error")}`}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {getStatusIcon(healthCheck.overall_status === "healthy" ? "ok" : "error")}
                Overall Status: {healthCheck.overall_status}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">Last checked: {new Date(healthCheck.timestamp).toLocaleString()}</p>
            </CardContent>
          </Card>

          {/* Database Connection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {getStatusIcon(healthCheck.checks.supabase_connection.status)}
                Supabase Connection
              </CardTitle>
            </CardHeader>
            <CardContent>
              {healthCheck.checks.supabase_connection.status === "ok" ? (
                <p className="text-green-700">✅ Successfully connected to Supabase</p>
              ) : (
                <div>
                  <p className="text-red-700">❌ Failed to connect to Supabase</p>
                  {healthCheck.checks.supabase_connection.error && (
                    <p className="text-sm text-red-600 mt-1">Error: {healthCheck.checks.supabase_connection.error}</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Invoice Tags Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {getStatusIcon(healthCheck.checks.invoice_tags_table.status)}
                Invoice Tags Table
              </CardTitle>
            </CardHeader>
            <CardContent>
              {healthCheck.checks.invoice_tags_table.exists ? (
                <p className="text-green-700">✅ invoice_tags table exists</p>
              ) : (
                <div>
                  <p className="text-red-700">❌ invoice_tags table missing</p>
                  <p className="text-sm text-gray-600 mt-2">
                    Please run the database migration script to create the required tables.
                  </p>
                  <div className="mt-4 p-4 bg-gray-100 rounded-md">
                    <p className="font-medium mb-2">Run this SQL in your Supabase SQL Editor:</p>
                    <pre className="text-xs bg-gray-800 text-green-400 p-3 rounded overflow-x-auto">
                      {`-- Create invoice_tags table
CREATE TABLE IF NOT EXISTS invoice_tags (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    color TEXT NOT NULL,
    is_system BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add tags column to invoices table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'invoices' AND column_name = 'tags') THEN
        ALTER TABLE invoices ADD COLUMN tags TEXT[] DEFAULT '{}';
    END IF;
END $$;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_invoices_order_id ON invoices(order_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_tags ON invoices USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_invoice_tags_name ON invoice_tags(name);`}
                    </pre>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Tags Column */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {getStatusIcon(healthCheck.checks.invoices_tags_column.status)}
                Invoices Tags Column
              </CardTitle>
            </CardHeader>
            <CardContent>
              {healthCheck.checks.invoices_tags_column.exists ? (
                <p className="text-green-700">✅ tags column exists in invoices table</p>
              ) : (
                <div>
                  <p className="text-red-700">❌ tags column missing from invoices table</p>
                  <p className="text-sm text-gray-600 mt-2">
                    The invoices table needs a tags column to store tag associations.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Environment Variables */}
          <Card>
            <CardHeader>
              <CardTitle>Environment Variables</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  {healthCheck.checks.environment.supabase_url ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-500" />
                  )}
                  <span>NEXT_PUBLIC_SUPABASE_URL</span>
                </div>
                <div className="flex items-center gap-2">
                  {healthCheck.checks.environment.supabase_anon_key ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-500" />
                  )}
                  <span>NEXT_PUBLIC_SUPABASE_ANON_KEY</span>
                </div>
                <div className="flex items-center gap-2">
                  {healthCheck.checks.environment.supabase_service_key ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-500" />
                  )}
                  <span>SUPABASE_SERVICE_ROLE_KEY</span>
                </div>
                <div className="flex items-center gap-2">
                  {healthCheck.checks.environment.stripe_secret_key ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-500" />
                  )}
                  <span>STRIPE_SECRET_KEY</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Next Steps */}
          {healthCheck.overall_status === "healthy" && (
            <Card className="border-green-200 bg-green-50">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <p className="text-green-700 font-medium">Setup Complete!</p>
                </div>
                <p className="text-green-600">Your database is properly configured and ready to use.</p>
                <Button asChild className="mt-4">
                  <Link href="/admin">Go to Admin Dashboard</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </main>
  )
}
