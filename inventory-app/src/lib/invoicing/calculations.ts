// Tipos para cálculos de facturación
export interface InvoiceItem {
  quantity: number
  unitPrice: number
  discount?: number // Porcentaje de descuento (0-100)
  taxRate: number // Porcentaje de IVA (0-100)
}

// Funciones para manejar precios con IVA incluido
export function calculatePriceWithoutTax(priceWithTax: number, taxRate: number): number {
  // Precio sin IVA = Precio con IVA / (1 + IVA/100)
  return priceWithTax / (1 + taxRate / 100)
}

export function calculatePriceWithTax(priceWithoutTax: number, taxRate: number): number {
  // Precio con IVA = Precio sin IVA × (1 + IVA/100)
  return priceWithoutTax * (1 + taxRate / 100)
}

export function calculateTaxFromPriceWithTax(priceWithTax: number, taxRate: number): number {
  // IVA = Precio con IVA - Precio sin IVA
  const priceWithoutTax = calculatePriceWithoutTax(priceWithTax, taxRate)
  return priceWithTax - priceWithoutTax
}

export interface InvoiceItemCalculated extends InvoiceItem {
  subtotal: number // quantity × unitPrice × (1 - discount/100)
  taxAmount: number // subtotal × (taxRate/100)
  total: number // subtotal + taxAmount
}

export interface InvoiceTotals {
  subtotal: number // Suma de todos los subtotales
  taxAmount: number // Suma de todos los impuestos
  total: number // subtotal + taxAmount
  items: InvoiceItemCalculated[]
}

// Calcular totales de una línea de factura (precio SIN IVA)
export function calculateItemTotals(item: InvoiceItem): InvoiceItemCalculated {
  const discount = item.discount || 0
  
  // Calcular subtotal con descuento aplicado
  const subtotal = item.quantity * item.unitPrice * (1 - discount / 100)
  
  // Calcular impuesto sobre el subtotal
  const taxAmount = subtotal * (item.taxRate / 100)
  
  // Total de la línea
  const total = subtotal + taxAmount
  
  return {
    ...item,
    subtotal: Math.round(subtotal * 100) / 100, // Redondear a 2 decimales
    taxAmount: Math.round(taxAmount * 100) / 100,
    total: Math.round(total * 100) / 100,
  }
}

// Calcular totales de una línea de factura (precio CON IVA incluido)
export function calculateItemTotalsWithTaxIncluded(item: InvoiceItem): InvoiceItemCalculated {
  const discount = item.discount || 0
  
  // El precio unitario YA incluye IVA, así que primero calculamos el precio sin IVA
  const priceWithoutTax = calculatePriceWithoutTax(item.unitPrice, item.taxRate)
  
  // Calcular subtotal sin IVA con descuento aplicado
  const subtotal = item.quantity * priceWithoutTax * (1 - discount / 100)
  
  // Calcular el total con IVA con descuento aplicado
  const totalWithTax = item.quantity * item.unitPrice * (1 - discount / 100)
  
  // El IVA es la diferencia entre el total con IVA y el subtotal sin IVA
  const taxAmount = totalWithTax - subtotal
  
  return {
    ...item,
    unitPrice: Math.round(priceWithoutTax * 100) / 100, // Guardamos el precio sin IVA
    subtotal: Math.round(subtotal * 100) / 100,
    taxAmount: Math.round(taxAmount * 100) / 100,
    total: Math.round(totalWithTax * 100) / 100,
  }
}

// Calcular totales de toda la factura (precios SIN IVA)
export function calculateInvoiceTotals(items: InvoiceItem[]): InvoiceTotals {
  const calculatedItems = items.map(calculateItemTotals)
  
  const subtotal = calculatedItems.reduce((sum, item) => sum + item.subtotal, 0)
  const taxAmount = calculatedItems.reduce((sum, item) => sum + item.taxAmount, 0)
  const total = subtotal + taxAmount
  
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    taxAmount: Math.round(taxAmount * 100) / 100,
    total: Math.round(total * 100) / 100,
    items: calculatedItems,
  }
}

// Calcular totales de toda la factura (precios CON IVA incluido)
export function calculateInvoiceTotalsWithTaxIncluded(items: InvoiceItem[]): InvoiceTotals {
  const calculatedItems = items.map(calculateItemTotalsWithTaxIncluded)
  
  const subtotal = calculatedItems.reduce((sum, item) => sum + item.subtotal, 0)
  const taxAmount = calculatedItems.reduce((sum, item) => sum + item.taxAmount, 0)
  const total = subtotal + taxAmount
  
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    taxAmount: Math.round(taxAmount * 100) / 100,
    total: Math.round(total * 100) / 100,
    items: calculatedItems,
  }
}

// Calcular descuento total aplicado
export function calculateTotalDiscount(items: InvoiceItem[]): number {
  let totalDiscount = 0
  
  for (const item of items) {
    const discount = item.discount || 0
    const originalAmount = item.quantity * item.unitPrice
    const discountAmount = originalAmount * (discount / 100)
    totalDiscount += discountAmount
  }
  
  return Math.round(totalDiscount * 100) / 100
}

// Agrupar líneas por tipo de IVA para desglose
export interface TaxBreakdown {
  taxRate: number
  baseAmount: number // Base imponible
  taxAmount: number // Cuota de IVA
  total: number // Base + IVA
}

