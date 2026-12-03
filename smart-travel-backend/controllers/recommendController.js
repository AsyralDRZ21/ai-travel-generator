const User = require('../models/User');
const { generateWithFallback, parseJsonFromAI } = require('../utils/geminiHelper');

const CURATED_DESTINATIONS = [
  {
    destination: 'Kyoto, Japan',
    countryCode: 'JP',
    styles: ['cultural', 'historical', 'foodie', 'photography', 'spiritual'],
    description: 'Japan’s cultural capital blends centuries-old wooden temples, bamboo forests, and tranquil geisha districts. Savor authentic kaiseki dining and matcha treats while exploring timeless UNESCO heritage sites.',
    bestTimeToVisit: 'March to May or October to November',
    topAttractions: ['Fushimi Inari Shrine', 'Arashiyama Bamboo Grove', 'Kinkaku-ji Golden Pavilion']
  },
  {
    destination: 'Queenstown, New Zealand',
    countryCode: 'NZ',
    styles: ['adventure', 'nature', 'roadtrip', 'photography', 'wildlife'],
    description: 'Surrounded by the dramatic Southern Alps and Lake Wakatipu, Queenstown is the world’s premier hub for outdoor thrills and scenic drives. Enjoy glacier hikes, bungee jumping, and pristine alpine landscapes.',
    bestTimeToVisit: 'December to February or June to August',
    topAttractions: ['Milford Sound Cruise', 'Skyline Queenstown', 'Lake Wakatipu & Remarkables']
  },
  {
    destination: 'Istanbul, Turkey',
    countryCode: 'TR',
    styles: ['historical', 'cultural', 'foodie', 'shopping', 'spiritual'],
    description: 'Straddling Europe and Asia across the Bosphorus, Istanbul offers awe-inspiring Ottoman mosques, bustling bazaars, and rich culinary traditions. It seamlessly unites deep Islamic heritage with vibrant street life.',
    bestTimeToVisit: 'April to May or September to November',
    topAttractions: ['Hagia Sophia & Blue Mosque', 'Grand Bazaar', 'Bosphorus Strait Cruise']
  },
  {
    destination: 'Ubud (Bali), Indonesia',
    countryCode: 'ID',
    styles: ['relaxation', 'wellness', 'nature', 'spiritual', 'romantic', 'budget'],
    description: 'Nestled among emerald rice terraces and lush tropical valleys, Ubud is a sanctuary for rest, spa retreats, and mindful escapes. Affordable boutique villas and serene waterfalls make recharging effortless.',
    bestTimeToVisit: 'April to October',
    topAttractions: ['Tegallalang Rice Terraces', 'Sacred Monkey Forest', 'Tirta Empul Water Temple']
  },
  {
    destination: 'Seoul, South Korea',
    countryCode: 'KR',
    styles: ['urban', 'shopping', 'foodie', 'nightlife', 'cultural', 'family'],
    description: 'A dazzling metropolis where futuristic neon skylines and K-culture meet grand Joseon-era palaces. From late-night street markets in Myeongdong to trendy cafes in Hongdae, the city never slows down.',
    bestTimeToVisit: 'April to June or September to November',
    topAttractions: ['Gyeongbokgung Palace', 'Myeongdong Shopping Street', 'N Seoul Tower']
  },
  {
    destination: 'Marrakesh, Morocco',
    countryCode: 'MA',
    styles: ['cultural', 'adventure', 'photography', 'shopping', 'backpacking'],
    description: 'Step into a sensory tapestry of terracotta medinas, ornate Moorish courtyards, and vibrant souks beneath the Atlas Mountains. Ideal for travelers seeking exotic architecture, desert excursions, and bold flavors.',
    bestTimeToVisit: 'March to May or September to November',
    topAttractions: ['Jemaa el-Fnaa Square', 'Jardin Majorelle', 'Bahia Palace']
  },
  {
    destination: 'Interlaken, Switzerland',
    countryCode: 'CH',
    styles: ['nature', 'luxury', 'romantic', 'roadtrip', 'adventure'],
    description: 'Framed by crystal-clear glacial lakes and snow-capped peaks, Interlaken delivers postcard-perfect Swiss alpine luxury. Ride scenic panoramic trains up to Jungfraujoch or relax in lakeside spa resorts.',
    bestTimeToVisit: 'June to September or December to March',
    topAttractions: ['Jungfraujoch Top of Europe', 'Harder Kulm Viewpoint', 'Lake Brienz Cruise']
  },
  {
    destination: 'Chiang Mai, Thailand',
    countryCode: 'TH',
    styles: ['backpacking', 'budget', 'foodie', 'wildlife', 'spiritual', 'nature'],
    description: 'Surrounded by misty northern mountains, Chiang Mai offers ethical elephant sanctuaries, night bazaars, and cozy cafes at backpacker-friendly prices. Its relaxed pace and rich heritage make it easy to fall in love with.',
    bestTimeToVisit: 'November to February',
    topAttractions: ['Doi Suthep Temple', 'Chiang Mai Night Bazaar', 'Ethical Elephant Sanctuary']
  },
  {
    destination: 'Singapore',
    countryCode: 'SG',
    styles: ['family', 'urban', 'foodie', 'shopping', 'luxury'],
    description: 'A clean, ultra-modern garden city packed with world-class family attractions, hawker centers, and futuristic botanical domes. Safe, walkable, and rich in halal dining, it is effortless for every traveler.',
    bestTimeToVisit: 'February to April or July to September',
    topAttractions: ['Gardens by the Bay', 'Marina Bay Sands SkyPark', 'Sentosa Island & Universal Studios']
  },
  {
    destination: 'Santorini, Greece',
    countryCode: 'GR',
    styles: ['romantic', 'relaxation', 'luxury', 'photography', 'wellness'],
    description: 'Famous for whitewashed cliffside villages overlooking the deep blue Aegean Sea, Santorini is built for unforgettable sunsets and serene luxury. Enjoy cliffside dining, volcanic beaches, and boutique cave suites.',
    bestTimeToVisit: 'May to June or September to October',
    topAttractions: ['Oia Sunset Caldera', 'Fira Cliffside Walk', 'Red Beach & Boat Tour']
  },
  {
    destination: 'Serengeti & Zanzibar, Tanzania',
    countryCode: 'TZ',
    styles: ['wildlife', 'adventure', 'nature', 'photography', 'luxury'],
    description: 'Witness the awe-inspiring Great Migration on classic savanna safaris before unwinding on Zanzibar’s turquoise Indian Ocean shores. An unmatched blend of thrilling wildlife encounters and coastal serenity.',
    bestTimeToVisit: 'June to October',
    topAttractions: ['Serengeti National Park Safari', 'Ngorongoro Crater', 'Stone Town & Nungwi Beach']
  },
  {
    destination: 'Reykjavik & Golden Circle, Iceland',
    countryCode: 'IS',
    styles: ['roadtrip', 'nature', 'photography', 'adventure', 'wellness'],
    description: 'An epic self-drive wonderland of geothermal lagoons, thundering waterfalls, black-sand beaches, and dancing Northern Lights. Perfect for road-trippers chasing dramatic volcanic scenery.',
    bestTimeToVisit: 'June to August or September to March (Aurora)',
    topAttractions: ['Blue Lagoon Geothermal Spa', 'Gullfoss Waterfall & Geysir', 'Reynisfjara Black Sand Beach']
  }
];

