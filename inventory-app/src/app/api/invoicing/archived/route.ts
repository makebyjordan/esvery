import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET() {
  try {
    // Get date 4 years ago for legal compliance
    const fourYearsAgo = new Date()
    fourYearsAgo.setFullYear(fourYearsAgo.getFullYear() - 4)

    // Get all invoices from the last 4+ years
    const invoices = await prisma.salesInvoice.findMany({
      where: {
        invoiceDate: {
          lte: new Date(), // All invoices up to today
        },
      },
      include: {
        customer: {
          select: {
            name: true,
            taxId: true,
          },
        },
      },
      orderBy: {
        invoiceDate: 'desc',
      },
    })

    // Transform the data for the frontend
    const transformedInvoices = invoices.map(invoice => ({
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      series: invoice.series,
      invoiceDate: invoice.invoiceDate.toISOString(),
      customer: {
        name: invoice.customer.name,
        taxId: invoice.customer.taxId,
      },
      total: Number(invoice.total),
      isPaid: invoice.isPaid,
      verifactuSent: invoice.verifactuSent,
      createdAt: invoice.createdAt.toISOString(),
    }))

    // Group by years for statistics
    const yearStats: { [key: string]: { count: number, amount: number } } = {}
    transformedInvoices.forEach(invoice => {
      const year = new Date(invoice.invoiceDate).getFullYear().toString()
      if (!yearStats[year]) {
        yearStats[year] = { count: 0, amount: 0 }
      }
      yearStats[year].count++
      yearStats[year].amount += invoice.total
    })

    return NextResponse.json({
      invoices: transformedInvoices,
      stats: {
        totalInvoices: transformedInvoices.length,
        totalAmount: transformedInvoices.reduce((sum, inv) => sum + inv.total, 0),
        yearStats,
        verifactuSent: transformedInvoices.filter(inv => inv.verifactuSent).length,
        oldestInvoice: transformedInvoices.length > 0 ? 
          transformedInvoices[transformedInvoices.length - 1].invoiceDate : null,
      },
    })
  } catch (error) {
    console.error('Error fetching archived invoices:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
