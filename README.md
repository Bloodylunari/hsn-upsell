# HSN Upsell Assist Live

Enter any HSN item number and this app searches online via a serverless backend (`api/lookup.js`) using Gemini + Google Search grounding, then returns a 4-pillar QA-compliant upsell script (Compliment, Bundle, 2 Benefits, Urgency).

## Environment Variable Required on Vercel
- `GEMINI_API_KEY` — Your API key from Google AI Studio (`aistudio.google.com`).

## Turn Into an Android APK
Once deployed on Vercel, paste your `https://...vercel.app` link into `https://www.pwabuilder.com` -> Package for Stores -> Android -> Download `.apk`.
