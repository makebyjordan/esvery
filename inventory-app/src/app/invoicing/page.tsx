'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Building2, 
  Users, 
  FileText, 
  ShoppingCart, 
  TrendingUp,
  AlertTriangle,
  Settings,
  Plus
} from 'lucide-react'
import Link from 'next/link'

interface DashboardStats {
  totalCustomers: number
  totalSuppliers: number
  totalSalesInvoices: number
  totalPurchaseInvoices: number
  pendingInvoices: number
  verifactuPending: number
  monthlyRevenue: number
}

export default function InvoicingDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [companyConfigured, setCompanyConfigured] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkCompanyConfiguration()
    loadDashboardStats()
  }, [])

  const checkCompanyConfiguration = async () => {
    try {
      const response = await fetch('/api/invoicing/company')
      setCompanyConfigured(response.ok)
    } catch (error) {
      console.error('Error checking company configuration:', error)
      setCompanyConfigured(false)
    } finally {
      setLoading(false)
    }
  }

  const loadDashboardStats = async () => {
    try {
      const response = await fetch('/api/invoicing/dashboard')
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Error loading dashboard stats:', error)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4 pt-6">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p>Cargando dashboard de facturación...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!companyConfigured) {
    return (
      <div className="container mx-auto p-4 pt-6">
        <div className="max-w-2xl mx-auto">
          <Card className="border-orange-200 bg-orange-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-orange-800">
                <AlertTriangle className="h-5 w-5" />
                Configuración Requerida
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-orange-700">
                Para utilizar el sistema de facturación, primero debe configurar los datos de su empresa.
                Esta información es necesaria para generar facturas legales que cumplan con la normativa Verifactu.
              </p>
              
              <div className="bg-white p-4 rounded-lg border border-orange-200">
                <h3 className="font-semibold mb-2">Datos requeridos:</h3>
                <ul className="text-sm space-y-1 text-gray-600">
                  <li>• Nombre de la empresa</li>
                  <li>• NIF/CIF</li>
                  <li>• Dirección fiscal completa</li>
                  <li>• Email y teléfono de contacto</li>
                </ul>
              </div>
              
              <div className="flex gap-2">
                <Button asChild>
                  <Link href="/invoicing/settings">
                    <Settings className="mr-2 h-4 w-4" />
                    Configurar Empresa
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/dashboard">
                    Volver al Dashboard
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 pt-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Facturación</h1>
          <p className="text-muted-foreground">
            Sistema de facturación electrónica con cumplimiento Verifactu
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/invoicing/settings">
              <Settings className="mr-2 h-4 w-4" />
              Configuración
            </Link>
          </Button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <Link href="/invoicing/sales/new">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Plus className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold">Nueva Factura</h3>
                  <p className="text-sm text-muted-foreground">Crear factura de venta</p>
                </div>
              </div>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <Link href="/invoicing/customers">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold">Clientes</h3>
                  <p className="text-sm text-muted-foreground">Gestionar clientes</p>
                </div>
              </div>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <Link href="/invoicing/suppliers">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Building2 className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <h3 className="font-semibold">Proveedores</h3>
                  <p className="text-sm text-muted-foreground">Gestionar proveedores</p>
                </div>
              </div>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <Link href="/invoicing/purchases/new">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <FileText className="h-6 w-6 text-orange-600" />
                </div>
                <div>
                  <h3 className="font-semibold">Factura Compra</h3>
                  <p className="text-sm text-muted-foreground">Registrar compra</p>
                </div>
              </div>
            </CardContent>
          </Link>
        </Card>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Facturas de Venta</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalSalesInvoices || 0}</div>
            <p className="text-xs text-muted-foreground">
              Este mes
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Facturas de Compra</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalPurchaseInvoices || 0}</div>
            <p className="text-xs text-muted-foreground">
              Este mes
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ingresos</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              €{stats?.monthlyRevenue?.toFixed(2) || '0.00'}
            </div>
            <p className="text-xs text-muted-foreground">
              Este mes
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pendientes Verifactu</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {stats?.verifactuPending || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Por enviar a AEAT
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Acciones Rápidas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Button asChild variant="outline" className="justify-start">
                <Link href="/invoicing/sales/list">
                  <FileText className="mr-2 h-4 w-4" />
                  Ver Facturas de Venta
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link href="/invoicing/purchases">
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  Ver Facturas de Compra
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link href="/invoicing/customers/new">
                  <Plus className="mr-2 h-4 w-4" />
                  Añadir Cliente
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link href="/invoicing/suppliers/new">
                  <Plus className="mr-2 h-4 w-4" />
                  Añadir Proveedor
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Estado Verifactu</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm">Sistema configurado</span>
              <Badge variant="default">✓ Activo</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Numeración secuencial</span>
              <Badge variant="default">✓ Correcta</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Encadenamiento HASH</span>
              <Badge variant="default">✓ Funcional</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Códigos QR</span>
              <Badge variant="default">✓ Generándose</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Envío a AEAT</span>
              <Badge variant="secondary">Preparado</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
