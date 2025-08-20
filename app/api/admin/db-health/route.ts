import { NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase"

export async function GET() {
  try {
    const supabase = getSupabaseServerClient()

    // Check basic table access
    const { data: invoices, error: invoicesError } = await supabase
      .from("invoices")
      .select("id, order_id, amount, status")
      .limit(5)

    if (invoicesError) {
      return NextResponse.json({
        status: "error",
        message: "Cannot access invoices table",
        error: invoicesError.message,
      })
    }

    // Check if stripe_session_id column exists
    const { data: columns, error: columnsError } = await supabase
      .from("information_schema.columns")
      .select("column_name")
      .eq("table_name", "invoices")
      .eq("table_schema", "public")

    const hasStripeColumn = columns?.some((col) => col.column_name === "stripe_session_id")

    // Check tags table
    const { data: tags, error: tagsError } = await supabase.from("invoice_tags").select("id, name").limit(3)

    return NextResponse.json({
      status: "healthy",
      database: {
        invoices: {
          accessible: true,
          count: invoices?.length || 0,
          hasStripeColumn,
        },
        tags: {
          accessible: !tagsError,
          count: tags?.length || 0,
          error: tagsError?.message,
        },
        columns: columns?.map((c) => c.column_name) || [],
      },
      recommendations: hasStripeColumn
        ? ["Database is ready for Stripe integration"]
        : [
            "Run migration script to add stripe_session_id column",
            "Alternative: Use the workaround system (already implemented)",
          ],
    })
  } catch (error) {
    return NextResponse.json({
      status: "error",
      message: "Database health check failed",
      error: error instanceof Error ? error.message : "Unknown error",
    })
  }
}
