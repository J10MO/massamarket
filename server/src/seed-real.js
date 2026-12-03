// Replace all store products with a curated, real catalogue.
//   node src/seed-real.js            -> wipes products and inserts the real catalogue
//   node src/seed-real.js --keep     -> only insert (keeps existing products)
//
// Each dress has several colours and, for every colour, its own photo, so the
// product page can switch the image when the customer taps a colour.
import 'dotenv/config';
import { query, pool } from './db.js';

const KEEP = process.argv.includes('--keep');

// Verified-real dress/fashion photos from Unsplash. `?w=900&q=80` keeps them crisp but light.
const u = (id) => `https://images.unsplash.com/photo-${id}?w=900&q=80&fit=crop`;

// 27 verified-working Unsplash IDs used to give every colour its own photo.
const P = [
  '1490481651871-ab68de25d43d', '1539109136881-3be0616acf4b', '1515372039744-b8f02a3ae446',
  '1502716119720-b23a93e5fe1b', '1469334031218-e382a71b716b', '1483985988355-763728e1935b',
  '1517841905240-472988babdf9', '1524504388940-b1c1722653e1', '1509631179647-0177331693ae',
  '1496747611176-843222e1e57c', '1495385794356-15371f348c31', '1485230895905-ec40ba36b9bc',
  '1487412720507-e7ab37603c6f', '1515886657613-9f3515b0c78f', '1503342217505-b0a15ec3261c',
  '1529139574466-a303027c1d8b', '1534528741775-53994a69daeb', '1544022613-e87ca75a784a',
  '1551803091-e20673f15770', '1596783074918-c84cb06531ca', '1618354691373-d851c5c3a990',
  '1564257631407-4deb1f99d992', '1595777457583-95e059d581b8', '1566174053879-31528523f8ae',
  '1594633312681-425c7b97ccd1', '1539008835657-9e8e9680c956', '1585487000160-6ebcfceb0d03',
];

// A moving cursor so each colour across the whole catalogue gets a different photo.
let cursor = 0;
const nextPhoto = () => u(P[cursor++ % P.length]);

// Build a colour map from colour names, drawing a distinct photo for each.
const colorsOf = (names) => Object.fromEntries(names.map((c) => [c, nextPhoto()]));

