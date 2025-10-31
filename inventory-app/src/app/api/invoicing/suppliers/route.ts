import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { SupplierSchema, SupplierQuerySchema } from '@/lib/validations/invoicing'
import { z } from 'zod'

// GET - Listar proveedores con paginación y búsqueda
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = SupplierQuerySchema.parse({
      page: searchParams.get('page'),
      limit: searchParams.get('limit'),
      search: searchParams.get('search'),
    })
    
    const skip = (query.page - 1) * query.limit
    
    // Construir filtros de búsqueda
    const where = query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' as const } },
            { taxId: { contains: query.search, mode: 'insensitive' as const } },
            { email: { contains: query.search, mode: 'insensitive' as const } },
            { contactPerson: { contains: query.search, mode: 'insensitive' as const } },
          ],
        }
      : {}
    
    // Obtener proveedores con paginación
    const [suppliers, total] = await Promise.all([
      prisma.supplier.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { name: 'asc' },
        include: {
          _count: {
            select: { 
              products: true,
              purchaseInvoices: true,
            },
          },
        },
      }),
      prisma.supplier.count({ where }),
    ])
    
    const totalPages = Math.ceil(total / query.limit)
    
    return NextResponse.json({
      suppliers,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    })
  } catch (error) {
    console.error('Error fetching suppliers:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Parámetros inválidos', details: error.issues },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

// POST - Crear nuevo proveedor
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = SupplierSchema.parse(body)
    
    // Verificar que el NIF/CIF no existe
    const existingSupplier = await prisma.supplier.findUnique({
      where: { taxId: validatedData.taxId },
    })
    
    if (existingSupplier) {
      return NextResponse.json(
        { error: 'Ya existe un proveedor con este NIF/CIF' },
        { status: 409 }
      )
    }
    
    // Verificar que el nombre no existe
    const existingName = await prisma.supplier.findUnique({
      where: { name: validatedData.name },
    })
    
    if (existingName) {
      return NextResponse.json(
        { error: 'Ya existe un proveedor con este nombre' },
        { status: 409 }
      )
    }
    
    const supplier = await prisma.supplier.create({
      data: validatedData,
    })
    
    return NextResponse.json({
      message: 'Proveedor creado exitosamente',
      supplier,
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating supplier:', error)
    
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
