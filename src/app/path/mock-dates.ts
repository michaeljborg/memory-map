import type { PathDate } from "./date-path";

// Made-up dates for trying out the path page at /path?mock=1. Nothing here touches the database.

// [day, title, place, photo count, photo emoji (null = no photos)]
type MockRow = [string | null, string, string | null, number, string | null];

const ROWS: MockRow[] = [
  ["2025-01-04", "First coffee", "Corner Café", 2, "☕"],
  ["2025-01-11", "Ice skating", "City Hall Rink", 5, "⛸️"],
  ["2025-01-25", "Ramen night", "Noodle Bar", 0, null],
  ["2025-02-02", "Museum afternoon", "Natural History Museum", 8, "🦕"],
  ["2025-02-14", "Valentine's dinner", "Little Italy", 6, "🌹"],
  ["2025-03-08", "Bookshop crawl", "Old Town", 0, null],
  ["2025-03-22", "Bowling, best of five", "Lucky Lanes", 4, "🎳"],
  ["2025-04-05", "Cherry blossoms", "High Park", 14, "🌸"],
  ["2025-04-19", "Pottery class", "Clay Studio", 7, "🏺"],
  ["2025-04-27", "Farmers market", null, 0, null],
  ["2025-05-03", "Picnic at the lake", "Willow Lake", 9, "🧺"],
  ["2025-05-17", "Botanical garden", "Glass House", 11, "🌷"],
  ["2025-05-31", "Outdoor movie", "Riverside Park", 0, null],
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
  ["2025-10-18", "Corn maze", "Orchard Farm", 0, null],
  ["2025-10-31", "Halloween party", "Downtown", 9, "🎃"],
  // No dates in November 2025, to check that a skipped month looks fine.
  ["2025-12-06", "Christmas market", "Distillery Lane", 13, "🎄"],
  ["2025-12-20", "Gingerbread house disaster", "Our kitchen", 8, "🍪"],
  ["2025-12-31", "New Year's Eve", "Rooftop Bar", 10, "🥂"],
  ["2026-01-10", "Snowshoeing", "Pine Ridge", 9, "❄️"],
  ["2026-01-24", "Board game café", "Dice & Slice", 0, null],
  ["2026-02-14", "Valentine's, round two", "The Tiny Bistro", 7, "💐"],
  ["2026-02-21", "Aquarium", "Harbour Aquarium", 15, "🐠"],
  ["2026-03-07", "Jazz night", "Blue Room", 3, "🎷"],
  ["2026-03-21", "First bike ride of spring", "River Path", 5, "🚲"],
  ["2026-04-04", "Easter brunch", "Garden Terrace", 0, null],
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
  ["2026-07-25", "Water park", "Splash Kingdom", 0, null],
  ["2026-08-08", "Meteor shower", "North Field", 2, "🌠"],
  ["2026-08-22", "Vineyard tour", "Stone Hill Winery", 11, "🍇"],
  ["2026-09-12", "Pizza from scratch", "Our kitchen", 5, "🍕"],
  ["2026-09-26", "Horseback riding", "Meadow Stables", 9, "🐴"],
  ["2026-10-10", "Pumpkin patch", "Orchard Farm", 10, "🎃"],
  ["2026-10-24", "Haunted house", "Old Town", 0, null],
  ["2026-11-07", "Theatre night", "Royal Theatre", 3, "🎭"],
  ["2026-11-21", "Hot chocolate and a long walk", "Riverside Park", 4, "🍫"],
  ["2026-12-05", "Tree decorating", "Home", 9, "🎄"],
  ["2026-12-19", "Skating, two years on", "City Hall Rink", 7, "⛸️"],
  // No day set yet.
  [null, "That arcade place", "Pixel Palace", 0, null],
];

const PHOTO_COLORS = ["#fecdd3", "#fde68a", "#bbf7d0", "#bae6fd", "#ddd6fe", "#fed7aa"];

