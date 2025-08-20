import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function POST(request: Request) {
  try {
    const { passcode } = await request.json()

    if (!passcode) {
      return NextResponse.json({ success: false, error: "Passcode is required" }, { status: 400 })
    }

    const isValid = await db.admin.verifyPasscode(passcode)

    if (isValid) {
      return NextResponse.json({ success: true })
    } else {
      return NextResponse.json({ success: false, error: "Invalid passcode" }, { status: 401 })
    }
  } catch (error) {
    console.error("Error verifying passcode:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Server error",
        details: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 },
    )
  }
}
