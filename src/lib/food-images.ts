// Finds a UNIQUE, strictly food/beverage-verified image URL for every menu item:
// 1. Live Wikipedia search WITH food/drink context + strict food-description verification
//    (rejects ceremonies, weddings, places, people, movies, etc.)
// 2. Multi-variation curated food/drink photography pools (never reusing the same URL twice)
// 3. Dish-specific AI food/beverage photography with explicit "only food/drink, no people/ceremony" prompt

const CURATED_POOLS: Array<{ keywords: string[]; urls: string[] }> = [
  {
    keywords: ["fanta", "mirinda", "orange soda", "orange juice"],
    urls: [
      "https://images.unsplash.com/photo-1624517452488-04869289c4ca?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["coca cola", "coke"],
    urls: [
      "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["sprite", "limca", "7up", "lemon soda", "fresh lime"],
    urls: [
      "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["water", "mineral water", "bisleri", "packaged water"],
    urls: [
      "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1560023907-5f339617ea30?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["biryani", "pulao"],
    urls: [
      "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1642821373181-696a54913e93?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["paneer"],
    urls: [
      "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["butter chicken", "chicken tikka", "murgh", "chicken curry", "kadai chicken", "tandoori chicken"],
    urls: [
      "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["dal makhani", "dal tadka", "dal fry", "lentil"],
    urls: [
      "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["naan", "roti", "paratha", "kulcha", "chapati"],
    urls: [
      "https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["coffee", "espresso", "latte", "cappuccino", "cortado", "americano", "mocha"],
    urls: [
      "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["pizza", "margherita"],
    urls: [
      "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["burger", "cheeseburger"],
    urls: [
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80",
    ],
  },
];

const FOOD_OR_DRINK_TERMS =
  /\b(dish|food|cuisine|meal|curry|rice|biryani|bread|flatbread|snack|dessert|sweet|pastry|cake|beverage|drink|soft drink|soda|cola|juice|tea|coffee|soup|salad|appetizer|starter|stew|roast|kebab|tikka|masala|dal|lentil|noodle|pasta|pizza|burger|sandwich|ice cream|milkshake|lassi|indian|mughlai|chinese|italian)\b/i;

const NON_FOOD_BLOCKLIST =
  /\b(ceremony|wedding|marriage|ritual|festival|tradition|temple|mosque|church|politician|actor|actress|singer|film|movie|album|song|river|mountain|district|village|state|dynasty|king|queen|emperor|war|battle|cricket|football)\b/i;

function isBeverageItem(dishName: string, categoryName: string): boolean {
  return /\b(drink|beverage|soda|cola|fanta|coke|pepsi|sprite|thums up|thumbs up|limca|maaza|mirinda|7up|water|juice|shake|lassi|chaas|coffee|tea|chai|mocktail|mojito|cooler)\b/i.test(
    `${dishName} ${categoryName}`
  );
}

async function searchVerifiedWikipediaFoodImage(
  dishName: string,
  categoryName: string
): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const cleanQuery = dishName.replace(/[^a-zA-Z0-9\s]/g, " ").trim();
    const suffix = isBeverageItem(dishName, categoryName)
      ? "drink OR beverage OR soda"
      : "dish OR food OR cuisine";
    const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      `${cleanQuery} ${suffix}`
    )}&gsrlimit=3&prop=pageimages|description&piprop=thumbnail&pithumbsize=600&format=json&origin=*`;

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            description?: string;
            thumbnail?: { source?: string };
          }
        >;
      };
    };
    const pages = Object.values(data.query?.pages || {});
    for (const p of pages) {
      if (!p.thumbnail?.source) continue;
      const meta = `${p.title || ""} ${p.description || ""}`;
      if (NON_FOOD_BLOCKLIST.test(meta)) continue;
      if (FOOD_OR_DRINK_TERMS.test(meta)) {
        return p.thumbnail.source;
      }
    }
    return null;
  } catch {
    return null;
  }
}

function pickUnusedCuratedUrl(
  dishName: string,
  categoryName: string,
  usedUrls: Set<string>
): string | null {
  const hay = `${dishName} ${categoryName}`.toLowerCase();
  for (const pool of CURATED_POOLS) {
    if (pool.keywords.some((kw) => hay.includes(kw))) {
      for (const url of pool.urls) {
        if (!usedUrls.has(url)) {
          return url;
        }
      }
    }
  }
  return null;
}

function buildGeneratedFoodImageUrl(
  dishName: string,
  categoryName: string,
  seed: number
): string {
  const prompt = isBeverageItem(dishName, categoryName)
    ? `commercial beverage photography of chilled ${dishName} cold drink in a glass with ice cubes and bottle on a restaurant table, crisp focus, studio lighting, only beverage`
    : `close-up restaurant food photography of ${dishName} (${categoryName}) dish plated in a serving bowl on a dining table, appetizing, warm lighting, only food, no people`;

  return `https://image.pollinations.ai/prompt/${encodeURIComponent(
    prompt
  )}?width=600&height=600&seed=${seed}&nologo=true`;
}

export async function enrichMenuItemsWithUniqueImages<
  T extends { name: string; category_name: string; image_url?: string }
>(items: T[]): Promise<T[]> {
  const usedUrls = new Set<string>();

  // 1. Fetch strictly food/beverage-verified Wikipedia images in parallel
  const wikiResults = await Promise.all(
    items.map((item) =>
      searchVerifiedWikipediaFoodImage(item.name, item.category_name)
    )
  );

  // 2. Assign unique images sequentially so no two items share the same URL
  return items.map((item, idx) => {
    let chosen: string | null = null;

    if (item.image_url && !usedUrls.has(item.image_url)) {
      chosen = item.image_url;
    }

    if (!chosen && wikiResults[idx] && !usedUrls.has(wikiResults[idx]!)) {
      chosen = wikiResults[idx]!;
    }

    if (!chosen) {
      chosen = pickUnusedCuratedUrl(item.name, item.category_name, usedUrls);
    }

    if (!chosen) {
      chosen = buildGeneratedFoodImageUrl(
        item.name,
        item.category_name,
        idx + 101
      );
    }

    usedUrls.add(chosen);
    return { ...item, image_url: chosen };
  });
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
  if (/fanta|coke|coca|pepsi|sprite|thums|thumbs|limca|maaza|slice|mirinda|7up|soda|cold drink|soft drink/.test(hay)) {
    return 40;
  }
  if (/lassi|chaas|buttermilk|tea|chai|coffee/.test(hay)) return 60;
  if (/shake|smoothie|mocktail|mojito|juice/.test(hay)) return 120;
  if (/naan|roti|chapati|paratha|kulcha|bread/.test(hay)) return 60;
  if (/dessert|gulab|ice cream|brownie|cake|sweet/.test(hay)) return 120;
  return 180;
}
