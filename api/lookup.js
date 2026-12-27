// Vercel Serverless Function: looks up an HSN item number online via Gemini + Google Search
// and returns a 4-pillar QA-compliant upsell card (Compliment, Bundle, 2 Benefits, Urgency).
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const rawItem = (req.query?.item || "").toString().trim();
  if (!rawItem) {
    return res.status(400).json({ error: "Please provide an HSN item number." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "GEMINI_API_KEY is not set yet in Vercel Environment Variables.",
    });
  }

  const prompt = `
You are an HSN Order Service upsell coach.
Search online for HSN item number "${rawItem}" on hsn.com or the web to identify what the product is, its category, and its approximate price/features.
Then recommend the single best realistic paired upsell (accessory, protection plan, refill, or matching item) and write a natural, easy-to-read live call script.

The script MUST include all 4 HSN QA compliance pillars:
1. Compliment the customer's choice of the main item.
2. Offer to bundle the upsell with today's main order.
3. Mention exactly 2 clear, short benefits of the upsell.
4. Create polite urgency (limited stock, Today's Special, protection only available at checkout, or save separate shipping).

Return ONLY valid JSON (no markdown, no explanation) in this exact shape:
{
  "itemNumber": "${rawItem}",
  "mainItem": "Exact product name found online",
  "category": "Kitchen | Beauty | Electronics | Home | Fashion | Jewelry | Health",
  "badge": "Live Lookup",
  "upsellName": "Best paired add-on or protection plan",
  "upsellPrice": "$XX.XX (or 'Special Add-On' if unknown)",
  "benefits": [
    "Short benefit 1 (under 14 words)",
    "Short benefit 2 (under 14 words)"
  ],
  "script": "Natural 2-3 sentence spoken script containing compliment, bundle, 2 benefits, and urgency.",
  "objections": {
    "expensive": "Polite 1-2 sentence reply if customer says too expensive",
    "notNow": "Polite 1-2 sentence reply if customer says not right now",
    "alreadyHave": "Polite 1-2 sentence reply if customer says already have one"
  }
}
`;

  try {
    const endpoint =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" +
      encodeURIComponent(apiKey);

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        tools: [{ google_search: {} }],
        generationConfig: {
          temperature: 0.4,
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({
        error: "Gemini API error. Check your API key or quota.",
        details: errText.slice(0, 300),
      });
    }

    const data = await response.json();
    const rawText =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("")
        .trim() || "";

    if (!rawText) {
      return res.status(502).json({ error: "No response received from AI lookup." });
    }

    // Strip optional markdown code fences before parsing JSON
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      const match = cleaned.match(/\{[\s\S]*\}/);
      if (!match) {
        return res.status(502).json({
          error: "Could not read item details. Try searching again.",
        });
      }
      parsed = JSON.parse(match[0]);
    }

    return res.status(200).json({
      ...parsed,
      itemNumber: parsed.itemNumber || rawItem,
      benefits: Array.isArray(parsed.benefits)
        ? parsed.benefits.slice(0, 2)
        : [
            "Pairs directly with today's main item.",
            "Adds extra value and convenience to your order.",
          ],
      badge: parsed.badge || "Live Lookup",
    });
  } catch (err) {
    return res.status(500).json({
      error: "Live lookup failed. Please try again.",
      details: err.message,
    });
  }
}
