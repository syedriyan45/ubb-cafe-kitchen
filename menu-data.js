// ==================== 1. THE 10 SPINNING CATEGORIES ON THE MARBLE TABLE ====================
// All 10 menu categories are on the wheel: Snacks, Sandwich, Salad, Burger, Nachos,
// Toast, Shakes, Coffee & Mojitos, Wraps, Pasta (Wraps/Pasta added 22 Dec 2026 fix).
const SPINNING_CATEGORIES = [
  {
    id: 'snacks',
    label: 'Snacks',
    title: 'Snacks & Starters',
    watermark: 'SNACKS',
    desc: 'Crispy golden fries, peri-peri specials, chilli potato, cheese pops, chicken nuggets, popcorn & strips.',
    highlights: 'Fries • Peri Peri Fries • Cheese Pops • Chicken Strips',
    img: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=500&q=80',
    themeBg: '#241B0D',     // Golden Honey Amber
    themeAccent: '#F59E0B',
    themeGlow: 'rgba(245, 158, 11, 0.34)'
  },
  {
    id: 'sandwiches',
    label: 'Sandwich',
    title: 'Grilled & Club Sandwiches',
    watermark: 'SANDWICH',
    desc: 'Desi grill, paneer, corn & cheese, jalapeño, tandoori & triple-decker Veg & Chicken Club Sandwiches.',
    highlights: 'Desi Grill • Paneer Grill • Tandoori Chicken • Chicken Club',
    img: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=500&q=80',
    themeBg: '#28130E',     // Roasted Tomato Terracotta
    themeAccent: '#FB7185',
    themeGlow: 'rgba(251, 113, 133, 0.32)'
  },
  {
    id: 'salad',
    label: 'Salad',
    title: 'Fresh Artisan Salads',
    watermark: 'SALAD',
    desc: 'Crisp garden greens, creamy avocado salad, nutritious broccoli salad, classic Caesar & Chicken Caesar.',
    highlights: 'Avocado Salad • Broccoli Salad • Caesar • Chicken Caesar',
    img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=500&q=80',
    themeBg: '#132215',     // Fresh Herb Olive Green
    themeAccent: '#84CC16',
    themeGlow: 'rgba(132, 204, 22, 0.30)'
  },
  {
    id: 'burgers',
    label: 'Burger',
    title: 'Gourmet Burgers',
    watermark: 'BURGER',
    desc: 'Veg Classic, New York Cheese, Mexican, Tandoori & extra-crunchy Chicken Zinger Burgers.',
    highlights: 'New York Cheese • Tandoori • Chicken Zinger Burger',
    img: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&q=80',
    themeBg: '#27170A',     // Warm Saffron Cheddar
    themeAccent: '#F97316',
    themeGlow: 'rgba(249, 115, 22, 0.34)'
  },
  {
    id: 'nachos',
    label: 'Nachos',
    title: 'Loaded Nachos',
    watermark: 'NACHOS',
    desc: 'Crunchy corn tortillas smothered in molten cheddar, spiced paneer, seasoned chicken & smoky BBQ sauce.',
    highlights: 'Cheese Nachos • Paneer Nachos • Chicken BBQ Nachos',
    img: 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?auto=format&fit=crop&w=500&q=80',
    themeBg: '#29150C',     // Spiced Salsa Crimson
    themeAccent: '#EF4444',
    themeGlow: 'rgba(239, 68, 68, 0.32)'
  },
  {
    id: 'toast',
    label: 'Toast',
    title: 'Artisan Toasts',
    watermark: 'TOAST',
    desc: 'Smashed Avocado Toast, Garlic Bread Toast, Chilli Cheese Toast & Italian Tomato-Basil Bruschetta.',
    highlights: 'Avocado Toast • Garlic Bread • Chilli Cheese • Bruschetta',
    img: 'https://images.unsplash.com/photo-1541519227354-08fa5d50c44d?auto=format&fit=crop&w=500&q=80',
    themeBg: '#21160F',     // Toasted Sourdough Gold
    themeAccent: '#D4A359',
    themeGlow: 'rgba(212, 163, 89, 0.34)'
  },
  {
    id: 'shakes',
    label: 'Shakes',
    title: 'Thick Shakes & Frappes',
    watermark: 'SHAKES',
    desc: 'Velvety Belgian Chocolate, Oreo Crunch, Biscoff Caramel, Strawberry & Cold Coffee Thick Shakes.',
    highlights: 'Belgian Chocolate • Oreo Crunch • Lotus Biscoff • Cold Coffee',
    img: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=500&q=80',
    themeBg: '#221218',     // Rich Cocoa & Berry
    themeAccent: '#F472B6',
    themeGlow: 'rgba(244, 114, 182, 0.32)'
  },
  {
    id: 'coffee-mojitos',
    label: 'Coffee & Mojitos',
    title: 'Specialty Coffee & Mojitos',
    watermark: 'BREW & MINT',
    desc: 'Signature Espresso, Spanish Latte, Vietnamese Iced Coffee, Classic Virgin Mint & Cranberry Mojitos.',
    highlights: 'Spanish Latte • V60 Pour Over • Virgin Mint • Cranberry Mojito',
    img: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=500&q=80',
    themeBg: '#0F2120',     // Deep Espresso & Mint Teal
    themeAccent: '#2DD4BF',
    themeGlow: 'rgba(45, 212, 191, 0.30)'
  },
  {
    id: 'wraps',
    label: 'Wraps',
    title: 'Loaded Wraps & Rolls',
    watermark: 'WRAPS',
    desc: 'Cheesy chips, veg, paneer tikka, tandoori paneer & loaded chicken wraps rolled fresh.',
    highlights: 'Paneer Tikka Wrap \u2022 Tandoori Paneer \u2022 Signature Wrap',
    img: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=500&q=80',
    themeBg: '#26180E',     // Toasted Tortilla Amber
    themeAccent: '#FB923C',
    themeGlow: 'rgba(251, 146, 60, 0.32)'
  },
  {
    id: 'pasta',
    label: 'Pasta',
    title: 'Creamy & Classic Pastas',
    watermark: 'PASTA',
    desc: 'Penne Alfredo, mac and cheese, spicy Arrabbiata & garlic spaghetti, veg and chicken.',
    highlights: 'Penne Alfredo \u2022 Mac and Cheese \u2022 Arrabbiata',
    img: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=500&q=80',
    themeBg: '#2A140E',     // Tomato Basil Red
    themeAccent: '#F87171',
    themeGlow: 'rgba(248, 113, 113, 0.32)'
  }
];

