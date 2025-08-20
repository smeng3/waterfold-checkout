"use client"
import { CheckCircle, Clock, AlertCircle, XCircle, Ban, Loader2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"

interface PaymentStatusDisplayProps {
  status: string
  className?: string
  compact?: boolean
}

export default function PaymentStatusDisplay({ status, className, compact = false }: PaymentStatusDisplayProps) {
  const getStatusConfig = (status: string) => {
    switch (status) {
      case "paid":
        return {
          label: "Paid",
          fullLabel: "Payment Completed",
          description: "Your payment has been successfully processed",
          icon: CheckCircle,
          color: "bg-green-500",
          textColor: "text-green-700",
          bgColor: "bg-green-50",
          badgeVariant: "default" as const,
          badgeClass: "bg-green-500 hover:bg-green-600",
        }
      case "processing":
        return {
          label: "Processing",
          fullLabel: "Processing Payment",
          description: "Your payment is being processed - no action needed",
          icon: Loader2,
          color: "bg-blue-500",
          textColor: "text-blue-700",
          bgColor: "bg-blue-50",
          animate: true,
          badgeVariant: "secondary" as const,
          badgeClass: "bg-blue-500 hover:bg-blue-600 text-white",
        }
      case "preparing":
        return {
          label: "Preparing",
          fullLabel: "Preparing Payment",
          description: "Setting up your payment session - please wait",
          icon: Clock,
          color: "bg-amber-500",
          textColor: "text-amber-700",
          bgColor: "bg-amber-50",
          badgeVariant: "secondary" as const,
          badgeClass: "bg-amber-500 hover:bg-amber-600 text-white",
        }
      case "pending":
        return {
          label: "Pending",
          fullLabel: "Payment Pending",
          description: "Waiting for payment to be initiated",
          icon: Clock,
          color: "bg-gray-500",
          textColor: "text-gray-700",
          bgColor: "bg-gray-50",
          badgeVariant: "outline" as const,
          badgeClass: "",
        }
      case "failed":
        return {
          label: "Failed",
          fullLabel: "Payment Failed",
          description: "Your payment could not be processed",
          icon: XCircle,
          color: "bg-red-500",
          textColor: "text-red-700",
          bgColor: "bg-red-50",
          badgeVariant: "destructive" as const,
          badgeClass: "",
        }
      case "disabled":
        return {
          label: "Disabled",
          fullLabel: "Payment Disabled",
          description: "This invoice is temporarily unavailable",
          icon: Ban,
          color: "bg-amber-500",
          textColor: "text-amber-700",
          bgColor: "bg-amber-50",
          badgeVariant: "outline" as const,
          badgeClass: "border-amber-500 text-amber-500",
        }
      case "canceled":
        return {
          label: "Canceled",
          fullLabel: "Payment Canceled",
          description: "This invoice has been canceled",
          icon: XCircle,
          color: "bg-orange-500",
          textColor: "text-orange-700",
          bgColor: "bg-orange-50",
          badgeVariant: "outline" as const,
          badgeClass: "border-orange-500 text-orange-500",
        }
      default:
        return {
          label: "Unknown",
          fullLabel: "Unknown Status",
          description: "Payment status is unclear",
          icon: AlertCircle,
          color: "bg-gray-500",
          textColor: "text-gray-700",
          bgColor: "bg-gray-50",
          badgeVariant: "outline" as const,
          badgeClass: "",
        }
    }
  }

  const config = getStatusConfig(status)
  const Icon = config.icon

  if (compact) {
    return (
      <Badge variant={config.badgeVariant} className={`${config.badgeClass} ${className}`}>
        <Icon className={`mr-1 h-3 w-3 ${config.animate ? "animate-spin" : ""}`} />
        {config.label}
      </Badge>
    )
  }

  return (
    <div className={`flex items-center gap-3 p-3 rounded-lg ${config.bgColor} ${className}`}>
      <div className={`p-2 rounded-full ${config.color}`}>
        <Icon className={`h-5 w-5 text-white ${config.animate ? "animate-spin" : ""}`} />
      </div>
      <div>
        <p className={`font-medium ${config.textColor}`}>{config.fullLabel}</p>
        <p className="text-sm text-gray-600">{config.description}</p>
      </div>
    </div>
  )
}
