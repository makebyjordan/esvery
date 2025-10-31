import { z } from 'zod'

// Validación de NIF/CIF español
const spanishTaxIdRegex = /^([ABCDEFGHJNPQRSUVW]\d{8}|[KLM]\d{7}[A-Z]|\d{8}[A-Z]|[XYZ]\d{7}[A-Z])$/

// Company Schema
export const CompanySchema = z.object({
  name: z.string().min(1, 'El nombre de la empresa es requerido'),
  taxId: z.string().regex(spanishTaxIdRegex, 'NIF/CIF inválido'),
  address: z.string().min(1, 'La dirección es requerida'),
  postalCode: z.string().min(5, 'Código postal inválido').max(5, 'Código postal inválido'),
  city: z.string().min(1, 'La ciudad es requerida'),
  country: z.string().default('España'),
  email: z.string().email('Email inválido'),
  phone: z.string().min(9, 'Teléfono inválido'),
  logoUrl: z.string().url('URL del logo inválida').optional().or(z.literal('')),
  website: z.string().url('URL del sitio web inválida').optional().or(z.literal('')),
  description: z.string().optional(),
})

export type CompanyFormData = z.infer<typeof CompanySchema>

// Supplier Schema
export const SupplierSchema = z.object({
  name: z.string().min(1, 'El nombre del proveedor es requerido'),
  taxId: z.string().regex(spanishTaxIdRegex, 'NIF/CIF inválido'),
  address: z.string().min(1, 'La dirección es requerida'),
  postalCode: z.string().min(5, 'Código postal inválido').max(5, 'Código postal inválido'),
  city: z.string().min(1, 'La ciudad es requerida'),
  country: z.string().default('España'),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  phone: z.string().optional(),
  contactPerson: z.string().optional(),
  notes: z.string().optional(),
})

export type SupplierFormData = z.infer<typeof SupplierSchema>

// Customer Schema
export const CustomerSchema = z.object({
  name: z.string().min(1, 'El nombre del cliente es requerido'),
  taxId: z.string().regex(spanishTaxIdRegex, 'NIF/CIF inválido'),
  address: z.string().min(1, 'La dirección es requerida'),
  postalCode: z.string().min(5, 'Código postal inválido').max(5, 'Código postal inválido'),
  city: z.string().min(1, 'La ciudad es requerida'),
  country: z.string().default('España'),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  phone: z.string().optional(),
})

export type CustomerFormData = z.infer<typeof CustomerSchema>

// Purchase Invoice Item Schema
export const PurchaseInvoiceItemSchema = z.object({
  productId: z.string().min(1, 'Producto requerido'),
  description: z.string().min(1, 'Descripción requerida'),
  quantity: z.number().int().min(1, 'La cantidad debe ser mayor a 0'),
  unitPrice: z.number().min(0, 'El precio debe ser mayor o igual a 0'),
  taxRate: z.number().min(0).max(100, 'El IVA debe estar entre 0 y 100%'),
})

export type PurchaseInvoiceItemFormData = z.infer<typeof PurchaseInvoiceItemSchema>

// Purchase Invoice Schema
export const PurchaseInvoiceSchema = z.object({
  invoiceNumber: z.string().min(1, 'Número de factura requerido'),
  series: z.string().min(1, 'Serie requerida').max(3, 'Serie demasiado larga'),
  invoiceDate: z.coerce.date(),
  dueDate: z.coerce.date().optional(),
  supplierId: z.string().min(1, 'Proveedor requerido'),
  notes: z.string().optional(),
  items: z.array(PurchaseInvoiceItemSchema).min(1, 'Al menos un producto es requerido'),
})

export type PurchaseInvoiceFormData = z.infer<typeof PurchaseInvoiceSchema>

// Sales Invoice Item Schema
export const SalesInvoiceItemSchema = z.object({
  productId: z.string().min(1, 'Producto requerido'),
  description: z.string().min(1, 'Descripción requerida'),
  quantity: z.number().int().min(1, 'La cantidad debe ser mayor a 0'),
  unitPrice: z.number().min(0, 'El precio debe ser mayor o igual a 0'),
  discount: z.number().min(0).max(100, 'El descuento debe estar entre 0 y 100%').default(0),
  taxRate: z.number().min(0).max(100, 'El IVA debe estar entre 0 y 100%'),
})

export type SalesInvoiceItemFormData = z.infer<typeof SalesInvoiceItemSchema>

// Sales Invoice Schema
export const SalesInvoiceSchema = z.object({
  customerId: z.string().min(1, 'Cliente requerido'),
  series: z.string().min(1, 'Serie requerida').max(3, 'Serie demasiado larga'),
  invoiceDate: z.coerce.date(),
  dueDate: z.coerce.date().optional(),
  paymentMethod: z.enum(['CASH', 'CARD', 'TRANSFER', 'BIZUM', 'OTHER']),
  notes: z.string().optional(),
  items: z.array(SalesInvoiceItemSchema).min(1, 'Al menos un producto es requerido'),
})

