// Finds a high-quality food/beverage image URL for any dish name:
// 1. Curated instant high-res food/drink photography map
// 2. Live Wikipedia/Wikimedia Commons image search (free, no key needed)
// 3. AI-generated food photography fallback URL

const CURATED_FOOD_IMAGES: Array<{ keywords: string[]; url: string }> = [
  {
    keywords: ["fanta", "mirinda", "orange soda", "orange juice"],
    url: "https://images.unsplash.com/photo-1624517452488-04869289c4ca?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["coca cola", "coke", "pepsi", "thums up", "cola", "sprite", "limca", "7up", "cold drink", "soft drink", "soda"],
    url: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["water", "mineral water", "bisleri", "packaged water"],
    url: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["paneer tikka", "paneer", "cottage cheese"],
    url: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["butter chicken", "chicken tikka", "murgh", "chicken curry", "kadai chicken", "tandoori chicken"],
    url: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["dal makhani", "dal tadka", "dal fry", "lentil"],
    url: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["biryani", "pulao", "rice", "jeera rice"],
    url: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["naan", "roti", "paratha", "kulcha", "chapati", "bhakri"],
    url: "https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["dosa", "masala dosa", "uttapam"],
    url: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["idli", "vada", "sambar"],
    url: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["samosa", "kachori", "pakora", "bhaji", "chaat", "pani puri"],
    url: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["pizza", "margherita"],
    url: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["burger", "cheeseburger"],
    url: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["pasta", "penne", "spaghetti", "alfredo", "arrabbiata"],
    url: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["noodles", "hakka", "chowmein", "ramen"],
    url: "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["momos", "dumpling", "dimsum"],
    url: "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["sandwich", "panini", "toast", "tartine", "brioche"],
    url: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["coffee", "espresso", "latte", "cappuccino", "cortado", "americano", "mocha", "cold brew"],
    url: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["chai", "tea", "masala chai", "green tea"],
    url: "https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["lassi", "milkshake", "shake", "smoothie", "buttermilk", "chaas"],
    url: "https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["gulab jamun", "rasmalai", "jalebi", "kheer", "halwa", "mithai"],
    url: "https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["cake", "cheesecake", "brownie", "pastry", "croissant", "tiramisu", "dessert"],
    url: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["ice cream", "gelato", "sundae"],
    url: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["soup", "manchow", "tomato soup"],
    url: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["salad", "bowl"],
    url: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80",
  },
  {
    keywords: ["fries", "french fries", "wedges"],
    url: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80",
  },
];

function matchCuratedImage(dishName: string, categoryName: string): string | null {
  const hay = `${dishName} ${categoryName}`.toLowerCase();
  for (const entry of CURATED_FOOD_IMAGES) {
    if (entry.keywords.some((kw) => hay.includes(kw))) {
      return entry.url;
    }
  }
  return null;
}

async function searchWikipediaImage(dishName: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const cleanQuery = dishName.replace(/[^a-zA-Z0-9\s]/g, " ").trim();
    const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      cleanQuery
    )}&gsrlimit=2&prop=pageimages&piprop=thumbnail&pithumbsize=600&format=json&origin=*`;

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      query?: { pages?: Record<string, { thumbnail?: { source?: string } }> };
    };
    const pages = Object.values(data.query?.pages || {});
    for (const p of pages) {
      if (p.thumbnail?.source) {
        return p.thumbnail.source;
      }
    }
    return null;
  } catch {
    return null;
  }
}

function buildGeneratedFoodImageUrl(dishName: string, categoryName: string): string {
  const prompt = `appetizing restaurant food photography of ${dishName}, ${categoryName}, high resolution, warm natural lighting`;
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(
    prompt
  )}?width=600&height=600&nologo=true`;
}

export async function findOrGenerateFoodImage(
  dishName: string,
  categoryName: string
): Promise<string> {
  const curated = matchCuratedImage(dishName, categoryName);
  if (curated) return curated;

  const wiki = await searchWikipediaImage(dishName);
  if (wiki) return wiki;

  return buildGeneratedFoodImageUrl(dishName, categoryName);
}

export function ensureStandardPriceINR(
  dishName: string,
  categoryName: string,
  rawPrice: number
): number {
  if (Number.isFinite(rawPrice) && rawPrice > 0) {
    return Math.round(rawPrice * 100) / 100;
  }
  const hay = `${dishName} ${categoryName}`.toLowerCase();
  if (/water|bisleri|aquafina|kinley/.test(hay)) return 20;
  if (/fanta|coke|coca|pepsi|sprite|thums|limca|maaza|slice|mirinda|7up|soda|cold drink|soft drink/.test(hay)) {
    return 40;
  }
  if (/lassi|chaas|buttermilk|tea|chai|coffee/.test(hay)) return 60;
  if (/shake|smoothie|mocktail|mojito|juice/.test(hay)) return 120;
  if (/naan|roti|chapati|paratha|kulcha|bread/.test(hay)) return 60;
  if (/dessert|gulab|ice cream|brownie|cake|sweet/.test(hay)) return 120;
  return 180;
}
