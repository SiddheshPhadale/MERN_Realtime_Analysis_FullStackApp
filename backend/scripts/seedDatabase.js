const mongoose = require('mongoose');
const { 
  CartAddEvent, 
  CartRemoveEvent, 
  PurchaseEvent 
} = require('../src/models/Analytics');

// Connect to database
const connectDatabase = require('../config/database');

// Sample product data
const products = [
  { id: 'prod_laptop_001', name: 'MacBook Pro 16-inch', price: 2399.00 },
  { id: 'prod_laptop_002', name: 'Dell XPS 13', price: 1299.00 },
  { id: 'prod_laptop_003', name: 'ThinkPad X1 Carbon', price: 1599.00 },
  { id: 'prod_phone_001', name: 'iPhone 15 Pro', price: 1199.00 },
  { id: 'prod_phone_002', name: 'Samsung Galaxy S24', price: 899.00 },
  { id: 'prod_phone_003', name: 'Google Pixel 8', price: 699.00 },
  { id: 'prod_headphones_001', name: 'Sony WH-1000XM5', price: 399.00 },
  { id: 'prod_headphones_002', name: 'Apple AirPods Pro', price: 249.00 },
  { id: 'prod_headphones_003', name: 'Bose QuietComfort', price: 329.00 },
  { id: 'prod_mouse_001', name: 'Logitech MX Master 3', price: 99.99 },
  { id: 'prod_mouse_002', name: 'Apple Magic Mouse', price: 79.00 },
  { id: 'prod_keyboard_001', name: 'Logitech MX Keys', price: 109.99 },
  { id: 'prod_monitor_001', name: 'Dell UltraSharp 27"', price: 549.00 },
  { id: 'prod_monitor_002', name: 'LG 4K Monitor 32"', price: 699.00 },
  { id: 'prod_case_001', name: 'iPhone Case', price: 29.99 },
  { id: 'prod_case_002', name: 'Samsung Case', price: 24.99 },
  { id: 'prod_charger_001', name: 'USB-C Fast Charger', price: 49.99 },
  { id: 'prod_cable_001', name: 'Lightning Cable', price: 19.99 },
  { id: 'prod_stand_001', name: 'Laptop Stand', price: 59.99 },
  { id: 'prod_webcam_001', name: 'Logitech C920', price: 79.99 }
];

// Generate user IDs
const generateUsers = (count) => {
  const users = [];
  for (let i = 1; i <= count; i++) {
    users.push(`user_${String(i).padStart(3, '0')}`);
  }
  return users;
};

// Generate random date within last 90 days
const getRandomDate = (daysAgo = 90) => {
  const now = new Date();
  const pastDate = new Date(now.getTime() - (daysAgo * 24 * 60 * 60 * 1000));
  const randomTime = pastDate.getTime() + Math.random() * (now.getTime() - pastDate.getTime());
  return new Date(randomTime);
};

// Generate random number in range
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// Pick random item from array
const randomChoice = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Generate weighted random choice (some products more popular)
const getWeightedProduct = () => {
  const weights = [0.15, 0.12, 0.10, 0.12, 0.10, 0.08, 0.10, 0.08, 0.06, 0.03, 0.02, 0.02, 0.01, 0.01];
  const random = Math.random();
  let cumulative = 0;
  
  for (let i = 0; i < weights.length && i < products.length; i++) {
    cumulative += weights[i];
    if (random <= cumulative) {
      return products[i];
    }
  }
  return products[0]; // fallback
};

// Generate cart add events
const generateCartAddEvents = async (count, users) => {
  console.log(`🛒 Generating ${count} cart add events...`);
  const events = [];
  
  for (let i = 0; i < count; i++) {
    const product = getWeightedProduct();
    const user = randomChoice(users);
    const quantity = randomInt(1, 3);
    
    events.push({
      userId: user,
      productId: product.id,
      productName: product.name,
      price: product.price,
      quantity: quantity,
      timestamp: getRandomDate()
    });
  }
  
  await CartAddEvent.insertMany(events);
  console.log(`✅ Created ${count} cart add events`);
};

