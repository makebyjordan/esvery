import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { CustomerSchema } from '@/lib/validations/invoicing'
import { z } from 'zod'

// GET - Obtener cliente por ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        salesInvoices: {
          select: {
            id: true,
            invoiceNumber: true,
            invoiceDate: true,
            total: true,
            isPaid: true,
          },
          orderBy: { invoiceDate: 'desc' },
          take: 10, // Últimas 10 facturas
        },
        _count: {
          select: { salesInvoices: true },
        },
      },
    })
    
    if (!customer) {
      return NextResponse.json(
        { error: 'Cliente no encontrado' },
        { status: 404 }
      )
    }
    
    return NextResponse.json(customer)
  } catch (error) {
    console.error('Error fetching customer:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

// PUT - Actualizar cliente
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const validatedData = CustomerSchema.parse(body)
    
    // Verificar que el cliente existe
    const existingCustomer = await prisma.customer.findUnique({
      where: { id },
    })
    
    if (!existingCustomer) {
      return NextResponse.json(
        { error: 'Cliente no encontrado' },
        { status: 404 }
      )
    }
    
    // Verificar que el NIF/CIF no está en uso por otro cliente
    if (validatedData.taxId !== existingCustomer.taxId) {
      const duplicateCustomer = await prisma.customer.findUnique({
        where: { taxId: validatedData.taxId },
      })
      
      if (duplicateCustomer) {
        return NextResponse.json(
          { error: 'Ya existe otro cliente con este NIF/CIF' },
          { status: 409 }
        )
      }
    }
    
    const customer = await prisma.customer.update({
      where: { id },
      data: {
        ...validatedData,
        updatedAt: new Date(),
      },
    })
    
    return NextResponse.json({
      message: 'Cliente actualizado exitosamente',
      customer,
    })
  } catch (error) {
    console.error('Error updating customer:', error)
    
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

// DELETE - Eliminar cliente
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    // Verificar que el cliente existe
    const existingCustomer = await prisma.customer.findUnique({
      where: { id },
      include: {
        _count: {
          select: { salesInvoices: true },
        },
      },
    })
    
    if (!existingCustomer) {
      return NextResponse.json(
        { error: 'Cliente no encontrado' },
        { status: 404 }
      )
    }
    
    // Verificar que no tiene facturas asociadas
    if (existingCustomer._count.salesInvoices > 0) {
      return NextResponse.json(
        { 
          error: 'No se puede eliminar el cliente porque tiene facturas asociadas',
          invoiceCount: existingCustomer._count.salesInvoices 
        },
        { status: 409 }
      )
    }
    
    await prisma.customer.delete({
      where: { id },
    })
    
    return NextResponse.json({
      message: 'Cliente eliminado exitosamente',
    })
  } catch (error) {
    console.error('Error deleting customer:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
