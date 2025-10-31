import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET() {
  try {
    // Get current month start and end
    const currentMonth = new Date()
    currentMonth.setDate(1)
    currentMonth.setHours(0, 0, 0, 0)
    const nextMonth = new Date(currentMonth)
    nextMonth.setMonth(nextMonth.getMonth() + 1)

    const [
      totalCustomers,
      totalSuppliers,
      totalSalesInvoices,
      totalPurchaseInvoices,
      monthlyRevenue,
      verifactuPending,
    ] = await Promise.all([
      // Total customers count
      prisma.customer.count(),
      
      // Total suppliers count
      prisma.supplier.count(),
      
      // Total sales invoices this month
      prisma.salesInvoice.count({
        where: {
          invoiceDate: {
            gte: currentMonth,
            lt: nextMonth,
          },
        },
      }),

      // Total purchase invoices this month
      prisma.purchaseInvoice.count({
        where: {
          invoiceDate: {
            gte: currentMonth,
            lt: nextMonth,
          },
        },
      }),

      // Monthly revenue from sales invoices
      prisma.salesInvoice.aggregate({
        where: {
          invoiceDate: {
            gte: currentMonth,
            lt: nextMonth,
          },
        },
        _sum: {
          total: true,
        },
      }),

      // Pending Verifactu invoices
      prisma.salesInvoice.count({
        where: {
          verifactuSent: false,
        },
      }),
    ])

    return NextResponse.json({
      totalCustomers,
      totalSuppliers,
      totalSalesInvoices,
      totalPurchaseInvoices,
      pendingInvoices: 0, // This could be calculated based on your business logic
      verifactuPending,
      monthlyRevenue: Number(monthlyRevenue._sum?.total || 0),
    })
  } catch (error) {
    console.error('Error fetching invoicing dashboard stats:', error)
    
    // Return mock data if database is not available
    return NextResponse.json({
      totalCustomers: 0,
      totalSuppliers: 0,
      totalSalesInvoices: 0,
      totalPurchaseInvoices: 0,
      pendingInvoices: 0,
      verifactuPending: 0,
      monthlyRevenue: 0,
    })
  }
}