function getCuratedRecommendations(travelStyles) {
  const normalized = (travelStyles || []).map(s => String(s).toLowerCase().trim());
  const styleLabel = normalized.length > 0 ? normalized.join(', ') : 'diverse global travel';

  const scored = CURATED_DESTINATIONS.map(item => {
    const overlap = item.styles.filter(s => normalized.includes(s)).length;
    return { item, overlap };
  });

  scored.sort((a, b) => b.overlap - a.overlap);

  return scored.slice(0, 6).map(({ item }) => ({
    destination: item.destination,
    countryCode: item.countryCode,
    description: item.description,
    matchReason: `Matches your travel style: ${styleLabel}`,
    bestTimeToVisit: item.bestTimeToVisit,
    topAttractions: item.topAttractions
  }));
}

exports.getRecommendations = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const travelStyles = user.preferences?.travelStyles || [];
    const styleString = travelStyles.length > 0 ? travelStyles.join(', ') : 'general tourist attractions';

    if (process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY) {
      try {
        const prompt = `Act as an expert travel agent. 
The user is interested in these travel styles: ${styleString}.
Recommend 6 strictly unique, diverse, and amazing destinations around the world that perfectly match these interests (no duplicate cities or countries). Make sure they span different continents/regions.

Respond EXACTLY with a JSON array of 6 objects containing details for each destination.
Format requirements:
[
  {
    "destination": "City, Country",
    "countryCode": "2-letter ISO country code (e.g., JP for Japan, MY for Malaysia, FR for France)",
    "description": "A captivating 2-sentence description of why it fits the user's interests.",
    "matchReason": "Why it matches: ${styleString}",
    "bestTimeToVisit": "e.g., Spring or Fall",
    "topAttractions": ["Attraction 1", "Attraction 2", "Attraction 3"]
  }
]

Do NOT include any markdown code blocks, do NOT write \`\`\`json, just return the raw JSON array.`;

        const text = await generateWithFallback(prompt);
        const recommendations = parseJsonFromAI(text, 'array');

        if (Array.isArray(recommendations) && recommendations.length > 0) {
          return res.status(200).json({ recommendations });
        }
      } catch (aiErr) {
        console.warn('AI Recommendation unavailable, using profile-matched curated fallback:', aiErr.message?.substring(0, 100));
      }
    }

    // Resilient profile-matched fallback so Recommender never fails during live demos
    const fallbackRecommendations = getCuratedRecommendations(travelStyles);
    return res.status(200).json({ recommendations: fallbackRecommendations });
  } catch (error) {
    console.error('Recommendation Error:', error);
    res.status(500).json({
      message: 'Server error generating recommendations',
      error: error.message
    });
  }
};