// Curated catalogue (prices in IQD, Iraqi market ranges).
const CATALOGUE = [
  // ---------------------- evening ----------------------
  {
    category: 'evening', name: 'فستان سهرة ساتان بقصة ملكة',
    description: 'فستان سهرة من الساتان الفاخر بقصة ملكة تبرز القوام، مع حزام رفيع وتفاصيل أنيقة تناسب الحفلات والمناسبات الكبرى.',
    price: 165000, old_price: 210000, badge: 'sale',
    sizes: ['XS', 'S', 'M', 'L', 'XL'], rating: 4.8, sold_count: 214, stock: 18, is_featured: true,
    colors: ['عنابي', 'أسود', 'ذهبي'],
  },
  {
    category: 'evening', name: 'فستان سهرة دانتيل مطرز',
    description: 'فستان دانتيل مطرز يدوياً بخيوط ذهبية، بياقة دائرية وقصة انسيابية تمنحك إطلالة فاخرة ومميزة.',
    price: 185000, old_price: null, badge: 'new',
    sizes: ['S', 'M', 'L', 'XL'], rating: 4.7, sold_count: 96, stock: 12, is_featured: true,
    colors: ['أسود', 'كحلي', 'بيج'],
  },
  {
    category: 'evening', name: 'فستان حفلات مخمل طويل',
    description: 'فستان مخمل طويل بقصة مستقيمة وفتحة جانبية، خامة دافئة وفخمة تناسب ليالي الشتاء.',
    price: 140000, old_price: 175000, badge: 'sale',
    sizes: ['S', 'M', 'L', 'XL'], rating: 4.6, sold_count: 131, stock: 9,
    colors: ['أخضر', 'بني', 'أسود'],
  },
  {
    category: 'evening', name: 'فستان سواريه بتفاصيل ترتر',
    description: 'فستان سواريه مطرز بالترتر اللامع، بقصة ضيقة عند الخصر وتنورة تلفت الأنظار.',
    price: 220000, old_price: null, badge: 'hot',
    sizes: ['XS', 'S', 'M', 'L'], rating: 4.9, sold_count: 302, stock: 7, is_featured: true,
    colors: ['ذهبي', 'فضي', 'أسود'],
  },
  {
    category: 'evening', name: 'فستان سهرة شيفون ناعم',
    description: 'فستان شيفون ناعم بطبقات متعددة وقصة مريحة، مثالي للسهرات العائلية والمناسبات.',
    price: 98000, old_price: 120000, badge: 'sale',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'], rating: 4.5, sold_count: 88, stock: 22,
    colors: ['وردي', 'كحلي'],
  },
  {
    category: 'evening', name: 'فستان سهرة ملكي بأكمام طويلة',
    description: 'فستان سهرة بقصة ملكية وأكمام طويلة وأزرار مبطنة، إطلالة راقية تناسب المناسبات الرسمية.',
    price: 175000, old_price: null, badge: 'new',
    sizes: ['S', 'M', 'L', 'XL'], rating: 4.7, sold_count: 67, stock: 11, is_featured: true,
    colors: ['أسود', 'كحلي', 'عنابي'],
  },

  // ---------------------- engagement ----------------------
  {
    category: 'engagement', name: 'فستان خطوبة دانتيل أبيض',
    description: 'فستان خطوبة أبيض من الدانتيل الناعم بتفاصيل زهرية، مثالي ليوم الخطوبة وجلسات التصوير.',
    price: 195000, old_price: null, badge: 'new',
    sizes: ['XS', 'S', 'M', 'L', 'XL'], rating: 4.9, sold_count: 74, stock: 10, is_featured: true,
    colors: ['أبيض', 'أوف وايت', 'وردي فاتح'],
  },
  {
    category: 'engagement', name: 'فستان ملكة تول ناعم',
    description: 'فستان ملكة بطبقات التول الناعم وقصة واسعة، يحوّل إطلالتك إلى حكاية رومانسية.',
    price: 240000, old_price: 280000, badge: 'sale',
    sizes: ['S', 'M', 'L'], rating: 4.8, sold_count: 58, stock: 6,
    colors: ['أبيض', 'بيج'],
  },
  {
    category: 'engagement', name: 'فستان خطوبة قصير أنيق',
    description: 'فستان خطوبة قصير بتفاصيل لؤلؤية وقصة مريحة، خيار عصري لجلسات التصوير والحفلات الصغيرة.',
    price: 110000, old_price: null, badge: null,
    sizes: ['XS', 'S', 'M', 'L'], rating: 4.6, sold_count: 41, stock: 14,
    colors: ['وردي', 'أبيض', 'كحلي'],
  },
  {
    category: 'engagement', name: 'فستان خطوبة ساتان مطرز',
    description: 'فستان خطوبة من الساتان المطرز بحبيبات اللؤلؤ، بقصة أنيقة تبرز جمال الإطلالة.',
    price: 215000, old_price: null, badge: 'hot',
    sizes: ['S', 'M', 'L', 'XL'], rating: 4.8, sold_count: 52, stock: 8, is_featured: true,
    colors: ['أبيض', 'أوف وايت', 'ذهبي'],
  },

  // ---------------------- casual ----------------------
  {
    category: 'casual', name: 'فستان صيفي قطني مزهّر',
    description: 'فستان صيفي قطني بطبعات زهرية، خفيف ومريح للطلعات والسفر في الأجواء الدافئة.',
    price: 35000, old_price: 45000, badge: 'sale',
    sizes: ['S', 'M', 'L', 'XL'], rating: 4.4, sold_count: 260, stock: 40, is_featured: true,
    colors: ['وردي', 'سماوي', 'بني'],
  },
  {
    category: 'casual', name: 'فستان ميدي كاجوال',
    description: 'فستان ميدي بقصة ناعمة وحزام عند الخصر، يناسب العمل والخروج اليومي بسهولة.',
    price: 42000, old_price: null, badge: 'new',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'], rating: 4.5, sold_count: 187, stock: 35,
    colors: ['بيج', 'أسود'],
  },
  {
    category: 'casual', name: 'فستان كتان واسع',
    description: 'فستان كتان بقصة واسعة وأكمام مريحة، خيار يومي مثالي للصيف والربيع.',
    price: 38000, old_price: 48000, badge: 'sale',
    sizes: ['M', 'L', 'XL', 'XXL'], rating: 4.3, sold_count: 143, stock: 28,
    colors: ['أوف وايت', 'زيتي', 'كحلي'],
  },
  {
    category: 'casual', name: 'فستان ماكسي خفيف للمناسبات',
    description: 'فستان ماكسي بقصة انسيابية وخامة خفيفة، مناسب للمناسبات النهارية والخروجات.',
    price: 55000, old_price: null, badge: null,
    sizes: ['S', 'M', 'L', 'XL'], rating: 4.6, sold_count: 119, stock: 21,
    colors: ['أحمر', 'أسود'],
  },
  {
    category: 'casual', name: 'فستان كاجوال بليسيه',
    description: 'فستان بليسيه بقصة مريحة وخامة لا تتجعد، يناسب الدوام والطلعات اليومية.',
    price: 47000, old_price: 58000, badge: 'sale',
    sizes: ['S', 'M', 'L', 'XL'], rating: 4.4, sold_count: 156, stock: 30,
    colors: ['وردي', 'بيج', 'كحلي'],
  },

  // ---------------------- abaya ----------------------
  {
    category: 'abaya', name: 'عباية كريب كلاسيك',
    description: 'عباية كريب كلاسيكية بقصة واسعة وخامة لا تحتاج إلى كي، تناسب الدوام والمناسبات.',
    price: 55000, old_price: 70000, badge: 'sale',
    sizes: ['52', '54', '56', '58', '60'], rating: 4.7, sold_count: 320, stock: 30, is_featured: true,
    colors: ['أسود', 'كحلي', 'بني'],
  },
  {
    category: 'abaya', name: 'عباية مطرزة بشت',
    description: 'عباية بشت مطرزة بخيوط ذهبية على الأكمام، تجمع بين الاحتشام والأناقة.',
    price: 95000, old_price: null, badge: 'new',
    sizes: ['52', '54', '56', '58', '60'], rating: 4.8, sold_count: 156, stock: 16, is_featured: true,
    colors: ['أسود', 'عنابي'],
  },
  {
    category: 'abaya', name: 'عباية مفتوحة عصرية',
    description: 'عباية مفتوحة بقصة عصرية وأزرار لؤلؤية، سهلة التنسيق مع ملابسك اليومية.',
    price: 68000, old_price: 85000, badge: 'sale',
    sizes: ['52', '54', '56', '58'], rating: 4.5, sold_count: 205, stock: 24,
    colors: ['أسود', 'رمادي', 'بني'],
  },
  {
    category: 'abaya', name: 'عباية كلوش ناعمة',
    description: 'عباية كلوش بخامة ناعمة وسهلة الارتداء، تمنحك حركة انسيابية مريحة طوال اليوم.',
    price: 72000, old_price: null, badge: null,
    sizes: ['52', '54', '56', '58', '60'], rating: 4.4, sold_count: 98, stock: 19,
    colors: ['أسود', 'كحلي'],
  },
  {
    category: 'abaya', name: 'عباية كاجوال للدوام',
    description: 'عباية خفيفة بقصة عملية وأكمام مريحة، مثالية للدوام والاستخدام اليومي.',
    price: 45000, old_price: 58000, badge: 'sale',
    sizes: ['52', '54', '56', '58', '60'], rating: 4.3, sold_count: 178, stock: 27,
    colors: ['أسود', 'بني', 'رمادي'],
  },

  // ---------------------- sets ----------------------
  {
    category: 'sets', name: 'طقم بلوزة وتنورة بليسيه',
    description: 'طقم متكامل من بلوزة حريرية وتنورة بليسيه، يمكن ارتداء كل قطعة منفصلة لإطلالات متعددة.',
    price: 65000, old_price: 82000, badge: 'sale',
    sizes: ['S', 'M', 'L', 'XL'], rating: 4.7, sold_count: 142, stock: 17, is_featured: true,
    colors: ['بيج', 'أسود', 'وردي'],
  },
  {
    category: 'sets', name: 'تنورة ميدي بليسيه',
    description: 'تنورة ميدي بليسيه عالية الخصر، خفيفة وواسعة وتناسب التنسيق مع كل القطع.',
    price: 40000, old_price: null, badge: 'new',
    sizes: ['S', 'M', 'L', 'XL'], rating: 4.5, sold_count: 176, stock: 26,
    colors: ['ذهبي', 'أسود'],
  },
  {
    category: 'sets', name: 'طقم ناعم للدوام',
    description: 'طقم أنيق للدوام بقطع مريحة وخامة لا تتجعد، مناسب للاستخدام اليومي.',
    price: 58000, old_price: 72000, badge: 'sale',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'], rating: 4.4, sold_count: 87, stock: 15,
    colors: ['كحلي', 'بيج'],
  },
  {
    category: 'sets', name: 'بلوزة حرير أنيقة',
    description: 'بلوزة حرير ناعمة بقصة فضفاضة، قطعة أساسية تناسب كل التنسيقات الرسمية والكاجوال.',
    price: 30000, old_price: null, badge: null,
    sizes: ['S', 'M', 'L', 'XL'], rating: 4.3, sold_count: 210, stock: 32,
    colors: ['وردي', 'أبيض', 'زيتي'],
  },
  {
    category: 'sets', name: 'طقم رسمي أنيق',
    description: 'طقم رسمي بقصّة عصرية وخامة راقية، إطلالة متكاملة للمناسبات النهارية والدوام.',
    price: 75000, old_price: 92000, badge: 'sale',
    sizes: ['S', 'M', 'L', 'XL'], rating: 4.6, sold_count: 64, stock: 13, is_featured: true,
    colors: ['بيج', 'كحلي', 'أسود'],
  },
];

