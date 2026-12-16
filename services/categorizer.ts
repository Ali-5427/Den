export const CATEGORIES = [
  "Work & Business",
  "Receipts",
  "Conversations",
  "Travel & Places",
  "Products",
  "Ideas & Inspiration",
  "Others",
] as const;

export type CategoryName = (typeof CATEGORIES)[number];

const RULES: Array<{ category: CategoryName; keywords: string[] }> = [
  {
    category: "Receipts",
    keywords: [
      "receipt",
      "invoice",
      "transaction",
      "payment",
      "paid",
      "order id",
      "order #",
      "total",
      "subtotal",
      "tax",
      "upi",
      "card ending",
      "billed",
      "amount",
    ],
  },
  {
    category: "Work & Business",
    keywords: [
      "meeting",
      "project",
      "deadline",
      "task",
      "roadmap",
      "sprint",
      "okr",
      "kpi",
      "agenda",
      "client",
      "proposal",
      "revenue",
      "startup",
      "saas",
      "deck",
    ],
  },
  {
    category: "Conversations",
    keywords: [
      "chat",
      "message",
      "whatsapp",
      "telegram",
      "slack",
      "discord",
      "replied",
      "typing",
      "dm",
      "sent you",
      "unread",
      "conversation",
    ],
  },
  {
    category: "Travel & Places",
    keywords: [
      "flight",
      "hotel",
      "booking",
      "boarding pass",
      "gate",
      "terminal",
      "check-in",
      "address",
      "directions",
      "maps",
      "airport",
      "itinerary",
      "train",
      "pnr",
    ],
  },
  {
    category: "Products",
    keywords: [
      "price",
      "add to cart",
      "buy now",
      "shopping",
      "checkout",
      "discount",
      "off",
      "shipping",
      "in stock",
      "wishlist",
      "amazon",
      "flipkart",
      "product",
    ],
  },
  {
    category: "Ideas & Inspiration",
    keywords: [
      "idea",
      "inspiration",
      "quote",
      "design",
      "typography",
      "layout",
      "ui",
      "ux",
      "palette",
      "bookmark",
      "thread",
      "notes",
      "principle",
    ],
  },
];

export function categorizeText(text: string): CategoryName {
  const lower = (text || "").toLowerCase();
  if (!lower.trim()) return "Others";

  let bestCategory: CategoryName = "Others";
  let bestScore = 0;

  for (const rule of RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (lower.includes(kw)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestCategory = rule.category;
    }
  }

  return bestCategory;
}
