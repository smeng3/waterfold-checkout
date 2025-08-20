import { createClient } from "@supabase/supabase-js"

// Create a single supabase client for the browser
const createBrowserClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("Missing Supabase environment variables for browser client")
    throw new Error("Missing Supabase environment variables")
  }

  console.log("Creating browser Supabase client with URL:", supabaseUrl)

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
    db: {
      schema: "public",
    },
  })
}

// For server components and API routes
const createServerClient = () => {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error("Missing Supabase environment variables for server client")
    throw new Error("Missing Supabase environment variables")
  }

  console.log("Creating server Supabase client with URL:", supabaseUrl)

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      persistSession: false,
    },
    db: {
      schema: "public",
    },
  })
}

// Singleton pattern for client-side to prevent multiple instances
let browserClient: ReturnType<typeof createBrowserClient> | null = null

export const getSupabaseBrowserClient = () => {
  if (!browserClient) {
    try {
      browserClient = createBrowserClient()
    } catch (error) {
      console.error("Error creating Supabase browser client:", error)
      throw error
    }
  }
  return browserClient
}

export const getSupabaseServerClient = () => {
  try {
    return createServerClient()
  } catch (error) {
    console.error("Error creating Supabase server client:", error)
    throw error
  }
}
