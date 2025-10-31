import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import JSZip from 'jszip'

export async function POST(request: NextRequest) {
  try {
    const { yearFilter, includeCustomers, includeDetails } = await request.json()

    // Build date filter
    let dateFilter: any = {}
    if (yearFilter && yearFilter !== 'all') {
      const year = parseInt(yearFilter)
      const startDate = new Date(year, 0, 1) // January 1st
      const endDate = new Date(year + 1, 0, 1) // January 1st of next year
      dateFilter = {
        invoiceDate: {
          gte: startDate,
          lt: endDate,
        },
      }
    }

    // Get invoices with full details
    const invoices = await prisma.salesInvoice.findMany({
      where: dateFilter,
      include: {
        customer: true,
        items: {
          include: {
            product: {
              select: {
                barcode: true,
                title: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        invoiceDate: 'desc',
      },
    })

    // Get customers if requested
    let customers: any[] = []
    if (includeCustomers) {
      customers = await prisma.customer.findMany({
        orderBy: {
          name: 'asc',
        },
      })
    }

    // Create ZIP file
    const zip = new JSZip()

    // Add invoices summary CSV
    const invoicesCsv = generateInvoicesCsv(invoices)
    zip.file('facturas_resumen.csv', invoicesCsv)

    // Add detailed invoices if requested
    if (includeDetails) {
      const detailedCsv = generateDetailedInvoicesCsv(invoices)
      zip.file('facturas_detalladas.csv', detailedCsv)
    }

    // Add customers CSV if requested
    if (includeCustomers && customers.length > 0) {
      const customersCsv = generateCustomersCsv(customers)
      zip.file('clientes.csv', customersCsv)
    }

    // Add individual invoice JSONs for complete backup
    const invoicesFolder = zip.folder('facturas_json')
    invoices.forEach(invoice => {
      const invoiceData = {
        ...invoice,
        invoiceDate: invoice.invoiceDate.toISOString(),
        dueDate: invoice.dueDate?.toISOString(),
        paymentDate: invoice.paymentDate?.toISOString(),
        verifactuSentAt: invoice.verifactuSentAt?.toISOString(),
        createdAt: invoice.createdAt.toISOString(),
        updatedAt: invoice.updatedAt.toISOString(),
      }
      invoicesFolder?.file(
        `${invoice.series}-${invoice.invoiceNumber}.json`,
        JSON.stringify(invoiceData, null, 2)
      )
    })

    // Add metadata file
    const metadata = {
      exportDate: new Date().toISOString(),
      totalInvoices: invoices.length,
      yearFilter: yearFilter || 'all',
      includeCustomers,
      includeDetails,
      dateRange: {
        from: invoices.length > 0 ? invoices[invoices.length - 1].invoiceDate.toISOString() : null,
        to: invoices.length > 0 ? invoices[0].invoiceDate.toISOString() : null,
      },
      totalAmount: invoices.reduce((sum, inv) => sum + Number(inv.total), 0),
      verifactuCompliance: {
        totalSent: invoices.filter(inv => inv.verifactuSent).length,
        totalPending: invoices.filter(inv => !inv.verifactuSent).length,
      },
    }
    zip.file('metadata.json', JSON.stringify(metadata, null, 2))

    // Generate ZIP buffer
    const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' })

    // Return ZIP file
    return new NextResponse(zipBuffer, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="facturas_backup_${new Date().toISOString().split('T')[0]}.zip"`,
      },
    })
  } catch (error) {
    console.error('Error generating backup:', error)
    return NextResponse.json(
      { error: 'Error al generar copia de seguridad' },
      { status: 500 }
    )
  }
}

function generateInvoicesCsv(invoices: any[]): string {
  const headers = [
    'Número Factura',
    'Serie',
    'Fecha Factura',
    'Cliente',
    'NIF Cliente',
    'Subtotal',
    'IVA',
    'Total',
    'Estado Pago',
    'Fecha Pago',
    'Verifactu Enviado',
    'Fecha Envío Verifactu',
    'Método Pago',
    'Notas'
  ]

  const rows = invoices.map(invoice => [
    invoice.invoiceNumber,
    invoice.series,
    invoice.invoiceDate.toLocaleDateString('es-ES'),
    invoice.customer.name,
    invoice.customer.taxId,
    invoice.subtotal.toString(),
    invoice.taxAmount.toString(),
    invoice.total.toString(),
    invoice.isPaid ? 'Pagada' : 'Pendiente',
    invoice.paymentDate ? new Date(invoice.paymentDate).toLocaleDateString('es-ES') : '',
    invoice.verifactuSent ? 'Sí' : 'No',
    invoice.verifactuSentAt ? new Date(invoice.verifactuSentAt).toLocaleDateString('es-ES') : '',
    invoice.paymentMethod,
    invoice.notes || ''
  ])

  return [headers, ...rows].map(row => 
    row.map(cell => `"${cell}"`).join(',')
  ).join('\n')
}

function generateDetailedInvoicesCsv(invoices: any[]): string {
  const headers = [
    'Número Factura',
    'Serie',
    'Fecha Factura',
    'Cliente',
    'Código Producto',
    'Nombre Producto',
    'Descripción',
    'Cantidad',
    'Precio Unitario',
    'Descuento %',
    'Subtotal Línea',
    'IVA Línea',
    'Total Línea'
  ]

  const rows: string[][] = []
  
  invoices.forEach(invoice => {
    invoice.items.forEach((item: any) => {
      rows.push([
        invoice.invoiceNumber,
        invoice.series,
        invoice.invoiceDate.toLocaleDateString('es-ES'),
        invoice.customer.name,
        item.product?.barcode || '',
        item.product?.name || '',
        item.description,
        item.quantity.toString(),
        item.unitPrice.toString(),
        item.discount.toString(),
        item.subtotal.toString(),
        item.taxAmount.toString(),
        item.total.toString()
      ])
    })
  })

  return [headers, ...rows].map(row => 
    row.map(cell => `"${cell}"`).join(',')
  ).join('\n')
}

function generateCustomersCsv(customers: any[]): string {
  const headers = [
    'Nombre',
    'NIF/CIF',
    'Dirección',
    'Código Postal',
    'Ciudad',
    'País',
    'Email',
    'Teléfono',
    'Fecha Registro'
  ]

  const rows = customers.map(customer => [
    customer.name,
    customer.taxId,
    customer.address,
    customer.postalCode,
    customer.city,
    customer.country,
    customer.email || '',
    customer.phone || '',
    customer.createdAt.toLocaleDateString('es-ES')
  ])

  return [headers, ...rows].map(row => 
    row.map(cell => `"${cell}"`).join(',')
  ).join('\n')
}
