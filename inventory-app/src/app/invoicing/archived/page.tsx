'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Archive, 
  Download, 
  Search, 
  Calendar,
  FileText,
  Shield,
  AlertCircle,
  Filter
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils/currency'
import { toast } from 'sonner'

interface ArchivedInvoice {
  id: string
  invoiceNumber: string
  series: string
  invoiceDate: string
  customer: {
    name: string
    taxId: string
  }
  total: number
  isPaid: boolean
  verifactuSent: boolean
  createdAt: string
}

export default function ArchivedInvoicesPage() {
  const [invoices, setInvoices] = useState<ArchivedInvoice[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [yearFilter, setYearFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [isExporting, setIsExporting] = useState(false)

  useEffect(() => {
    loadArchivedInvoices()
  }, [])

  const loadArchivedInvoices = async () => {
    try {
      const response = await fetch('/api/invoicing/archived')
      if (response.ok) {
        const data = await response.json()
        setInvoices(data.invoices || [])
      } else {
        toast.error('Error al cargar facturas guardadas')
      }
    } catch (error) {
      console.error('Error loading archived invoices:', error)
      toast.error('Error al cargar facturas guardadas')
    } finally {
      setLoading(false)
    }
  }

  const handleExportBackup = async () => {
    setIsExporting(true)
    try {
      const response = await fetch('/api/invoicing/export-backup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          yearFilter,
          includeCustomers: true,
          includeDetails: true
        })
      })

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.style.display = 'none'
        a.href = url
        a.download = `facturas_backup_${new Date().getFullYear()}_${new Date().getMonth() + 1}_${new Date().getDate()}.zip`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
        toast.success('Copia de seguridad descargada exitosamente')
      } else {
        toast.error('Error al generar copia de seguridad')
      }
    } catch (error) {
      console.error('Error exporting backup:', error)
      toast.error('Error al generar copia de seguridad')
    } finally {
      setIsExporting(false)
    }
  }

  const filteredInvoices = invoices.filter(invoice => {
    const matchesSearch = invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         invoice.customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         invoice.customer.taxId.toLowerCase().includes(searchTerm.toLowerCase())
    
    const invoiceYear = new Date(invoice.invoiceDate).getFullYear().toString()
    const matchesYear = yearFilter === 'all' || invoiceYear === yearFilter
    
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'paid' && invoice.isPaid) ||
                         (statusFilter === 'unpaid' && !invoice.isPaid) ||
                         (statusFilter === 'verifactu' && invoice.verifactuSent) ||
                         (statusFilter === 'pending' && !invoice.verifactuSent)
    
    return matchesSearch && matchesYear && matchesStatus
  })

  const getAvailableYears = () => {
    const years = invoices.map(invoice => new Date(invoice.invoiceDate).getFullYear())
    return [...new Set(years)].sort((a, b) => b - a)
  }

  const getTotalsByYear = () => {
    const totals: { [key: string]: { count: number, amount: number } } = {}
    invoices.forEach(invoice => {
      const year = new Date(invoice.invoiceDate).getFullYear().toString()
      if (!totals[year]) {
        totals[year] = { count: 0, amount: 0 }
      }
      totals[year].count++
      totals[year].amount += Number(invoice.total)
    })
    return totals
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4 pt-6">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p>Cargando facturas guardadas...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 pt-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Archive className="h-8 w-8" />
            Facturas Guardadas
          </h1>
          <p className="text-muted-foreground">
            Archivo histórico de facturas (conservación mínima 4 años)
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={handleExportBackup}
            disabled={isExporting}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            {isExporting ? 'Generando...' : 'Copia de Seguridad'}
          </Button>
        </div>
      </div>

      {/* Legal Notice */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h3 className="font-semibold text-blue-800 mb-1">Conservación Legal</h3>
              <p className="text-sm text-blue-700">
                Las facturas se conservan automáticamente durante un mínimo de 4 años según la normativa fiscal española. 
                Se recomienda realizar copias de seguridad periódicas para mayor seguridad.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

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
              Facturas archivadas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Años Disponibles</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{getAvailableYears().length}</div>
            <p className="text-xs text-muted-foreground">
              Años con facturas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Total</CardTitle>
            <Archive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(invoices.reduce((sum, inv) => sum + Number(inv.total), 0))}
            </div>
            <p className="text-xs text-muted-foreground">
              Importe total archivado
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Verifactu</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {invoices.filter(inv => inv.verifactuSent).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Enviadas a AEAT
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
          <div className="grid gap-4 md:grid-cols-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Buscar</label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Número, cliente, NIF..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Año</label>
              <Select value={yearFilter} onValueChange={setYearFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos los años" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los años</SelectItem>
                  {getAvailableYears().map(year => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Estado</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos los estados" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los estados</SelectItem>
                  <SelectItem value="paid">Pagadas</SelectItem>
                  <SelectItem value="unpaid">Pendientes</SelectItem>
                  <SelectItem value="verifactu">Enviadas Verifactu</SelectItem>
                  <SelectItem value="pending">Pendientes Verifactu</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Acciones</label>
              <Button 
                variant="outline" 
                onClick={() => {
                  setSearchTerm('')
                  setYearFilter('all')
                  setStatusFilter('all')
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
            Facturas Archivadas ({filteredInvoices.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredInvoices.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">
                No se encontraron facturas con los filtros aplicados
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredInvoices.map((invoice) => (
                <div key={invoice.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="font-semibold">{invoice.series}-{invoice.invoiceNumber}</span>
                      <Badge variant={invoice.isPaid ? "default" : "secondary"}>
                        {invoice.isPaid ? "Pagada" : "Pendiente"}
                      </Badge>
                      {invoice.verifactuSent && (
                        <Badge variant="outline" className="text-blue-600 border-blue-600">
                          Verifactu
                        </Badge>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      <p><strong>Cliente:</strong> {invoice.customer.name} ({invoice.customer.taxId})</p>
                      <p><strong>Fecha:</strong> {new Date(invoice.invoiceDate).toLocaleDateString('es-ES')}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold">{formatCurrency(Number(invoice.total))}</div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(invoice.invoiceDate).getFullYear()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
