import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { CompanySchema } from '@/lib/validations/invoicing'
import { z } from 'zod'

// GET - Obtener datos de la empresa
export async function GET() {
  try {
    const company = await prisma.company.findFirst()
    
    if (!company) {
      return NextResponse.json(
        { error: 'No hay datos de empresa configurados' },
        { status: 404 }
      )
    }
    
    return NextResponse.json(company)
  } catch (error) {
    console.error('Error fetching company:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

// PUT - Actualizar datos de la empresa
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = CompanySchema.parse(body)
    
    // Verificar si ya existe una empresa
    const existingCompany = await prisma.company.findFirst()
    
    let company
    if (existingCompany) {
      // Actualizar empresa existente
      company = await prisma.company.update({
        where: { id: existingCompany.id },
        data: {
          ...validatedData,
          updatedAt: new Date(),
        },
      })
    } else {
      // Crear nueva empresa
      company = await prisma.company.create({
        data: validatedData,
      })
    }
    
    return NextResponse.json({
      message: 'Datos de empresa actualizados exitosamente',
      company,
    })
  } catch (error) {
    console.error('Error updating company:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: error.issues },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