// By title. Dates that aren't listed have no description.
const DESCRIPTIONS: Record<string, string> = {
  "First coffee": "Two hours went by before we noticed.",
  "Ice skating": "Fell twice. Laughed about it all the way home.",
  "Ramen night": "Extra egg, extra noodles, no regrets.",
  "Museum afternoon": "Spent most of it under the dinosaurs.",
  "Valentine's dinner": "Candles, tiramisu and a very patient waiter.",
  "Bowling, best of five": "It came down to the very last frame.",
  "Cherry blossoms": "Got there at sunrise to beat the crowds.",
  "Pottery class": "One bowl survived. One became an ashtray.",
  "Farmers market": "Came for bread, left with six kinds of jam.",
  "Picnic at the lake": "The ducks got more of the sandwiches than we did.",
  "Botanical garden": "Hid from the rain with the orchids.",
  "Beach day": "Forgot the sunscreen. Remembered the snacks.",
  "Mini golf rematch": "The windmill hole is still unfair.",
  "Fireworks from the hill": "Best view in town and nobody else knew.",
  "Weekend camping trip": "The tent took an hour. The s'mores took five minutes.",
  "Ice cream tour": "Pistachio won by a landslide.",
  "Kayaking": "Went in circles until we worked out the steering.",
  "Summer concert": "Danced through the whole encore.",
  "Stargazing": "Saw three shooting stars and one very lost raccoon.",
  "Sushi making": "Ugly rolls, great dinner.",
  "Apple picking": "Pie for a week.",
  "Fall colours hike": "Stopped every ten steps for another photo.",
  "Halloween party": "Salt and pepper. Nobody guessed it.",
  "Christmas market": "Hot cider and a wooden ornament for the tree.",
  "Gingerbread house disaster": "The roof lasted nine seconds.",
  "New Year's Eve": "Counted down with strangers on the roof.",
  "Snowshoeing": "Fresh snow and not another person in sight.",
  "Valentine's, round two": "Same dessert, better table.",
  "Aquarium": "Stood in the jellyfish room for half an hour.",
  "Jazz night": "Stayed for both sets.",
  "First bike ride of spring": "Muddy, windy and perfect.",
  "Food truck festival": "Split everything so we could try it all.",
  "Hot air balloons": "Up at 4 a.m. and worth every minute.",
  "Sunset sail": "The whole sky went pink.",
  "Road trip to the coast": "Windows down, terrible singing.",
  "Lighthouse and lobster rolls": "Climbed 172 steps, then earned lunch.",
  "Meteor shower": "Blankets, a thermos and a very stiff neck.",
  "Vineyard tour": "We still can't taste the hints of leather.",
  "Pizza from scratch": "Flour on everything, including the ceiling.",
  "Horseback riding": "Mine only wanted to eat grass.",
  "Pumpkin patch": "Took home the lumpiest one they had.",
  "Theatre night": "Front row by accident.",
  "Hot chocolate and a long walk": "Talked until the street lights came on.",
  "Tree decorating": "The star is crooked and it's staying that way.",
  "Skating, two years on": "Only one fall between us this time.",
  "The day we got completely lost looking for that one waterfall":
    "Three wrong turns, one closed bridge and no phone signal, but we found it in the end and had it all to ourselves. Next time we bring a map, more water and better shoes.",
};

const CAPTIONS = ["My favourite one", null, "Look at that face", "Right before it rained", null];

/** A stand-in photo: an emoji on a coloured square, with the photo's number in the corner. */
function emojiPhoto(emoji: string, number: number, colorIndex: number): string {
  const color = PHOTO_COLORS[colorIndex % PHOTO_COLORS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 80 80"><rect width="80" height="80" fill="${color}"/><text x="40" y="42" font-size="40" text-anchor="middle" dominant-baseline="central">${emoji}</text><text x="6" y="12" font-size="8">${number}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// Newest first, like listEntries().
export const mockDates: PathDate[] = ROWS.map(([dateOn, title, placeName, photoCount, emoji], i) => ({
  id: `mock-${i}`,
  title,
  placeName,
  dateOn,
  description: DESCRIPTIONS[title] ?? null,
  photoCount,
  photos: emoji
    ? Array.from({ length: photoCount }, (_, n) => ({
        url: emojiPhoto(emoji, n + 1, i + n),
        caption: CAPTIONS[n] ?? null,
      }))
    : [],
  href: null,
})).reverse();
