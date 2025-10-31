'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { 
  FileText, 
  Save,
  Loader2, 
  ArrowLeft, 
  AlertTriangle,
  Plus,
  Trash2,
  User,
  Calendar,
  CreditCard,
  Package
} from 'lucide-react'
import Link from 'next/link'
import { SalesInvoiceFormData, SalesInvoiceSchema } from '@/lib/validations/invoicing'
import { calculateInvoiceTotalsWithTaxIncluded, calculatePriceWithTax } from '@/lib/invoicing/calculations'

interface Customer {
  id: string
  name: string
  taxId: string
}

interface Product {
  id: string
  title: string
  barcode: string
  currentStock: number
  salePrice: number
  taxRate: number
}

interface InvoiceItem {
  productId: string
  description: string
  quantity: number
  unitPrice: number
  discount: number
  taxRate: number
}

export default function NewSalesInvoicePage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [customers, setCustomers] = useState<Customer[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loadingCustomers, setLoadingCustomers] = useState(true)
  const [loadingProducts, setLoadingProducts] = useState(true)
  
  const [formData, setFormData] = useState<SalesInvoiceFormData>({
    customerId: '',
    series: 'A',
    invoiceDate: new Date(),
    dueDate: undefined,
    paymentMethod: 'CASH',
    notes: '',
    items: []
  })
  
  const [items, setItems] = useState<InvoiceItem[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Función para limpiar errores de campos específicos
  const clearFieldError = (fieldName: string) => {
    if (errors[fieldName]) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[fieldName]
        return newErrors
      })
    }
  }

  useEffect(() => {
    loadCustomers()
    loadProducts()
  }, [])

  const loadCustomers = async () => {
    try {
      const response = await fetch('/api/invoicing/customers?limit=100')
      if (response.ok) {
        const data = await response.json()
        setCustomers(data.customers)
      }
    } catch (error) {
      console.error('Error loading customers:', error)
    } finally {
      setLoadingCustomers(false)
    }
  }

  const loadProducts = async () => {
    try {
      const response = await fetch('/api/products?limit=100')
      if (response.ok) {
        const data = await response.json()
        setProducts(data.products)
      }
    } catch (error) {
      console.error('Error loading products:', error)
    } finally {
      setLoadingProducts(false)
    }
  }

  const addItem = () => {
    setItems([...items, {
      productId: '',
      description: '',
      quantity: 1,
      unitPrice: 0,
      discount: 0,
      taxRate: 21
    }])
  }

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index))
  }

  const updateItem = (index: number, field: keyof InvoiceItem, value: any) => {
    const newItems = [...items]
    newItems[index] = { ...newItems[index], [field]: value }
    
    // Limpiar errores del campo específico cuando se modifica
    const fieldKey = `items.${index}.${field}`
    if (errors[fieldKey]) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[fieldKey]
        return newErrors
      })
    }
    
    // Si se selecciona un producto, autocompletar datos
    if (field === 'productId' && value) {
      const product = products.find(p => p.id === value)
      if (product) {
        const taxRate = product.taxRate || 21
        
        newItems[index].description = product.title
        newItems[index].unitPrice = Number(product.salePrice) // Asegurar que sea número
        newItems[index].taxRate = Number(taxRate)
        
        // Limpiar errores relacionados cuando se autocompletean
        setErrors(prev => {
          const newErrors = { ...prev }
          delete newErrors[`items.${index}.description`]
          delete newErrors[`items.${index}.unitPrice`]
          delete newErrors[`items.${index}.taxRate`]
          return newErrors
        })
      }
    }
    
    setItems(newItems)
  }

  const calculateTotals = () => {
    if (items.length === 0) {
      return { subtotal: 0, taxAmount: 0, total: 0 }
    }
    
    return calculateInvoiceTotalsWithTaxIncluded(items.map(item => ({
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      discount: item.discount,
      taxRate: item.taxRate
    })))
  }

  const totals = calculateTotals()

  const validateForm = () => {
    // Asegurar que todos los valores numéricos sean números
    const normalizedItems = items.map(item => ({
      ...item,
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      discount: Number(item.discount),
      taxRate: Number(item.taxRate)
    }))
    
    const formWithItems = { ...formData, items: normalizedItems }
    
    try {
      SalesInvoiceSchema.parse(formWithItems)
      setErrors({})
      return true
    } catch (error: any) {
      const newErrors: Record<string, string> = {}
      if (error.issues) {
        error.issues.forEach((err: any) => {
          if (err.path && err.path.length > 0) {
            newErrors[err.path.join('.')] = err.message
          }
        })
      }
      setErrors(newErrors)
      return false
    }
  }

  const createInvoiceDirectly = async () => {
    if (items.length === 0) {
      setError('Debe agregar al menos un producto')
      return
    }
    
    setSaving(true)
    setError('')
    
    try {
      // Redirigir directamente a la lista de facturas
      console.log('🚀 Redirigiendo a lista de facturas...')
      router.push('/invoicing/sales/list')
    } catch (error) {
      console.error('Error:', error)
      setError('Error al redirigir a la lista de facturas')
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (items.length === 0) {
      setError('Debe agregar al menos un producto')
      return
    }
    
    // Normalizar datos antes de enviar
    const normalizedItems = items.map(item => ({
      ...item,
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      discount: Number(item.discount),
      taxRate: Number(item.taxRate)
    }))
    
    const formWithItems = { ...formData, items: normalizedItems }
    
    if (!validateForm()) {
      // Mostrar errores específicos si existen
      const errorMessages = Object.values(errors).join(', ')
      setError(errorMessages || 'Por favor, verifica todos los campos requeridos')
      console.log('Errores de validación:', errors)
      return
    }

    setSaving(true)
    setError('')
    
    try {
      console.log('🚀 Iniciando creación de factura...')
      console.log('📋 Datos del formulario:', formData)
      console.log('📦 Items normalizados:', normalizedItems)
      
      // Usar API simple que funciona en el servidor
      const response = await fetch('/api/create-invoice-simple', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          formData,
          items: normalizedItems
        }),
      })
      
      const result = await response.json()
      console.log('📄 Respuesta de la API:', result)
      
      if (response.ok && result.success) {
        console.log('✅ Factura creada exitosamente:', result.invoice.invoiceNumber)
        // Redirigir a la lista de facturas para evitar problemas de carga
        router.push('/invoicing/sales/list')
      } else {
        setError(result.error || 'Error al crear la factura')
      }
      
    } catch (error) {
      console.error('Error creating invoice:', error)
      console.error('Error type:', typeof error)
      console.error('Error constructor:', error?.constructor?.name)
      console.error('Error message:', (error as any)?.message)
      console.error('Error stack:', (error as any)?.stack)
      
      let errorMessage = 'Error desconocido al crear la factura'
      
      if (error instanceof Error) {
        errorMessage = error.message
      } else if (typeof error === 'string') {
        errorMessage = error
      } else if (error && typeof error === 'object') {
        errorMessage = JSON.stringify(error)
      }
      
      setError('Error al crear la factura: ' + errorMessage)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="container mx-auto p-4 pt-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" size="sm" asChild>
          <Link href="/invoicing">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <FileText className="h-8 w-8" />
            Nueva Factura de Venta
          </h1>
          <p className="text-muted-foreground">
            Crear factura con cumplimiento Verifactu
          </p>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert className="mb-6 border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            {error}
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Datos de la Factura */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Datos de la Factura
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="customer" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Cliente *
                </Label>
                <Select
                  value={formData.customerId}
                  onValueChange={(value) => {
                    setFormData(prev => ({ ...prev, customerId: value }))
                    clearFieldError('customerId')
                  }}
                >
                  <SelectTrigger className={errors.customerId ? 'border-red-500' : ''}>
                    <SelectValue placeholder="Seleccionar cliente" />
                  </SelectTrigger>
                  <SelectContent>
                    {loadingCustomers ? (
                      <SelectItem value="loading" disabled>Cargando...</SelectItem>
                    ) : customers.length === 0 ? (
                      <SelectItem value="no-customers" disabled>No hay clientes</SelectItem>
                    ) : (
                      customers.map((customer) => (
                        <SelectItem key={customer.id} value={customer.id}>
                          {customer.name} - {customer.taxId}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                {errors.customerId && (
                  <p className="text-sm text-red-600">{errors.customerId}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="series">Serie</Label>
                <Select
                  value={formData.series}
                  onValueChange={(value) => {
                    setFormData(prev => ({ ...prev, series: value }))
                    clearFieldError('series')
                  }}
                >
                  <SelectTrigger className={errors.series ? 'border-red-500' : ''}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A">Serie A</SelectItem>
                    <SelectItem value="B">Serie B</SelectItem>
                    <SelectItem value="F">Serie F</SelectItem>
                  </SelectContent>
                </Select>
                {errors.series && (
                  <p className="text-sm text-red-600">{errors.series}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="paymentMethod" className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  Método de Pago *
                </Label>
                <Select
                  value={formData.paymentMethod}
                  onValueChange={(value: any) => {
                    setFormData(prev => ({ ...prev, paymentMethod: value }))
                    clearFieldError('paymentMethod')
                  }}
                >
                  <SelectTrigger className={errors.paymentMethod ? 'border-red-500' : ''}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASH">Efectivo</SelectItem>
                    <SelectItem value="CARD">Tarjeta</SelectItem>
                    <SelectItem value="TRANSFER">Transferencia</SelectItem>
                    <SelectItem value="BIZUM">Bizum</SelectItem>
                    <SelectItem value="OTHER">Otro</SelectItem>
                  </SelectContent>
                </Select>
                {errors.paymentMethod && (
                  <p className="text-sm text-red-600">{errors.paymentMethod}</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="invoiceDate" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Fecha de Factura *
                </Label>
                <Input
                  id="invoiceDate"
                  type="date"
                  value={formData.invoiceDate.toISOString().split('T')[0]}
                  onChange={(e) => {
                    setFormData(prev => ({ 
                      ...prev, 
                      invoiceDate: new Date(e.target.value) 
                    }))
                    clearFieldError('invoiceDate')
                  }}
                  className={errors.invoiceDate ? 'border-red-500' : ''}
                />
                {errors.invoiceDate && (
                  <p className="text-sm text-red-600">{errors.invoiceDate}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notas</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Notas adicionales..."
                  rows={2}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Líneas de Factura */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Productos
              </CardTitle>
              <Button type="button" onClick={addItem} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Agregar Producto
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {items.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No hay productos agregados</p>
                <Button type="button" onClick={addItem} className="mt-4">
                  <Plus className="h-4 w-4 mr-2" />
                  Agregar Primer Producto
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item, index) => (
                  <div key={index} className="border rounded-lg p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold">Producto {index + 1}</h4>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeItem(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label>Producto *</Label>
                        <Select
                          value={item.productId}
                          onValueChange={(value) => updateItem(index, 'productId', value)}
                        >
                          <SelectTrigger className={errors[`items.${index}.productId`] ? 'border-red-500' : ''}>
                            <SelectValue placeholder="Seleccionar producto" />
                          </SelectTrigger>
                          <SelectContent>
                            {loadingProducts ? (
                              <SelectItem value="loading" disabled>Cargando...</SelectItem>
                            ) : (
                              products.map((product) => (
                                <SelectItem key={product.id} value={product.id}>
                                  {product.title} - Stock: {product.currentStock}
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                        {errors[`items.${index}.productId`] && (
                          <p className="text-sm text-red-600">{errors[`items.${index}.productId`]}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label>Descripción *</Label>
                        <Input
                          value={item.description}
                          onChange={(e) => updateItem(index, 'description', e.target.value)}
                          placeholder="Descripción del producto"
                          className={errors[`items.${index}.description`] ? 'border-red-500' : ''}
                        />
                        {errors[`items.${index}.description`] && (
                          <p className="text-sm text-red-600">{errors[`items.${index}.description`]}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-4">
                      <div className="space-y-2">
                        <Label>Cantidad *</Label>
                        <Input
                          type="number"
                          min="1"
                          value={item.quantity.toString()}
                          onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                          className={errors[`items.${index}.quantity`] ? 'border-red-500' : ''}
                        />
                        {errors[`items.${index}.quantity`] && (
                          <p className="text-sm text-red-600">{errors[`items.${index}.quantity`]}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label>Precio Unitario (IVA incluido) *</Label>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.unitPrice.toString()}
                          onChange={(e) => updateItem(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                          className={errors[`items.${index}.unitPrice`] ? 'border-red-500' : ''}
                        />
                        {errors[`items.${index}.unitPrice`] && (
                          <p className="text-sm text-red-600">{errors[`items.${index}.unitPrice`]}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          El precio incluye IVA. Se calculará automáticamente el precio base.
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label>Descuento (%)</Label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={item.discount.toString()}
                          onChange={(e) => updateItem(index, 'discount', parseFloat(e.target.value) || 0)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>IVA (%)</Label>
                        <Select
                          value={item.taxRate.toString()}
                          onValueChange={(value) => updateItem(index, 'taxRate', parseFloat(value))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="0">0% - Exento</SelectItem>
                            <SelectItem value="4">4% - Súper reducido</SelectItem>
                            <SelectItem value="10">10% - Reducido</SelectItem>
                            <SelectItem value="21">21% - General</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Totales */}
        {items.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Totales</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Base imponible (sin IVA):</span>
                  <span>€{totals.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>IVA deducido:</span>
                  <span>€{totals.taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t pt-2">
                  <span>Total (IVA incluido):</span>
                  <span>€{totals.total.toFixed(2)}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  * Los precios introducidos incluyen IVA. El sistema calcula automáticamente la base imponible.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Botones */}
        <div className="flex gap-4 justify-end">
          <Button type="button" variant="outline" asChild>
            <Link href="/invoicing">
              Cancelar
            </Link>
          </Button>
          <div className="flex gap-2">
          <Button type="submit" disabled={saving || items.length === 0}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creando...
              </>
            ) : (
              <>
                <Plus className="mr-2 h-4 w-4" />
                Crear Factura
              </>
            )}
          </Button>
          
          <Button 
            type="button" 
            variant="outline"
            onClick={createInvoiceDirectly}
            disabled={saving}
          >
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creando...
              </>
            ) : (
              <>
                <Plus className="mr-2 h-4 w-4" />
                Crear Factura (Directo)
              </>
            )}
          </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
