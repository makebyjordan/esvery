import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

// GET - Obtener factura específica
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const invoice = await prisma.salesInvoice.findUnique({
      where: { id },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            taxId: true,
            address: true,
            postalCode: true,
            city: true,
            country: true,
            email: true,
            phone: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                title: true,
                barcode: true,
              },
            },
          },
        },
      },
    })

    if (!invoice) {
      return NextResponse.json(
        { error: 'Factura no encontrada' },
        { status: 404 }
      )
    }

    return NextResponse.json(invoice)
  } catch (error) {
    console.error('Error fetching invoice:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

// PUT - Actualizar factura
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    
    const invoice = await prisma.salesInvoice.update({
      where: { id },
      data: {
        notes: body.notes,
        isPaid: body.isPaid,
        paymentDate: body.isPaid ? new Date() : null,
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            taxId: true,
          },
        },
      },
    })

    return NextResponse.json({
      message: 'Factura actualizada exitosamente',
      invoice,
    })
  } catch (error) {
    console.error('Error updating invoice:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

// DELETE - Eliminar factura (solo si no está pagada)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    // Verificar que la factura existe y no está pagada
    const invoice = await prisma.salesInvoice.findUnique({
      where: { id },
      include: {
        items: true,
      },
    })

    if (!invoice) {
      return NextResponse.json(
        { error: 'Factura no encontrada' },
        { status: 404 }
      )
    }

    if (invoice.isPaid) {
      return NextResponse.json(
        { error: 'No se puede eliminar una factura pagada' },
        { status: 400 }
      )
    }

    // Eliminar en transacción para restaurar stock
    await prisma.$transaction(async (tx) => {
      // Restaurar stock de productos
      for (const item of invoice.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            currentStock: {
              increment: item.quantity,
            },
          },
        })
      }

      // Eliminar movimientos de stock relacionados
      await tx.stockMovement.deleteMany({
        where: { salesInvoiceId: id },
      })

      // Eliminar ventas relacionadas
      await tx.sale.deleteMany({
        where: { salesInvoiceId: id },
      })

      // Eliminar líneas de factura
      await tx.salesInvoiceItem.deleteMany({
        where: { salesInvoiceId: id },
      })

      // Eliminar factura
      await tx.salesInvoice.delete({
        where: { id },
      })
    })

    return NextResponse.json({
      message: 'Factura eliminada exitosamente',
    })
  } catch (error) {
    console.error('Error deleting invoice:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
