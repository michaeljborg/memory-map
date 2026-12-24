import type { PathDate } from "./date-path";

// Made-up dates for trying out the path page at /path?mock=1. Nothing here touches the database.

// [day, title, place, photo count, cover emoji (null = no cover photo)]
type MockRow = [string | null, string, string | null, number, string | null];

const ROWS: MockRow[] = [
  ["2025-01-04", "First coffee", "Corner Café", 2, "☕"],
  ["2025-01-11", "Ice skating", "City Hall Rink", 5, "⛸️"],
  ["2025-01-25", "Ramen night", "Noodle Bar", 1, null],
  ["2025-02-02", "Museum afternoon", "Natural History Museum", 8, "🦕"],
  ["2025-02-14", "Valentine's dinner", "Little Italy", 6, "🌹"],
  ["2025-03-08", "Bookshop crawl", "Old Town", 0, null],
  ["2025-03-22", "Bowling, best of five", "Lucky Lanes", 4, "🎳"],
  ["2025-04-05", "Cherry blossoms", "High Park", 14, "🌸"],
  ["2025-04-19", "Pottery class", "Clay Studio", 7, "🏺"],
  ["2025-04-27", "Farmers market", null, 3, null],
  ["2025-05-03", "Picnic at the lake", "Willow Lake", 9, "🧺"],
  ["2025-05-17", "Botanical garden", "Glass House", 11, "🌷"],
  ["2025-05-31", "Outdoor movie", "Riverside Park", 2, null],
  ["2025-06-07", "Beach day", "Sandy Point", 16, "🏖️"],
  ["2025-06-14", "Mini golf rematch", "Pirate Cove", 4, "⛳"],
  // Two dates on the same day.
  ["2025-06-28", "Pancake breakfast", "Sunny Side Diner", 1, "🥞"],
  ["2025-06-28", "Fireworks from the hill", "Lookout Hill", 5, "🎆"],
  ["2025-07-12", "Weekend camping trip", "Pine Ridge", 22, "🏕️"],
  ["2025-07-19", "Ice cream tour", "Three shops, one winner", 6, "🍦"],
  ["2025-08-02", "Kayaking", "Willow Lake", 10, "🛶"],
  ["2025-08-09", "Summer concert", "Harbour Stage", 7, "🎶"],
  ["2025-08-23", "Stargazing", "North Field", 3, "🌌"],
  ["2025-09-06", "Sushi making", "Our kitchen", 5, "🍣"],
  ["2025-09-20", "Apple picking", "Orchard Farm", 12, "🍎"],
  ["2025-10-04", "Fall colours hike", "Maple Trail", 18, "🍁"],
  ["2025-10-18", "Corn maze", "Orchard Farm", 6, null],
  ["2025-10-31", "Halloween party", "Downtown", 9, "🎃"],
  // No dates in November 2025, to check that a skipped month looks fine.
  ["2025-12-06", "Christmas market", "Distillery Lane", 13, "🎄"],
  ["2025-12-20", "Gingerbread house disaster", "Our kitchen", 8, "🍪"],
  ["2025-12-31", "New Year's Eve", "Rooftop Bar", 10, "🥂"],
  ["2026-01-10", "Snowshoeing", "Pine Ridge", 9, "❄️"],
  ["2026-01-24", "Board game café", "Dice & Slice", 2, null],
  ["2026-02-14", "Valentine's, round two", "The Tiny Bistro", 7, "💐"],
  ["2026-02-21", "Aquarium", "Harbour Aquarium", 15, "🐠"],
  ["2026-03-07", "Jazz night", "Blue Room", 3, "🎷"],
  ["2026-03-21", "First bike ride of spring", "River Path", 5, "🚲"],
  ["2026-04-04", "Easter brunch", "Garden Terrace", 4, null],
  // Long title and place, to check truncation.
  [
    "2026-04-18",
    "The day we got completely lost looking for that one waterfall",
    "Somewhere past the second bridge on the Old Mill Trail",
    21,
    "🏞️",
  ],
  ["2026-05-09", "Food truck festival", "Market Square", 8, "🌮"],
  ["2026-05-23", "Hot air balloons", "Meadow Field", 19, "🎈"],
  ["2026-06-06", "Baseball game", "Section 114", 6, "⚾"],
  ["2026-06-20", "Sunset sail", "Harbour", 12, "⛵"],
  ["2026-07-04", "Road trip to the coast", "Highway 9", 34, "🚗"],
  ["2026-07-05", "Lighthouse and lobster rolls", "Sandy Point", 17, "🦞"],
  ["2026-07-25", "Water park", "Splash Kingdom", 4, null],
  ["2026-08-08", "Meteor shower", "North Field", 2, "🌠"],
  ["2026-08-22", "Vineyard tour", "Stone Hill Winery", 11, "🍇"],
  ["2026-09-12", "Pizza from scratch", "Our kitchen", 5, "🍕"],
  ["2026-09-26", "Horseback riding", "Meadow Stables", 9, "🐴"],
  ["2026-10-10", "Pumpkin patch", "Orchard Farm", 10, "🎃"],
  ["2026-10-24", "Haunted house", "Old Town", 1, null],
  ["2026-11-07", "Theatre night", "Royal Theatre", 3, "🎭"],
  ["2026-11-21", "Hot chocolate and a long walk", "Riverside Park", 4, "🍫"],
  ["2026-12-05", "Tree decorating", "Home", 9, "🎄"],
  ["2026-12-19", "Skating, two years on", "City Hall Rink", 7, "⛸️"],
  // No day set yet.
  [null, "That arcade place", "Pixel Palace", 0, null],
];

const COVER_COLORS = ["#fecdd3", "#fde68a", "#bbf7d0", "#bae6fd", "#ddd6fe", "#fed7aa"];

/** A stand-in cover photo: an emoji on a coloured square. */
function emojiCover(emoji: string, index: number): string {
  const color = COVER_COLORS[index % COVER_COLORS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="${color}"/><text x="40" y="42" font-size="40" text-anchor="middle" dominant-baseline="central">${emoji}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// Newest first, like listEntries().
export const mockDates: PathDate[] = ROWS.map(([dateOn, title, placeName, photoCount, emoji], i) => ({
  id: `mock-${i}`,
  title,
  placeName,
  dateOn,
  photoCount,
  coverUrl: emoji ? emojiCover(emoji, i) : null,
  href: null,
})).reverse();
