import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    console.log('🚀 API Simple: Iniciando creación de factura...')
    
    const body = await request.json()
    console.log('📋 Datos recibidos:', body)
    
    // Importar Prisma dinámicamente en el servidor
    const { PrismaClient } = await import('@prisma/client')
    const prisma = new PrismaClient()
    
    console.log('💾 PrismaClient importado correctamente en servidor')
    
    // Obtener cliente
    const customer = await prisma.customer.findFirst()
    if (!customer) {
      return NextResponse.json({ error: 'No hay clientes disponibles' }, { status: 400 })
    }
    console.log('👤 Cliente encontrado:', customer.name)
    
    // Obtener producto
    const product = await prisma.product.findFirst({
      where: { currentStock: { gt: 0 } }
    })
    if (!product) {
      return NextResponse.json({ error: 'No hay productos disponibles' }, { status: 400 })
    }
    console.log('📦 Producto encontrado:', product.title)
    
    // Crear factura simple
    const invoiceNumber = `A2025${String(Date.now()).slice(-6)}`
    const unitPrice = Number(product.salePrice)
    const quantity = 1
    const taxRate = 21
    
    // Calcular totales
    const priceWithoutTax = unitPrice / (1 + taxRate / 100)
    const subtotal = quantity * priceWithoutTax
    const taxAmount = subtotal * (taxRate / 100)
    const total = subtotal + taxAmount
    
    console.log('💰 Cálculos:', { unitPrice, priceWithoutTax, subtotal, taxAmount, total })
    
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
        notes: 'Factura creada desde formulario simple',
        hashSignature: 'hash-' + Date.now(),
        qrCode: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
        verifactuSent: false
      }
    })
    
    console.log('📄 Factura creada:', invoice.invoiceNumber)
    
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
    
    console.log('📋 Línea de factura creada')
    
    // Actualizar stock
    await prisma.product.update({
      where: { id: product.id },
      data: { currentStock: { decrement: quantity } }
    })
    
    console.log('📦 Stock actualizado')
    
    await prisma.$disconnect()
    
    return NextResponse.json({
      success: true,
      message: 'Factura creada exitosamente',
      invoice: {
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        total: invoice.total
      }
    })
    
  } catch (error) {
    console.error('❌ Error en API:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Error interno: ' + (error as Error).message 
      },
      { status: 500 }
    )
  }
}