// Generate cart remove events (should be fewer than adds)
const generateCartRemoveEvents = async (count, users) => {
  console.log(`🗑️ Generating ${count} cart remove events...`);
  const events = [];
  
  for (let i = 0; i < count; i++) {
    const product = getWeightedProduct();
    const user = randomChoice(users);
    const quantity = randomInt(1, 2);
    
    events.push({
      userId: user,
      productId: product.id,
      productName: product.name,
      price: product.price,
      quantity: quantity,
      timestamp: getRandomDate()
    });
  }
  
  await CartRemoveEvent.insertMany(events);
  console.log(`✅ Created ${count} cart remove events`);
};

// Generate purchase events with realistic order structure
const generatePurchaseEvents = async (count, users) => {
  console.log(`💰 Generating ${count} purchase events...`);
  const events = [];
  
  for (let i = 0; i < count; i++) {
    const user = randomChoice(users);
    const orderId = `ORD-2025-${String(i + 1000).padStart(6, '0')}`;
    
    // Generate 1-4 items per order
    const itemCount = randomInt(1, 4);
    const items = [];
    let totalAmount = 0;
    
    // Ensure no duplicate products in same order
    const usedProducts = new Set();
    
    for (let j = 0; j < itemCount; j++) {
      let product;
      do {
        product = getWeightedProduct();
      } while (usedProducts.has(product.id) && usedProducts.size < products.length);
      
      usedProducts.add(product.id);
      const quantity = randomInt(1, 2);
      const itemTotal = product.price * quantity;
      
      items.push({
        productId: product.id,
        productName: product.name,
        price: product.price,
        quantity: quantity
      });
      
      totalAmount += itemTotal;
    }
    
    events.push({
      userId: user,
      orderId: orderId,
      items: items,
      totalAmount: Math.round(totalAmount * 100) / 100, // Round to 2 decimal places
      timestamp: getRandomDate()
    });
  }
  
  await PurchaseEvent.insertMany(events);
  console.log(`✅ Created ${count} purchase events with ${events.reduce((sum, e) => sum + e.items.length, 0)} total items`);
};

// Main seeder function
const seedDatabase = async () => {
  try {
    console.log('🌱 Starting database seeding...\n');
    
    // Connect to database
    await connectDatabase();
    
    // Clear existing data
    console.log('🧹 Clearing existing data...');
    await Promise.all([
      CartAddEvent.deleteMany({}),
      CartRemoveEvent.deleteMany({}),
      PurchaseEvent.deleteMany({})
    ]);
    console.log('✅ Cleared existing data\n');
    
    // Generate users
    const users = generateUsers(50); // 50 users
    console.log(`👥 Generated ${users.length} users\n`);
    
    // Generate events with realistic ratios
    await generateCartAddEvents(800, users);    // 800 cart additions
    await generateCartRemoveEvents(180, users); // 180 cart removals (22.5% abandonment)
    await generatePurchaseEvents(220, users);   // 220 purchases (27.5% conversion)
    
    console.log('\n📊 Database seeding completed successfully!');
    console.log('\n📈 Expected Analytics:');
    console.log(`   • Cart Additions: ~800 events`);
    console.log(`   • Cart Removals: ~180 events (22.5% abandonment rate)`);
    console.log(`   • Purchases: ~220 orders (27.5% conversion rate)`);
    console.log(`   • Revenue: Estimated $150,000-$300,000`);
    console.log(`   • Users: 50 active users`);
    console.log(`   • Time Range: Last 90 days`);
    
    console.log('\n🚀 Ready to test analytics endpoints!');
    console.log('   Try: GET http://localhost:3000/api/analytics/dashboard');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔐 Database connection closed');
  }
};

// Handle command line execution
if (require.main === module) {
  seedDatabase().then(() => {
    process.exit(0);
  }).catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = seedDatabase;
