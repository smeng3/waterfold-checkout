import { getSupabaseServerClient } from "./supabase"
import { v4 as uuidv4 } from "uuid"
import Stripe from "stripe"

// Initialize Stripe with the secret key
let stripe: Stripe | null = null
try {
  if (process.env.STRIPE_SECRET_KEY) {
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2023-10-16",
    })
  }
} catch (error) {
  console.error("Failed to initialize Stripe:", error)
}

export type InvoiceTag = {
  id: string
  name: string
  color: string
  created_at: Date
  is_system: boolean // true for predefined tags, false for custom tags
}

export type Invoice = {
  id: string // This is now the transaction_id (primary key)
  order_id: string // This can be duplicated
  amount: number
  status: "pending" | "paid" | "failed" | "disabled" | "canceled" | "processing" | "preparing"
  created_at: Date
  paid_at?: Date
  payment_method?: "card" | "us_bank_account"
  customer_name?: string
  customer_email?: string
  stripe_session_id?: string
  tags: string[] // Array of tag IDs
}

class TagDatabase {
  async create(data: Omit<InvoiceTag, "id" | "created_at">): Promise<InvoiceTag> {
    try {
      const supabase = getSupabaseServerClient()
      const id = `tag_${uuidv4().substring(0, 8)}`

      console.log("Creating tag with data:", { id, ...data })

      const { data: tag, error } = await supabase
        .from("invoice_tags")
        .insert({
          id,
          name: data.name,
          color: data.color,
          is_system: data.is_system || false,
        })
        .select()
        .single()

      if (error) {
        console.error("Supabase error creating tag:", error)
        throw new Error(`Database error: ${error.message}`)
      }

      if (!tag) {
        throw new Error("No tag data returned from database")
      }

      console.log("Tag created successfully:", tag)

      return {
        ...tag,
        created_at: new Date(tag.created_at),
      }
    } catch (error) {
      console.error("Error in create tag:", error)
      throw error
    }
  }

  async listAll(): Promise<InvoiceTag[]> {
    try {
      const supabase = getSupabaseServerClient()

      console.log("Fetching all tags from database...")

      const { data: tags, error } = await supabase
        .from("invoice_tags")
        .select("*")
        .order("is_system", { ascending: false })
        .order("created_at", { ascending: true })

      if (error) {
        console.error("Supabase error listing tags:", error)
        throw new Error(`Database error: ${error.message}`)
      }

      console.log(`Retrieved ${tags?.length || 0} tags from database`)

      return (tags || []).map((tag) => ({
        ...tag,
        created_at: new Date(tag.created_at),
      }))
    } catch (error) {
      console.error("Error in listAll tags:", error)
      throw error
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      const supabase = getSupabaseServerClient()

      // Don't allow deletion of system tags
      const { data: tag, error: fetchError } = await supabase
        .from("invoice_tags")
        .select("is_system")
        .eq("id", id)
        .single()

      if (fetchError) {
        console.error("Error fetching tag for deletion:", fetchError)
        throw new Error(`Database error: ${fetchError.message}`)
      }

      if (tag?.is_system) {
        throw new Error("Cannot delete system tags")
      }

      const { error } = await supabase.from("invoice_tags").delete().eq("id", id)

      if (error) {
        console.error("Error deleting tag:", error)
        throw new Error(`Database error: ${error.message}`)
      }

      return true
    } catch (error) {
      console.error("Error in delete tag:", error)
      throw error
    }
  }

  async update(id: string, data: Partial<Pick<InvoiceTag, "name" | "color">>): Promise<InvoiceTag | null> {
    try {
      const supabase = getSupabaseServerClient()

      const { data: tag, error } = await supabase.from("invoice_tags").update(data).eq("id", id).select().single()

      if (error) {
        console.error("Error updating tag:", error)
        throw new Error(`Database error: ${error.message}`)
      }

      if (!tag) {
        return null
      }

      return {
        ...tag,
        created_at: new Date(tag.created_at),
      }
    } catch (error) {
      console.error("Error in update tag:", error)
      throw error
    }
  }

