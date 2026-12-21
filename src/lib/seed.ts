import { hashPassword } from "@/lib/auth";
import { DatabaseState, MenuSnapshot, DailyAnalytics } from "@/lib/types";
import { getBaseUrl } from "@/lib/utils";

function generateDailyAnalytics(
  restaurantId: string,
  baseDaily: number,
  qrRatio: number
): DailyAnalytics[] {
  const rows: DailyAnalytics[] = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dayStr = d.toISOString().slice(0, 10);
    // Deterministic wave pattern for realistic weekend spikes
    const weekday = d.getDay();
    const weekendBoost = weekday === 0 || weekday === 5 || weekday === 6 ? 1.38 : 1.0;
    const wave = 0.82 + ((i * 7) % 11) * 0.035;
    const total = Math.round(baseDaily * weekendBoost * wave);
    const unique = Math.round(total * 0.78);
    const qr = Math.round(total * qrRatio);
    rows.push({
      id: `da-${restaurantId}-${dayStr}`,
      restaurant_id: restaurantId,
      day: dayStr,
      total_visits: total,
      unique_visitors: unique,
      qr_visits: qr,
      is_demo: true,
    });
  }
  return rows;
}

export function createSeedDatabase(): DatabaseState {
  const now = new Date().toISOString();
  const baseUrl = getBaseUrl();
  const demoOwnerHash = hashPassword("Demo@1234");
  const adminEmail = process.env.DEMO_ADMIN_EMAIL || "admin@darkfox.in";
  const adminPassword = process.env.DEMO_ADMIN_PASSWORD || "DarkfoxAdmin!2026";
  const adminHash = hashPassword(adminPassword);

  const planFreeId = "10000000-0000-4000-8000-000000000001";
  const planProId = "10000000-0000-4000-8000-000000000002";

  const userCafeBlueId = "20000000-0000-4000-8000-000000000001";
  const userRoyalDhabaId = "20000000-0000-4000-8000-000000000002";
  const userUrbanCoffeeId = "20000000-0000-4000-8000-000000000003";

  const restCafeBlueId = "30000000-0000-4000-8000-000000000001";
  const restRoyalDhabaId = "30000000-0000-4000-8000-000000000002";
  const restUrbanCoffeeId = "30000000-0000-4000-8000-000000000003";

  // Categories
  const cbCat1 = "40000000-0000-4000-8000-000000000001";
  const cbCat2 = "40000000-0000-4000-8000-000000000002";
  const cbCat3 = "40000000-0000-4000-8000-000000000003";
  const cbCat4 = "40000000-0000-4000-8000-000000000004";

  const rdCat1 = "40000000-0000-4000-8000-000000000011";
  const rdCat2 = "40000000-0000-4000-8000-000000000012";
  const rdCat3 = "40000000-0000-4000-8000-000000000013";
  const rdCat4 = "40000000-0000-4000-8000-000000000014";
  const rdCat5 = "40000000-0000-4000-8000-000000000015";
  const rdCat6 = "40000000-0000-4000-8000-000000000016";

  const ucCat1 = "40000000-0000-4000-8000-000000000021";
  const ucCat2 = "40000000-0000-4000-8000-000000000022";
  const ucCat3 = "40000000-0000-4000-8000-000000000023";

  const restaurants: DatabaseState["restaurants"] = [
    {
      id: restCafeBlueId,
      owner_id: userCafeBlueId,
      name: "Cafe Blue",
      slug: "cafe-blue",
      description:
        "Artisanal pour-overs, single-origin espresso, and freshly baked sourdough plates in the heart of Bandra.",
      logo_url: "",
      phone: "+91 98201 44510",
      email: "hello@cafeblue.in",
      address: "14 Chapel Road, Bandra West",
      city: "Mumbai",
      state: "Maharashtra",
      google_maps_url: "https://maps.google.com/?q=Bandra+West+Mumbai",
      opening_hours: "8:00 AM – 11:00 PM",
      instagram_url: "https://instagram.com/cafeblue.in",
      website_url: "https://cafeblue.in",
      status: "active",
      is_published: true,
      has_unpublished_changes: false,
      published_at: now,
      created_at: new Date(Date.now() - 28 * 86400000).toISOString(),
      updated_at: now,
    },
    {
      id: restRoyalDhabaId,
      owner_id: userRoyalDhabaId,
      name: "Royal Dhaba",
      slug: "royal-dhaba",
      description:
        "Slow-simmered North Indian curries, charcoal-fired tandoori kebabs, and hand-rolled breads crafted with heirloom spices.",
      logo_url: "",
      phone: "+91 98112 77890",
      email: "namaste@royaldhaba.in",
      address: "SCO 42, Sector 29 Market",
      city: "Gurugram",
      state: "Haryana",
      google_maps_url: "https://maps.google.com/?q=Sector+29+Gurugram",
      opening_hours: "11:30 AM – 11:45 PM",
      instagram_url: "https://instagram.com/royaldhaba.in",
      website_url: "",
      status: "active",
      is_published: true,
      has_unpublished_changes: false,
      published_at: now,
      created_at: new Date(Date.now() - 19 * 86400000).toISOString(),
      updated_at: now,
    },
    {
      id: restUrbanCoffeeId,
      owner_id: userUrbanCoffeeId,
      name: "Urban Coffee",
      slug: "urban-coffee",
      description:
        "Specialty micro-lot roastery, cold brews, and all-day European brunch bowls.",
      logo_url: "",
      phone: "+91 99001 33219",
      email: "brew@urbancoffee.in",
      address: "100 Feet Road, Indiranagar",
      city: "Bengaluru",
      state: "Karnataka",
      google_maps_url: "https://maps.google.com/?q=Indiranagar+Bengaluru",
      opening_hours: "7:30 AM – 10:30 PM",
      instagram_url: "https://instagram.com/urbancoffee.blr",
      website_url: "https://urbancoffee.in",
      status: "active",
      is_published: true,
      has_unpublished_changes: false,
      published_at: now,
      created_at: new Date(Date.now() - 11 * 86400000).toISOString(),
      updated_at: now,
    },
  ];

  const settings: DatabaseState["restaurant_settings"] = [
    {
      id: "50000000-0000-4000-8000-000000000001",
      restaurant_id: restCafeBlueId,
      theme: "cafe",
      primary_color: "#3E2723",
      secondary_color: "#C8A27A",
      currency_symbol: "₹",
      show_unavailable_items: true,
      updated_at: now,
    },
    {
      id: "50000000-0000-4000-8000-000000000002",
      restaurant_id: restRoyalDhabaId,
      theme: "indian",
      primary_color: "#6B1D1D",
      secondary_color: "#D97706",
      currency_symbol: "₹",
      show_unavailable_items: true,
      updated_at: now,
    },
    {
      id: "50000000-0000-4000-8000-000000000003",
      restaurant_id: restUrbanCoffeeId,
      theme: "cafe",
      primary_color: "#2C1E18",
      secondary_color: "#B08968",
      currency_symbol: "₹",
      show_unavailable_items: true,
      updated_at: now,
    },
  ];

  const categories: DatabaseState["menu_categories"] = [
    // Cafe Blue
    {
      id: cbCat1,
      restaurant_id: restCafeBlueId,
      name: "Signature Espresso & Brews",
      description: "Double-shot specialty Arabica roasted fresh weekly",
      display_order: 1,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: cbCat2,
      restaurant_id: restCafeBlueId,
      name: "All-Day Brunch & Tartines",
      description: "Naturally leavened sourdough & farm-fresh produce",
      display_order: 2,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: cbCat3,
      restaurant_id: restCafeBlueId,
      name: "Artisanal Bakery",
      description: "French butter croissants, danishes & cakes",
      display_order: 3,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: cbCat4,
      restaurant_id: restCafeBlueId,
      name: "Cold Brews & Matcha",
      description: "18-hour steeped cold brews and ceremonial Uji matcha",
      display_order: 4,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    // Royal Dhaba
    {
      id: rdCat1,
      restaurant_id: restRoyalDhabaId,
      name: "Starters",
      description: "Tandoor-charred kebabs and crispy street delicacies",
      display_order: 1,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: rdCat2,
      restaurant_id: restRoyalDhabaId,
      name: "Main Course",
      description: "Rich velvety gravies and slow-cooked dhaba classics",
      display_order: 2,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: rdCat3,
      restaurant_id: restRoyalDhabaId,
      name: "Indian Breads",
      description: "Clay-oven naans, rotis and flaky parathas",
      display_order: 3,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: rdCat4,
      restaurant_id: restRoyalDhabaId,
      name: "Rice & Biryani",
      description: "Aged basmati cooked on dum with saffron & whole spices",
      display_order: 4,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: rdCat5,
      restaurant_id: restRoyalDhabaId,
      name: "Desserts",
      description: "Traditional mithai & warm festive classics",
      display_order: 5,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: rdCat6,
      restaurant_id: restRoyalDhabaId,
      name: "Beverages",
      description: "Churned lassi, masala chai & cooling coolers",
      display_order: 6,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    // Urban Coffee
    {
      id: ucCat1,
      restaurant_id: restUrbanCoffeeId,
      name: "Pour Overs & Espresso",
      description: "Chikmagalur & Ratnagiri Estate single-origin coffees",
      display_order: 1,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: ucCat2,
      restaurant_id: restUrbanCoffeeId,
      name: "Sandwiches & Bowls",
      description: "Hearty cafe plates made to order",
      display_order: 2,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: ucCat3,
      restaurant_id: restUrbanCoffeeId,
      name: "Pastries",
      description: "Baked every morning at 6 AM",
      display_order: 3,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
  ];

  const items: DatabaseState["menu_items"] = [
    // Cafe Blue items
    {
      id: "60000000-0000-4000-8000-000000000001",
      restaurant_id: restCafeBlueId,
      category_id: cbCat1,
      name: "Velvet Cortado",
      description: "Double ristretto balanced with silky micro-foamed whole milk.",
      price_inr: 240,
      image_url:
        "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80",
      is_veg: true,
      is_available: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000002",
      restaurant_id: restCafeBlueId,
      category_id: cbCat1,
      name: "Hazelnut Praline Latte",
      description: "House-roasted Piedmont hazelnut praline folded into double espresso.",
      price_inr: 290,
      image_url:
        "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80",
      is_veg: true,
      is_available: true,
      display_order: 2,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000003",
      restaurant_id: restCafeBlueId,
      category_id: cbCat2,
      name: "Avocado & Poached Egg Sourdough",
      description: "Smashed Hass avocado, chili oil, dukkah, and two organic poached eggs.",
      price_inr: 460,
      image_url:
        "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80",
      is_veg: false,
      is_available: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000004",
      restaurant_id: restCafeBlueId,
      category_id: cbCat2,
      name: "Truffle Mushroom Brioche Melt",
      description: "Wild shiitake & cremini sautéed in thyme butter with aged cheddar.",
      price_inr: 420,
      image_url:
        "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80",
      is_veg: true,
      is_available: true,
      display_order: 2,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000005",
      restaurant_id: restCafeBlueId,
      category_id: cbCat3,
      name: "Pain au Chocolat",
      description: "27-layer laminated French butter pastry filled with 70% dark chocolate.",
      price_inr: 220,
      image_url:
        "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80",
      is_veg: true,
      is_available: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000006",
      restaurant_id: restCafeBlueId,
      category_id: cbCat3,
      name: "Burnt Basque Cheesecake",
      description: "Caramelized crust with a molten Madagascar vanilla center.",
      price_inr: 340,
      image_url:
        "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=800&q=80",
      is_veg: true,
      is_available: true,
      display_order: 2,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000007",
      restaurant_id: restCafeBlueId,
      category_id: cbCat4,
      name: "Orange Zest Cold Brew Tonic",
      description: "18-hour cold brew poured over botanical tonic and charred orange.",
      price_inr: 270,
      image_url:
        "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=800&q=80",
      is_veg: true,
      is_available: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000008",
      restaurant_id: restCafeBlueId,
      category_id: cbCat4,
      name: "Iced Ceremonial Matcha",
      description: "First-harvest Uji matcha whisked over oat milk and ice.",
      price_inr: 310,
      image_url:
        "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=800&q=80",
      is_veg: true,
      is_available: false,
      display_order: 2,
      created_at: now,
      updated_at: now,
    },

    // Royal Dhaba items
    {
      id: "60000000-0000-4000-8000-000000000011",
      restaurant_id: restRoyalDhabaId,
      category_id: rdCat1,
      name: "Paneer Tikka Angara",
      description: "Cottage cheese cubes marinated in hung curd, Kashmiri chili & chargrilled.",
      price_inr: 340,
      image_url:
        "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=800&q=80",
      is_veg: true,
      is_available: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000012",
      restaurant_id: restRoyalDhabaId,
      category_id: rdCat1,
      name: "Amritsari Murgh Tikka",
      description: "Boneless chicken thighs spiced with ajwain, ginger & smoked over coal.",
      price_inr: 410,
      image_url:
        "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=80",
      is_veg: false,
      is_available: true,
      display_order: 2,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000013",
      restaurant_id: restRoyalDhabaId,
      category_id: rdCat2,
      name: "Dal Makhani Royal",
      description: "Black urad lentils simmered 24 hours over charcoal with white butter.",
      price_inr: 360,
      image_url:
        "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
      is_veg: true,
      is_available: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000014",
      restaurant_id: restRoyalDhabaId,
      category_id: rdCat2,
      name: "Old Delhi Butter Chicken",
      description: "Tandoori chicken simmered in a rich tomato-fenugreek makhani gravy.",
      price_inr: 480,
      image_url:
        "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80",
      is_veg: false,
      is_available: true,
      display_order: 2,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000015",
      restaurant_id: restRoyalDhabaId,
      category_id: rdCat3,
      name: "Garlic Butter Naan",
      description: "Crisp tandoor-baked naan brushed with roasted garlic and desi ghee.",
      price_inr: 95,
      image_url:
        "https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=800&q=80",
      is_veg: true,
      is_available: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000016",
      restaurant_id: restRoyalDhabaId,
      category_id: rdCat4,
      name: "Awadhi Dum Biryani",
      description: "Fragrant saffron basmati layered with caramelized onions and mint.",
      price_inr: 440,
      image_url:
        "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
      is_veg: false,
      is_available: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000017",
      restaurant_id: restRoyalDhabaId,
      category_id: rdCat5,
      name: "Saffron Gulab Jamun",
      description: "Warm khoya dumplings soaked in cardamom & rosewater syrup.",
      price_inr: 160,
      image_url:
        "https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?auto=format&fit=crop&w=800&q=80",
      is_veg: true,
      is_available: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000018",
      restaurant_id: restRoyalDhabaId,
      category_id: rdCat6,
      name: "Patiala Mango Lassi",
      description: "Thick clay-pot churned yogurt blended with Alphonso mango pulp.",
      price_inr: 150,
      image_url:
        "https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=800&q=80",
      is_veg: true,
      is_available: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },

    // Urban Coffee items
    {
      id: "60000000-0000-4000-8000-000000000021",
      restaurant_id: restUrbanCoffeeId,
      category_id: ucCat1,
      name: "V60 Single Origin Pour Over",
      description: "Bright floral notes of jasmine, bergamot, and toasted almond.",
      price_inr: 260,
      image_url:
        "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80",
      is_veg: true,
      is_available: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000022",
      restaurant_id: restUrbanCoffeeId,
      category_id: ucCat2,
      name: "Pesto Burrata Panini",
      description: "Fresh basil pesto, creamy burrata, and heirloom tomatoes on ciabatta.",
      price_inr: 430,
      image_url:
        "https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=800&q=80",
      is_veg: true,
      is_available: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000023",
      restaurant_id: restUrbanCoffeeId,
      category_id: ucCat3,
      name: "Almond Frangipane Croissant",
      description: "Twice-baked croissant filled with roasted almond cream.",
      price_inr: 250,
      image_url:
        "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
      is_veg: true,
      is_available: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
  ];

  const banners: DatabaseState["banners"] = [
    {
      id: "70000000-0000-4000-8000-000000000001",
      restaurant_id: restCafeBlueId,
      title: "Morning Roast & Sourdough",
      subtitle: "Freshly pulled single-origin espresso & warm French butter croissants until 11:30 AM.",
      promo_text: "Complimentary cookie with any pour-over",
      image_url:
        "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1400&q=80",
      is_enabled: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: "70000000-0000-4000-8000-000000000002",
      restaurant_id: restRoyalDhabaId,
      title: "Royal Tandoor & Dum Feast",
      subtitle: "Authentic clay-oven kebabs, 24-hour Dal Makhani & saffron dum biryani.",
      promo_text: "Chef's Special Thali available daily",
      image_url:
        "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=1400&q=80",
      is_enabled: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: "70000000-0000-4000-8000-000000000003",
      restaurant_id: restUrbanCoffeeId,
      title: "Indiranagar Roastery Reserve",
      subtitle: "Limited-batch Chikmagalur micro-lot beans brewed fresh to order.",
      promo_text: "15% off take-home coffee bags",
      image_url:
        "https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=1400&q=80",
      is_enabled: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
  ];

  const makeSnapshot = (restId: string): MenuSnapshot => {
    const r = restaurants.find((x) => x.id === restId)!;
    const s = settings.find((x) => x.restaurant_id === restId)!;
    return {
      restaurant: {
        id: r.id,
        name: r.name,
        slug: r.slug,
        description: r.description,
        logo_url: r.logo_url,
        phone: r.phone,
        email: r.email,
        address: r.address,
        city: r.city,
        state: r.state,
        google_maps_url: r.google_maps_url,
        opening_hours: r.opening_hours,
        instagram_url: r.instagram_url,
        website_url: r.website_url,
      },
      settings: {
        theme: s.theme,
        primary_color: s.primary_color,
        secondary_color: s.secondary_color,
        currency_symbol: s.currency_symbol,
        show_unavailable_items: s.show_unavailable_items,
      },
      categories: categories
        .filter((c) => c.restaurant_id === restId && c.is_active)
        .sort((a, b) => a.display_order - b.display_order),
      items: items
        .filter((i) => i.restaurant_id === restId)
        .sort((a, b) => a.display_order - b.display_order),
      banners: banners
        .filter((b) => b.restaurant_id === restId && b.is_enabled)
        .sort((a, b) => a.display_order - b.display_order),
    };
  };

  return {
    users: [
      {
        id: userCafeBlueId,
        email: "cafeblue@darkfox.in",
        full_name: "Aarav Mehta",
        phone: "+91 98201 44510",
        password_hash: demoOwnerHash,
        created_at: restaurants[0].created_at,
        updated_at: now,
      },
      {
        id: userRoyalDhabaId,
        email: "royaldhaba@darkfox.in",
        full_name: "Vikramjit Singh",
        phone: "+91 98112 77890",
        password_hash: demoOwnerHash,
        created_at: restaurants[1].created_at,
        updated_at: now,
      },
      {
        id: userUrbanCoffeeId,
        email: "urbancoffee@darkfox.in",
        full_name: "Ananya Rao",
        phone: "+91 99001 33219",
        password_hash: demoOwnerHash,
        created_at: restaurants[2].created_at,
        updated_at: now,
      },
    ],
    plans: [
      {
        id: planFreeId,
        code: "free",
        name: "Starter Free",
        price_inr: 0,
        features: {
          max_items: 40,
          max_banners: 2,
          ocr_extraction: true,
          advanced_analytics: false,
          custom_colors: true,
        },
        created_at: now,
      },
      {
        id: planProId,
        code: "pro",
        name: "Darkfox Pro",
        price_inr: 999,
        features: {
          max_items: 500,
          max_banners: 10,
          ocr_extraction: true,
          advanced_analytics: true,
          custom_colors: true,
        },
        created_at: now,
      },
    ],
    restaurants,
    restaurant_members: [
      {
        id: "rm-1",
        restaurant_id: restCafeBlueId,
        user_id: userCafeBlueId,
        role: "owner",
        created_at: now,
      },
      {
        id: "rm-2",
        restaurant_id: restRoyalDhabaId,
        user_id: userRoyalDhabaId,
        role: "owner",
        created_at: now,
      },
      {
        id: "rm-3",
        restaurant_id: restUrbanCoffeeId,
        user_id: userUrbanCoffeeId,
        role: "owner",
        created_at: now,
      },
    ],
    restaurant_settings: settings,
    menu_categories: categories,
    menu_items: items,
    banners,
    menu_versions: [
      {
        id: "mv-1",
        restaurant_id: restCafeBlueId,
        version_number: 1,
        snapshot: makeSnapshot(restCafeBlueId),
        published_by: userCafeBlueId,
        created_at: now,
      },
      {
        id: "mv-2",
        restaurant_id: restRoyalDhabaId,
        version_number: 1,
        snapshot: makeSnapshot(restRoyalDhabaId),
        published_by: userRoyalDhabaId,
        created_at: now,
      },
      {
        id: "mv-3",
        restaurant_id: restUrbanCoffeeId,
        version_number: 1,
        snapshot: makeSnapshot(restUrbanCoffeeId),
        published_by: userUrbanCoffeeId,
        created_at: now,
      },
    ],
    menu_uploads: [],
    menu_extraction_jobs: [],
    qr_codes: [
      {
        id: "qr-1",
        restaurant_id: restCafeBlueId,
        target_url: `${baseUrl}/m/cafe-blue`,
        scan_count: 1420,
        created_at: restaurants[0].created_at,
        updated_at: now,
      },
      {
        id: "qr-2",
        restaurant_id: restRoyalDhabaId,
        target_url: `${baseUrl}/m/royal-dhaba`,
        scan_count: 980,
        created_at: restaurants[1].created_at,
        updated_at: now,
      },
      {
        id: "qr-3",
        restaurant_id: restUrbanCoffeeId,
        target_url: `${baseUrl}/m/urban-coffee`,
        scan_count: 745,
        created_at: restaurants[2].created_at,
        updated_at: now,
      },
    ],
    subscriptions: [
      {
        id: "sub-1",
        restaurant_id: restCafeBlueId,
        plan_id: planProId,
        plan_code: "pro",
        status: "active",
        started_at: restaurants[0].created_at,
        renews_at: new Date(Date.now() + 30 * 86400000).toISOString(),
      },
      {
        id: "sub-2",
        restaurant_id: restRoyalDhabaId,
        plan_id: planFreeId,
        plan_code: "free",
        status: "active",
        started_at: restaurants[1].created_at,
        renews_at: null,
      },
      {
        id: "sub-3",
        restaurant_id: restUrbanCoffeeId,
        plan_id: planProId,
        plan_code: "pro",
        status: "active",
        started_at: restaurants[2].created_at,
        renews_at: new Date(Date.now() + 30 * 86400000).toISOString(),
      },
    ],
    menu_visits: [
      {
        id: "vis-1",
        restaurant_id: restCafeBlueId,
        session_id: "demo-sess-1",
        source: "qr",
        device_type: "mobile",
        visited_at: now,
        is_demo: true,
      },
      {
        id: "vis-2",
        restaurant_id: restCafeBlueId,
        session_id: "demo-sess-2",
        source: "qr",
        device_type: "mobile",
        visited_at: now,
        is_demo: true,
      },
      {
        id: "vis-3",
        restaurant_id: restCafeBlueId,
        session_id: "demo-sess-3",
        source: "direct",
        device_type: "desktop",
        visited_at: now,
        is_demo: true,
      },
    ],
    analytics_events: [],
    daily_analytics: [
      ...generateDailyAnalytics(restCafeBlueId, 92, 0.74),
      ...generateDailyAnalytics(restRoyalDhabaId, 64, 0.81),
      ...generateDailyAnalytics(restUrbanCoffeeId, 54, 0.69),
    ],
    item_views: [
      {
        id: "iv-1",
        restaurant_id: restCafeBlueId,
        menu_item_id: "60000000-0000-4000-8000-000000000001",
        view_count: 412,
        last_viewed_at: now,
        is_demo: true,
      },
      {
        id: "iv-2",
        restaurant_id: restCafeBlueId,
        menu_item_id: "60000000-0000-4000-8000-000000000003",
        view_count: 356,
        last_viewed_at: now,
        is_demo: true,
      },
      {
        id: "iv-3",
        restaurant_id: restCafeBlueId,
        menu_item_id: "60000000-0000-4000-8000-000000000006",
        view_count: 289,
        last_viewed_at: now,
        is_demo: true,
      },
      {
        id: "iv-4",
        restaurant_id: restRoyalDhabaId,
        menu_item_id: "60000000-0000-4000-8000-000000000014",
        view_count: 380,
        last_viewed_at: now,
        is_demo: true,
      },
      {
        id: "iv-5",
        restaurant_id: restRoyalDhabaId,
        menu_item_id: "60000000-0000-4000-8000-000000000013",
        view_count: 315,
        last_viewed_at: now,
        is_demo: true,
      },
    ],
    admin_users: [
      {
        id: "90000000-0000-4000-8000-000000000001",
        email: adminEmail,
        full_name: "Darkfox Super Admin",
        role: "super_admin",
        password_hash: adminHash,
        created_at: now,
      },
    ],
    audit_logs: [
      {
        id: "al-1",
        actor_id: "90000000-0000-4000-8000-000000000001",
        actor_type: "system",
        actor_email: adminEmail,
        action: "seed.initialized",
        target_type: "platform",
        target_id: "darkfox",
        details: { message: "Initialized demo restaurants (Cafe Blue, Royal Dhaba, Urban Coffee)" },
        created_at: now,
      },
    ],
    ai_usage_logs: [
      {
        id: "ai-log-1",
        restaurant_id: restCafeBlueId,
        restaurant_name: "Cafe Blue",
        restaurant_slug: "cafe-blue",
        user_id: userCafeBlueId,
        user_email: "cafeblue@darkfox.in",
        feature: "ai_menu_design",
        provider: "demo",
        prompt_or_input: "Warm coastal Bandra specialty coffee & sourdough brunch aesthetic",
        output_summary: "Theme: Cafe Style (#3E2723 / #C8A27A) + Hero Banner",
        status: "completed",
        units: 1,
        created_at: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
      },
      {
        id: "ai-log-2",
        restaurant_id: restRoyalDhabaId,
        restaurant_name: "Royal Dhaba",
        restaurant_slug: "royal-dhaba",
        user_id: userRoyalDhabaId,
        user_email: "royaldhaba@darkfox.in",
        feature: "ai_menu_ocr",
        provider: "demo",
        prompt_or_input: "2 menu card pages (tandoor-page1.jpg, curries-page2.jpg)",
        output_summary: "Extracted 5 menu items into editable draft",
        status: "completed",
        units: 5,
        created_at: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
      },
    ],
  };
}