export type SalesInvoiceFormData = z.infer<typeof SalesInvoiceSchema>

// Invoice Sequence Schema
export const InvoiceSequenceSchema = z.object({
  series: z.string().min(1, 'Serie requerida').max(3, 'Serie demasiado larga'),
  prefix: z.string().optional(),
})

export type InvoiceSequenceFormData = z.infer<typeof InvoiceSequenceSchema>

// API Response Schemas
export const PurchaseInvoiceResponseSchema = z.object({
  id: z.string(),
  invoiceNumber: z.string(),
  series: z.string(),
  invoiceDate: z.date(),
  dueDate: z.date().nullable(),
  supplierId: z.string(),
  subtotal: z.number(),
  taxAmount: z.number(),
  total: z.number(),
  notes: z.string().nullable(),
  isPaid: z.boolean(),
  paymentDate: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
  supplier: z.object({
    id: z.string(),
    name: z.string(),
    taxId: z.string(),
  }).optional(),
  items: z.array(z.object({
    id: z.string(),
    description: z.string(),
    quantity: z.number(),
    unitPrice: z.number(),
    taxRate: z.number(),
    subtotal: z.number(),
    taxAmount: z.number(),
    total: z.number(),
    product: z.object({
      id: z.string(),
      title: z.string(),
      barcode: z.string(),
    }).optional(),
  })).optional(),
})

export const SalesInvoiceResponseSchema = z.object({
  id: z.string(),
  invoiceNumber: z.string(),
  series: z.string(),
  invoiceDate: z.date(),
  dueDate: z.date().nullable(),
  customerId: z.string(),
  subtotal: z.number(),
  taxAmount: z.number(),
  total: z.number(),
  paymentMethod: z.enum(['CASH', 'CARD', 'TRANSFER', 'BIZUM', 'OTHER']),
  isPaid: z.boolean(),
  paymentDate: z.date().nullable(),
  notes: z.string().nullable(),
  qrCode: z.string(),
  hashSignature: z.string(),
  verifactuSent: z.boolean(),
  verifactuSentAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
  customer: z.object({
    id: z.string(),
    name: z.string(),
    taxId: z.string(),
  }).optional(),
  items: z.array(z.object({
    id: z.string(),
    description: z.string(),
    quantity: z.number(),
    unitPrice: z.number(),
    discount: z.number(),
    taxRate: z.number(),
    subtotal: z.number(),
    taxAmount: z.number(),
    total: z.number(),
    product: z.object({
      id: z.string(),
      title: z.string(),
      barcode: z.string(),
    }).optional(),
  })).optional(),
})

// Query Schemas for API endpoints
export const PurchaseInvoiceQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  supplierId: z.string().optional().nullable().transform(val => val || undefined),
  startDate: z.string().optional().nullable().transform(val => val || undefined),
  endDate: z.string().optional().nullable().transform(val => val || undefined),
  isPaid: z.enum(['true', 'false']).optional().nullable().transform(val => val || undefined),
  search: z.string().optional().nullable().transform(val => val || undefined),
})

export const SalesInvoiceQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  customerId: z.string().optional().nullable().transform(val => val || undefined),
  series: z.string().optional().nullable().transform(val => val || undefined),
  startDate: z.string().optional().nullable().transform(val => val || undefined),
  endDate: z.string().optional().nullable().transform(val => val || undefined),
  verifactuSent: z.enum(['true', 'false']).optional().nullable().transform(val => val || undefined),
  search: z.string().optional().nullable().transform(val => val || undefined),
})

export const SupplierQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional().nullable().transform(val => val || undefined),
})

export const CustomerQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional().nullable().transform(val => val || undefined),
})

// Validation helpers
export function validateSpanishTaxId(taxId: string): boolean {
  return spanishTaxIdRegex.test(taxId.toUpperCase())
}

export function formatTaxId(taxId: string): string {
  return taxId.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

// Error messages in Spanish
export const ErrorMessages = {
  REQUIRED_FIELD: 'Este campo es requerido',
  INVALID_EMAIL: 'Email inválido',
  INVALID_TAX_ID: 'NIF/CIF inválido',
  INVALID_POSTAL_CODE: 'Código postal inválido',
  INVALID_PHONE: 'Teléfono inválido',
  MIN_LENGTH: (min: number) => `Mínimo ${min} caracteres`,
  MAX_LENGTH: (max: number) => `Máximo ${max} caracteres`,
  MIN_VALUE: (min: number) => `Valor mínimo: ${min}`,
  MAX_VALUE: (max: number) => `Valor máximo: ${max}`,
  POSITIVE_NUMBER: 'Debe ser un número positivo',
  INVALID_DATE: 'Fecha inválida',
  FUTURE_DATE: 'La fecha no puede ser futura',
  PAST_DATE: 'La fecha no puede ser pasada',
}