  async initializeSystemTags(): Promise<void> {
    try {
      console.log("Initializing system tags...")
      const supabase = getSupabaseServerClient()

      // First check if the table exists
      const { data: tableExists, error: tableError } = await supabase.from("invoice_tags").select("id").limit(1)

      if (tableError) {
        console.error("Table check error:", tableError)
        if (tableError.code === "42P01") {
          console.log("invoice_tags table does not exist. Please run the database migration first.")
          return
        }
        throw new Error(`Database error: ${tableError.message}`)
      }

      // Check if system tags already exist
      const { data: existingTags, error: fetchError } = await supabase
        .from("invoice_tags")
        .select("name")
        .eq("is_system", true)

      if (fetchError) {
        console.error("Error fetching existing system tags:", fetchError)
        throw new Error(`Database error: ${fetchError.message}`)
      }

      const existingTagNames = existingTags?.map((tag) => tag.name) || []
      console.log("Existing system tags:", existingTagNames)

      const systemTags = [
        { name: "Deposit", color: "#3B82F6", is_system: true }, // Blue
        { name: "Final Payment", color: "#F97316", is_system: true }, // Orange
        { name: "Extended Payment Date", color: "#10B981", is_system: true }, // Green
      ]

      for (const tag of systemTags) {
        if (!existingTagNames.includes(tag.name)) {
          console.log(`Creating system tag: ${tag.name}`)
          try {
            await this.create(tag)
            console.log(`Successfully created system tag: ${tag.name}`)
          } catch (createError) {
            console.error(`Failed to create system tag ${tag.name}:`, createError)
            // Continue with other tags even if one fails
          }
        } else {
          console.log(`System tag already exists: ${tag.name}`)
        }
      }

      console.log("System tags initialization completed")
    } catch (error) {
      console.error("Error initializing system tags:", error)
      // Don't throw here to prevent blocking the API
    }
  }
}

class InvoiceDatabase {
  async create(data: Omit<Invoice, "id" | "created_at">): Promise<Invoice> {
    try {
      const supabase = getSupabaseServerClient()
      const transactionId = `txn_${uuidv4().substring(0, 12)}` // Longer for uniqueness

      console.log("Creating invoice with data:", { id: transactionId, ...data })

      const { data: invoice, error } = await supabase
        .from("invoices")
        .insert({
          id: transactionId, // Using transaction_id as primary key
          order_id: data.order_id,
          amount: data.amount,
          status: data.status,
          customer_name: data.customer_name,
          customer_email: data.customer_email,
          payment_method: data.payment_method,
          tags: data.tags || [],
        })
        .select()
        .single()

      if (error) {
        console.error("Error creating invoice:", error)
        throw new Error(`Database error: ${error.message}`)
      }

      if (!invoice) {
        throw new Error("Failed to create invoice - no data returned")
      }

      return {
        ...invoice,
        created_at: new Date(invoice.created_at),
        paid_at: invoice.paid_at ? new Date(invoice.paid_at) : undefined,
        tags: invoice.tags || [],
      }
    } catch (error) {
      console.error("Error in create invoice:", error)
      throw error
    }
  }

  async getById(id: string): Promise<Invoice | null> {
    try {
      const supabase = getSupabaseServerClient()

      const { data: invoice, error } = await supabase.from("invoices").select().eq("id", id).single()

      if (error) {
        if (error.code === "PGRST116") {
          // No rows returned
          return null
        }
        console.error(`Error getting invoice by ID: ${id}`, error)
        return null
      }

      if (!invoice) return null

      // Check if this is a "canceled" invoice (stored as disabled with special prefix)
      const isCanceled = invoice.order_id?.startsWith("CANCELED_")

      return {
        ...invoice,
        created_at: invoice.created_at ? new Date(invoice.created_at) : new Date(),
        paid_at: invoice.paid_at ? new Date(invoice.paid_at) : undefined,
        status: isCanceled ? "canceled" : invoice.status,
        order_id: isCanceled ? invoice.order_id.substring(9) : invoice.order_id,
        tags: invoice.tags || [],
      }
    } catch (error) {
      console.error(`Error in getById for invoice ${id}:`, error)
      return null
    }
  }

