import { createHash } from 'crypto'
import QRCode from 'qrcode'

// Tipos para Verifactu
export interface VerifactuData {
  nifEmisor: string
  nifReceptor: string
  numeroFactura: string
  fecha: string
  importeTotal: number
  hash: string
}

export interface InvoiceData {
  invoiceNumber: string
  date: Date
  total: number
  companyTaxId: string
  customerTaxId: string
}

// Validación de NIF/CIF español
export function validateSpanishTaxId(taxId: string): boolean {
  const cleanTaxId = taxId.toUpperCase().replace(/[^A-Z0-9]/g, '')
  
  // Regex para NIF, CIF, NIE
  const nifRegex = /^\d{8}[A-Z]$/
  const cifRegex = /^[ABCDEFGHJNPQRSUVW]\d{8}$/
  const nieRegex = /^[XYZ]\d{7}[A-Z]$/
  
  if (nifRegex.test(cleanTaxId)) {
    return validateNIF(cleanTaxId)
  } else if (cifRegex.test(cleanTaxId)) {
    return validateCIF(cleanTaxId)
  } else if (nieRegex.test(cleanTaxId)) {
    return validateNIE(cleanTaxId)
  }
  
  return false
}

// Validar NIF (Número de Identificación Fiscal)
function validateNIF(nif: string): boolean {
  const letters = 'TRWAGMYFPDXBNJZSQVHLCKE'
  const number = parseInt(nif.substring(0, 8))
  const letter = nif.charAt(8)
  return letters.charAt(number % 23) === letter
}

// Validar CIF (Código de Identificación Fiscal)
function validateCIF(cif: string): boolean {
  const firstLetter = cif.charAt(0)
  const numbers = cif.substring(1, 8)
  const controlChar = cif.charAt(8)
  
  let sum = 0
  for (let i = 0; i < numbers.length; i++) {
    const digit = parseInt(numbers.charAt(i))
    if (i % 2 === 0) {
      // Posiciones pares (0, 2, 4, 6)
      const doubled = digit * 2
      sum += doubled > 9 ? doubled - 9 : doubled
    } else {
      // Posiciones impares (1, 3, 5)
      sum += digit
    }
  }
  
  const control = (10 - (sum % 10)) % 10
  
  // Algunas organizaciones usan letra, otras número
  if (['N', 'P', 'Q', 'R', 'S', 'W'].includes(firstLetter)) {
    const letters = 'JABCDEFGHI'
    return letters.charAt(control) === controlChar
  } else {
    return control.toString() === controlChar
  }
}

// Validar NIE (Número de Identidad de Extranjero)
function validateNIE(nie: string): boolean {
  const firstLetter = nie.charAt(0)
  let prefix = ''
  
  switch (firstLetter) {
    case 'X':
      prefix = '0'
      break
    case 'Y':
      prefix = '1'
      break
    case 'Z':
      prefix = '2'
      break
    default:
      return false
  }
  
  const nifEquivalent = prefix + nie.substring(1)
  return validateNIF(nifEquivalent)
}

// Formatear NIF/CIF/NIE
export function formatTaxId(taxId: string): string {
  return taxId.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

// Generar HASH para Verifactu (SHA-256)
export function generateHash(invoiceData: InvoiceData, previousHash?: string): string {
  const dateString = invoiceData.date.toISOString().split('T')[0] // YYYY-MM-DD
  const totalString = invoiceData.total.toFixed(2)
  
  // Crear string para hash según especificaciones Verifactu
  const hashInput = [
    invoiceData.invoiceNumber,
    dateString,
    totalString,
    invoiceData.companyTaxId,
    invoiceData.customerTaxId,
    previousHash || ''
  ].join('|')
  
  // Generar SHA-256
  const hash = createHash('sha256')
  hash.update(hashInput, 'utf8')
  return hash.digest('hex').toUpperCase()
}

// Generar código QR para Verifactu
export async function generateQRCode(invoiceData: InvoiceData, hash: string): Promise<string> {
  const verifactuData: VerifactuData = {
    nifEmisor: invoiceData.companyTaxId,
    nifReceptor: invoiceData.customerTaxId,
    numeroFactura: invoiceData.invoiceNumber,
    fecha: invoiceData.date.toISOString().split('T')[0],
    importeTotal: invoiceData.total,
    hash: hash
  }
  
  // Crear JSON con datos de verificación
  const jsonData = JSON.stringify(verifactuData)
  
  // Codificar en base64
  const base64Data = Buffer.from(jsonData).toString('base64')
  
  // URL de verificación AEAT (estructura preparada)
  const verificationUrl = `https://sede.agenciatributaria.gob.es/verifactu/verify?data=${base64Data}`
  
  try {
    // Generar QR code como data URI
    const qrDataUri = await QRCode.toDataURL(verificationUrl, {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      margin: 1,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      },
      width: 256
    })
    
    return qrDataUri
  } catch (error) {
    console.error('Error generating QR code:', error)
    throw new Error('No se pudo generar el código QR')
  }
}