const main = async () => {
  const { rows: cats } = await query('SELECT id, slug FROM categories');
  const bySlug = Object.fromEntries(cats.map((c) => [c.slug, c.id]));
  const missing = [...new Set(CATALOGUE.map((p) => p.category))].filter((s) => !bySlug[s]);
  if (missing.length) throw new Error(`Unknown categories: ${missing.join(', ')}. Run db:setup first.`);

  if (!KEEP) {
    // Safe for old invoices: order_items keep their own name/price copy.
    await query('UPDATE order_items SET product_id = NULL');
    const del = await query('DELETE FROM products');
    console.log(`Deleted ${del.rowCount} products.`);
  }

  let inserted = 0;
  for (const p of CATALOGUE) {
    const colorImages = colorsOf(p.colors);
    const imageUrl = colorImages[p.colors[0]];
    const extraImages = p.colors.slice(1).map((c) => colorImages[c]);
    const { rowCount } = await query(
      `INSERT INTO products
        (category_id, name, description, price, old_price, image_url, images, source_url,
         sizes, colors, color_images, stock, badge, is_featured, rating, sold_count, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,true)`,
      [
        bySlug[p.category], p.name, p.description, p.price, p.old_price, imageUrl, extraImages,
        null, p.sizes, p.colors, colorImages, p.stock, p.badge, p.is_featured || false,
        p.rating, p.sold_count,
      ]
    );
    inserted += rowCount;
  }

  const { rows } = await query('SELECT count(*)::int AS n FROM products');
  console.log(`Inserted ${inserted} real products. Total: ${rows[0].n}.`);
  await pool.end();
};

main().catch(async (err) => {
  console.error(err.message);
  await pool.end();
  process.exit(1);
});
