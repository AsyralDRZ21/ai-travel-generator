const User = require('../models/User');
const { generateWithFallback, parseJsonFromAI } = require('../utils/geminiHelper');

exports.getRecommendations = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const travelStyles = user.preferences?.travelStyles || [];
    const styleString = travelStyles.length > 0 ? travelStyles.join(', ') : 'general tourist attractions';

    if (!process.env.GEMINI_API_KEY && !process.env.GROQ_API_KEY) {
      return res.status(500).json({ message: 'AI API key is not configured' });
    }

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

    if (!Array.isArray(recommendations) || recommendations.length === 0) {
      throw new Error('AI returned an invalid recommendation format');
    }

    res.status(200).json({ recommendations });
  } catch (error) {
    console.error('Gemini Recommendation Error:', error);
    const isBusy = /429|503|quota|overloaded|high demand|RESOURCE_EXHAUSTED|UNAVAILABLE/i.test(error.message || '');
    res.status(isBusy ? 503 : 500).json({
      message: isBusy
        ? 'AI recommendation engine is temporarily busy. Please try again in a few moments.'
        : 'Server error generating recommendations',
      error: error.message
    });
  }
};
