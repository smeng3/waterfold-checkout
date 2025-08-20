import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getSupabaseServerClient } from "@/lib/supabase"

export async function GET() {
  try {
    console.log("Server API: Fetching all invoices...")

    // First try using the db utility
    try {
      const invoices = await db.invoices.listAll(false) // false = exclude deleted
      console.log(`Server API: Retrieved ${invoices.length} invoices using db utility`)

      if (invoices.length > 0) {
        return NextResponse.json({ success: true, invoices })
      }
    } catch (dbError) {
      console.error("Server API: Error fetching invoices with db utility:", dbError)
      // Continue to fallback method
    }

    // Fallback: Direct Supabase query
    console.log("Server API: Trying direct Supabase query...")
    const supabase = getSupabaseServerClient()

    const { data: invoices, error } = await supabase
      .from("invoices")
      .select("*")
      .not("order_id", "like", "DELETED_%") // Exclude deleted invoices
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Server API: Error with direct Supabase query:", error)
      throw error
    }

    console.log(`Server API: Retrieved ${invoices?.length || 0} invoices with direct query`)

    return NextResponse.json({ success: true, invoices: invoices || [] })
  } catch (error) {
    console.error("Server API: Error listing invoices:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to list invoices",
        details: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 },
    )
  }
}
