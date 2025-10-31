import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import fs from 'fs'
import path from 'path'

// POST - Subir logo de la empresa
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('logo') as File
    
    if (!file) {
      return NextResponse.json(
        { error: 'No se ha proporcionado ningún archivo' },
        { status: 400 }
      )
    }

    // Validar tipo de archivo
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Tipo de archivo no permitido. Solo se permiten imágenes (JPG, PNG, GIF, WebP)' },
        { status: 400 }
      )
    }

    // Validar tamaño del archivo (máximo 5MB)
    const maxSize = 5 * 1024 * 1024 // 5MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'El archivo es demasiado grande. Tamaño máximo: 5MB' },
        { status: 400 }
      )
    }

    // Crear directorio para logos si no existe
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'logos')
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true })
    }

    // Generar nombre único para el archivo
    const timestamp = Date.now()
    const extension = path.extname(file.name)
    const fileName = `company-logo-${timestamp}${extension}`
    const filePath = path.join(uploadsDir, fileName)

    // Guardar archivo
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    fs.writeFileSync(filePath, buffer)

    // URL pública del archivo
    const logoUrl = `/uploads/logos/${fileName}`

    // Actualizar la empresa con la nueva URL del logo
    const existingCompany = await prisma.company.findFirst()
    
    if (existingCompany) {
      // Eliminar logo anterior si existe
      if (existingCompany.logoUrl && existingCompany.logoUrl.startsWith('/uploads/')) {
        const oldFilePath = path.join(process.cwd(), 'public', existingCompany.logoUrl)
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath)
        }
      }

      // Actualizar empresa existente
      const company = await prisma.company.update({
        where: { id: existingCompany.id },
        data: {
          logoUrl: logoUrl,
          updatedAt: new Date(),
        },
      })

      return NextResponse.json({
        message: 'Logo subido y guardado exitosamente',
        logoUrl: logoUrl,
        company,
      })
    } else {
      return NextResponse.json(
        { error: 'No hay datos de empresa configurados. Configure primero los datos de la empresa.' },
        { status: 404 }
      )
    }
    
  } catch (error) {
    console.error('Error uploading logo:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor al subir el logo' },
      { status: 500 }
    )
  }
}

// DELETE - Eliminar logo de la empresa
export async function DELETE() {
  try {
    const existingCompany = await prisma.company.findFirst()
    
    if (!existingCompany) {
      return NextResponse.json(
        { error: 'No hay datos de empresa configurados' },
        { status: 404 }
      )
    }

    if (!existingCompany.logoUrl) {
      return NextResponse.json(
        { error: 'No hay logo configurado' },
        { status: 404 }
      )
    }

    // Eliminar archivo físico si es un archivo subido
    if (existingCompany.logoUrl.startsWith('/uploads/')) {
      const filePath = path.join(process.cwd(), 'public', existingCompany.logoUrl)
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath)
      }
    }

    // Actualizar empresa para quitar el logo
    const company = await prisma.company.update({
      where: { id: existingCompany.id },
      data: {
        logoUrl: null,
        updatedAt: new Date(),
      },
    })

    return NextResponse.json({
      message: 'Logo eliminado exitosamente',
      company,
    })
    
  } catch (error) {
    console.error('Error deleting logo:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor al eliminar el logo' },
      { status: 500 }
    )
  }
}