  async updateStatus(
    id: string,
    status: Invoice["status"],
    paymentMethod?: Invoice["payment_method"],
    customerName?: string,
    customerEmail?: string,
    stripeSessionId?: string,
  ): Promise<Invoice | null> {
    try {
      const supabase = getSupabaseServerClient()

      const updateData: any = { status }

      if (status === "paid") {
        updateData.paid_at = new Date().toISOString()
      }

      if (paymentMethod) {
        updateData.payment_method = paymentMethod
      }

      if (customerName) {
        updateData.customer_name = customerName
      }

      if (customerEmail) {
        updateData.customer_email = customerEmail
      }

      // Only try to update stripe_session_id if it's provided and the column exists
      if (stripeSessionId) {
        try {
          // First check if the column exists by trying a simple select
          const { error: columnCheckError } = await supabase
            .from("invoices")
            .select("stripe_session_id")
            .eq("id", id)
            .limit(1)

          if (!columnCheckError) {
            // Column exists, safe to update
            updateData.stripe_session_id = stripeSessionId
          } else {
            console.warn("stripe_session_id column not found, skipping update")
          }
        } catch (columnError) {
          console.warn("Could not check for stripe_session_id column:", columnError)
        }
      }

      console.log(`Updating invoice ${id} with data:`, updateData)

      const { data: invoice, error } = await supabase.from("invoices").update(updateData).eq("id", id).select().single()

      if (error) {
        console.error(`Error updating invoice status: ${id}`, error)
        throw new Error(`Database error: ${error.message}`)
      }

      if (!invoice) {
        console.error(`No invoice found with ID: ${id}`)
        return null
      }

      return {
        ...invoice,
        created_at: new Date(invoice.created_at),
        paid_at: invoice.paid_at ? new Date(invoice.paid_at) : undefined,
        tags: invoice.tags || [],
        stripe_session_id: invoice.stripe_session_id || stripeSessionId, // Fallback to provided value
      }
    } catch (error) {
      console.error(`Error in updateStatus for invoice ${id}:`, error)
      throw error
    }
  }

  async updateOrderId(id: string, newOrderId: string): Promise<Invoice | null> {
    try {
      const supabase = getSupabaseServerClient()

      const { data: invoice, error } = await supabase
        .from("invoices")
        .update({
          order_id: newOrderId,
          updated_at: new Date().toISOString(), // Track when changes were made
        })
        .eq("id", id)
        .select()
        .single()

      if (error) {
        console.error(`Error updating order ID for invoice ${id}:`, error)
        return null
      }

      if (!invoice) {
        console.error(`No invoice found with ID: ${id}`)
        return null
      }

      return {
        ...invoice,
        created_at: new Date(invoice.created_at),
        paid_at: invoice.paid_at ? new Date(invoice.paid_at) : undefined,
        tags: invoice.tags || [],
      }
    } catch (error) {
      console.error(`Error in updateOrderId for invoice ${id}:`, error)
      return null
    }
  }

  async updateTags(id: string, tags: string[]): Promise<Invoice | null> {
    try {
      const supabase = getSupabaseServerClient()

      const { data: invoice, error } = await supabase
        .from("invoices")
        .update({
          tags,
          updated_at: new Date().toISOString(), // Track when changes were made
        })
        .eq("id", id)
        .select()
        .single()

      if (error) {
        console.error(`Error updating tags for invoice ${id}:`, error)
        return null
      }

      if (!invoice) {
        console.error(`No invoice found with ID: ${id}`)
        return null
      }

      return {
        ...invoice,
        created_at: new Date(invoice.created_at),
        paid_at: invoice.paid_at ? new Date(invoice.paid_at) : undefined,
        tags: invoice.tags || [],
      }
    } catch (error) {
      console.error(`Error in updateTags for invoice ${id}:`, error)
      return null
    }
  }

