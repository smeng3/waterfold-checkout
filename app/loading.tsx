import { Loader2 } from "lucide-react"

export default function Loading() {
  return (
    <main className="container mx-auto py-10 px-4 max-w-md">
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
        <span className="ml-2">Loading...</span>
      </div>
    </main>
  )
}
