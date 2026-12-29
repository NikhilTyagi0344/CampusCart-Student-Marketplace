import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import env from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { DEFAULT_CATEGORIES } from '../config/categories.js';
import {
  User,
  Category,
  Product,
  Cart,
  Wishlist,
  Offer,
  Order,
  Conversation,
  Message,
  Review,
  Notification,
  Report,
  ActivityLog,
} from '../models/index.js';
import { createSlug } from '../utils/slugify.js';
import { recalculateSellerRating } from '../controllers/reviewController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEMO_STUDENTS = [
  {
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@campuscart.edu.in',
    rollNumber: '24CSE101',
    branch: 'Computer Science & Engineering',
    academicYear: '2nd Year',
    hostelOrBlock: 'Boys Hostel A-204',
    bio: '2nd-year B.Tech CSE student passionate about systems, open source, and affordable student gear.',
  },
  {
    fullName: 'Ananya Verma',
    email: 'ananya.verma@campuscart.edu.in',
    rollNumber: '24CSE114',
    branch: 'Computer Science & Engineering',
    academicYear: '2nd Year',
    hostelOrBlock: 'Girls Hostel B-112',
    bio: 'Full-stack developer & robotics club member passing on textbooks and peripherals.',
  },
  {
    fullName: 'Rohan Kulkarni',
    email: 'rohan.kulkarni@campuscart.edu.in',
    rollNumber: '23ECE042',
    branch: 'Electronics & Communication',
    academicYear: '3rd Year',
    hostelOrBlock: 'Boys Hostel C-309',
    bio: 'Embedded systems enthusiast selling Arduino kits, lab tools, and ECE reference books.',
  },
  {
    fullName: 'Priya Nair',
    email: 'priya.nair@campuscart.edu.in',
    rollNumber: '23IT027',
    branch: 'Information Technology',
    academicYear: '3rd Year',
    hostelOrBlock: 'Girls Hostel A-215',
    bio: 'UI/UX designer & campus cyclist upgrading electronics every semester.',
  },
  {
    fullName: 'Kabir Mehta',
    email: 'kabir.mehta@campuscart.edu.in',
    rollNumber: '22ME019',
    branch: 'Mechanical Engineering',
    academicYear: '4th Year',
    hostelOrBlock: 'Boys Hostel D-401',
    bio: 'Graduating final-year student clearing out study desk, cycle, and workshop equipment.',
  },
  {
    fullName: 'Sneha Iyer',
    email: 'sneha.iyer@campuscart.edu.in',
    rollNumber: '24ECE088',
    branch: 'Electronics & Communication',
    academicYear: '2nd Year',
    hostelOrBlock: 'Girls Hostel B-304',
    bio: 'Love clean minimal hostel setups and reliable calculators.',
  },
  {
    fullName: 'Vivaan Gupta',
    email: 'vivaan.gupta@campuscart.edu.in',
    rollNumber: '25CSE055',
    branch: 'Computer Science & Engineering',
    academicYear: '1st Year',
    hostelOrBlock: 'Boys Hostel A-108',
    bio: 'First-year CSE fresher looking for textbooks and sports gear.',
  },
  {
    fullName: 'Ishita Banerjee',
    email: 'ishita.banerjee@campuscart.edu.in',
    rollNumber: '23CSE071',
    branch: 'Computer Science & Engineering',
    academicYear: '3rd Year',
    hostelOrBlock: 'Girls Hostel C-118',
    bio: 'Competitive programmer & hostel music club guitarist.',
  },
  {
    fullName: 'Aditya Joshi',
    email: 'aditya.joshi@campuscart.edu.in',
    rollNumber: '22CSE009',
    branch: 'Computer Science & Engineering',
    academicYear: '4th Year',
    hostelOrBlock: 'Boys Hostel D-210',
    bio: 'Placed final-year senior passing down MacBook gear, keyboards, and GATE books.',
  },
  {
    fullName: 'Meera Krishnan',
    email: 'meera.krishnan@campuscart.edu.in',
    rollNumber: '24EE033',
    branch: 'Electrical Engineering',
    academicYear: '2nd Year',
    hostelOrBlock: 'Girls Hostel A-109',
    bio: 'EEE sophomore selling neat reference manuals and lab gear.',
  },
  {
    fullName: 'Siddharth Rao',
    email: 'siddharth.rao@campuscart.edu.in',
    rollNumber: '23ME061',
    branch: 'Mechanical Engineering',
    academicYear: '3rd Year',
    hostelOrBlock: 'Boys Hostel B-220',
    bio: 'Cricket team vice-captain and CAD workstation builder.',
  },
  {
    fullName: 'Tanya Malhotra',
    email: 'tanya.malhotra@campuscart.edu.in',
    rollNumber: '24IT049',
    branch: 'Information Technology',
    academicYear: '2nd Year',
    hostelOrBlock: 'Girls Hostel B-221',
    bio: 'Tech community lead sharing clean books and hostel electronics.',
  },
  {
    fullName: 'Arjun Deshmukh',
    email: 'arjun.deshmukh@campuscart.edu.in',
    rollNumber: '22CE015',
    branch: 'Civil Engineering',
    academicYear: '4th Year',
    hostelOrBlock: 'Boys Hostel D-115',
    bio: 'Senior civil student selling bicycles, lamps, and engineering drawing tools.',
  },
  {
    fullName: 'Neha Choudhary',
    email: 'neha.choudhary@campuscart.edu.in',
    rollNumber: '25PG008',
    branch: 'Computer Science & Engineering',
    academicYear: 'Postgraduate',
    hostelOrBlock: 'PG Scholar Block 12',
    bio: 'M.Tech AI scholar trading monitors, accessories, and textbooks.',
  },
  {
    fullName: 'Karanvir Singh',
    email: 'karanvir.singh@campuscart.edu.in',
    rollNumber: '23EE052',
    branch: 'Electrical Engineering',
    academicYear: '3rd Year',
    hostelOrBlock: 'Boys Hostel C-105',
    bio: 'Audio gear collector and campus badminton player.',
  },
];

