"use client"

import { useState } from "react"
import { MoreHorizontal, Trash, Ban, ExternalLink, RefreshCw, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { toast } from "@/components/ui/use-toast"
import type { Invoice } from "@/lib/db"

interface InvoiceActionsProps {
  invoice: Invoice
  onActionComplete: () => void
}

export default function InvoiceActions({ invoice, onActionComplete }: InvoiceActionsProps) {
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isDisableDialogOpen, setIsDisableDialogOpen] = useState(false)
  const [isEnableDialogOpen, setIsEnableDialogOpen] = useState(false)
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleDelete = async () => {
    setIsLoading(true)
    setErrorMessage(null)

    try {
      console.log(`Attempting to delete invoice: ${invoice.id}`)

      const response = await fetch("/api/admin/delete-invoice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: invoice.id }),
      })

      const data = await response.json()
      console.log("Delete response:", data)

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete invoice")
      }

      toast({
        title: "Invoice deleted",
        description: `Invoice ${invoice.id} has been deleted.`,
      })

      onActionComplete()
      setIsDeleteDialogOpen(false)
    } catch (error) {
      console.error("Error deleting invoice:", error)
      const message = error instanceof Error ? error.message : "Failed to delete invoice"
      setErrorMessage(message)
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleDisable = async () => {
    setIsLoading(true)
    setErrorMessage(null)

    try {
      console.log(`Attempting to disable invoice: ${invoice.id}`)

      const response = await fetch("/api/admin/disable-invoice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: invoice.id }),
      })

      const data = await response.json()
      console.log("Disable response:", data)

      if (!response.ok) {
        throw new Error(data.error || "Failed to disable invoice")
      }

      toast({
        title: "Invoice disabled",
        description: `Invoice ${invoice.id} has been disabled.`,
      })

      onActionComplete()
      setIsDisableDialogOpen(false)
    } catch (error) {
      console.error("Error disabling invoice:", error)
      const message = error instanceof Error ? error.message : "Failed to disable invoice"
      setErrorMessage(message)
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleEnable = async () => {
    setIsLoading(true)
    setErrorMessage(null)

    try {
      console.log(`Attempting to enable invoice: ${invoice.id}`)

      const response = await fetch("/api/admin/enable-invoice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: invoice.id }),
      })

      const data = await response.json()
      console.log("Enable response:", data)

      if (!response.ok) {
        throw new Error(data.error || "Failed to enable invoice")
      }

      toast({
        title: "Invoice enabled",
        description: `Invoice ${invoice.id} has been enabled and is now available for payment.`,
      })

      onActionComplete()
      setIsEnableDialogOpen(false)
    } catch (error) {
      console.error("Error enabling invoice:", error)
      const message = error instanceof Error ? error.message : "Failed to enable invoice"
      setErrorMessage(message)
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = async () => {
    setIsLoading(true)
    setErrorMessage(null)

    try {
      console.log(`Attempting to cancel invoice: ${invoice.id}`)

      const response = await fetch("/api/admin/cancel-invoice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: invoice.id }),
      })

      const data = await response.json()
      console.log("Cancel response:", data)

      if (!response.ok) {
        throw new Error(data.error || "Failed to cancel invoice")
      }

      toast({
        title: "Invoice canceled",
        description: `Invoice ${invoice.id} has been canceled and any associated Stripe checkout sessions have been expired.`,
      })

      onActionComplete()
      setIsCancelDialogOpen(false)
    } catch (error) {
      console.error("Error canceling invoice:", error)
      const message = error instanceof Error ? error.message : "Failed to cancel invoice"
      setErrorMessage(message)
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const closeDeleteDialog = () => {
    setIsDeleteDialogOpen(false)
    setErrorMessage(null)
  }

  const closeDisableDialog = () => {
    setIsDisableDialogOpen(false)
    setErrorMessage(null)
  }

  const closeEnableDialog = () => {
    setIsEnableDialogOpen(false)
    setErrorMessage(null)
  }

  const closeCancelDialog = () => {
    setIsCancelDialogOpen(false)
    setErrorMessage(null)
  }

  const openPaymentLink = () => {
    window.open(`/invoice/${invoice.id}`, "_blank")
  }

  // Don't allow actions on paid invoices
  const isPaid = invoice.status === "paid"
  // Don't allow disabling already disabled invoices
  const isDisabled = invoice.status === "disabled"
  // Don't allow canceling already canceled invoices
  const isCanceled = invoice.status === "canceled"

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="h-8 w-8 p-0 hover:bg-muted focus-visible:ring-0 focus-visible:ring-offset-0"
          >
            <span className="sr-only">Open menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[160px] z-50">
          <DropdownMenuItem onClick={openPaymentLink} className="cursor-pointer">
            <ExternalLink className="mr-2 h-4 w-4" />
            View Payment Page
          </DropdownMenuItem>
          <DropdownMenuSeparator />

          {isDisabled && !isCanceled ? (
            <DropdownMenuItem
              onClick={() => setIsEnableDialogOpen(true)}
              disabled={isPaid || isCanceled}
              className={`cursor-pointer ${isPaid || isCanceled ? "text-muted-foreground cursor-not-allowed" : "text-green-600"}`}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Enable Invoice
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              onClick={() => setIsDisableDialogOpen(true)}
              disabled={isPaid || isDisabled || isCanceled}
              className={`cursor-pointer ${isPaid || isDisabled || isCanceled ? "text-muted-foreground cursor-not-allowed" : "text-amber-600"}`}
            >
              <Ban className="mr-2 h-4 w-4" />
              Disable Invoice
            </DropdownMenuItem>
          )}

          <DropdownMenuItem
            onClick={() => setIsCancelDialogOpen(true)}
            disabled={isPaid || isCanceled}
            className={`cursor-pointer ${isPaid || isCanceled ? "text-muted-foreground cursor-not-allowed" : "text-orange-600"}`}
          >
            <XCircle className="mr-2 h-4 w-4" />
            Cancel Invoice
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => setIsDeleteDialogOpen(true)}
            disabled={isPaid}
            className={`cursor-pointer ${isPaid ? "text-muted-foreground cursor-not-allowed" : "text-red-600"}`}
          >
            <Trash className="mr-2 h-4 w-4" />
            Delete Invoice
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={closeDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to delete this invoice?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will mark the invoice as deleted. The payment link will no longer be accessible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {errorMessage && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-800 text-sm">
              {errorMessage}
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={isLoading} variant="destructive">
              {isLoading ? "Deleting..." : "Delete Invoice"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Disable Confirmation Dialog */}
      <AlertDialog open={isDisableDialogOpen} onOpenChange={closeDisableDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to disable this invoice?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will temporarily prevent the invoice from being paid. The payment link will show that the
              invoice is unavailable. You can re-enable it later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {errorMessage && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-800 text-sm">
              {errorMessage}
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDisable} disabled={isLoading} variant="destructive">
              {isLoading ? "Disabling..." : "Disable Invoice"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Enable Confirmation Dialog */}
      <AlertDialog open={isEnableDialogOpen} onOpenChange={closeEnableDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Enable this invoice?</AlertDialogTitle>
            <AlertDialogDescription>
              This will re-enable the invoice and make it available for payment again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {errorMessage && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-800 text-sm">
              {errorMessage}
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleEnable} disabled={isLoading}>
              {isLoading ? "Enabling..." : "Enable Invoice"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Cancel Confirmation Dialog */}
      <AlertDialog open={isCancelDialogOpen} onOpenChange={closeCancelDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to cancel this invoice?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will permanently cancel the invoice and expire any associated Stripe checkout sessions. The
              payment link will show that the invoice has been canceled. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {errorMessage && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-800 text-sm">
              {errorMessage}
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancel} disabled={isLoading} variant="destructive">
              {isLoading ? "Canceling..." : "Cancel Invoice"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
