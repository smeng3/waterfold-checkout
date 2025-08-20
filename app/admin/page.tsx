"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import AdminInvoiceForm from "@/components/admin-invoice-form"
import TagManager from "@/components/tag-manager"
import InvoiceEditor from "@/components/invoice-editor"
import PaymentStatusDisplay from "@/components/payment-status-display"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Invoice, InvoiceTag } from "@/lib/db"
import {
  Loader2,
  RefreshCw,
  AlertCircle,
  Edit,
  ExternalLink,
  Plus,
  FileText,
  Settings,
  BarChart3,
  Search,
  Filter,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/use-toast"
import InvoiceActions from "@/components/invoice-actions"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export default function AdminPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [tags, setTags] = useState<InvoiceTag[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [statusFilter, setStatusFilter] = useState("all")
  const [tagFilter, setTagFilter] = useState("all")
  const [amountFilter, setAmountFilter] = useState({ min: "", max: "" })
  const [dateFilter, setDateFilter] = useState({ start: "", end: "" })
  const [searchQuery, setSearchQuery] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [syncingInvoices, setSyncingInvoices] = useState(new Set<string>())
  const itemsPerPage = 15
  const router = useRouter()

  // Check authentication first
  useEffect(() => {
    try {
      const adminAuthenticated = localStorage.getItem("adminAuthenticated")
      if (adminAuthenticated === "true") {
        setIsAuthenticated(true)
      } else {
        setIsAuthenticated(false)
        router.replace("/admin/login")
        return
      }
    } catch (error) {
      console.error("Error checking authentication:", error)
      setIsAuthenticated(false)
      router.replace("/admin/login")
    }
  }, [router])

  // Function to fetch invoices
  const fetchInvoices = async (showToast = false) => {
    if (!isAuthenticated) return

    try {
      setError(null)
      if (!isLoading) setIsRefreshing(true)

      const response = await fetch("/api/admin/list-invoices")
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "Failed to fetch invoices")
      }

      if (result.invoices) {
        const processedInvoices = result.invoices.map((invoice: any) => ({
          ...invoice,
          created_at: invoice.created_at ? new Date(invoice.created_at) : new Date(),
          paid_at: invoice.paid_at ? new Date(invoice.paid_at) : undefined,
          tags: invoice.tags || [],
        }))

        setInvoices(processedInvoices)
        if (showToast) {
          toast({
            title: "Data refreshed",
            description: `Successfully loaded ${processedInvoices.length} invoices.`,
          })
        }
      } else {
        setInvoices([])
      }
    } catch (error) {
      console.error("Error fetching invoices:", error)
      setError(error instanceof Error ? error.message : "Failed to load invoices")
      setInvoices([])
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  // Function to fetch tags
  const fetchTags = async () => {
    if (!isAuthenticated) return

    try {
      const response = await fetch("/api/admin/tags")
      const data = await response.json()

      if (response.ok) {
        setTags(data.tags || [])
      }
    } catch (error) {
      console.error("Error fetching tags:", error)
      setTags([])
    }
  }

  // Load data when authenticated
  useEffect(() => {
    if (isAuthenticated === true) {
      setIsLoading(true)
      Promise.all([fetchInvoices(), fetchTags()]).finally(() => {
        setIsLoading(false)
      })
    }
  }, [isAuthenticated])

  const handleManualRefresh = () => {
    fetchInvoices(true)
    fetchTags()
  }

  const getTagById = (tagId: string) => tags.find((tag) => tag.id === tagId)

  const handleEditInvoice = (invoice: Invoice) => {
    setEditingInvoice(invoice)
  }

  const handleSaveInvoice = () => {
    fetchInvoices()
    setEditingInvoice(null)
  }

  const handleSyncToStripe = async (invoice: Invoice) => {
    setSyncingInvoices((prev) => new Set(prev).add(invoice.id))

    try {
      const response = await fetch("/api/admin/sync-to-stripe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: invoice.id,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to sync to Stripe")
      }

      toast({
        title: "Synced to Stripe",
        description: `Invoice ${invoice.order_id} metadata updated in Stripe successfully. SmartSuite webhooks will receive the updated data.`,
      })
    } catch (error) {
      console.error("Error syncing to Stripe:", error)
      toast({
        title: "Sync Failed",
        description: error instanceof Error ? error.message : "Failed to sync to Stripe",
        variant: "destructive",
      })
    } finally {
      setSyncingInvoices((prev) => {
        const newSet = new Set(prev)
        newSet.delete(invoice.id)
        return newSet
      })
    }
  }

  const addInvoice = (invoice: Invoice) => {
    setInvoices([invoice, ...invoices])
    fetchInvoices()
  }

  const clearFilters = () => {
    setStatusFilter("all")
    setTagFilter("all")
    setAmountFilter({ min: "", max: "" })
    setDateFilter({ start: "", end: "" })
    setSearchQuery("")
    setCurrentPage(1)
  }

  const filteredInvoices = invoices.filter((invoice) => {
    // Search query filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      const matchesOrderId = invoice.order_id.toLowerCase().includes(query)
      const matchesTransactionId = invoice.id.toLowerCase().includes(query)
      const matchesCustomer =
        invoice.customer_name?.toLowerCase().includes(query) || invoice.customer_email?.toLowerCase().includes(query)

      if (!matchesOrderId && !matchesTransactionId && !matchesCustomer) {
        return false
      }
    }

    if (statusFilter !== "all" && invoice.status !== statusFilter) return false
    if (tagFilter !== "all" && !invoice.tags.includes(tagFilter)) return false

    const amount = invoice.amount / 100
    if (amountFilter.min && amount < Number.parseFloat(amountFilter.min)) return false
    if (amountFilter.max && amount > Number.parseFloat(amountFilter.max)) return false

    const invoiceDate = invoice.created_at instanceof Date ? invoice.created_at : new Date(invoice.created_at)
    if (dateFilter.start && invoiceDate < new Date(dateFilter.start)) return false
    if (dateFilter.end && invoiceDate > new Date(dateFilter.end + "T23:59:59")) return false

    return true
  })

  const totalPages = Math.ceil(filteredInvoices.length / itemsPerPage)
  const paginatedInvoices = filteredInvoices.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  useEffect(() => {
    setCurrentPage(1)
  }, [statusFilter, tagFilter, amountFilter, dateFilter, searchQuery])

  // Calculate stats
  const stats = {
    total: invoices.length,
    paid: invoices.filter((inv) => inv.status === "paid").length,
    pending: invoices.filter((inv) => inv.status === "pending").length,
    processing: invoices.filter((inv) => inv.status === "processing").length,
    totalRevenue: invoices.filter((inv) => inv.status === "paid").reduce((sum, inv) => sum + inv.amount, 0) / 100,
  }

  // Show loading while checking authentication
  if (isAuthenticated === null) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="flex items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading...</span>
        </div>
      </main>
    )
  }

  // Don't render anything if not authenticated (will redirect)
  if (isAuthenticated === false) {
    return null
  }

  if (isLoading) {
    return (
      <main className="min-h-screen bg-gray-50">
        <div className="container mx-auto py-8 px-4 max-w-7xl">
          <div className="flex justify-center items-center h-64">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
              <p className="text-gray-600">Loading dashboard...</p>
            </div>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="container mx-auto py-8 px-4 max-w-7xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Payment Dashboard</h1>
            <p className="text-gray-600 mt-1">Manage invoices, payments, and integrations</p>
          </div>
          <Button onClick={handleManualRefresh} variant="outline" disabled={isRefreshing}>
            {isRefreshing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Refreshing...
              </>
            ) : (
              <>
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh Data
              </>
            )}
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <FileText className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Invoices</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 rounded-lg">
                  <BarChart3 className="h-6 w-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Paid</p>
                  <p className="text-2xl font-bold text-green-600">{stats.paid}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Loader2 className="h-6 w-6 text-yellow-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Processing</p>
                  <p className="text-2xl font-bold text-yellow-600">{stats.processing}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-gray-100 rounded-lg">
                  <AlertCircle className="h-6 w-6 text-gray-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Pending</p>
                  <p className="text-2xl font-bold text-gray-600">{stats.pending}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-emerald-100 rounded-lg">
                  <BarChart3 className="h-6 w-6 text-emerald-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Revenue</p>
                  <p className="text-2xl font-bold text-emerald-600">{formatCurrency(stats.totalRevenue)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="invoices" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:grid-cols-3">
            <TabsTrigger value="invoices" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Invoices
            </TabsTrigger>
            <TabsTrigger value="create" className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Create New
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="create" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-5 w-5" />
                  Create New Invoice
                </CardTitle>
              </CardHeader>
              <CardContent>
                <AdminInvoiceForm onInvoiceCreated={addInvoice} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="invoices" className="space-y-6">
            {/* Search and Filters */}
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Invoice Management
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-500">
                      {filteredInvoices.length} of {invoices.length} invoices
                    </span>
                    <Button
                      onClick={() => setShowFilters(!showFilters)}
                      variant="outline"
                      size="sm"
                      className="flex items-center gap-2"
                    >
                      <Filter className="h-4 w-4" />
                      {showFilters ? "Hide Filters" : "Show Filters"}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Search Bar */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search by Order ID, Transaction ID, or customer..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>

                {/* Advanced Filters */}
                {showFilters && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
                    <div className="space-y-2">
                      <Label>Status</Label>
                      <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger>
                          <SelectValue placeholder="All Statuses" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Statuses</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="processing">Processing</SelectItem>
                          <SelectItem value="paid">Paid</SelectItem>
                          <SelectItem value="failed">Failed</SelectItem>
                          <SelectItem value="disabled">Disabled</SelectItem>
                          <SelectItem value="canceled">Canceled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Tag</Label>
                      <Select value={tagFilter} onValueChange={setTagFilter}>
                        <SelectTrigger>
                          <SelectValue placeholder="All Tags" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Tags</SelectItem>
                          {tags.map((tag) => (
                            <SelectItem key={tag.id} value={tag.id}>
                              {tag.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Amount Range</Label>
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          placeholder="Min"
                          value={amountFilter.min}
                          onChange={(e) => setAmountFilter((prev) => ({ ...prev, min: e.target.value }))}
                        />
                        <Input
                          type="number"
                          placeholder="Max"
                          value={amountFilter.max}
                          onChange={(e) => setAmountFilter((prev) => ({ ...prev, max: e.target.value }))}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Date Range</Label>
                      <div className="flex gap-2">
                        <Input
                          type="date"
                          value={dateFilter.start}
                          onChange={(e) => setDateFilter((prev) => ({ ...prev, start: e.target.value }))}
                        />
                        <Input
                          type="date"
                          value={dateFilter.end}
                          onChange={(e) => setDateFilter((prev) => ({ ...prev, end: e.target.value }))}
                        />
                      </div>
                    </div>

                    <div className="md:col-span-2 lg:col-span-4 flex justify-end">
                      <Button onClick={clearFilters} variant="outline" size="sm">
                        Clear All Filters
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Error Display */}
            {error && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="p-6">
                  <div className="flex items-start">
                    <AlertCircle className="h-5 w-5 text-red-500 mr-3 mt-0.5" />
                    <div>
                      <p className="font-medium text-red-800">Error loading invoices</p>
                      <p className="text-sm text-red-600 mt-1">{error}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Invoice Table */}
            {filteredInvoices.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    {error
                      ? "Failed to load invoices"
                      : invoices.length === 0
                        ? "No invoices created yet"
                        : "No invoices match your filters"}
                  </h3>
                  <p className="text-gray-600 mb-4">
                    {invoices.length === 0
                      ? "Create your first invoice to get started"
                      : "Try adjusting your search or filter criteria"}
                  </p>
                  {invoices.length === 0 && (
                    <Button onClick={() => document.querySelector('[value="create"]')?.click()}>
                      <Plus className="mr-2 h-4 w-4" />
                      Create First Invoice
                    </Button>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b bg-gray-50">
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">Order Details</th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">Amount</th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">Status</th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">Tags</th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">Customer</th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">Date</th>
                          <th className="text-center p-4 text-sm font-semibold text-gray-700">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedInvoices.map((invoice) => (
                          <tr key={invoice.id} className="border-b hover:bg-gray-50 transition-colors">
                            <td className="p-4">
                              <div className="space-y-1">
                                <div className="font-semibold text-gray-900">{invoice.order_id}</div>
                                <div className="font-mono text-xs text-gray-500">ID: {invoice.id}</div>
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="font-bold text-lg text-gray-900">
                                {formatCurrency(invoice.amount / 100)}
                              </div>
                            </td>
                            <td className="p-4">
                              <PaymentStatusDisplay status={invoice.status} compact />
                            </td>
                            <td className="p-4">
                              <div className="flex flex-wrap gap-1 max-w-[200px]">
                                {invoice.tags.slice(0, 2).map((tagId) => {
                                  const tag = getTagById(tagId)
                                  if (!tag) return null
                                  return (
                                    <Badge
                                      key={tagId}
                                      style={{ backgroundColor: tag.color, color: "white" }}
                                      className="text-xs px-2 py-1"
                                    >
                                      {tag.name}
                                    </Badge>
                                  )
                                })}
                                {invoice.tags.length > 2 && (
                                  <Badge variant="outline" className="text-xs px-2 py-1">
                                    +{invoice.tags.length - 2}
                                  </Badge>
                                )}
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="text-sm max-w-[150px]">
                                {invoice.customer_name && (
                                  <div className="font-medium text-gray-900 truncate">{invoice.customer_name}</div>
                                )}
                                {invoice.customer_email && (
                                  <div className="text-gray-500 text-xs truncate">{invoice.customer_email}</div>
                                )}
                                {!invoice.customer_name && !invoice.customer_email && (
                                  <div className="text-gray-400 text-xs">No customer info</div>
                                )}
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="text-sm">
                                <div className="font-medium text-gray-900">
                                  {invoice.created_at instanceof Date
                                    ? invoice.created_at.toLocaleDateString()
                                    : new Date(invoice.created_at).toLocaleDateString()}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {invoice.created_at instanceof Date
                                    ? invoice.created_at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                                    : new Date(invoice.created_at).toLocaleTimeString([], {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      })}
                                </div>
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="flex items-center justify-center gap-1">
                                {/* Edit Button */}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleEditInvoice(invoice)}
                                  className="h-8 w-8 p-0"
                                  title="Edit Invoice"
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>

                                {/* View Payment Link */}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => window.open(`/invoice/${invoice.id}`, "_blank")}
                                  className="h-8 w-8 p-0"
                                  title="View Payment Page"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                </Button>

                                {/* Sync to Stripe Button - Only show if invoice has Stripe session */}
                                {invoice.stripe_session_id && (
                                  <Button
                                    size="sm"
                                    variant="default"
                                    onClick={() => handleSyncToStripe(invoice)}
                                    disabled={syncingInvoices.has(invoice.id)}
                                    className="h-8 px-3 text-xs bg-blue-600 hover:bg-blue-700"
                                    title="Sync Order ID and Tags to Stripe metadata for SmartSuite webhooks"
                                  >
                                    {syncingInvoices.has(invoice.id) ? (
                                      <>
                                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                        Syncing
                                      </>
                                    ) : (
                                      <>
                                        <RefreshCw className="h-3 w-3 mr-1" />
                                        Sync
                                      </>
                                    )}
                                  </Button>
                                )}

                                {/* More Actions Menu */}
                                <InvoiceActions invoice={invoice} onActionComplete={handleManualRefresh} />
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between p-6 border-t bg-gray-50">
                      <div className="text-sm text-gray-600">
                        Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
                        {Math.min(currentPage * itemsPerPage, filteredInvoices.length)} of {filteredInvoices.length}{" "}
                        invoices
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                          disabled={currentPage === 1}
                        >
                          Previous
                        </Button>
                        <div className="flex items-center gap-1">
                          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                            const pageNum = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i
                            return (
                              <Button
                                key={pageNum}
                                variant={currentPage === pageNum ? "default" : "outline"}
                                size="sm"
                                onClick={() => setCurrentPage(pageNum)}
                                className="w-8 h-8 p-0"
                              >
                                {pageNum}
                              </Button>
                            )
                          })}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                          disabled={currentPage === totalPages}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="settings">
            <TagManager />
          </TabsContent>
        </Tabs>

        <InvoiceEditor
          invoice={editingInvoice}
          isOpen={!!editingInvoice}
          onClose={() => setEditingInvoice(null)}
          onSave={handleSaveInvoice}
        />
      </div>
    </main>
  )
}