  async syncToStripe(id: string): Promise<{ success: boolean; message: string; sessionId?: string }> {
    try {
      if (!stripe) {
        return { success: false, message: "Stripe not initialized" }
      }

      const invoice = await this.getById(id)
      if (!invoice) {
        return { success: false, message: "Invoice not found" }
      }

      if (!invoice.stripe_session_id) {
        return { success: false, message: "No Stripe session ID found for this invoice" }
      }

      // Get tag details for comprehensive metadata
      const allTags = await db.tags.listAll()
      const invoiceTags = allTags.filter((tag) => invoice.tags.includes(tag.id))

      // Prepare comprehensive metadata for Stripe
      const metadata: Record<string, string> = {
        // Core identifiers
        transaction_id: invoice.id,
        order_id: invoice.order_id,
        invoice_id: invoice.id, // Keep for backward compatibility

        // Customer information
        customer_name: invoice.customer_name || "",
        customer_email: invoice.customer_email || "",

        // Tag information for SmartSuite sync
        tag_count: invoiceTags.length.toString(),
        tag_ids: invoice.tags.join(","),
        tag_names: invoiceTags.map((tag) => tag.name).join(","),
        tag_colors: invoiceTags.map((tag) => tag.color).join(","),

        // Additional metadata for webhook processing
        created_at: invoice.created_at.toISOString(),
        amount_cents: invoice.amount.toString(),
        status: invoice.status,

        // SmartSuite sync flags
        sync_to_smartsuite: "true",
        last_updated: new Date().toISOString(),
        sync_source: "admin_manual",
      }

      // Store individual tag details (up to 10 tags to stay within Stripe limits)
      if (invoiceTags.length > 0) {
        invoiceTags.slice(0, 10).forEach((tag, index) => {
          metadata[`tag_${index + 1}_id`] = tag.id
          metadata[`tag_${index + 1}_name`] = tag.name
          metadata[`tag_${index + 1}_color`] = tag.color
          metadata[`tag_${index + 1}_is_system`] = tag.is_system.toString()
        })
      }

      console.log(`Syncing invoice ${id} to Stripe session ${invoice.stripe_session_id}`)
      console.log("Metadata to sync:", metadata)

      // Update Stripe session metadata
      const updatedSession = await stripe.checkout.sessions.update(invoice.stripe_session_id, {
        metadata,
      })

      console.log(`Successfully synced invoice ${id} to Stripe`)
      console.log("Updated Stripe metadata:", updatedSession.metadata)

      return {
        success: true,
        message: "Successfully synced to Stripe",
        sessionId: invoice.stripe_session_id,
      }
    } catch (error) {
      console.error(`Error syncing invoice ${id} to Stripe:`, error)
      return {
        success: false,
        message: error instanceof Error ? error.message : "Unknown error occurred",
      }
    }
  }

  async getStripeSessionMetadata(id: string): Promise<{ success: boolean; metadata?: any; message: string }> {
    try {
      if (!stripe) {
        return { success: false, message: "Stripe not initialized" }
      }

      const invoice = await this.getById(id)
      if (!invoice || !invoice.stripe_session_id) {
        return { success: false, message: "Invoice or Stripe session not found" }
      }

      const session = await stripe.checkout.sessions.retrieve(invoice.stripe_session_id)

      return {
        success: true,
        metadata: session.metadata,
        message: "Successfully retrieved Stripe metadata",
      }
    } catch (error) {
      console.error(`Error retrieving Stripe metadata for invoice ${id}:`, error)
      return {
        success: false,
        message: error instanceof Error ? error.message : "Unknown error occurred",
      }
    }
  }

  async disableInvoice(id: string): Promise<Invoice | null> {
    try {
      console.log(`DB: Disabling invoice with ID: ${id}`)

      const existingInvoice = await this.getById(id)
      if (!existingInvoice) {
        console.error(`DB: Invoice with ID ${id} not found`)
        return null
      }

      if (existingInvoice.status === "paid") {
        console.error(`DB: Cannot disable paid invoice with ID ${id}`)
        return null
      }

      if (existingInvoice.status === "disabled") {
        console.error(`DB: Invoice with ID ${id} is already disabled`)
        return existingInvoice
      }

      const supabase = getSupabaseServerClient()

      const { data: invoice, error } = await supabase
        .from("invoices")
        .update({ status: "disabled" })
        .eq("id", id)
        .select()
        .single()

      if (error) {
        console.error(`DB: Error disabling invoice ${id}:`, error)
        return null
      }

      if (!invoice) {
        console.error(`DB: No invoice found with ID: ${id}`)
        return null
      }

      console.log(`DB: Successfully disabled invoice ${id}`)
      return {
        ...invoice,
        created_at: new Date(invoice.created_at),
        paid_at: invoice.paid_at ? new Date(invoice.paid_at) : undefined,
        tags: invoice.tags || [],
      }
    } catch (error) {
      console.error(`DB: Error in disableInvoice for invoice ${id}:`, error)
      return null
    }
  }

