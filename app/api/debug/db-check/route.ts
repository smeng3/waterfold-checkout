import { NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/lib/supabase"

export async function GET() {
  try {
    const supabase = getSupabaseServerClient()

    // Check if the invoices table exists
    const { data: tables, error: tablesError } = await supabase
      .from("information_schema.tables")
      .select("table_name")
      .eq("table_schema", "public")

    if (tablesError) {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to query tables",
          details: tablesError,
        },
        { status: 500 },
      )
    }

    // Check for invoices in the database
    const { data: invoices, error: invoicesError } = await supabase
      .from("invoices")
      .select("id, order_id, amount, status, created_at")
      .limit(10)

    if (invoicesError) {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to query invoices",
          details: invoicesError,
        },
        { status: 500 },
      )
    }

    // Check for admin_access records
    const { data: adminAccess, error: adminError } = await supabase.from("admin_access").select("id, passcode").limit(5)

    if (adminError) {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to query admin_access",
          details: adminError,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      tables: tables || [],
      invoiceCount: invoices?.length || 0,
      invoiceSample: invoices && invoices.length > 0 ? invoices[0] : null,
      adminAccessCount: adminAccess?.length || 0,
      environment: {
        supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ? "Set" : "Not set",
        supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "Set" : "Not set",
        supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ? "Set" : "Not set",
      },
    })
  } catch (error) {
    console.error("Error in DB check:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 },
    )
  }
}
