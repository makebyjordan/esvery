// Script de prueba para crear una factura
const testInvoice = async () => {
  try {
    // Primero obtener un cliente
    const customersResponse = await fetch('http://localhost:3000/api/invoicing/customers?limit=1');
    const customersData = await customersResponse.json();
    
    if (!customersData.customers || customersData.customers.length === 0) {
      console.log('No hay clientes disponibles');
      return;
    }
    
    const customer = customersData.customers[0];
    console.log('Cliente encontrado:', customer.name);
    
    // Obtener un producto
    const productsResponse = await fetch('http://localhost:3000/api/products?limit=1');
    const productsData = await productsResponse.json();
    
    if (!productsData.products || productsData.products.length === 0) {
      console.log('No hay productos disponibles');
      return;
    }
    
    const product = productsData.products[0];
    console.log('Producto encontrado:', product.title, 'Stock:', product.currentStock);
    
    // Crear factura de prueba
    const invoiceData = {
      customerId: customer.id,
      series: 'A',
      invoiceDate: new Date().toISOString(),
      paymentMethod: 'CASH',
      notes: 'Factura de prueba',
      items: [
        {
          productId: product.id,
          description: product.title,
          quantity: 1,
          unitPrice: Number(product.salePrice),
          discount: 0,
          taxRate: 21
        }
      ]
    };
    
    console.log('Datos de la factura:', JSON.stringify(invoiceData, null, 2));
    
    const response = await fetch('http://localhost:3000/api/invoicing/sales', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(invoiceData),
    });
    
    const result = await response.json();
    
    if (response.ok) {
      console.log('✅ Factura creada exitosamente:', result);
    } else {
      console.log('❌ Error al crear factura:', result);
    }
    
  } catch (error) {
    console.error('❌ Error en la prueba:', error);
  }
};

// Ejecutar la prueba
testInvoice();
