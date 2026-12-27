// Vercel Serverless Function: Free live HSN item lookup using Tavily (search) + Gemini (script).
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

const rawInput = (req.query?.item || "").toString().trim();
  if (!rawInput) {
    return res.status(400).json({ error: "Please provide an HSN item number." });
  }
  const digitsOnly = rawInput.replace(/[^0-9]/g, "");
  const rawItem =
    digitsOnly.length === 6
      ? `${digitsOnly.slice(0, 3)}-${digitsOnly.slice(3)}`
      : rawInput;

  const tavilyKey = process.env.TAVILY_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  if (!tavilyKey) {
    return res.status(500).json({
      error: "TAVILY_API_KEY is not set yet in Vercel Environment Variables.",
    });
  }
  if (!geminiKey) {
    return res.status(500).json({
      error: "GEMINI_API_KEY is not set yet in Vercel Environment Variables.",
    });
  }

  try {
    // Step 1: Search the web for the HSN item number using Tavily (free tier).
    const searchRes = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
        api_key: tavilyKey,
        query: `"${rawItem}"`,
        include_domains: ["hsn.com"],
        search_depth: "advanced",
        max_results: 5,
      }),
    });

    if (!searchRes.ok) {
      const errText = await searchRes.text();
      return res.status(searchRes.status).json({
        error: "Tavily search error. Check your TAVILY_API_KEY.",
        details: errText.slice(0, 250),
      });
    }

    const searchData = await searchRes.json();
    const results = searchData?.results || [];
    const contextText = results
      .map((r, i) => `${i + 1}. ${r.title}\n${r.content}\nURL: ${r.url}`)
      .join("\n\n");

    // Step 2: Use Gemini (text-only, free tier) to build the 4-pillar upsell script.
    const prompt = `
You are an HSN Order Service upsell coach.
Using these web search results for HSN item number "${rawItem}", identify the product name, category, and key features.

Search Results:
${contextText || "No exact search results found; infer politely from the item query if possible."}

Then recommend the single best realistic paired upsell (accessory, protection plan, refill, or matching item) and write a natural live call script.

The script MUST include all 4 HSN QA compliance pillars:
1. Compliment the customer's choice of the main item.
2. Offer to bundle the upsell with today's main order.
3. Mention exactly 2 clear, short benefits of the upsell.
4. Create polite urgency (limited stock, Today's Special, protection only available at checkout, or popular item that sells out quickly).

STRICT COMPLIANCE RULES (avoid false promises):
- Mention "free shipping" or a specific discount percentage ONLY if it is explicitly stated in the Search Results above for that exact item. Otherwise, do NOT mention free shipping or discounts.
- Mention the FlexPay amount and number of payments ONLY if it is explicitly stated in the Search Results above. Never guess or invent a FlexPay amount.
- NEVER claim items "ship together", "arrive in the same box", or "save separate shipping".
- NEVER invent delivery dates, prices, or stock counts not shown in the Search Results.

Return ONLY valid JSON (no markdown, no explanation):
{
  "itemNumber": "${rawItem}",
  "mainItem": "Exact product name found in search results",
  "category": "Kitchen | Beauty | Electronics | Home | Fashion | Jewelry | Health",
  "badge": "Live Lookup",
  "upsellName": "Best paired add-on or protection plan",
  "upsellPrice": "$XX.XX (or 'Special Add-On' if unknown)",
  "benefits": [
    "Short benefit 1 (under 14 words)",
    "Short benefit 2 (under 14 words)"
  ],
  "script": "Natural 2-3 sentence spoken script with compliment, bundle, 2 benefits, and urgency.",
  "objections": {
    "expensive": "Polite 1-2 sentence reply if customer says too expensive",
    "notNow": "Polite 1-2 sentence reply if customer says not right now",
    "alreadyHave": "Polite 1-2 sentence reply if customer says already have one"
  }
}
`;

    const endpoint =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" +
      encodeURIComponent(geminiKey);

    const geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4 },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return res.status(geminiRes.status).json({
        error: "Gemini API error. Check your GEMINI_API_KEY.",
        details: errText.slice(0, 250),
      });
    }

    const geminiData = await geminiRes.json();
    const rawText =
      geminiData?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("")
        .trim() || "";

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
