"use server"

import { db, type Invoice } from "@/lib/db"
import { revalidatePath } from "next/cache"

export async function createInvoice(data: Omit<Invoice, "id" | "createdAt">) {
  try {
    console.log("Creating invoice with data:", data)
    const invoice = await db.invoices.create(data)
    console.log("Invoice created:", invoice)
    revalidatePath("/admin")
    return invoice
  } catch (error) {
    console.error("Error creating invoice:", error)
    throw error
  }
}

export async function getInvoice(id: string) {
  try {
    console.log("Getting invoice with ID:", id)
    const invoice = await db.invoices.getById(id)
    console.log("Retrieved invoice:", invoice)
    return invoice
  } catch (error) {
    console.error("Error getting invoice:", error)
    return null
  }
}

export async function updateInvoiceStatus(
  id: string,
  status: Invoice["status"],
  paymentMethod?: Invoice["paymentMethod"],
) {
  try {
    console.log(`Updating invoice ${id} status to ${status}`)
    const invoice = await db.invoices.updateStatus(id, status, paymentMethod)
    console.log("Updated invoice:", invoice)
    revalidatePath("/admin")
    return invoice
  } catch (error) {
    console.error("Error updating invoice status:", error)
    return null
  }
}
