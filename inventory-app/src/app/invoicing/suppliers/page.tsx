'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { 
  Building2, 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  FileText,
  ArrowLeft,
  Package
} from 'lucide-react'
import Link from 'next/link'

interface Supplier {
  id: string
  name: string
  taxId: string
  email?: string
  phone?: string
  city: string
  contactPerson?: string
  _count: {
    products: number
    purchaseInvoices: number
  }
}

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    loadSuppliers()
  }, [page, search])

  const loadSuppliers = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        ...(search && { search })
      })
      
      const response = await fetch(`/api/invoicing/suppliers?${params}`)
      
      if (response.ok) {
        const data = await response.json()
        setSuppliers(data.suppliers || [])
        setTotalPages(data.pagination?.totalPages || 1)
      } else {
        const errorData = await response.json()
        console.error('API Error:', errorData)
      }
    } catch (error) {
      console.error('Error loading suppliers:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar este proveedor?')) {
      return
    }

    try {
      const response = await fetch(`/api/invoicing/suppliers/${id}`, {
        method: 'DELETE'
      })
      
      if (response.ok) {
        loadSuppliers()
      } else {
        const error = await response.json()
        alert(error.error || 'Error al eliminar proveedor')
      }
    } catch (error) {
      console.error('Error deleting supplier:', error)
      alert('Error al eliminar proveedor')
    }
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
              <Building2 className="h-8 w-8" />
              Proveedores
            </h1>
            <p className="text-muted-foreground">
              Gestiona tus proveedores para facturación
            </p>
          </div>
        </div>
        <Button asChild>
          <Link href="/invoicing/suppliers/new">
            <Plus className="mr-2 h-4 w-4" />
            Nuevo Proveedor
          </Link>
        </Button>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre, NIF/CIF o contacto..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button onClick={() => setPage(1)}>
              Buscar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Suppliers List */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Proveedores</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : suppliers.length === 0 ? (
            <div className="text-center py-8">
              <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No hay proveedores</h3>
              <p className="text-muted-foreground mb-4">
                Crea tu primer proveedor para gestionar compras
              </p>
              <Button asChild>
                <Link href="/invoicing/suppliers/new">
                  <Plus className="mr-2 h-4 w-4" />
                  Crear Proveedor
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {suppliers.map((supplier) => (
                <div
                  key={supplier.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold">{supplier.name}</h3>
                      <Badge variant="outline">{supplier.taxId}</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground space-y-1">
                      {supplier.contactPerson && <p>👤 {supplier.contactPerson}</p>}
                      {supplier.email && <p>📧 {supplier.email}</p>}
                      {supplier.phone && <p>📞 {supplier.phone}</p>}
                      <p>📍 {supplier.city}</p>
                      <div className="flex gap-4 text-xs">
                        <span className="flex items-center gap-1">
                          <Package className="h-3 w-3" />
                          {supplier._count.products} productos
                        </span>
                        <span className="flex items-center gap-1">
                          <FileText className="h-3 w-3" />
                          {supplier._count.purchaseInvoices} facturas
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/invoicing/suppliers/${supplier.id}`}>
                        <FileText className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/invoicing/suppliers/${supplier.id}/edit`}>
                        <Edit className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(supplier.id)}
                      disabled={supplier._count.products > 0 || supplier._count.purchaseInvoices > 0}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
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
