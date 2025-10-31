import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    const body = await request.json()
    const { paymentDate } = body
    
    // Verificar que la factura existe
    const invoice = await prisma.purchaseInvoice.findUnique({
      where: { id },
    })
    
    if (!invoice) {
      return NextResponse.json(
        { error: 'Factura no encontrada' },
        { status: 404 }
      )
    }
    
    if (invoice.isPaid) {
      return NextResponse.json(
        { error: 'La factura ya está marcada como pagada' },
        { status: 400 }
      )
    }
    
    // Marcar como pagada
    const updatedInvoice = await prisma.purchaseInvoice.update({
      where: { id },
      data: {
        isPaid: true,
        paymentDate: new Date(paymentDate),
      },
      include: {
        supplier: {
          select: {
            name: true,
            taxId: true,
          },
        },
      },
    })
    
    return NextResponse.json({
      message: 'Factura marcada como pagada exitosamente',
      invoice: updatedInvoice,
    })
  } catch (error) {
    console.error('Error marking invoice as paid:', error)
    
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
