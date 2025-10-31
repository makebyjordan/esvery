import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { CustomerSchema, CustomerQuerySchema } from '@/lib/validations/invoicing'
import { z } from 'zod'

// GET - Listar clientes con paginación y búsqueda
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = CustomerQuerySchema.parse({
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '20',
      search: searchParams.get('search') || undefined,
    })
    
    const skip = (query.page - 1) * query.limit
    
    // Construir filtros de búsqueda
    const where = query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' as const } },
            { taxId: { contains: query.search, mode: 'insensitive' as const } },
            { email: { contains: query.search, mode: 'insensitive' as const } },
          ],
        }
      : {}
    
    // Obtener clientes con paginación
    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { name: 'asc' },
        include: {
          _count: {
            select: { salesInvoices: true },
          },
        },
      }),
      prisma.customer.count({ where }),
    ])
    
    const totalPages = Math.ceil(total / query.limit)
    
    return NextResponse.json({
      customers,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    })
  } catch (error) {
    console.error('Error fetching customers:', error)
    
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

// POST - Crear nuevo cliente
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = CustomerSchema.parse(body)
    
    // Verificar que el NIF/CIF no existe
    const existingCustomer = await prisma.customer.findUnique({
      where: { taxId: validatedData.taxId },
    })
    
    if (existingCustomer) {
      return NextResponse.json(
        { error: 'Ya existe un cliente con este NIF/CIF' },
        { status: 409 }
      )
    }
    
    const customer = await prisma.customer.create({
      data: validatedData,
    })
    
    return NextResponse.json({
      message: 'Cliente creado exitosamente',
      customer,
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating customer:', error)
    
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
