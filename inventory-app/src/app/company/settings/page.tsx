'use client'

import { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  Building2, 
  Save,
  Loader2, 
  ArrowLeft, 
  AlertTriangle,
  CheckCircle,
  Mail,
  Phone,
  MapPin,
  FileText,
  Upload,
  X,
  Image as ImageIcon
} from 'lucide-react'
import Link from 'next/link'

interface CompanyData {
  name: string
  taxId: string
  address: string
  postalCode: string
  city: string
  country: string
  email: string
  phone: string
  website?: string
  description?: string
  logoUrl?: string
}

export default function CompanySettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [companyData, setCompanyData] = useState<CompanyData>({
    name: '',
    taxId: '',
    address: '',
    postalCode: '',
    city: '',
    country: 'España',
    email: '',
    phone: '',
    website: '',
    description: '',
    logoUrl: ''
  })

  useEffect(() => {
    loadCompanyData()
  }, [])

  const loadCompanyData = async () => {
    try {
      const response = await fetch('/api/invoicing/company')
      if (response.ok) {
        const data = await response.json()
        setCompanyData(data)
        console.log('✅ Datos de empresa cargados')
      } else {
        console.log('ℹ️ No hay datos de empresa configurados')
      }
    } catch (error) {
      console.error('Error loading company data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: keyof CompanyData, value: string) => {
    setCompanyData(prev => ({
      ...prev,
      [field]: value
    }))
    // Limpiar mensajes al editar
    if (error) setError('')
    if (success) setSuccess('')
  }

  const handleLogoUrlChange = async (value: string) => {
    // Actualizar el estado local primero
    setCompanyData(prev => ({
      ...prev,
      logoUrl: value
    }))
    
    // Limpiar mensajes
    if (error) setError('')
    if (success) setSuccess('')

    // Si la URL está vacía o no es válida, no guardar
    if (!value.trim()) return

    // Validar que sea una URL válida
    try {
      new URL(value)
    } catch {
      return // URL inválida, no guardar automáticamente
    }

    // Guardar automáticamente en la base de datos
    try {
      const existingCompany = await fetch('/api/invoicing/company')
      if (existingCompany.ok) {
        const companyInfo = await existingCompany.json()
        
        const response = await fetch('/api/invoicing/company', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...companyInfo,
            logoUrl: value
          }),
        })

        if (response.ok) {
          setSuccess('Logo URL guardado automáticamente')
          console.log('✅ Logo URL guardado:', value)
          // Limpiar el mensaje después de 3 segundos
          setTimeout(() => setSuccess(''), 3000)
        }
      }
    } catch (error) {
      console.error('Error saving logo URL:', error)
      // No mostrar error para no interrumpir la experiencia del usuario
    }
  }

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setUploadingLogo(true)
    setError('')
    setSuccess('')

    try {
      const formData = new FormData()
      formData.append('logo', file)

      const response = await fetch('/api/invoicing/company/logo', {
        method: 'POST',
        body: formData,
      })

      const result = await response.json()

      if (response.ok) {
        setCompanyData(prev => ({
          ...prev,
          logoUrl: result.logoUrl
        }))
        setSuccess('¡Logo subido y guardado exitosamente!')
        console.log('✅ Logo subido y guardado:', result.logoUrl)
        // Limpiar el mensaje después de 5 segundos
        setTimeout(() => setSuccess(''), 5000)
      } else {
        setError(result.error || 'Error al subir el logo')
      }
    } catch (error) {
      console.error('Error uploading logo:', error)
      setError('Error al subir el logo')
    } finally {
      setUploadingLogo(false)
      // Limpiar el input
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleLogoDelete = async () => {
    if (!companyData.logoUrl) return

    setUploadingLogo(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch('/api/invoicing/company/logo', {
        method: 'DELETE',
      })

      const result = await response.json()

      if (response.ok) {
        setCompanyData(prev => ({
          ...prev,
          logoUrl: ''
        }))
        setSuccess('¡Logo eliminado exitosamente!')
        console.log('✅ Logo eliminado de la base de datos')
        // Limpiar el mensaje después de 3 segundos
        setTimeout(() => setSuccess(''), 3000)
      } else {
        setError(result.error || 'Error al eliminar el logo')
      }
    } catch (error) {
      console.error('Error deleting logo:', error)
      setError('Error al eliminar el logo')
    } finally {
      setUploadingLogo(false)
    }
  }

  const validateForm = () => {
    const requiredFields = ['name', 'taxId', 'address', 'postalCode', 'city', 'email', 'phone']
    const missingFields = requiredFields.filter(field => !companyData[field as keyof CompanyData])
    
    if (missingFields.length > 0) {
      setError(`Campos requeridos faltantes: ${missingFields.join(', ')}`)
      return false
    }

    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(companyData.email)) {
      setError('El formato del email no es válido')
      return false
    }

    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')
    
    try {
      const response = await fetch('/api/invoicing/company', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(companyData),
      })
      
      const result = await response.json()
      
      if (response.ok) {
        setSuccess('Datos de empresa guardados exitosamente')
        console.log('✅ Datos de empresa actualizados')
      } else {
        setError(result.error || 'Error al guardar los datos')
      }
      
    } catch (error) {
      console.error('Error saving company data:', error)
      setError('Error al guardar los datos de la empresa')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4 pt-6">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p>Cargando configuración...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 pt-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver al Dashboard
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Building2 className="h-8 w-8" />
            Configuración de la Empresa
          </h1>
          <p className="text-muted-foreground">
            Gestiona los datos de tu empresa para facturación y documentos oficiales
          </p>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <Alert className="mb-6 border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            {error}
          </AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="mb-6 border-green-200 bg-green-50 animate-in slide-in-from-top-2">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800 font-medium">
            {success}
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Información Básica */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Información Básica
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre de la Empresa *</Label>
                <Input
                  id="name"
                  value={companyData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Nombre completo de la empresa"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="taxId">NIF/CIF *</Label>
                <Input
                  id="taxId"
                  value={companyData.taxId}
                  onChange={(e) => handleInputChange('taxId', e.target.value)}
                  placeholder="12345678A"
                  required
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Descripción de la Actividad</Label>
              <Textarea
                id="description"
                value={companyData.description || ''}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Breve descripción de la actividad empresarial..."
                rows={3}
              />
            </div>
            
            <div className="space-y-4">
              <Label className="text-base font-medium">Logo de la Empresa</Label>
              
              {/* Opción de subir archivo */}
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingLogo}
                    className="flex items-center gap-2"
                  >
                    {uploadingLogo ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    {uploadingLogo ? 'Subiendo...' : 'Subir Logo'}
                  </Button>
                  
                  {companyData.logoUrl && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleLogoDelete}
                      disabled={uploadingLogo}
                      className="text-red-600 hover:text-red-700"
                    >
                      <X className="h-4 w-4 mr-1" />
                      Eliminar
                    </Button>
                  )}
                </div>
                
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                
                <p className="text-xs text-muted-foreground">
                  Sube una imagen para el logo de tu empresa. Formatos aceptados: JPG, PNG, GIF, WebP. Tamaño máximo: 5MB.
                </p>
              </div>

              {/* Vista previa del logo */}
              {companyData.logoUrl && (
                <div className="mt-4">
                  <p className="text-sm font-medium mb-2 flex items-center gap-2">
                    <ImageIcon className="h-4 w-4" />
                    Vista previa:
                  </p>
                  <div className="border rounded-lg p-4 bg-gray-50 max-w-xs">
                    <img 
                      src={companyData.logoUrl} 
                      alt="Logo de la empresa"
                      className="max-h-20 max-w-full object-contain"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        const errorDiv = target.nextElementSibling as HTMLElement;
                        if (errorDiv) errorDiv.style.display = 'block';
                      }}
                    />
                    <div className="text-red-500 text-sm hidden">
                      Error al cargar la imagen. Verifica que el archivo sea válido.
                    </div>
                  </div>
                </div>
              )}
              
              {/* Opción alternativa: URL manual */}
              <div className="space-y-2">
                <Label htmlFor="logoUrl" className="text-sm">O introduce una URL del logo:</Label>
                <Input
                  id="logoUrl"
                  value={companyData.logoUrl || ''}
                  onChange={(e) => handleLogoUrlChange(e.target.value)}
                  placeholder="https://ejemplo.com/logo.png"
                  className="text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  La URL se guardará automáticamente cuando sea válida.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Dirección */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Dirección Fiscal
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="address">Dirección *</Label>
              <Input
                id="address"
                value={companyData.address}
                onChange={(e) => handleInputChange('address', e.target.value)}
                placeholder="Calle, número, piso, puerta..."
                required
              />
            </div>
            
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="postalCode">Código Postal *</Label>
                <Input
                  id="postalCode"
                  value={companyData.postalCode}
                  onChange={(e) => handleInputChange('postalCode', e.target.value)}
                  placeholder="28001"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">Ciudad *</Label>
                <Input
                  id="city"
                  value={companyData.city}
                  onChange={(e) => handleInputChange('city', e.target.value)}
                  placeholder="Madrid"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="country">País *</Label>
                <Input
                  id="country"
                  value={companyData.country}
                  onChange={(e) => handleInputChange('country', e.target.value)}
                  placeholder="España"
                  required
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contacto */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Phone className="h-5 w-5" />
              Información de Contacto
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Email *
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={companyData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="info@tuempresa.com"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone" className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  Teléfono *
                </Label>
                <Input
                  id="phone"
                  value={companyData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  placeholder="123 456 789"
                  required
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="website">Sitio Web</Label>
              <Input
                id="website"
                value={companyData.website || ''}
                onChange={(e) => handleInputChange('website', e.target.value)}
                placeholder="https://www.tuempresa.com"
              />
            </div>
          </CardContent>
        </Card>

        {/* Información Legal */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Información Importante
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-900 mb-2">Uso de los Datos</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Estos datos aparecerán en todas las facturas generadas</li>
                <li>• El logo se mostrará en el encabezado de las facturas y documentos</li>
                <li>• Los archivos de logo se guardan de forma segura en el servidor</li>
                <li>• Son necesarios para el cumplimiento de Verifactu</li>
                <li>• Asegúrate de que toda la información sea correcta y esté actualizada</li>
                <li>• Los cambios se aplicarán a las nuevas facturas generadas</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Botones */}
        <div className="flex gap-4 justify-end">
          <Button type="button" variant="outline" asChild>
            <Link href="/dashboard">
              Cancelar
            </Link>
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Guardar Configuración
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