export function calculateTaxBreakdown(items: InvoiceItem[]): TaxBreakdown[] {
  const calculatedItems = items.map(calculateItemTotals)
  const taxGroups = new Map<number, { baseAmount: number; taxAmount: number }>()
  
  // Agrupar por tipo de IVA
  for (const item of calculatedItems) {
    const existing = taxGroups.get(item.taxRate) || { baseAmount: 0, taxAmount: 0 }
    existing.baseAmount += item.subtotal
    existing.taxAmount += item.taxAmount
    taxGroups.set(item.taxRate, existing)
  }
  
  // Convertir a array y ordenar por tipo de IVA
  const breakdown: TaxBreakdown[] = Array.from(taxGroups.entries())
    .map(([taxRate, amounts]) => ({
      taxRate,
      baseAmount: Math.round(amounts.baseAmount * 100) / 100,
      taxAmount: Math.round(amounts.taxAmount * 100) / 100,
      total: Math.round((amounts.baseAmount + amounts.taxAmount) * 100) / 100,
    }))
    .sort((a, b) => a.taxRate - b.taxRate)
  
  return breakdown
}

// Validar que los cálculos son correctos
export function validateCalculations(items: InvoiceItem[], expectedTotal: number): boolean {
  const calculated = calculateInvoiceTotals(items)
  const difference = Math.abs(calculated.total - expectedTotal)
  
  // Permitir diferencia de 1 céntimo por errores de redondeo
  return difference <= 0.01
}

// Calcular precio unitario a partir del total (útil para facturas de compra)
export function calculateUnitPriceFromTotal(
  total: number,
  quantity: number,
  taxRate: number,
  discount: number = 0
): number {
  // total = quantity × unitPrice × (1 - discount/100) × (1 + taxRate/100)
  // unitPrice = total / (quantity × (1 - discount/100) × (1 + taxRate/100))
  
  const discountMultiplier = 1 - discount / 100
  const taxMultiplier = 1 + taxRate / 100
  const unitPrice = total / (quantity * discountMultiplier * taxMultiplier)
  
  return Math.round(unitPrice * 100) / 100
}

// Calcular margen de beneficio
export function calculateMargin(salePrice: number, costPrice: number): number {
  if (costPrice === 0) return 0
  
  const margin = ((salePrice - costPrice) / costPrice) * 100
  return Math.round(margin * 100) / 100
}

// Calcular precio de venta a partir del coste y margen deseado
export function calculateSalePriceFromMargin(costPrice: number, marginPercent: number): number {
  const salePrice = costPrice * (1 + marginPercent / 100)
  return Math.round(salePrice * 100) / 100
}

// Validar que el stock es suficiente para la venta
export function validateStock(items: Array<{ quantity: number; availableStock: number }>): {
  isValid: boolean
  errors: Array<{ index: number; message: string }>
} {
  const errors: Array<{ index: number; message: string }> = []
  
  items.forEach((item, index) => {
    if (item.quantity > item.availableStock) {
      errors.push({
        index,
        message: `Stock insuficiente. Disponible: ${item.availableStock}, solicitado: ${item.quantity}`
      })
    }
  })
  
  return {
    isValid: errors.length === 0,
    errors
  }
}

// Formatear moneda para mostrar
export function formatCurrency(amount: number, currency: string = '€'): string {
  return `${amount.toFixed(2)} ${currency}`
}

// Formatear porcentaje
export function formatPercentage(percentage: number): string {
  return `${percentage.toFixed(2)}%`
}

// Calcular totales para reportes
export interface ReportTotals {
  totalInvoices: number
  totalAmount: number
  totalTax: number
  averageInvoiceAmount: number
  totalDiscount: number
}

export function calculateReportTotals(invoices: Array<{
  total: number
  taxAmount: number
  items: InvoiceItem[]
}>): ReportTotals {
  const totalInvoices = invoices.length
  const totalAmount = invoices.reduce((sum, inv) => sum + inv.total, 0)
  const totalTax = invoices.reduce((sum, inv) => sum + inv.taxAmount, 0)
  const averageInvoiceAmount = totalInvoices > 0 ? totalAmount / totalInvoices : 0
  
  const totalDiscount = invoices.reduce((sum, inv) => {
    return sum + calculateTotalDiscount(inv.items)
  }, 0)
  
  return {
    totalInvoices,
    totalAmount: Math.round(totalAmount * 100) / 100,
    totalTax: Math.round(totalTax * 100) / 100,
    averageInvoiceAmount: Math.round(averageInvoiceAmount * 100) / 100,
    totalDiscount: Math.round(totalDiscount * 100) / 100,
  }
}

// Utilidades para conversión de tipos de Prisma Decimal
export function decimalToNumber(decimal: any): number {
  if (typeof decimal === 'number') return decimal
  if (typeof decimal === 'string') return parseFloat(decimal)
  if (decimal && typeof decimal.toNumber === 'function') return decimal.toNumber()
  return 0
}

export function numberToDecimal(num: number): number {
  return Math.round(num * 100) / 100
}

// Validar rangos de valores
export function validatePriceRange(price: number, min: number = 0, max: number = 999999): boolean {
  return price >= min && price <= max
}

export function validateQuantityRange(quantity: number, min: number = 1, max: number = 999999): boolean {
  return Number.isInteger(quantity) && quantity >= min && quantity <= max
}

export function validateTaxRate(taxRate: number): boolean {
  // Tipos de IVA válidos en España: 0%, 4%, 10%, 21%
  const validRates = [0, 4, 10, 21]
  return validRates.includes(taxRate)
}

export function validateDiscountRate(discount: number): boolean {
  return discount >= 0 && discount <= 100
}
