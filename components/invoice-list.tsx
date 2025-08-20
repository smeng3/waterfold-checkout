import { db } from "@/lib/db"
import { formatCurrency } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"

export default async function InvoiceList() {
  const invoices = await db.invoices.listAll()

  if (invoices.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-muted-foreground">No invoices created yet</CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <ScrollArea className="h-[400px]">
        <CardContent className="p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left p-3 text-xs font-medium text-muted-foreground">Order ID</th>
                <th className="text-left p-3 text-xs font-medium text-muted-foreground">Amount</th>
                <th className="text-left p-3 text-xs font-medium text-muted-foreground">Status</th>
                <th className="text-left p-3 text-xs font-medium text-muted-foreground">Date</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice) => (
                <tr key={invoice.id} className="border-b hover:bg-muted/50">
                  <td className="p-3 text-sm">{invoice.order_id}</td>
                  <td className="p-3 text-sm">{formatCurrency(invoice.amount / 100)}</td>
                  <td className="p-3">
                    <StatusBadge status={invoice.status} />
                  </td>
                  <td className="p-3 text-sm">
                    {invoice.created_at instanceof Date
                      ? invoice.created_at.toLocaleDateString()
                      : new Date(invoice.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </ScrollArea>
    </Card>
  )
}

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "paid":
      return (
        <Badge variant="default" className="bg-green-500">
          Paid
        </Badge>
      )
    case "failed":
      return <Badge variant="destructive">Failed</Badge>
    default:
      return <Badge variant="outline">Pending</Badge>
  }
}
