'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { 
  FileText, 
  ArrowLeft, 
  Download,
  Printer,
  CheckCircle,
  Clock,
  QrCode as QrCodeIcon,
  Building2,
  User,
  Calendar,
  Hash
} from 'lucide-react'
import Link from 'next/link'

interface SalesInvoice {
  id: string
  invoiceNumber: string
  series: string
  invoiceDate: string
  dueDate?: string
  subtotal: number
  taxAmount: number
  total: number
  isPaid: boolean
  paymentMethod: string
  paymentDate?: string
  notes?: string
  qrCode?: string
  hashSignature?: string
  verifactuSent: boolean
  customer: {
    id: string
    name: string
    taxId: string
    address: string
    postalCode: string
    city: string
    country: string
    email?: string
    phone?: string
  }
  items: Array<{
    id: string
    description: string
    quantity: number
    unitPrice: number
    discount: number
    taxRate: number
    subtotal: number
    taxAmount: number
    total: number
    product?: {
      id: string
      title: string
      barcode: string
    }
  }>
}

interface Company {
  id: string
  name: string
  taxId: string
  address: string
  postalCode: string
  city: string
  country: string
  email: string
  phone: string
  logoUrl?: string
}

export default function InvoiceDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [invoice, setInvoice] = useState<SalesInvoice | null>(null)
  const [company, setCompany] = useState<Company | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (params.id) {
      loadInvoice()
      loadCompany()
    }
  }, [params.id])

  const loadInvoice = async () => {
    try {
      const response = await fetch(`/api/invoicing/sales/${params.id}`)
      if (response.ok) {
        const data = await response.json()
        // console.log('📄 Datos de factura recibidos:', data.invoiceNumber)
        setInvoice(data)
      } else {
        setError('Factura no encontrada')
      }
    } catch (error) {
      console.error('Error loading invoice:', error)
      setError('Error al cargar la factura')
    } finally {
      setLoading(false)
    }
  }

  const loadCompany = async () => {
    try {
      const response = await fetch('/api/invoicing/company')
      if (response.ok) {
        const data = await response.json()
        setCompany(data)
      }
    } catch (error) {
      console.error('Error loading company:', error)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES')
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount)
  }

  const getPaymentMethodLabel = (method: string) => {
    const methods: Record<string, string> = {
      CASH: 'Efectivo',
      CARD: 'Tarjeta',
      TRANSFER: 'Transferencia',
      BIZUM: 'Bizum',
      OTHER: 'Otro'
    }
    return methods[method] || method
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4 pt-6">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    )
  }

  if (error || !invoice) {
    return (
      <div className="container mx-auto p-4 pt-6">
        <div className="text-center py-12">
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Error</h3>
          <p className="text-muted-foreground mb-4">{error}</p>
          <Button asChild>
            <Link href="/invoicing/sales/list">
              Volver a Facturas
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 pt-6 max-w-4xl">
      {/* Header - No imprimir */}
      <div className="flex items-center justify-between mb-6 print:hidden">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" asChild>
            <Link href="/invoicing/sales/list">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Volver
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <FileText className="h-8 w-8" />
              Factura {invoice.invoiceNumber}
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={invoice.isPaid ? "default" : "secondary"}>
                {invoice.isPaid ? (
                  <>
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Pagada
                  </>
                ) : (
                  <>
                    <Clock className="h-3 w-3 mr-1" />
                    Pendiente
                  </>
                )}
              </Badge>
              <Badge variant={invoice.verifactuSent ? "default" : "outline"}>
                {invoice.verifactuSent ? "Enviada AEAT" : "Pendiente AEAT"}
              </Badge>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Imprimir
          </Button>
          <Button variant="outline">
            <Download className="mr-2 h-4 w-4" />
            PDF
          </Button>
        </div>
      </div>

      {/* Factura - Para imprimir */}
      <div className="bg-white print:shadow-none">
        {/* Encabezado de la empresa */}
        {company && (
          <div className="mb-8">
            <div className="flex justify-between items-start">
              <div className="flex items-start gap-4">
                {/* Logo de la empresa */}
                {company.logoUrl && (
                  <div className="flex-shrink-0">
                    <img 
                      src={company.logoUrl} 
                      alt="Logo de la empresa"
                      className="max-h-20 max-w-32 object-contain"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                      }}
                    />
                  </div>
                )}
                
                {/* Información de la empresa */}
                <div>
                  <h2 className="text-2xl font-bold text-primary">{company.name}</h2>
                  <p className="text-sm text-muted-foreground">NIF: {company.taxId}</p>
                  <div className="mt-2 text-sm">
                    <p>{company.address}</p>
                    <p>{company.postalCode} {company.city}, {company.country}</p>
                    <p>Tel: {company.phone} | Email: {company.email}</p>
                  </div>
                </div>
              </div>
              
              <div className="text-right">
                <h3 className="text-xl font-bold">FACTURA</h3>
                <p className="text-lg font-semibold">{invoice.invoiceNumber}</p>
                <p className="text-sm text-muted-foreground">Serie: {invoice.series}</p>
              </div>
            </div>
          </div>
        )}

        <Separator className="my-6" />

        {/* Datos del cliente y factura */}
        <div className="grid gap-6 md:grid-cols-2 mb-8">
          <div>
            <h4 className="font-semibold mb-2 flex items-center gap-2">
              <User className="h-4 w-4" />
              Facturar a:
            </h4>
            <div className="text-sm">
              <p className="font-medium">{invoice.customer.name}</p>
              <p>NIF/CIF: {invoice.customer.taxId}</p>
              <p>{invoice.customer.address}</p>
              <p>{invoice.customer.postalCode} {invoice.customer.city}</p>
              <p>{invoice.customer.country}</p>
              {invoice.customer.email && <p>Email: {invoice.customer.email}</p>}
              {invoice.customer.phone && <p>Tel: {invoice.customer.phone}</p>}
            </div>
          </div>

          <div>
            <h4 className="font-semibold mb-2 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Datos de la factura:
            </h4>
            <div className="text-sm space-y-1">
              <p><span className="font-medium">Fecha:</span> {formatDate(invoice.invoiceDate)}</p>
              {invoice.dueDate && (
                <p><span className="font-medium">Vencimiento:</span> {formatDate(invoice.dueDate)}</p>
              )}
              <p><span className="font-medium">Método de pago:</span> {getPaymentMethodLabel(invoice.paymentMethod)}</p>
              {invoice.isPaid && invoice.paymentDate && (
                <p><span className="font-medium">Fecha de pago:</span> {formatDate(invoice.paymentDate)}</p>
              )}
            </div>
          </div>
        </div>

        {/* Líneas de factura */}
        <div className="mb-8">
          <h4 className="font-semibold mb-4">Detalle de productos/servicios:</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Descripción</th>
                  <th className="text-right py-2">Cant.</th>
                  <th className="text-right py-2">Precio Unit.</th>
                  <th className="text-right py-2">Desc. %</th>
                  <th className="text-right py-2">IVA %</th>
                  <th className="text-right py-2">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr key={index} className="border-b">
                    <td className="py-2">{item.description}</td>
                    <td className="text-right py-2">{item.quantity}</td>
                    <td className="text-right py-2">{formatCurrency(item.unitPrice)}</td>
                    <td className="text-right py-2">{item.discount}%</td>
                    <td className="text-right py-2">{item.taxRate}%</td>
                    <td className="text-right py-2 font-medium">{formatCurrency(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Totales */}
        <div className="flex justify-end mb-8">
          <div className="w-64">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Base imponible:</span>
                <span>{formatCurrency(invoice.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>IVA:</span>
                <span>{formatCurrency(invoice.taxAmount)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold text-lg">
                <span>TOTAL:</span>
                <span>{formatCurrency(invoice.total)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Notas */}
        {invoice.notes && (
          <div className="mb-8">
            <h4 className="font-semibold mb-2">Notas:</h4>
            <p className="text-sm text-muted-foreground">{invoice.notes}</p>
          </div>
        )}

        {/* Información Verifactu y QR */}
        <div className="border-t pt-8 mt-8 print:mt-12 verifactu-section">
          {invoice.qrCode ? (
            <div className="flex justify-between items-end">
              {/* Información Verifactu */}
              <div className="flex-1">
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Hash className="h-4 w-4" />
                  Información Verifactu:
                </h4>
                <div className="text-sm space-y-2">
                  <p><span className="font-medium">Hash:</span> {invoice.hashSignature?.substring(0, 32)}...</p>
                  <p className="text-muted-foreground">
                    Factura verificable en sede electrónica AEAT
                  </p>
                  <p className="text-xs text-muted-foreground mt-3">
                    {invoice.qrCode.length > 1000 ? 
                      'Escanee el código QR para verificar la autenticidad de esta factura' :
                      'QR de prueba - Crear nueva factura para QR real de Verifactu'
                    }
                  </p>
                </div>
              </div>
              
              {/* QR Code prominente */}
              <div className="text-center ml-8">
                <div className={`w-40 h-40 bg-white rounded-lg p-3 flex items-center justify-center qr-container ${
                  invoice.qrCode.length > 1000 ? 
                    'border-3 border-black print:border-black' : 
                    'border-2 border-gray-400 print:border-gray-400'
                }`}>
                  <img 
                    src={invoice.qrCode} 
                    alt="QR Verifactu" 
                    className="w-full h-full object-contain"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
                <p className="text-sm font-medium mt-2">
                  {invoice.qrCode.length > 1000 ? 'Código QR Verifactu' : 'QR de Prueba'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {invoice.qrCode.length > 1000 ? 'Verificación AEAT' : 'Datos simulados'}
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center">
              <h4 className="font-semibold mb-2 flex items-center justify-center gap-2">
                <Hash className="h-4 w-4" />
                Información de la Factura
              </h4>
              <p className="text-muted-foreground">
                Factura generada automáticamente por el sistema de gestión.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
