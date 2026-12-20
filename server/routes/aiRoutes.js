const express = require('express');
const { protect, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

const buildFallbackDescription = (title, location, numericPrice, keywords) => {
  const priceText = numericPrice
    ? `₹${numericPrice.toLocaleString('en-IN')}/month`
    : 'a competitive monthly rent';

  const templates = [
    `Welcome to ${title}, a well-kept residence in ${location} priced at ${priceText}. Highlighted by ${keywords}, the home offers a comfortable layout and easy access to everyday essentials. Reach out to schedule a viewing and make this space yours.`,
    `Make your next move to ${location} with ${title}, available now for ${priceText}. Standout features include ${keywords}, giving you a practical yet inviting place to call home. Perfect for renters who value both convenience and comfort.`,
    `Step into effortless living at ${title} in the heart of ${location}. Offered at ${priceText}, this property brings together ${keywords} in a bright, welcoming setting. Ideal for individuals or families looking for a hassle-free rental.`,
    `Now available in ${location}: ${title}, listed at ${priceText}. Designed for modern day-to-day living, it comes equipped with ${keywords} and sits conveniently close to local shops and transit. Enquire today to lock in a visit.`,
    `${title} delivers a great balance of comfort and location in ${location} for ${priceText}. With ${keywords}, it provides everything you need for a relaxed, well-connected lifestyle. Send a rental request to get in touch with the owner.`,
    `Looking for a fresh start in ${location}? ${title} is ready to welcome you at ${priceText}, featuring ${keywords} to make daily living easy and enjoyable. Clean, thoughtfully laid out, and ready for move-in.`,
  ];

  return templates[Math.floor(Math.random() * templates.length)];
};

router.post('/generate-description', protect, authorizeRoles('Landlord'), async (req, res) => {
  const { title, location, price, keywords } = req.body;
  if (!keywords || !keywords.trim()) {
    return res
      .status(400)
      .json({ message: 'Please provide keywords for description generation' });
  }

  const cleanTitle = title?.trim() || 'Apartment';
  const cleanLocation = location?.trim() || 'Prime location';
  const cleanKeywords = keywords.trim();
  const numericPrice = price !== undefined && !Number.isNaN(Number(price)) ? Number(price) : null;

  try {
    const styles = [
      'warm and welcoming',
      'crisp and modern',
      'practical and family-friendly',
      'upscale and refined',
    ];
    const pickedStyle = styles[Math.floor(Math.random() * styles.length)];

    const prompt = `Write a unique, ${pickedStyle} apartment rental listing description (3 to 4 sentences) for the following property:
Title: ${cleanTitle}
Location: ${cleanLocation}
Monthly Rent: ${numericPrice ? `₹${numericPrice.toLocaleString('en-IN')}` : 'N/A'}
Key Features / Keywords: ${cleanKeywords}

Vary your opening sentence and avoid generic clichés like "Discover" or "blends everyday comfort". Do not use markdown bullet points or emojis. Return only the description text.`;

    // Fallback when no API key is set
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
      return res.json({
        description: buildFallbackDescription(cleanTitle, cleanLocation, numericPrice, cleanKeywords),
        source: 'template-fallback',
      });
    }

    const apiRes = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.9,
          },
        }),
      }
    );

    const data = await apiRes.json();
    if (!apiRes.ok) {
      throw new Error(data.error?.message || 'Failed to generate description from Gemini API');
    }

    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!generatedText) {
      throw new Error('No description returned from AI model');
    }

    res.json({ description: generatedText, source: 'gemini-2.5-flash' });
  } catch (error) {
    console.error('Gemini API error, using fallback:', error.message);
    return res.json({
      description: buildFallbackDescription(cleanTitle, cleanLocation, numericPrice, cleanKeywords),
      source: 'template-fallback',
    });
  }
});

module.exports = router;