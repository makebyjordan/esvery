'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  ShoppingCart, 
  Plus, 
  Search, 
  Calendar,
  FileText,
  ArrowLeft,
  Package,
  Building2,
  Euro,
  CheckCircle,
  Clock,
  Filter
} from 'lucide-react'
import Link from 'next/link'
import { formatCurrency } from '@/lib/utils/currency'
import { toast } from 'sonner'

interface PurchaseInvoice {
  id: string
  invoiceNumber: string
  series: string
  invoiceDate: string
  dueDate?: string
  supplier: {
    name: string
    taxId: string
  }
  subtotal: number
  taxAmount: number
  total: number
  isPaid: boolean
  paymentDate?: string
  notes?: string
  createdAt: string
  _count: {
    items: number
  }
}

export default function PurchaseInvoicesPage() {
  const [invoices, setInvoices] = useState<PurchaseInvoice[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    loadInvoices()
  }, [page, searchTerm, statusFilter])

  const loadInvoices = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        ...(searchTerm && { search: searchTerm }),
        ...(statusFilter !== 'all' && { isPaid: statusFilter }),
      })

      const response = await fetch(`/api/invoicing/purchases?${params}`)
      if (response.ok) {
        const data = await response.json()
        setInvoices(data.invoices || [])
        setTotalPages(data.pagination?.totalPages || 1)
      } else {
        toast.error('Error al cargar facturas entrantes')
      }
    } catch (error) {
      console.error('Error loading purchase invoices:', error)
      toast.error('Error al cargar facturas entrantes')
    } finally {
      setLoading(false)
    }
  }

  const handleMarkAsPaid = async (invoiceId: string) => {
    try {
      const response = await fetch(`/api/invoicing/purchases/${invoiceId}/payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paymentDate: new Date().toISOString(),
        }),
      })

      if (response.ok) {
        toast.success('Factura marcada como pagada')
        loadInvoices()
      } else {
        toast.error('Error al marcar factura como pagada')
      }
    } catch (error) {
      console.error('Error marking invoice as paid:', error)
      toast.error('Error al marcar factura como pagada')
    }
  }

  const getStatusBadge = (invoice: PurchaseInvoice) => {
    if (invoice.isPaid) {
      return <Badge className="bg-green-100 text-green-800">Pagada</Badge>
    }
    
    const dueDate = invoice.dueDate ? new Date(invoice.dueDate) : null
    const today = new Date()
    
    if (dueDate && dueDate < today) {
      return <Badge variant="destructive">Vencida</Badge>
    }
    
    return <Badge variant="secondary">Pendiente</Badge>
  }

  const getTotalStats = () => {
    const total = invoices.reduce((sum, inv) => sum + Number(inv.total), 0)
    const paid = invoices.filter(inv => inv.isPaid).length
    const pending = invoices.length - paid
    
    return { total, paid, pending }
  }

  const stats = getTotalStats()

  if (loading) {
    return (
      <div className="container mx-auto p-4 pt-6">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p>Cargando facturas entrantes...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 pt-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" asChild>
            <Link href="/invoicing">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Volver
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <ShoppingCart className="h-8 w-8" />
              Facturas Entrantes
            </h1>
            <p className="text-muted-foreground">
              Facturas de compra generadas automáticamente al añadir stock
            </p>
          </div>
        </div>
        <Button asChild>
          <Link href="/invoicing/purchases/new">
            <Plus className="mr-2 h-4 w-4" />
            Nueva Factura de Compra
          </Link>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Facturas</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{invoices.length}</div>
            <p className="text-xs text-muted-foreground">
              Facturas entrantes
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pagadas</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.paid}</div>
            <p className="text-xs text-muted-foreground">
              Facturas pagadas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pendientes</CardTitle>
            <Clock className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.pending}</div>
            <p className="text-xs text-muted-foreground">
              Por pagar
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Importe Total</CardTitle>
            <Euro className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats.total)}</div>
            <p className="text-xs text-muted-foreground">
              Valor total
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros de Búsqueda
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <label className="text-sm font-medium">Buscar</label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Número, proveedor..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Estado</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos los estados" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los estados</SelectItem>
                  <SelectItem value="true">Pagadas</SelectItem>
                  <SelectItem value="false">Pendientes</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Acciones</label>
              <Button 
                variant="outline" 
                onClick={() => {
                  setSearchTerm('')
                  setStatusFilter('all')
                  setPage(1)
                }}
                className="w-full"
              >
                Limpiar Filtros
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Invoices List */}
      <Card>
        <CardHeader>
          <CardTitle>
            Facturas Entrantes ({invoices.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {invoices.length === 0 ? (
            <div className="text-center py-8">
              <ShoppingCart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No hay facturas entrantes</h3>
              <p className="text-muted-foreground mb-4">
                Las facturas se generan automáticamente al añadir stock o productos nuevos
              </p>
              <Button asChild>
                <Link href="/inventory/products/new">
                  <Package className="mr-2 h-4 w-4" />
                  Añadir Producto
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {invoices.map((invoice) => (
                <div key={invoice.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="font-semibold">{invoice.series}-{invoice.invoiceNumber}</span>
                      {getStatusBadge(invoice)}
                      <Badge variant="outline" className="text-xs">
                        {invoice._count.items} productos
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p className="flex items-center gap-2">
                        <Building2 className="h-3 w-3" />
                        <strong>Proveedor:</strong> {invoice.supplier.name} ({invoice.supplier.taxId})
                      </p>
                      <p className="flex items-center gap-2">
                        <Calendar className="h-3 w-3" />
                        <strong>Fecha:</strong> {new Date(invoice.invoiceDate).toLocaleDateString('es-ES')}
                      </p>
                      {invoice.dueDate && (
                        <p className="flex items-center gap-2">
                          <Clock className="h-3 w-3" />
                          <strong>Vencimiento:</strong> {new Date(invoice.dueDate).toLocaleDateString('es-ES')}
                        </p>
                      )}
                      {invoice.notes && (
                        <p className="text-xs italic">{invoice.notes}</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right flex items-center gap-4">
                    <div>
                      <div className="text-lg font-bold">{formatCurrency(Number(invoice.total))}</div>
                      <div className="text-sm text-muted-foreground">
                        Subtotal: {formatCurrency(Number(invoice.subtotal))}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        IVA: {formatCurrency(Number(invoice.taxAmount))}
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/invoicing/purchases/${invoice.id}`}>
                          <FileText className="h-4 w-4" />
                        </Link>
                      </Button>
                      {!invoice.isPaid && (
                        <Button 
                          size="sm" 
                          onClick={() => handleMarkAsPaid(invoice.id)}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <Button
                variant="outline"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Anterior
              </Button>
              <span className="text-sm text-muted-foreground">
                Página {page} de {totalPages}
              </span>
              <Button
                variant="outline"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Siguiente
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
