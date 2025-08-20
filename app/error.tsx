"use client"

import { useEffect } from "react"
import { AlertCircle, RefreshCw, Home } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Application error:", error)
  }, [error])

  return (
    <main className="container mx-auto py-10 px-4 max-w-md">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mb-4">
          <AlertCircle className="h-8 w-8 text-red-600" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Something went wrong!</h1>
        <p className="text-gray-600 mb-6">An unexpected error occurred. Please try again.</p>
        <div className="space-y-4">
          <Button onClick={reset} className="w-full">
            <RefreshCw className="mr-2 h-4 w-4" />
            Try Again
          </Button>
          <Button
            variant="outline"
            className="w-full bg-transparent"
            onClick={() => (window.location.href = "/admin/login")}
          >
            <Home className="mr-2 h-4 w-4" />
            Go to Login
          </Button>
        </div>
        {error.digest && <p className="text-xs text-gray-400 mt-4">Error ID: {error.digest}</p>}
      </div>
    </main>
  )
}