// Obtener siguiente número de factura
export function getNextInvoiceNumber(series: string, year: number, lastNumber: number, prefix?: string): string {
  const nextNumber = lastNumber + 1
  const paddedNumber = nextNumber.toString().padStart(5, '0')
  
  if (prefix) {
    return `${prefix}-${series}-${year}-${paddedNumber}`
  } else {
    return `${series}-${year}-${paddedNumber}`
  }
}

// Validar que el hash es correcto
export function validateHash(invoiceData: InvoiceData, hash: string, previousHash?: string): boolean {
  const calculatedHash = generateHash(invoiceData, previousHash)
  return calculatedHash === hash.toUpperCase()
}

// Extraer datos del QR code
export function parseQRData(qrUrl: string): VerifactuData | null {
  try {
    const url = new URL(qrUrl)
    const data = url.searchParams.get('data')
    
    if (!data) {
      return null
    }
    
    const jsonString = Buffer.from(data, 'base64').toString('utf8')
    const parsedData = JSON.parse(jsonString) as VerifactuData
    
    return parsedData
  } catch (error) {
    console.error('Error parsing QR data:', error)
    return null
  }
}

// Generar leyenda Verifactu para facturas
export function getVerifactuLegend(): string {
  return 'Factura verificable en sede electrónica de la AEAT'
}

// Verificar si una fecha está en el rango válido para Verifactu
export function isValidVerifactuDate(date: Date): boolean {
  const verifactuStartDate = new Date('2025-01-01') // Fecha de inicio obligatorio
  const today = new Date()
  
  return date >= verifactuStartDate && date <= today
}

// Generar datos para envío a AEAT (estructura preparada)
export interface AEATSubmissionData {
  nifEmisor: string
  numeroFactura: string
  fechaExpedicion: string
  tipoFactura: 'F1' | 'F2' | 'F3' | 'F4' // Tipos según AEAT
  importeTotal: number
  importeNoSujetoAIVA?: number
  importeExentoIVA?: number
  baseImponible: number
  tipoImpositivo: number
  cuotaIVA: number
  nifReceptor: string
  nombreReceptor: string
  hash: string
  hashAnterior?: string
}

export function prepareAEATSubmission(
  invoiceData: InvoiceData,
  hash: string,
  customerName: string,
  baseImponible: number,
  tipoImpositivo: number,
  cuotaIVA: number,
  previousHash?: string
): AEATSubmissionData {
  return {
    nifEmisor: invoiceData.companyTaxId,
    numeroFactura: invoiceData.invoiceNumber,
    fechaExpedicion: invoiceData.date.toISOString().split('T')[0],
    tipoFactura: 'F1', // Factura completa (por defecto)
    importeTotal: invoiceData.total,
    baseImponible: baseImponible,
    tipoImpositivo: tipoImpositivo,
    cuotaIVA: cuotaIVA,
    nifReceptor: invoiceData.customerTaxId,
    nombreReceptor: customerName,
    hash: hash,
    hashAnterior: previousHash
  }
}

// Función stub para envío a AEAT (implementación futura)
export async function sendToAEAT(submissionData: AEATSubmissionData): Promise<{
  success: boolean
  message: string
  aeatReference?: string
}> {
  // TODO: Implementar integración real con API de AEAT
  // Requiere certificado digital y endpoint oficial
  
  console.log('Preparado para envío a AEAT:', submissionData)
  
  // Simulación de respuesta exitosa
  return {
    success: true,
    message: 'Factura preparada para envío a AEAT (integración pendiente)',
    aeatReference: `AEAT-${Date.now()}`
  }
}

// Utilidades para fechas
export function formatDateForVerifactu(date: Date): string {
  return date.toISOString().split('T')[0] // YYYY-MM-DD
}

export function isBusinessDay(date: Date): boolean {
  const day = date.getDay()
  return day !== 0 && day !== 6 // No domingo (0) ni sábado (6)
}

// Calcular fecha límite de envío a AEAT (4 días hábiles)
export function calculateAEATDeadline(invoiceDate: Date): Date {
  const deadline = new Date(invoiceDate)
  let businessDays = 0
  
  while (businessDays < 4) {
    deadline.setDate(deadline.getDate() + 1)
    if (isBusinessDay(deadline)) {
      businessDays++
    }
  }
  
  return deadline
}

// Verificar si una factura está dentro del plazo de envío
export function isWithinAEATDeadline(invoiceDate: Date): boolean {
  const deadline = calculateAEATDeadline(invoiceDate)
  const today = new Date()
  
  return today <= deadline
}
