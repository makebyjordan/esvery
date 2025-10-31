import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 API: Obteniendo lista de facturas...')
    
    // Obtener todas las facturas con información del cliente
    const salesInvoices = await prisma.salesInvoice.findMany({
      include: {
        customer: true,
        items: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    })
    
    console.log('📋 API: Facturas encontradas:', salesInvoices.length)
    
    // Formatear los datos para el frontend
    const formattedInvoices = salesInvoices.map(invoice => ({
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      invoiceDate: invoice.invoiceDate.toISOString(),
      customerName: invoice.customer.name,
      total: Number(invoice.total),
      status: 'Pagada' // Por defecto
    }))
    
    console.log('✅ API: Facturas formateadas correctamente')
    
    return NextResponse.json({
      success: true,
      invoices: formattedInvoices,
      count: formattedInvoices.length
    })
    
  } catch (error) {
    console.error('❌ API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Error al obtener las facturas',
        details: error instanceof Error ? error.message : 'Error desconocido'
      },
      { status: 500 }
    )
  } finally {
    await prisma.$disconnect()
  }
}
