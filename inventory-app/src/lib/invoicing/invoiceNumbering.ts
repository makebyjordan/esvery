import { prisma } from '@/lib/db'

export interface InvoiceNumberConfig {
  series: string
  year: number
  prefix?: string
}

export interface NextInvoiceNumber {
  fullNumber: string
  series: string
  year: number
  sequenceNumber: number
  prefix?: string
}

// Obtener el siguiente número de factura para una serie
export async function getNextInvoiceNumber(
  series: string,
  prefix?: string
): Promise<NextInvoiceNumber> {
  const currentYear = new Date().getFullYear()
  
  try {
    // Buscar o crear la secuencia para esta serie y año
    let sequence = await prisma.invoiceSequence.findFirst({
      where: {
        series: series,
        year: currentYear,
      },
    })
    
    if (!sequence) {
      // Crear nueva secuencia para esta serie y año
      sequence = await prisma.invoiceSequence.create({
        data: {
          series: series,
          year: currentYear,
          lastNumber: 0,
          prefix: prefix,
        },
      })
    }
    
    const nextNumber = sequence.lastNumber + 1
    const paddedNumber = nextNumber.toString().padStart(5, '0')
    
    // Formatear número completo
    let fullNumber: string
    if (prefix) {
      fullNumber = `${prefix}-${series}-${currentYear}-${paddedNumber}`
    } else {
      fullNumber = `${series}-${currentYear}-${paddedNumber}`
    }
    
    return {
      fullNumber,
      series,
      year: currentYear,
      sequenceNumber: nextNumber,
      prefix,
    }
  } catch (error) {
    console.error('Error getting next invoice number:', error)
    throw new Error('No se pudo obtener el siguiente número de factura')
  }
}

// Confirmar y actualizar el número de factura (llamar después de crear la factura exitosamente)
export async function confirmInvoiceNumber(series: string, year: number): Promise<void> {
  try {
    await prisma.invoiceSequence.updateMany({
      where: {
        series: series,
        year: year,
      },
      data: {
        lastNumber: {
          increment: 1,
        },
        updatedAt: new Date(),
      },
    })
  } catch (error) {
    console.error('Error confirming invoice number:', error)
    throw new Error('No se pudo confirmar el número de factura')
  }
}

// Obtener vista previa del siguiente número sin reservarlo
export async function previewNextInvoiceNumber(
  series: string,
  prefix?: string
): Promise<string> {
  const next = await getNextInvoiceNumber(series, prefix)
  return next.fullNumber
}

// Validar formato de número de factura
export function validateInvoiceNumberFormat(invoiceNumber: string): boolean {
  // Formato esperado: [PREFIX-]SERIE-YYYY-NNNNN
  const patterns = [
    /^[A-Z]{1,3}-\d{4}-\d{5}$/, // SERIE-YYYY-NNNNN
    /^[A-Z]{1,10}-[A-Z]{1,3}-\d{4}-\d{5}$/, // PREFIX-SERIE-YYYY-NNNNN
  ]
  
  return patterns.some(pattern => pattern.test(invoiceNumber))
}

// Extraer componentes del número de factura
export function parseInvoiceNumber(invoiceNumber: string): {
  prefix?: string
  series: string
  year: number
  sequenceNumber: number
} | null {
  const parts = invoiceNumber.split('-')
  
  if (parts.length === 3) {
    // Formato: SERIE-YYYY-NNNNN
    const [series, yearStr, numberStr] = parts
    const year = parseInt(yearStr)
    const sequenceNumber = parseInt(numberStr)
    
    if (isNaN(year) || isNaN(sequenceNumber)) {
      return null
    }
    
    return { series, year, sequenceNumber }
  } else if (parts.length === 4) {
    // Formato: PREFIX-SERIE-YYYY-NNNNN
    const [prefix, series, yearStr, numberStr] = parts
    const year = parseInt(yearStr)
    const sequenceNumber = parseInt(numberStr)
    
    if (isNaN(year) || isNaN(sequenceNumber)) {
      return null
    }
    
    return { prefix, series, year, sequenceNumber }
  }
  
  return null
}

// Verificar si un número de factura ya existe
export async function invoiceNumberExists(invoiceNumber: string): Promise<boolean> {
  try {
    const existingPurchase = await prisma.purchaseInvoice.findFirst({
      where: { invoiceNumber },
    })
    
    const existingSales = await prisma.salesInvoice.findFirst({
      where: { invoiceNumber },
    })
    
    return !!(existingPurchase || existingSales)
  } catch (error) {
    console.error('Error checking invoice number existence:', error)
    return false
  }
}

// Obtener estadísticas de numeración por serie
export async function getSeriesStats(series?: string): Promise<Array<{
  series: string
  year: number
  lastNumber: number
  totalInvoices: number
  prefix?: string
}>> {
  try {
    const whereClause = series ? { series } : {}
    
    const sequences = await prisma.invoiceSequence.findMany({
      where: whereClause,
      orderBy: [
        { series: 'asc' },
        { year: 'desc' },
      ],
    })
    
    const stats = await Promise.all(
      sequences.map(async (seq) => {
        // Contar facturas reales para esta serie y año
        const [purchaseCount, salesCount] = await Promise.all([
          prisma.purchaseInvoice.count({
            where: {
              series: seq.series,
              invoiceDate: {
                gte: new Date(`${seq.year}-01-01`),
                lt: new Date(`${seq.year + 1}-01-01`),
              },
            },
          }),
          prisma.salesInvoice.count({
            where: {
              series: seq.series,
              invoiceDate: {
                gte: new Date(`${seq.year}-01-01`),
                lt: new Date(`${seq.year + 1}-01-01`),
              },
            },
          }),
        ])
        
        return {
          series: seq.series,
          year: seq.year,
          lastNumber: seq.lastNumber,
          totalInvoices: purchaseCount + salesCount,
          prefix: seq.prefix || undefined,
        }
      })
    )
    
    return stats
  } catch (error) {
    console.error('Error getting series stats:', error)
    return []
  }
}