  async enableInvoice(id: string): Promise<Invoice | null> {
    try {
      console.log(`DB: Enabling invoice with ID: ${id}`)

      const existingInvoice = await this.getById(id)
      if (!existingInvoice) {
        console.error(`DB: Invoice with ID ${id} not found`)
        return null
      }

      if (existingInvoice.status === "canceled") {
        console.error(`DB: Cannot enable a canceled invoice with ID ${id}`)
        return existingInvoice
      }

      if (existingInvoice.status !== "disabled") {
        console.error(`DB: Invoice with ID ${id} is not disabled (current status: ${existingInvoice.status})`)
        return existingInvoice
      }

      const supabase = getSupabaseServerClient()

      if (existingInvoice.order_id.startsWith("CANCELED_")) {
        console.error(`DB: Cannot enable a canceled invoice with ID ${id}`)
        return existingInvoice
      }

      const { data: invoice, error } = await supabase
        .from("invoices")
        .update({ status: "pending" })
        .eq("id", id)
        .select()
        .single()

      if (error) {
        console.error(`DB: Error enabling invoice ${id}:`, error)
        return null
      }

      if (!invoice) {
        console.error(`DB: No invoice found with ID: ${id}`)
        return null
      }

      console.log(`DB: Successfully enabled invoice ${id}`)
      return {
        ...invoice,
        created_at: new Date(invoice.created_at),
        paid_at: invoice.paid_at ? new Date(invoice.paid_at) : undefined,
        tags: invoice.tags || [],
      }
    } catch (error) {
      console.error(`DB: Error in enableInvoice for invoice ${id}:`, error)
      return null
    }
  }

  async cancelInvoice(id: string): Promise<Invoice | null> {
    try {
      console.log(`DB: Canceling invoice with ID: ${id}`)

      const existingInvoice = await this.getById(id)
      if (!existingInvoice) {
        console.error(`DB: Invoice with ID ${id} not found`)
        return null
      }

      if (existingInvoice.status === "paid") {
        console.error(`DB: Cannot cancel paid invoice with ID ${id}`)
        return null
      }

      if (existingInvoice.status === "canceled") {
        console.error(`DB: Invoice with ID ${id} is already canceled`)
        return existingInvoice
      }

      if (existingInvoice.stripe_session_id && stripe) {
        try {
          console.log(`DB: Canceling Stripe session ${existingInvoice.stripe_session_id}`)
          await stripe.checkout.sessions.expire(existingInvoice.stripe_session_id)
          console.log(`DB: Successfully expired Stripe session ${existingInvoice.stripe_session_id}`)
        } catch (stripeError) {
          console.error(`DB: Error expiring Stripe session:`, stripeError)
        }
      }

      const supabase = getSupabaseServerClient()

      const { data: invoice, error } = await supabase
        .from("invoices")
        .update({
          status: "disabled",
          order_id: `CANCELED_${existingInvoice.order_id}`,
        })
        .eq("id", id)
        .select()
        .single()

      if (error) {
        console.error(`DB: Error canceling invoice ${id}:`, error)
        return null
      }

      if (!invoice) {
        console.error(`DB: No invoice found with ID: ${id}`)
        return null
      }

      console.log(`DB: Successfully canceled invoice ${id}`)

      return {
        ...invoice,
        created_at: new Date(invoice.created_at),
        paid_at: invoice.paid_at ? new Date(invoice.paid_at) : undefined,
        status: "canceled",
        order_id: invoice.order_id.substring(9),
        tags: invoice.tags || [],
      }
    } catch (error) {
      console.error(`DB: Error in cancelInvoice for invoice ${id}:`, error)
      return null
    }
  }