function monthsAgoDate(monthsAgo, dayOffset = 0) {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo);
  d.setDate(Math.max(1, Math.min(27, 12 + dayOffset)));
  return d;
}

async function runSeed() {
  const shouldReset = process.argv.includes('--reset');
  await connectDatabase(env.mongoUri);

  console.log(`Connected to MongoDB (${env.mongoUri})`);

  if (shouldReset) {
    console.log('--reset flag detected: clearing existing collections...');
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      Cart.deleteMany({}),
      Wishlist.deleteMany({}),
      Offer.deleteMany({}),
      Order.deleteMany({}),
      Conversation.deleteMany({}),
      Message.deleteMany({}),
      Review.deleteMany({}),
      Notification.deleteMany({}),
      Report.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);
  }

  // 1. Seed 15 Categories non-destructively
  const categoryMap = new Map();
  for (const catData of DEFAULT_CATEGORIES) {
    const cat = await Category.findOneAndUpdate(
      { slug: catData.slug },
      { $setOnInsert: catData },
      { upsert: true, new: true }
    );
    categoryMap.set(cat.slug, cat);
  }
  console.log(`Categories ready: ${categoryMap.size}`);

  // 2. Seed Demo Administrator (never overwrites existing)
  let admin = await User.findOne({ email: 'admin@campuscart.edu.in' });
  if (!admin) {
    admin = await User.create({
      fullName: 'CampusCart Administrator',
      email: 'admin@campuscart.edu.in',
      rollNumber: 'ADMIN001',
      branch: 'Campus Administration',
      academicYear: 'Administration',
      password: process.env.DEMO_ADMIN_PASSWORD || 'Admin@1234',
      role: 'admin',
      hostelOrBlock: 'Admin Block Room 102',
      bio: 'Official CampusCart marketplace moderator and campus safety administrator.',
    });
  }

  // 3. Seed 15 Student Accounts non-destructively (backdated over 5 months for trends)
  const studentPassword = process.env.DEMO_STUDENT_PASSWORD || 'Student@123';
  const students = [];
  for (let i = 0; i < DEMO_STUDENTS.length; i++) {
    const s = DEMO_STUDENTS[i];
    let existing = await User.findOne({ email: s.email });
    if (!existing) {
      const regMonthOffset = i % 5;
      existing = await User.create({
        ...s,
        password: studentPassword,
        role: 'student',
        createdAt: monthsAgoDate(regMonthOffset, i % 10),
      });
    }
    students.push(existing);
  }
  console.log(`Students ready: ${students.length}, Admin ready: 1`);

  // 4. Seed 60 Products from catalog_data.json non-destructively
  const catalogPath = path.join(__dirname, 'catalog_data.json');
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf-8'));

  const seededProducts = [];
  for (let i = 0; i < catalog.length; i++) {
    const item = catalog[i];
    const demoSlug = `demo-${String(i + 1).padStart(2, '0')}-${createSlug(item.title)}`;
    let product = await Product.findOne({ slug: demoSlug });

    if (!product) {
      const catDoc = categoryMap.get(item.categorySlug);
      // Distribute ownership cleanly across students (Aarav owns items 0, 15, 30, 45; Ananya owns 1, 16, 31, 46...)
      const seller = students[i % students.length];

      // Mark 8 items sold (including 2 owned by Aarav for rich Student Dashboard chart) and 2 reserved
      let status = 'available';
      let stock = 1;
      if ([3, 10, 21, 30, 32, 43, 45, 53].includes(i)) {
        status = 'sold';
        stock = 0;
      } else if ([7, 29].includes(i)) {
        status = 'reserved';
        stock = 0;
      }

      product = await Product.create({
        title: item.title,
        slug: demoSlug,
        description: item.description,
        category: catDoc._id,
        categoryName: catDoc.name,
        seller: seller._id,
        originalPrice: item.originalPrice,
        sellingPrice: item.sellingPrice,
        condition: item.condition,
        brand: item.brand,
        purchaseYear: item.purchaseYear,
        isNegotiable: item.isNegotiable,
        pickupLocation: item.pickupLocation,
        images: [
          {
            url: `/uploads/seed/${item.imageFile}`,
            filename: item.imageFile,
            order: 0,
          },
        ],
        status,
        approvalStatus: 'approved',
        isFeatured: Boolean(item.isFeatured),
        viewCount: 18 + ((i * 13) % 140),
        wishlistCount: (i % 7) + 1,
        stock,
        tags: item.tags || [],
        createdAt: monthsAgoDate(i % 4, i % 14),
      });
    }
    seededProducts.push(product);
  }
  console.log(`Products ready: ${seededProducts.length}`);

  // 5. Seed Sample Orders (6 Completed across past months + 2 Pending/Accepted)
  const sampleOrdersSpec = [
    {
      orderNumber: 'CC-2026-10001',
      productIndex: 3,
      buyerIndex: 0,
      status: 'Completed',
      monthsAgo: 3,
    },
    {
      orderNumber: 'CC-2026-10002',
      productIndex: 10,
      buyerIndex: 1,
      status: 'Completed',
      monthsAgo: 2,
    },
    {
      orderNumber: 'CC-2026-10003',
      productIndex: 21,
      buyerIndex: 0,
      status: 'Completed',
      monthsAgo: 2,
    },
    {
      orderNumber: 'CC-2026-10004',
      productIndex: 32,
      buyerIndex: 3,
      status: 'Completed',
      monthsAgo: 1,
    },
    {
      orderNumber: 'CC-2026-10005',
      productIndex: 43,
      buyerIndex: 2,
      status: 'Completed',
      monthsAgo: 1,
    },
    {
      orderNumber: 'CC-2026-10006',
      productIndex: 53,
      buyerIndex: 4,
      status: 'Completed',
      monthsAgo: 0,
    },
    {
      orderNumber: 'CC-2026-10007',
      productIndex: 7,
      buyerIndex: 0,
      status: 'Ready for Pickup',
      monthsAgo: 0,
    },
    {
      orderNumber: 'CC-2026-10008',
      productIndex: 29,
      buyerIndex: 1,
      status: 'Pending',
      monthsAgo: 0,
    },
    {
      orderNumber: 'CC-2026-10009',
      productIndex: 45,
      buyerIndex: 4,
      status: 'Completed',
      monthsAgo: 2,
    },
    {
      orderNumber: 'CC-2026-10010',
      productIndex: 30,
      buyerIndex: 2,
      status: 'Completed',
      monthsAgo: 1,
    },
  ];

  const createdOrders = [];
  for (const spec of sampleOrdersSpec) {
    let order = await Order.findOne({ orderNumber: spec.orderNumber });
    if (!order) {
      const prod = seededProducts[spec.productIndex];
      const buyer = students[spec.buyerIndex];
      const buyerId =
        buyer._id.toString() === prod.seller.toString()
          ? students[(spec.buyerIndex + 1) % students.length]._id
          : buyer._id;
      const orderDate = monthsAgoDate(spec.monthsAgo, spec.productIndex % 10);

      order = await Order.create({
        orderNumber: spec.orderNumber,
        buyer: buyerId,
        seller: prod.seller,
        items: [
          {
            product: prod._id,
            titleSnapshot: prod.title,
            imageSnapshot: prod.images?.[0]?.url || '',
            originalPrice: prod.originalPrice,
            unitPrice: prod.sellingPrice,
          },
        ],
        totalOriginalAmount: prod.originalPrice,
        totalAmount: prod.sellingPrice,
        discountSavings: Math.max(0, prod.originalPrice - prod.sellingPrice),
        pickupLocation: prod.pickupLocation,
        pickupSlot: '4:30 PM - 5:30 PM',
        paymentMethod: 'Campus Pickup - UPI on Meet',
        status: spec.status,
        completedAt: spec.status === 'Completed' ? orderDate : null,
        statusHistory: [
          { status: 'Pending', note: 'Order placed via CampusCart.', updatedBy: buyerId, updatedAt: orderDate },
          ...(spec.status !== 'Pending'
            ? [{ status: spec.status, note: `Updated to ${spec.status}.`, updatedBy: prod.seller, updatedAt: orderDate }]
            : []),
        ],
        createdAt: orderDate,
      });
    }
    createdOrders.push(order);
  }
  console.log(`Sample orders ready: ${createdOrders.length}`);

  // 6. Seed Sample Verified Reviews on Completed Orders
  const reviewCountExisting = await Review.countDocuments();
  if (reviewCountExisting === 0) {
    const sampleReviews = [
      {
        orderIdx: 0,
        rating: 5,
        title: 'Clean textbook & quick meetup',
        comment: 'Met right at Hostel Gate 1 on time. Pages are spotless and solution booklet was included!',
      },
      {
        orderIdx: 1,
        rating: 5,
        title: 'Works like brand new',
        comment: 'Calculator display is super crisp and battery is fresh. Saved me half the bookstore price.',
      },
      {
        orderIdx: 2,
        rating: 4,
        title: 'Great sound for hostel study',
        comment: 'Headphones pair quickly and ear cushions are genuinely comfortable. Smooth UPI handoff.',
      },
      {
        orderIdx: 3,
        rating: 5,
        title: 'Fast USB transfer speed',
        comment: 'Verified speed at Main Library Steps before paying. Very trustworthy student seller.',
      },
      {
        orderIdx: 4,
        rating: 5,
        title: 'Smooth campus commuter cycle',
        comment: 'Brakes and chain were freshly serviced before pickup. Ready to ride from day one!',
      },
      {
        orderIdx: 5,
        rating: 5,
        title: 'Sealed notebook pack',
        comment: 'Brand new unopened pack just as described. Friendly senior!',
      },
      {
        orderIdx: 8,
        rating: 5,
        title: 'Smooth campus cycle handoff',
        comment: 'Aarav met on time at Hostel Gate 2 and included the steel U-lock!',
      },
    ];

    for (const r of sampleReviews) {
      const ord = createdOrders[r.orderIdx];
      if (!ord) continue;
      await Review.create({
        product: ord.items[0].product,
        order: ord._id,
        reviewer: ord.buyer,
        seller: ord.seller,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
      });
      await recalculateSellerRating(ord.seller);
    }
    console.log(`Sample verified reviews seeded: ${sampleReviews.length}`);
  }

  // 7. Seed Sample Offers (Pending, Countered, Accepted)
  if ((await Offer.countDocuments()) === 0) {
    const p1 = seededProducts[8]; // Casio fx-991EX (owned by student 8)
    const p2 = seededProducts[12]; // MacBook Air M1 (owned by student 12)
    const p3 = seededProducts[28]; // Keychron K2 V2 (owned by student 13)

    await Offer.insertMany([
      {
        product: p1._id,
        buyer: students[0]._id,
        seller: p1.seller,
        proposedPrice: 760,
        message: 'Can pick up today after 5 PM at Main Library Steps.',
        status: 'Countered',
        counterPrice: 820,
        sellerMessage: 'Can do ₹820 since it comes with original slide cover and fresh battery.',
      },
      {
        product: p2._id,
        buyer: students[1]._id,
        seller: p2.seller,
        proposedPrice: 43000,
        message: 'Interested in MacBook M1, happy to inspect battery cycle count in SAC.',
        status: 'Pending',
      },
      {
        product: p3._id,
        buyer: students[0]._id,
        seller: p3.seller,
        proposedPrice: 4600,
        acceptedPrice: 4600,
        message: 'Would love the Keychron K2 for coding labs!',
        sellerMessage: 'Deal! Let us meet near Main Library.',
        status: 'Accepted',
      },
      {
        product: seededProducts[0]._id, // Owned by Aarav (students[0])
        buyer: students[1]._id,
        seller: seededProducts[0].seller,
        proposedPrice: 650,
        message: 'Hey Aarav, can I grab CLRS 4th Ed for ₹650 tomorrow?',
        status: 'Pending',
      },
    ]);
    console.log('Sample negotiation offers seeded: 4');
  }

  // 8. Seed Sample Conversations & Messages
  if ((await Conversation.countDocuments()) === 0) {
    const targetProduct = seededProducts[8];
    const buyer = students[0];
    const sellerId = targetProduct.seller;
    const key = `${[buyer._id.toString(), sellerId.toString()].sort().join('_')}__${targetProduct._id.toString()}`;

    const conv = await Conversation.create({
      participants: [buyer._id, sellerId],
      participantKey: key,
      product: targetProduct._id,
      unreadCounts: new Map([
        [buyer._id.toString(), 1],
        [sellerId.toString(), 0],
      ]),
      lastMessage: {
        text: 'Yes, available! Meet me at Main Library Steps around 5:15 PM.',
        sender: sellerId,
        createdAt: new Date(),
      },
    });

    await Message.insertMany([
      {
        conversation: conv._id,
        sender: buyer._id,
        recipient: sellerId,
        text: 'Hi! Is the Casio fx-991EX ClassWiz still available before tomorrow’s quiz?',
        isRead: true,
        readAt: new Date(),
      },
      {
        conversation: conv._id,
        sender: sellerId,
        recipient: buyer._id,
        text: 'Yes, available! Meet me at Main Library Steps around 5:15 PM.',
        isRead: false,
      },
    ]);
    console.log('Sample conversation and messages seeded.');
  }

  // 9. Seed Sample Wishlist & Cart for primary demo student (Aarav)
  const aarav = students[0];
  if (!(await Wishlist.findOne({ user: aarav._id }))) {
    await Wishlist.create({
      user: aarav._id,
      items: [
        { product: seededProducts[20]._id, priceWhenAdded: seededProducts[20].sellingPrice + 500 },
        { product: seededProducts[42]._id, priceWhenAdded: seededProducts[42].sellingPrice },
        { product: seededProducts[50]._id, priceWhenAdded: seededProducts[50].sellingPrice },
      ],
    });
  }

  if (!(await Cart.findOne({ user: aarav._id }))) {
    await Cart.create({
      user: aarav._id,
      items: [
        { product: seededProducts[1]._id, savedForLater: false },
        { product: seededProducts[31]._id, savedForLater: true },
      ],
    });
  }

  // 10. Seed Sample Notifications, Report, and Activity Logs
  if ((await Notification.countDocuments()) === 0) {
    await Notification.insertMany([
      {
        recipient: aarav._id,
        actor: seededProducts[8].seller,
        type: 'offer_countered',
        title: 'Counteroffer Received',
        message: 'Seller countered with ₹820 for "Casio fx-991EX ClassWiz Scientific Calculator".',
        link: '/offers',
      },
      {
        recipient: aarav._id,
        actor: seededProducts[28].seller,
        type: 'offer_accepted',
        title: 'Offer Accepted!',
        message: 'Your ₹4600 offer for "Keychron K2 V2 Wireless Mechanical Keyboard" was accepted!',
        link: `/products/${seededProducts[28]._id}`,
      },
      {
        recipient: aarav._id,
        actor: seededProducts[7].seller,
        type: 'order_ready',
        title: 'Order Ready for Campus Pickup',
        message: 'Order CC-2026-10007 is ready at Hostel Gate 2 (Girls Hostel).',
        link: `/orders/${createdOrders[6]?._id}`,
      },
      {
        recipient: aarav._id,
        actor: students[1]._id,
        type: 'new_offer',
        title: 'New Price Offer Received',
        message: 'Ananya Verma offered ₹650 for "Introduction to Algorithms (CLRS 4th Ed)".',
        link: '/offers',
      },
    ]);
  }

  if ((await Report.countDocuments()) === 0) {
    await Report.create({
      reporter: students[4]._id,
      targetType: 'product',
      targetId: seededProducts[19]._id,
      product: seededProducts[19]._id,
      reason: 'Counterfeit or Misleading',
      details: 'Please verify original bill screenshot at pickup.',
      status: 'Pending',
    });
  }

  if ((await ActivityLog.countDocuments()) === 0) {
    await ActivityLog.insertMany([
      {
        actor: admin._id,
        actorRole: 'admin',
        action: 'SYSTEM_SEEDED',
        entityType: 'System',
        description: 'CampusCart demo dataset initialized with 15 students and 60 listings.',
      },
      {
        actor: aarav._id,
        actorRole: 'student',
        action: 'ORDER_PLACED',
        entityType: 'Order',
        entityId: createdOrders[6]?._id,
        description: 'Order CC-2026-10007 placed by Aarav Sharma.',
      },
    ]);
  }

  console.log('\nCampusCart seed completed successfully!');
  console.log('Demo Student Login : aarav.sharma@campuscart.edu.in / Student@123');
  console.log('Second Student     : ananya.verma@campuscart.edu.in / Student@123');
  console.log('Demo Admin Login   : admin@campuscart.edu.in / Admin@1234');

  await disconnectDatabase();
}

runSeed().catch(async (err) => {
  console.error('Seed error:', err);
  await disconnectDatabase();
  process.exit(1);
});
