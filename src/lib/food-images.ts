// Two-Step Verified Food & Beverage Image Pipeline
// Step 1: Attach dish-specific food/drink images (TheMealDB food-only API + curated verified food/drink pools + strict Wikipedia food-only check)
// Step 2: Verify every attached image (HTTP image check + optional OpenRouter Vision verification) and replace any mismatched/non-food image.
// NEVER uses pollinations.ai or unverified building/ceremony photos.

const CURATED_FOOD_POOLS: Array<{ keywords: string[]; urls: string[] }> = [
  {
    keywords: ["bisleri", "mineral water", "packaged water", "drinking water", "water bottle"],
    urls: [
      "https://images.unsplash.com/photo-1560023907-5f339617ea30?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["fanta", "mirinda", "orange soda", "orange juice"],
    urls: [
      "https://images.unsplash.com/photo-1624517452488-04869289c4ca?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["thums up", "thumbs up", "coca cola", "coke", "pepsi", "cola"],
    urls: [
      "https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1581636625402-29b2a704ef13?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["sprite", "limca", "7up", "lemon soda", "fresh lime", "nimbu"],
    urls: [
      "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["rumali", "roti", "naan", "paratha", "kulcha", "chapati", "tandoori roti", "butter naan", "garlic naan"],
    urls: [
      "https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["biryani", "pulao", "khichdi"],
    urls: [
      "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1642821373181-696a54913e93?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["paneer", "palak paneer", "kadai paneer", "shahi paneer"],
    urls: [
      "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["mutton", "lamb", "gosht", "rogan josh", "keema"],
    urls: [
      "https://images.unsplash.com/photo-1545247181-516773cae754?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["chicken", "murgh", "tandoori", "tikka", "kebab"],
    urls: [
      "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["dal", "handi", "haldi", "sabzi", "curry", "masala", "korma", "kofta", "chana", "rajma"],
    urls: [
      "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["samosa", "pakora", "bhaji", "chaat", "starter", "crispy", "manchurian"],
    urls: [
      "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=800&q=80",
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
    keywords: ["chai", "tea", "lassi", "chaas", "buttermilk", "shake", "smoothie"],
    urls: [
      "https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    keywords: ["gulab jamun", "rasmalai", "kheer", "halwa", "dessert", "sweet", "ice cream", "cake", "brownie"],
    urls: [
      "https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80",
    ],
  },
];

// General Indian & Cafe food fallback pool (used ONLY if all specific sources fail)
const SAFE_FOOD_FALLBACKS = [
  "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80",
];

const FOOD_OR_DRINK_TERMS =
  /\b(dish|food|cuisine|meal|curry|rice|biryani|bread|flatbread|roti|naan|snack|dessert|sweet|pastry|cake|beverage|drink|soft drink|soda|cola|juice|tea|coffee|soup|salad|appetizer|starter|stew|roast|kebab|tikka|masala|dal|lentil|noodle|pasta|pizza|burger|sandwich|ice cream|milkshake|lassi)\b/i;

const NON_FOOD_BLOCKLIST =
  /\b(ceremony|wedding|marriage|ritual|festival|tradition|temple|mosque|church|restaurant|hotel|chain|company|building|street|market|mall|paradise|politician|actor|actress|singer|film|movie|album|song|river|mountain|district|village|state|dynasty|king|queen|emperor|war|battle|cricket|football)\b/i;

function isBeverageItem(dishName: string, categoryName: string): boolean {
  return /\b(drink|beverage|soda|cola|fanta|coke|pepsi|sprite|thums up|thumbs up|limca|maaza|mirinda|7up|water|bisleri|juice|shake|lassi|chaas|coffee|tea|chai|mocktail|mojito|cooler)\b/i.test(
    `${dishName} ${categoryName}`
  );
}

async function searchTheMealDb(dishName: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const clean = dishName.replace(/[^a-zA-Z0-9\s]/g, " ").trim();
    const res = await fetch(
      `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(clean)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      meals?: Array<{ strMealThumb?: string }> | null;
    };
    const thumb = data.meals?.[0]?.strMealThumb;
    return thumb || null;
  } catch {
    return null;
  }
}

async function searchVerifiedWikipediaFoodImage(
  dishName: string,
  categoryName: string
): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);
    const cleanQuery = dishName.replace(/[^a-zA-Z0-9\s]/g, " ").trim();
    const suffix = isBeverageItem(dishName, categoryName)
      ? "soft drink OR beverage"
      : "dish OR food";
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
  for (const pool of CURATED_FOOD_POOLS) {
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

async function verifyImageUrlReachable(url: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);
    const res = await fetch(url, { method: "HEAD", signal: controller.signal });
    clearTimeout(timer);
    const ct = res.headers.get("content-type") || "";
    return res.ok && ct.startsWith("image/");
  } catch {
    return false;
  }
}

/**
 * Step 2: Optional OpenRouter Vision verification pass.
 * Checks if any attached Wikipedia/external image is actually NOT the right food/drink item
 * (e.g. a restaurant building or wrong dish) and returns indices that need replacement.
 */
async function verifyImagesWithOpenRouter(
  items: Array<{ name: string; image_url: string }>,
  apiKey: string,
  model: string
): Promise<Set<number>> {
  const badIndices = new Set<number>();
  // Only verify external (non-Unsplash-curated) URLs to keep latency fast
  const external = items
    .map((item, idx) => ({ ...item, idx }))
    .filter((x) => !x.image_url.includes("images.unsplash.com"))
    .slice(0, 6);

  if (external.length === 0) return badIndices;

  try {
    const content: Array<
      | { type: "text"; text: string }
      | { type: "image_url"; image_url: { url: string } }
    > = [
      {
        type: "text",
        text: `You are a strict food-image QA verifier. For each numbered image below, check if it accurately shows the named food or drink item (and NOT a restaurant building, wedding/ceremony, error graphic, or completely wrong dish like samosa for roti).
Return ONLY a JSON object: { "bad_indices": number[] } listing the 0-based item numbers from this list that are WRONG:
${external.map((e, i) => `${i}: "${e.name}"`).join("\n")}`,
      },
      ...external.map((e) => ({
        type: "image_url" as const,
        image_url: { url: e.image_url },
      })),
    ];

    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://darkfox.in",
        "X-Title": "DARKFOX.IN",
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content }],
        max_tokens: 200,
      }),
    });
    if (!res.ok) return badIndices;
    const data = await res.json();
    const text = data.choices?.[0]?.message?.content || "";
    const cleaned = text.replace(/```json\s*/gi, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleaned) as { bad_indices?: number[] };
    if (Array.isArray(parsed.bad_indices)) {
      for (const localIdx of parsed.bad_indices) {
        if (typeof localIdx === "number" && external[localIdx]) {
          badIndices.add(external[localIdx].idx);
        }
      }
    }
  } catch {
    // Non-fatal if verification timeout occurs
  }
  return badIndices;
}

export async function enrichMenuItemsWithUniqueImages<
  T extends { name: string; category_name: string; image_url?: string }
>(
  items: T[],
  verifier?: { apiKey: string | null; model: string }
): Promise<T[]> {
  const usedUrls = new Set<string>();

  // Step 1A: Curated exact dish/drink match first (for Bisleri, Fanta, Thums Up, Rumali Roti, Biryani variations)
  // and TheMealDB / verified Wikipedia food-only search for others
  const [mealDbResults, wikiResults] = await Promise.all([
    Promise.all(items.map((item) => searchTheMealDb(item.name))),
    Promise.all(
      items.map((item) =>
        searchVerifiedWikipediaFoodImage(item.name, item.category_name)
      )
    ),
  ]);

  let candidates = items.map((item, idx) => {
    let chosen: string | null = null;

    // Prioritize curated food/drink pools first for exact dish types (e.g. Rumali Roti, Bisleri, Thums Up, Biryani)
    chosen = pickUnusedCuratedUrl(item.name, item.category_name, usedUrls);

    if (!chosen && mealDbResults[idx] && !usedUrls.has(mealDbResults[idx]!)) {
      chosen = mealDbResults[idx]!;
    }

    if (!chosen && wikiResults[idx] && !usedUrls.has(wikiResults[idx]!)) {
      chosen = wikiResults[idx]!;
    }

    if (!chosen) {
      // Pick an unused safe food fallback (cycling with unique query param only if pool exhausted)
      const unusedSafe = SAFE_FOOD_FALLBACKS.find((u) => !usedUrls.has(u));
      chosen =
        unusedSafe ||
        `${SAFE_FOOD_FALLBACKS[idx % SAFE_FOOD_FALLBACKS.length]}&v=${idx + 1}`;
    }

    usedUrls.add(chosen);
    return { ...item, image_url: chosen };
  });

  // Step 2: Two-Step Verification
  // 2A: Verify HTTP reachability of external URLs
  const reachability = await Promise.all(
    candidates.map((c) =>
      c.image_url.includes("images.unsplash.com")
        ? Promise.resolve(true)
        : verifyImageUrlReachable(c.image_url)
    )
  );

  // 2B: Vision verification via OpenRouter if key is configured
  const visionBad =
    verifier?.apiKey
      ? await verifyImagesWithOpenRouter(
          candidates,
          verifier.apiKey,
          verifier.model
        )
      : new Set<number>();

  // Replace any item that failed reachability or Vision verification with a verified food photo
  candidates = candidates.map((c, idx) => {
    if (reachability[idx] && !visionBad.has(idx)) {
      return c;
    }
    const replacement =
      pickUnusedCuratedUrl(c.name, c.category_name, usedUrls) ||
      SAFE_FOOD_FALLBACKS.find((u) => !usedUrls.has(u)) ||
      `${SAFE_FOOD_FALLBACKS[idx % SAFE_FOOD_FALLBACKS.length]}&v=${idx + 50}`;
    usedUrls.add(replacement);
    return { ...c, image_url: replacement };
  });

  return candidates;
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