  async deleteInvoice(id: string): Promise<boolean> {
    try {
      console.log(`DB: Deleting invoice with ID: ${id}`)

      const existingInvoice = await this.getById(id)
      if (!existingInvoice) {
        console.error(`DB: Invoice with ID ${id} not found`)
        return false
      }

      if (existingInvoice.status === "paid") {
        console.error(`DB: Cannot delete paid invoice with ID ${id}`)
        return false
      }

      if (existingInvoice.stripe_session_id && stripe) {
        try {
          console.log(`DB: Canceling Stripe session ${existingInvoice.stripe_session_id}`)
          await stripe.checkout.sessions.expire(existingInvoice.stripe_session_id)
          console.log(`DB: Successfully expired Stripe session ${existingInvoice.stripe_session_id}`)
        } catch (stripeError) {
          console.error(`DB: Error expiring Stripe session:`, stripeError)
        }
      }

      const supabase = getSupabaseServerClient()

      const { error } = await supabase
        .from("invoices")
        .update({
          status: "disabled",
          order_id: `DELETED_${existingInvoice.order_id}`,
          customer_name: null,
          customer_email: null,
        })
        .eq("id", id)

      if (error) {
        console.error(`DB: Error deleting invoice ${id}:`, error)
        return false
      }

      console.log(`DB: Successfully deleted invoice ${id}`)
      return true
    } catch (error) {
      console.error(`DB: Error in deleteInvoice for invoice ${id}:`, error)
      return false
    }
  }

  async listAll(includeDeleted = false): Promise<Invoice[]> {
    try {
      console.log("DB Utility: Fetching all invoices...")
      const supabase = getSupabaseServerClient()

      let query = supabase.from("invoices").select("*")

      if (!includeDeleted) {
        query = query.not("order_id", "like", "DELETED_%")
      }

      const { data: invoices, error } = await query.order("created_at", { ascending: false })

      if (error) {
        console.error("DB Utility: Error listing invoices:", error)
        throw new Error(`Database error: ${error.message}`)
      }

      console.log(`DB Utility: Retrieved ${invoices?.length || 0} invoices`)

      return (invoices || []).map((invoice) => {
        const isCanceled = invoice.order_id?.startsWith("CANCELED_")

        return {
          ...invoice,
          created_at: invoice.created_at ? new Date(invoice.created_at) : new Date(),
          paid_at: invoice.paid_at ? new Date(invoice.paid_at) : undefined,
          status: isCanceled ? "canceled" : invoice.status,
          order_id: isCanceled ? invoice.order_id.substring(9) : invoice.order_id,
          tags: invoice.tags || [],
        }
      })
    } catch (error) {
      console.error("DB Utility: Error in listAll invoices:", error)
      throw error
    }
  }
}

class AdminAccess {
  async verifyPasscode(passcode: string): Promise<boolean> {
    try {
      const supabase = getSupabaseServerClient()

      const { data, error } = await supabase.from("admin_access").select("passcode").eq("passcode", passcode).single()

      if (error) {
        console.error("Error verifying passcode:", error)
        return false
      }

      return !!data
    } catch (error) {
      console.error("Error in verifyPasscode:", error)
      return false
    }
  }
}

class PaymentDatabase {
  async create(data: any) {
    try {
      const supabase = getSupabaseServerClient()

      const { error } = await supabase.from("payments").insert({
        invoice_id: data.invoiceId,
        stripe_session_id: data.sessionId,
        stripe_payment_intent_id: data.paymentIntentId,
        status: data.status,
        payment_method: data.paymentMethod,
      })

      if (error) {
        console.error("Error creating payment record:", error)
        throw new Error(`Database error: ${error.message}`)
      }

      return true
    } catch (error) {
      console.error("Error in create payment:", error)
      throw error
    }
  }
}

export const db = {
  invoices: new InvoiceDatabase(),
  payments: new PaymentDatabase(),
  admin: new AdminAccess(),
  tags: new TagDatabase(),
}