// Additional categories also accessible inside the menu drawer
const EXTRA_FILTER_PILLS = [
  { id: 'all', label: 'All Menu' },
  ...SPINNING_CATEGORIES.map(c => ({ id: c.id, label: c.label }))
];

// ==================== 2. COMPLETE MENU ITEMS (FROM MENU IMAGE + SHAKES + COFFEE & MOJITOS) ====================
const DEFAULT_MENU_ITEMS = [
  // --- SNACKS (10 items from menu board) ---
  { id: 1, name: 'Fries', category: 'snacks', type: 'veg', price: 99, badge: 'Classic', desc: 'Golden crispy salted potato fries', img: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 2, name: 'Peri Peri Fries', category: 'snacks', type: 'veg', price: 119, badge: 'Spicy', desc: 'Crispy fries tossed in fiery peri-peri seasoning', img: 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 3, name: 'Cheese Fries', category: 'snacks', type: 'veg', price: 139, badge: 'Cheesy', desc: 'Golden fries loaded with rich melted cheddar sauce', img: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 4, name: 'Chilli Potato', category: 'snacks', type: 'veg', price: 149, badge: 'Bestseller', desc: 'Crispy potato fingers glazed in sweet & spicy chilli sauce', img: 'https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 5, name: 'Cheese Pops', category: 'snacks', type: 'veg', price: 149, badge: 'Crunchy', desc: 'Bite-sized crispy golden nuggets filled with molten cheese', img: 'https://images.unsplash.com/photo-1531749668029-2db88e4276c7?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 6, name: 'Chicken Cheese Fries', category: 'snacks', type: 'non-veg', price: 179, badge: 'Loaded', desc: 'Fries topped with juicy chicken bites & warm cheese sauce', img: 'https://images.unsplash.com/photo-1610614819513-58e34989848b?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 7, name: 'Chicken Nuggets', category: 'snacks', type: 'non-veg', price: 159, badge: 'Crispy', desc: 'Tender crumb-fried chicken nuggets served with house dip', img: 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 8, name: 'Chicken Popcorn', category: 'snacks', type: 'non-veg', price: 159, badge: 'Popular', desc: 'Bite-sized spiced crunchy chicken popcorn', img: 'https://images.unsplash.com/photo-1608039755401-742074f0548d?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 9, name: 'Chicken Strips', category: 'snacks', type: 'non-veg', price: 179, badge: 'Tender', desc: 'Crispy golden chicken breast strips with smoky dip', img: 'https://images.unsplash.com/photo-1562967916-eb82221dfb92?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 10, name: 'Chicken Leg Piece', category: 'snacks', type: 'non-veg', price: 189, badge: 'Signature', desc: 'Juicy spiced crispy fried chicken drumstick', img: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=500&q=80', available: true },

  // --- BURGERS (9 items from menu board) ---
  { id: 11, name: 'Veg Classic Burger', category: 'burgers', type: 'veg', price: 129, badge: 'Veg', desc: 'Crispy herb-veg patty, lettuce, tomato & creamy mayo', img: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 12, name: 'New York Cheese Burger', category: 'burgers', type: 'veg', price: 149, badge: 'Veg • Cheesy', desc: 'Thick veg patty layered with double melted cheddar', img: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 13, name: 'Mexican Burger', category: 'burgers', type: 'veg', price: 159, badge: 'Veg • Zesty', desc: 'Spiced patty with salsa, jalapeños & nacho crunch', img: 'https://images.unsplash.com/photo-1520072959219-c595dc870360?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 14, name: 'Tandoori Burger', category: 'burgers', type: 'veg', price: 159, badge: 'Veg • Smoky', desc: 'Smoky tandoori-spiced patty with mint mayo & onions', img: 'https://images.unsplash.com/photo-1551782450-a2132b4ba21d?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 15, name: 'Classic Chicken Burger', category: 'burgers', type: 'non-veg', price: 159, badge: 'Chicken', desc: 'Crispy chicken fillet, iceberg lettuce & signature sauce', img: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 16, name: 'Chicken New York Cheese Burger', category: 'burgers', type: 'non-veg', price: 179, badge: 'Bestseller', desc: 'Juicy chicken patty smothered in rich New York cheddar', img: 'https://images.unsplash.com/photo-1550317138-10000687a72b?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 17, name: 'Mexican Chicken Burger', category: 'burgers', type: 'non-veg', price: 189, badge: 'Chicken • Zesty', desc: 'Grilled spicy chicken with salsa, jalapeños & cheese', img: 'https://images.unsplash.com/photo-1596662951482-0c4ba74a6df6?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 18, name: 'Tandoori Chicken Burger', category: 'burgers', type: 'non-veg', price: 189, badge: 'Smoky', desc: 'Char-grilled tandoori chicken fillet with creamy mint sauce', img: 'https://images.unsplash.com/photo-1561758033-d89a9ad46330?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 19, name: 'Chicken Zinger Burger', category: 'burgers', type: 'non-veg', price: 199, badge: 'Extra Crunchy', desc: 'Extra-crunchy spiced fried chicken fillet with spicy mayo', img: 'https://images.unsplash.com/photo-1615297928064-24977384d0da?auto=format&fit=crop&w=500&q=80', available: true },

  // --- NACHOS (4 items from menu board) ---
  { id: 20, name: 'Cheese Nachos', category: 'nachos', type: 'veg', price: 139, badge: 'Veg', desc: 'Crisp tortilla chips drizzled with warm nacho cheese & salsa', img: 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 21, name: 'Paneer Nachos', category: 'nachos', type: 'veg', price: 169, badge: 'Veg', desc: 'Loaded nachos topped with spiced paneer cubes & cheese', img: 'https://images.unsplash.com/photo-1582169296194-e4d644c48063?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 22, name: 'Chicken Cheese Nachos', category: 'nachos', type: 'non-veg', price: 189, badge: 'Popular', desc: 'Crunchy nachos loaded with seasoned chicken & melted cheese', img: 'https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 23, name: 'Chicken BBQ Nachos', category: 'nachos', type: 'non-veg', price: 199, badge: 'Smoky BBQ', desc: 'Tortilla chips topped with smoky BBQ chicken, cheese & jalapeños', img: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=500&q=80', available: true },

  // --- SANDWICHES (11 items from menu board: 7 Veg + 4 Non-Veg) ---
  { id: 24, name: 'Original Desi Grill Sandwich', category: 'sandwiches', type: 'veg', price: 119, badge: 'Veg', desc: 'Spiced potato & veggie stuffing grilled golden with green chutney', img: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 25, name: 'Paneer Desi Grill Sandwich', category: 'sandwiches', type: 'veg', price: 149, badge: 'Veg', desc: 'Masala-marinated paneer & veggies toasted to perfection', img: 'https://images.unsplash.com/photo-1512152272829-e3139592d56f?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 26, name: 'Tandoori Sandwich', category: 'sandwiches', type: 'veg', price: 139, badge: 'Veg • Smoky', desc: 'Smoky tandoori-marinated veggies & cheese grilled crisp', img: 'https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 27, name: 'Cheese and Corn Sandwich', category: 'sandwiches', type: 'veg', price: 139, badge: 'Veg • Creamy', desc: 'Sweet golden corn kernels folded in creamy melted cheese', img: 'https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 28, name: 'Jalapeño Cheese Sandwich', category: 'sandwiches', type: 'veg', price: 139, badge: 'Veg • Zesty', desc: 'Tangy pickled jalapeños paired with gooey grilled cheese', img: 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 29, name: 'Peri Peri Sandwich', category: 'sandwiches', type: 'veg', price: 139, badge: 'Veg • Spicy', desc: 'Fiery peri-peri spiced veggies & melted cheese toastie', img: 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 30, name: 'Veg Club Sandwich', category: 'sandwiches', type: 'veg', price: 159, badge: 'Triple-Decker', desc: 'Three-layered toasted club with crisp veggies, cheese & fries', img: 'https://images.unsplash.com/photo-1553909489-cd47e0907980?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 31, name: 'Chicken Cheese Sandwich', category: 'sandwiches', type: 'non-veg', price: 169, badge: 'Non-Veg', desc: 'Shredded herb chicken & melted cheddar grilled golden', img: 'https://images.unsplash.com/photo-1550507992-eb63ffee0847?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 32, name: 'Tandoori Chicken Sandwich', category: 'sandwiches', type: 'non-veg', price: 179, badge: 'Bestseller', desc: 'Smoky tandoori chicken chunks with mint mayo & cheese', img: 'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 33, name: 'Peri Peri Chicken Sandwich', category: 'sandwiches', type: 'non-veg', price: 179, badge: 'Spicy', desc: 'Zesty peri-peri grilled chicken with creamy garlic spread', img: 'https://images.unsplash.com/photo-1541544741938-0af808871cc0?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 34, name: 'Chicken Club Sandwich', category: 'sandwiches', type: 'non-veg', price: 199, badge: 'Triple-Decker', desc: 'Loaded three-tier grilled chicken, cheese & crisp lettuce club', img: 'https://images.unsplash.com/photo-1539252554453-80ab65ce3586?auto=format&fit=crop&w=500&q=80', available: true },

  // --- TOAST (4 items from menu board) ---
  { id: 42, name: 'Avocado Toast', category: 'toast', type: 'veg', price: 189, badge: 'Fresh', desc: 'Creamy smashed avocado on toasted artisan sourdough', img: 'https://images.unsplash.com/photo-1541519227354-08fa5d50c44d?auto=format&fit=crop&crop=right&w=500&h=400&q=80', available: true },
  { id: 43, name: 'Garlic Bread Toast', category: 'toast', type: 'veg', price: 119, badge: 'Classic', desc: 'Warm herb-garlic buttered bread toasted golden & crisp', img: 'https://images.unsplash.com/photo-1573140401552-3fab0b24306f?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 44, name: 'Chilli Cheese Toast', category: 'toast', type: 'veg', price: 129, badge: 'Spicy', desc: 'Melted mozzarella & cheddar topped with green chillies', img: 'https://images.unsplash.com/photo-1475090169767-40ed8d18f67d?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 45, name: 'Bruschetta Toast', category: 'toast', type: 'veg', price: 149, badge: 'Italian', desc: 'Crisp toasted baguette topped with marinated tomatoes, basil & olive oil', img: 'https://images.unsplash.com/photo-1572695157366-5e585ab2b69f?auto=format&fit=crop&w=500&q=80', available: true },

  // --- SALAD (4 items from menu board) ---
  { id: 46, name: 'Avocado Salad', category: 'salad', type: 'veg', price: 189, badge: 'Healthy', desc: 'Ripe avocado slices, crisp greens, cherry tomatoes & lemon vinaigrette', img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 47, name: 'Broccoli Salad', category: 'salad', type: 'veg', price: 169, badge: 'Nutritious', desc: 'Blanched broccoli florets tossed with toasted seeds & creamy dressing', img: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 48, name: 'Caesar Salad', category: 'salad', type: 'veg', price: 169, badge: 'Classic', desc: 'Crisp romaine lettuce, garlic croutons, parmesan & Caesar dressing', img: 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 49, name: 'Chicken Caesar Salad', category: 'salad', type: 'non-veg', price: 209, badge: 'Protein', desc: 'Herb-grilled chicken breast over classic romaine Caesar salad', img: 'https://images.unsplash.com/photo-1551248429-40975aa4de74?auto=format&fit=crop&w=500&q=80', available: true },

  // --- SHAKES (6 items) ---
  { id: 62, name: 'Belgian Chocolate Shake', category: 'shakes', type: 'veg', price: 169, badge: 'Bestseller', desc: 'Rich dark Belgian cocoa blended thick with chilled vanilla cream', img: 'https://images.unsplash.com/photo-1577805947697-89e18249d767?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 63, name: 'Oreo Crunch Thick Shake', category: 'shakes', type: 'veg', price: 169, badge: 'Crunchy', desc: 'Crushed Oreo cookies spun into creamy chocolate-vanilla shake', img: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 64, name: 'Lotus Biscoff Caramel Shake', category: 'shakes', type: 'veg', price: 189, badge: 'Signature', desc: 'Caramelized Biscoff biscuit spread blended with velvety ice cream', img: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 65, name: 'Strawberry Velvet Shake', category: 'shakes', type: 'veg', price: 159, badge: 'Fruity', desc: 'Sweet berry compote blended smooth with chilled milk & cream', img: 'https://images.unsplash.com/photo-1553177595-4de2bb0842b9?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 66, name: 'Hazelnut Mocha Frappe', category: 'shakes', type: 'veg', price: 179, badge: 'Nutty', desc: 'Roasted hazelnut syrup, espresso shot & chocolate frappe blend', img: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 67, name: 'Classic Cold Coffee Frappe', category: 'shakes', type: 'veg', price: 149, badge: 'Popular', desc: 'Creamy whipped café cold coffee topped with cocoa dust', img: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=500&q=80', available: true },

  // --- COFFEE & MOJITOS (8 items) ---
  { id: 68, name: 'Spanish Iced Latte', category: 'coffee-mojitos', type: 'veg', price: 159, badge: 'Coffee • Signature', desc: 'Double-shot specialty espresso poured over sweetened textured milk & ice', img: 'https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 69, name: 'Vietnamese Iced Milk Coffee', category: 'coffee-mojitos', type: 'veg', price: 169, badge: 'Strong Brew', desc: 'Bold dark-roast drip coffee swirled with rich condensed milk over ice', img: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 70, name: 'Cappuccino / Café Latte', category: 'coffee-mojitos', type: 'veg', price: 139, badge: 'Hot Brew', desc: 'Velvety micro-foamed steamed milk over freshly pulled Arabica espresso', img: 'https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 71, name: 'Cranberry Cold Brew', category: 'coffee-mojitos', type: 'veg', price: 179, badge: 'Refreshing', desc: '18-hour steeped smooth cold brew layered over tart ruby cranberry juice', img: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 72, name: 'Classic Virgin Mint Mojito', category: 'coffee-mojitos', type: 'veg', price: 129, badge: 'Mojito', desc: 'Muddled garden mint leaves, fresh lime wedges, cane sugar & sparkling soda', img: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 73, name: 'Blue Lagoon Mojito', category: 'coffee-mojitos', type: 'veg', price: 139, badge: 'Cooler', desc: 'Zesty citrus curacao cooler with crushed mint, lime & fizz', img: 'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 74, name: 'Watermelon Basil Mojito', category: 'coffee-mojitos', type: 'veg', price: 149, badge: 'Fresh', desc: 'Chilled watermelon juice muddled with sweet basil, lime & sparkling water', img: 'https://images.unsplash.com/photo-1546171753-97d7676e4602?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 75, name: 'Passion Fruit & Lime Mojito', category: 'coffee-mojitos', type: 'veg', price: 149, badge: 'Tangy', desc: 'Tropical passion fruit pulp shaken with mint leaves & chilled soda', img: 'https://images.unsplash.com/photo-1536935338788-846bb9981813?auto=format&fit=crop&w=500&q=80', available: true },

  // --- WRAPS (7 items) & PASTA (6 items) — now also on the spinning wheel ---
  { id: 35, name: 'Cheesy Chips Wrap', category: 'wraps', type: 'veg', price: 139, badge: 'Veg', desc: 'Crispy seasoned fries & molten cheese wrapped in warm tortilla', img: 'https://images.unsplash.com/photo-1618040996337-56904b7850b9?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 36, name: 'Veg Wrap', category: 'wraps', type: 'veg', price: 129, badge: 'Veg', desc: 'Crunchy garden veggies, spiced patty & creamy dressing', img: 'https://images.unsplash.com/photo-1600850056064-a8b380df8395?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 37, name: 'Paneer Tikka Wrap', category: 'wraps', type: 'veg', price: 159, badge: 'Veg • Popular', desc: 'Char-grilled paneer tikka cubes, onions & mint chutney', img: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 38, name: 'Tandoori Paneer Wrap', category: 'wraps', type: 'veg', price: 169, badge: 'Veg • Smoky', desc: 'Smoky tandoori paneer with crunchy slaw & spiced mayo', img: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 39, name: 'Chicken Cheesy Chips Wrap', category: 'wraps', type: 'non-veg', price: 179, badge: 'Loaded', desc: 'Crispy chicken, golden fries & liquid cheese rolled tight', img: 'https://images.unsplash.com/photo-1552332386-f8dd00dc2f85?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 40, name: 'Peri Peri Chicken Wrap', category: 'wraps', type: 'non-veg', price: 179, badge: 'Spicy', desc: 'Fiery peri-peri chicken strips, lettuce & garlic mayo', img: 'https://images.unsplash.com/photo-1599974579688-8dbdd335c77f?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 41, name: 'Signature Wrap', category: 'wraps', type: 'non-veg', price: 199, badge: "Chef's Special", desc: 'House-special loaded grilled chicken wrap with secret sauce', img: 'https://images.unsplash.com/photo-1541014741259-de529411b96a?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 50, name: 'Veg Penne Alfredo', category: 'pasta', type: 'veg', price: 189, badge: 'Veg • Creamy', desc: 'Penne tossed in velvety parmesan white cream sauce & herbs', img: 'https://images.unsplash.com/photo-1587740908075-9e245070dfaa?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 51, name: 'Mac and Cheese Pasta', category: 'pasta', type: 'veg', price: 189, badge: 'Veg • Cheesy', desc: 'Comforting macaroni baked in rich three-cheese sauce', img: 'https://images.unsplash.com/photo-1543339494-b4cd4f7ba686?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 52, name: 'Veg Penne Arrabbiata Pasta', category: 'pasta', type: 'veg', price: 179, badge: 'Veg • Tangy', desc: 'Al dente penne in spicy garlic-infused crushed tomato sauce', img: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 56, name: 'Chicken Penne Alfredo', category: 'pasta', type: 'non-veg', price: 219, badge: 'Bestseller', desc: 'Grilled chicken & penne folded in rich creamy Alfredo sauce', img: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 57, name: 'Chicken Mac and Cheese Pasta', category: 'pasta', type: 'non-veg', price: 219, badge: 'Loaded', desc: 'Tender chicken chunks & macaroni in decadent melted cheddar', img: 'https://images.unsplash.com/photo-1546793665-c74683f339c1?auto=format&fit=crop&w=500&q=80', available: true },
  { id: 60, name: 'Chicken Spaghetti Aglio e Olio', category: 'pasta', type: 'non-veg', price: 209, badge: 'Aromatic', desc: 'Garlic-infused olive oil spaghetti with grilled chicken & herbs', img: 'https://images.unsplash.com/photo-1612874742237-6526221588e3?auto=format&fit=crop&w=500&q=80', available: true }
];

let MENU_ITEMS = JSON.parse(JSON.stringify(DEFAULT_MENU_ITEMS));