// Crear nueva serie de facturación
export async function createInvoiceSeries(
  series: string,
  prefix?: string,
  startingNumber: number = 0
): Promise<void> {
  const currentYear = new Date().getFullYear()
  
  try {
    // Verificar que la serie no existe ya para este año
    const existing = await prisma.invoiceSequence.findFirst({
      where: {
        series,
        year: currentYear,
      },
    })
    
    if (existing) {
      throw new Error(`La serie ${series} ya existe para el año ${currentYear}`)
    }
    
    await prisma.invoiceSequence.create({
      data: {
        series,
        year: currentYear,
        lastNumber: startingNumber,
        prefix,
      },
    })
  } catch (error) {
    console.error('Error creating invoice series:', error)
    throw error
  }
}

// Resetear numeración para nuevo año
export async function resetSeriesForNewYear(): Promise<void> {
  const currentYear = new Date().getFullYear()
  
  try {
    // Obtener todas las series del año anterior
    const lastYearSeries = await prisma.invoiceSequence.findMany({
      where: {
        year: currentYear - 1,
      },
    })
    
    // Crear nuevas secuencias para el año actual
    const newSequences = lastYearSeries.map(seq => ({
      series: seq.series,
      year: currentYear,
      lastNumber: 0,
      prefix: seq.prefix,
    }))
    
    if (newSequences.length > 0) {
      for (const sequence of newSequences) {
        await prisma.invoiceSequence.upsert({
          where: {
            series_year: {
              series: sequence.series,
              year: sequence.year,
            },
          },
          update: {},
          create: sequence,
        })
      }
    }
  } catch (error) {
    console.error('Error resetting series for new year:', error)
    throw new Error('No se pudo resetear la numeración para el nuevo año')
  }
}

// Validar continuidad de numeración (detectar saltos)
export async function validateNumberingContinuity(series: string, year: number): Promise<{
  isValid: boolean
  gaps: Array<{ from: number; to: number }>
  duplicates: Array<{ number: string; count: number }>
}> {
  try {
    // Obtener todas las facturas de esta serie y año
    const [purchaseInvoices, salesInvoices] = await Promise.all([
      prisma.purchaseInvoice.findMany({
        where: {
          series,
          invoiceDate: {
            gte: new Date(`${year}-01-01`),
            lt: new Date(`${year + 1}-01-01`),
          },
        },
        select: { invoiceNumber: true },
      }),
      prisma.salesInvoice.findMany({
        where: {
          series,
          invoiceDate: {
            gte: new Date(`${year}-01-01`),
            lt: new Date(`${year + 1}-01-01`),
          },
        },
        select: { invoiceNumber: true },
      }),
    ])
    
    const allInvoices = [...purchaseInvoices, ...salesInvoices]
    const numbers = allInvoices
      .map(inv => parseInvoiceNumber(inv.invoiceNumber))
      .filter(parsed => parsed !== null)
      .map(parsed => parsed!.sequenceNumber)
      .sort((a, b) => a - b)
    
    // Detectar duplicados
    const numberCounts = new Map<number, number>()
    numbers.forEach(num => {
      numberCounts.set(num, (numberCounts.get(num) || 0) + 1)
    })
    
    const duplicates = Array.from(numberCounts.entries())
      .filter(([, count]) => count > 1)
      .map(([number, count]) => ({
        number: number.toString(),
        count,
      }))
    
    // Detectar gaps
    const gaps: Array<{ from: number; to: number }> = []
    const uniqueNumbers = Array.from(new Set(numbers))
    
    for (let i = 0; i < uniqueNumbers.length - 1; i++) {
      const current = uniqueNumbers[i]
      const next = uniqueNumbers[i + 1]
      
      if (next - current > 1) {
        gaps.push({
          from: current + 1,
          to: next - 1,
        })
      }
    }
    
    return {
      isValid: gaps.length === 0 && duplicates.length === 0,
      gaps,
      duplicates,
    }
  } catch (error) {
    console.error('Error validating numbering continuity:', error)
    return {
      isValid: false,
      gaps: [],
      duplicates: [],
    }
  }
}

// Obtener series disponibles
export async function getAvailableSeries(): Promise<Array<{
  series: string
  prefix?: string
  currentYear: number
  lastNumber: number
}>> {
  const currentYear = new Date().getFullYear()
  
  try {
    const sequences = await prisma.invoiceSequence.findMany({
      where: { year: currentYear },
      orderBy: { series: 'asc' },
    })
    
    return sequences.map(seq => ({
      series: seq.series,
      prefix: seq.prefix || undefined,
      currentYear: seq.year,
      lastNumber: seq.lastNumber,
    }))
  } catch (error) {
    console.error('Error getting available series:', error)
    return []
  }
}

// Crear series por defecto si no existen
export async function ensureDefaultSeries(): Promise<void> {
  const currentYear = new Date().getFullYear()
  
  try {
    const existingSeries = await prisma.invoiceSequence.findFirst({
      where: { year: currentYear },
    })
    
    if (!existingSeries) {
      // Crear serie A por defecto
      await prisma.invoiceSequence.create({
        data: {
          series: 'A',
          year: currentYear,
          lastNumber: 0,
        },
      })
    }
  } catch (error) {
    console.error('Error ensuring default series:', error)
    throw new Error('No se pudo crear la serie por defecto')
  }
}
