import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { SalesInvoiceSchema, SalesInvoiceQuerySchema } from '@/lib/validations/invoicing'
import { calculateInvoiceTotalsWithTaxIncluded } from '@/lib/invoicing/calculations'
import { generateHash, generateQRCode } from '@/lib/invoicing/verifactu'
import { getNextInvoiceNumber, confirmInvoiceNumber, ensureDefaultSeries } from '@/lib/invoicing/invoiceNumbering'
import { z } from 'zod'

// GET - Listar facturas de venta
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = SalesInvoiceQuerySchema.parse({
      page: searchParams.get('page'),
      limit: searchParams.get('limit'),
      customerId: searchParams.get('customerId'),
      series: searchParams.get('series'),
      startDate: searchParams.get('startDate'),
      endDate: searchParams.get('endDate'),
      verifactuSent: searchParams.get('verifactuSent'),
      search: searchParams.get('search'),
    })
    
    const skip = (query.page - 1) * query.limit
    
    // Construir filtros
    const where: any = {}
    
    if (query.customerId) {
      where.customerId = query.customerId
    }
    
    if (query.series) {
      where.series = query.series
    }
    
    if (query.startDate || query.endDate) {
      where.invoiceDate = {}
      if (query.startDate) {
        where.invoiceDate.gte = new Date(query.startDate)
      }
      if (query.endDate) {
        where.invoiceDate.lte = new Date(query.endDate)
      }
    }
    
    if (query.verifactuSent) {
      where.verifactuSent = query.verifactuSent === 'true'
    }
    
    if (query.search) {
      where.OR = [
        { invoiceNumber: { contains: query.search, mode: 'insensitive' as const } },
        { customer: { name: { contains: query.search, mode: 'insensitive' as const } } },
        { customer: { taxId: { contains: query.search, mode: 'insensitive' as const } } },
      ]
    }
    
    // Obtener facturas con paginación
    const [invoices, total] = await Promise.all([
      prisma.salesInvoice.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { invoiceDate: 'desc' },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              taxId: true,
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
      }),
      prisma.salesInvoice.count({ where }),
    ])
    
    const totalPages = Math.ceil(total / query.limit)
    
    return NextResponse.json({
      invoices,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    })
  } catch (error) {
    console.error('Error fetching sales invoices:', error)
    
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

// POST - Crear nueva factura de venta
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = SalesInvoiceSchema.parse(body)
    
    // Asegurar que existe la serie por defecto
    await ensureDefaultSeries()
    
    // Obtener datos de la empresa
    const company = await prisma.company.findFirst()
    if (!company) {
      return NextResponse.json(
        { error: 'No hay datos de empresa configurados. Configure la empresa primero.' },
        { status: 400 }
      )
    }
    
    // Verificar que el cliente existe
    const customer = await prisma.customer.findUnique({
      where: { id: validatedData.customerId },
    })
    
    if (!customer) {
      return NextResponse.json(
        { error: 'Cliente no encontrado' },
        { status: 404 }
      )
    }
    
    // Verificar stock disponible para todos los productos
    for (const item of validatedData.items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
      })
      
      if (!product) {
        return NextResponse.json(
          { error: `Producto no encontrado: ${item.productId}` },
          { status: 404 }
        )
      }
      
      if (product.currentStock < item.quantity) {
        return NextResponse.json(
          { 
            error: `Stock insuficiente para ${product.title}. Disponible: ${product.currentStock}, solicitado: ${item.quantity}` 
          },
          { status: 400 }
        )
      }
    }
    
    // Calcular totales
    const totals = calculateInvoiceTotalsWithTaxIncluded(validatedData.items.map(item => ({
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      discount: item.discount || 0,
      taxRate: item.taxRate,
    })))
    
    // Obtener siguiente número de factura
    const nextNumber = await getNextInvoiceNumber(validatedData.series)
    
    // Obtener hash de la última factura para encadenamiento
    const lastInvoice = await prisma.salesInvoice.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { hashSignature: true },
    })
    
    // Generar hash y QR
    const invoiceData = {
      invoiceNumber: nextNumber.fullNumber,
      date: validatedData.invoiceDate,
      total: totals.total,
      companyTaxId: company.taxId,
      customerTaxId: customer.taxId,
    }
    
    const hash = generateHash(invoiceData, lastInvoice?.hashSignature)
    const qrCode = await generateQRCode(invoiceData, hash)
    
    // Crear factura en transacción con timeout extendido
    const result = await prisma.$transaction(async (tx) => {
      // Crear factura
      const invoice = await tx.salesInvoice.create({
        data: {
          invoiceNumber: nextNumber.fullNumber,
          series: validatedData.series,
          invoiceDate: validatedData.invoiceDate,
          dueDate: validatedData.dueDate,
          customerId: validatedData.customerId,
          subtotal: totals.subtotal,
          taxAmount: totals.taxAmount,
          total: totals.total,
          paymentMethod: validatedData.paymentMethod,
          isPaid: true, // Por defecto en ventas directas
          paymentDate: validatedData.invoiceDate,
          notes: validatedData.notes,
          qrCode: qrCode,
          hashSignature: hash,
          verifactuSent: false,
        },
      })
      
      // Crear líneas de factura
      const invoiceItems = await Promise.all(
        totals.items.map((item, index) => {
          const originalItem = validatedData.items[index]
          return tx.salesInvoiceItem.create({
            data: {
              salesInvoiceId: invoice.id,
              productId: originalItem.productId,
              description: originalItem.description,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              discount: item.discount || 0,
              taxRate: item.taxRate,
              subtotal: item.subtotal,
              taxAmount: item.taxAmount,
              total: item.total,
            },
          })
        })
      )
      
      // Actualizar stock y crear movimientos (secuencial para evitar timeout)
      for (let i = 0; i < totals.items.length; i++) {
        const item = totals.items[i]
        const originalItem = validatedData.items[i]
        
        // Reducir stock
        await tx.product.update({
          where: { id: originalItem.productId },
          data: {
            currentStock: {
              decrement: item.quantity,
            },
          },
        })
        
        // Crear movimiento de stock
        await tx.stockMovement.create({
          data: {
            productId: originalItem.productId,
            type: 'SALE',
            quantity: -item.quantity, // Negativo para salida
            unitPrice: item.unitPrice,
            totalValue: -(item.quantity * item.unitPrice),
            notes: `Venta - Factura ${nextNumber.fullNumber}`,
          },
        })
        
        // Crear registro de venta
        await tx.sale.create({
          data: {
            productId: originalItem.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: item.subtotal,
            taxAmount: item.taxAmount,
            total: item.total,
          },
        })
      }
      
      // Confirmar número de factura
      await confirmInvoiceNumber(validatedData.series, nextNumber.year)
      
      return { invoice, items: invoiceItems }
    }, {
      timeout: 15000, // 15 segundos de timeout
    })
    
    return NextResponse.json({
      message: 'Factura de venta creada exitosamente',
      invoice: result.invoice,
      items: result.items,
    }, { status: 201 })
    
  } catch (error) {
    console.error('Error creating sales invoice:', error)
    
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
