import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('Datos recibidos:', body)
    
    // Obtener cliente
    const customer = await prisma.customer.findFirst()
    if (!customer) {
      return NextResponse.json({ error: 'No hay clientes' }, { status: 400 })
    }
    
    // Obtener producto
    const product = await prisma.product.findFirst({
      where: { currentStock: { gt: 0 } }
    })
    if (!product) {
      return NextResponse.json({ error: 'No hay productos' }, { status: 400 })
    }
    
    // Crear factura simple
    const invoiceNumber = `TEST-${Date.now()}`
    const unitPrice = Number(product.salePrice)
    const quantity = 1
    const taxRate = 21
    
    // Calcular totales
    const priceWithoutTax = unitPrice / (1 + taxRate / 100)
    const subtotal = quantity * priceWithoutTax
    const taxAmount = subtotal * (taxRate / 100)
    const total = subtotal + taxAmount
    
    // Crear factura
    const invoice = await prisma.salesInvoice.create({
      data: {
        invoiceNumber,
        series: 'A',
        invoiceDate: new Date(),
        customerId: customer.id,
        subtotal: Math.round(subtotal * 100) / 100,
        taxAmount: Math.round(taxAmount * 100) / 100,
        total: Math.round(total * 100) / 100,
        paymentMethod: 'CASH',
        isPaid: true,
        paymentDate: new Date(),
        notes: 'Factura de prueba',
        hashSignature: 'test-hash-' + Date.now(),
        qrCode: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
        verifactuSent: false
      }
    })
    
    // Crear línea de factura
    await prisma.salesInvoiceItem.create({
      data: {
        salesInvoiceId: invoice.id,
        productId: product.id,
        description: product.title,
        quantity,
        unitPrice: Math.round(priceWithoutTax * 100) / 100,
        discount: 0,
        taxRate,
        subtotal: Math.round(subtotal * 100) / 100,
        taxAmount: Math.round(taxAmount * 100) / 100,
        total: Math.round(total * 100) / 100
      }
    })
    
    // Actualizar stock
    await prisma.product.update({
      where: { id: product.id },
      data: { currentStock: { decrement: quantity } }
    })
    
    return NextResponse.json({
      message: 'Factura creada exitosamente',
      invoice: {
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        total: invoice.total
      }
    })
    
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json(
      { error: 'Error interno: ' + (error as Error).message },
      { status: 500 }
    )
  }
}
