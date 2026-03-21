import Groq from 'groq-sdk';
import { env } from '../config/env';

const groq = new Groq({ apiKey: env.GROQ_API_KEY });

export const llmService = {
    /**
     * Translates content into a single target language
     */
    async translateHerbContent(content: any, targetLang: string) {
        const langNames: Record<string, string> = {
            te: 'Telugu',
            hi: 'Hindi',
            ta: 'Tamil',
            ml: 'Malayalam'
        };

        const targetLangName = langNames[targetLang] || targetLang;

        const prompt = `You are a professional medical and Ayurvedic translator. Translate the following herb data into ${targetLangName} (language code: ${targetLang}).

Mandatory Instructions:
1. Return a single JSON object for the language "${targetLang}".
2. Translate EVERY one of these 22 fields:
   - description (string)
   - benefits (array of strings)
   - uses (array of strings)
   - indications (array of strings)
   - healthBenefitGroups (array of objects {groupName, detail})
   - precautions (array of strings)
   - contraindications (array of strings)
   - storageInstructions (array of strings)
   - englishName (string)
   - family (string)
   - taste (array of strings)
   - guna (array of strings)
   - energy (string)
   - vipaka (string)
   - dosha (array of strings)
   - dosage (string)
   - activeCompounds (array of strings)
   - botanicalName (string)
   - sanskritName (string)
   - geographicOrigin (string)
   - otherNames (array of strings)
   - dosageForms (array of objects {form, amount})
3. Do NOT skip any fields. If a field is missing in the source, return an empty string or empty array as appropriate.
4. For technical Ayurvedic terms (Rasa, Guna, Virya, Vipaka), provide accurate local equivalents.
5. For botanicalName, provide the scientific name (usually Latin) but you can include the local script transliteration if helpful.
6. Return ONLY the JSON object. Do not include any introductory or concluding text.

Source Content (JSON):
${JSON.stringify(content, null, 2)}

Example Output Structure:
{
  "description": "...",
  "benefits": ["...", "..."],
  ... (all 22 fields)
}`;

        const completion = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [
                { role: 'system', content: 'You are a professional translator. Return only valid JSON.' },
                { role: 'user', content: prompt }
            ],
            response_format: { type: 'json_object' }
        });

        const result = JSON.parse(completion.choices[0]?.message?.content || '{}');
        return result;
    },

    /**
     * Generates herb details from product name.
     * NOTE: pubmedLinks are intentionally omitted here — they are fetched
     * from the real PubMed API by the adminAiController after this call.
     */
    async generateHerbDetails(productName: string) {
        const prompt = `You are an Ayurvedic expert. Provide detailed Ayurvedic and botanical information for "${productName}" in JSON format.

Instructions:
- taste: choose from Sweet, Sour, Salty, Pungent, Bitter, Astringent
- guna: choose from Light, Heavy, Dry, Oily, Sharp, Dull, Hot, Cold, Rough, Smooth
- energy: Hot or Cold
- vipaka: Sweet, Sour, or Pungent
- dosha: one or more of Vata, Pitta, Kapha
- suggestedImageUrls: 3-4 high-quality herb image URLs from the internet
- activeCompounds: key phytocompounds with scientific names (e.g. Withanolides, Andrographolide)
- category: choose the MOST RELEVANT single category from this list: [Antibacterial, Antiviral, Antifungal, Anti-inflammatory, Antioxidant, Immunomodulator, Adaptogen, Digestive, Detoxifying, Analgesic, Anti-diabetic, Cardioprotective, Hepatoprotective, Neuroprotective, Skin-healing, Respiratory-support]
- Do NOT include any pubmedLinks — leave that field out entirely

Return ONLY valid JSON matching this structure:
{
    "botanicalName": "string",
    "englishName": "string",
    "sanskritName": "string",
    "family": "string",
    "geographicOrigin": "string",
    "otherNames": ["string"],
    "partUsed": ["string"],
    "taste": ["string"],
    "guna": ["string"],
    "energy": "string",
    "vipaka": "string",
    "dosha": ["string"],
    "category": "string",
    "description": "string",
    "benefits": ["string"],
    "healthBenefitGroups": [{ "groupName": "string", "detail": "string" }],
    "dosageForms": [{ "form": "string", "amount": "string" }],
    "indications": ["string"],
    "precautions": ["string"],
    "contraindications": ["string"],
    "storageInstructions": ["string"],
    "researchBadge": true,
    "activeCompounds": ["string"],
    "suggestedImageUrls": ["string"]
}`;

        const completion = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [
                { role: 'system', content: 'You are a helpful assistant that returns only valid JSON.' },
                { role: 'user', content: prompt }
            ],
            response_format: { type: 'json_object' }
        });

        return JSON.parse(completion.choices[0]?.message?.content || '{}');
    }
};
