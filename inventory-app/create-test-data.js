const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function createTestData() {
  try {
    console.log('🔄 Creando datos de prueba...')
    
    // 1. Crear empresa si no existe
    let company = await prisma.company.findFirst()
    if (!company) {
      company = await prisma.company.create({
        data: {
          name: 'Mi Empresa S.L.',
          taxId: 'B12345678',
          address: 'Calle Principal 123',
          postalCode: '28001',
          city: 'Madrid',
          country: 'España',
          email: 'info@miempresa.com',
          phone: '912345678'
        }
      })
      console.log('✅ Empresa creada:', company.name)
    } else {
      console.log('✅ Empresa ya existe:', company.name)
    }
    
    // 2. Crear cliente de prueba
    let customer = await prisma.customer.findFirst({
      where: { taxId: '12345678Z' }
    })
    
    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          name: 'Cliente Prueba',
          taxId: '12345678Z',
          address: 'Calle Test 123',
          postalCode: '28001',
          city: 'Madrid',
          country: 'España',
          email: 'cliente@test.com',
          phone: '123456789'
        }
      })
      console.log('✅ Cliente creado:', customer.name)
    } else {
      console.log('✅ Cliente ya existe:', customer.name)
    }
    
    // 3. Obtener un producto existente
    const product = await prisma.product.findFirst({
      where: {
        currentStock: { gt: 0 }
      }
    })
    
    if (!product) {
      console.log('❌ No hay productos con stock disponible')
      return
    }
    
    console.log('✅ Producto encontrado:', product.title, 'Stock:', product.currentStock)
    
    // 4. Crear secuencia de facturación si no existe
    const currentYear = new Date().getFullYear()
    let sequence = await prisma.invoiceSequence.findFirst({
      where: {
        series: 'A',
        year: currentYear
      }
    })
    
    if (!sequence) {
      sequence = await prisma.invoiceSequence.create({
        data: {
          series: 'A',
          year: currentYear,
          lastNumber: 0,
          prefix: 'A'
        }
      })
      console.log('✅ Secuencia de facturación creada para serie A')
    }
    
    // 5. Crear factura de prueba
    const nextNumber = sequence.lastNumber + 1
    const invoiceNumber = `A${currentYear}${nextNumber.toString().padStart(6, '0')}`
    
    const unitPrice = Number(product.salePrice)
    const quantity = 1
    const taxRate = 21
    
    // Calcular totales (precio incluye IVA)
    const priceWithoutTax = unitPrice / (1 + taxRate / 100)
    const subtotal = quantity * priceWithoutTax
    const taxAmount = subtotal * (taxRate / 100)
    const total = subtotal + taxAmount
    
    const invoice = await prisma.$transaction(async (tx) => {
      // Crear factura
      const newInvoice = await tx.salesInvoice.create({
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
          notes: 'Factura de prueba creada automáticamente',
          hashSignature: 'test-hash-' + Date.now(),
          qrCode: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
          verifactuSent: false
        }
      })
      
      // Crear línea de factura
      await tx.salesInvoiceItem.create({
        data: {
          salesInvoiceId: newInvoice.id,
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
      
      // Actualizar stock
      await tx.product.update({
        where: { id: product.id },
        data: {
          currentStock: {
            decrement: quantity
          }
        }
      })
      
      // Crear movimiento de stock
      await tx.stockMovement.create({
        data: {
          productId: product.id,
          type: 'SALE',
          quantity: -quantity,
          unitPrice: priceWithoutTax,
          totalValue: -total,
          notes: `Venta - Factura ${invoiceNumber}`
        }
      })
      
      // Crear registro de venta
      await tx.sale.create({
        data: {
          productId: product.id,
          quantity,
          unitPrice: priceWithoutTax,
          subtotal: Math.round(subtotal * 100) / 100,
          taxAmount: Math.round(taxAmount * 100) / 100,
          total: Math.round(total * 100) / 100
        }
      })
      
      // Actualizar secuencia
      await tx.invoiceSequence.update({
        where: {
          id: sequence.id
        },
        data: {
          lastNumber: nextNumber
        }
      })
      
      return newInvoice
    })
    
    console.log('✅ Factura creada exitosamente!')
    console.log('📄 Número de factura:', invoiceNumber)
    console.log('💰 Total:', total.toFixed(2), '€')
    console.log('🔗 URL:', `http://localhost:3000/invoicing/sales/${invoice.id}`)
    
    console.log('\n🎉 ¡Datos de prueba creados exitosamente!')
    console.log('Ahora puedes:')
    console.log('1. Ir a http://localhost:3000/invoicing/sales para ver la factura')
    console.log('2. Crear nuevas facturas desde el formulario')
    console.log('3. Imprimir la factura creada')
    
  } catch (error) {
    console.error('❌ Error creando datos de prueba:', error)
  } finally {
    await prisma.$disconnect()
  }
}

createTestData()
