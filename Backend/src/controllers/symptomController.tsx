import { Request, Response } from 'express';
import Groq from 'groq-sdk';
import { Herb } from '../models/Herb';
import { Product } from '../models/Product';
import { SymptomHistory } from '../models/SymptomHistory';
import { userService } from '../services/userService';
import { env } from '../config/env';
import { fetchHerbResearch, fetchHerbResearchForSymptoms } from '../services/pubmedService';
import axios from 'axios';

const groq = new Groq({ apiKey: env.GROQ_API_KEY });

const NLP_SERVICE_URL = 'http://127.0.0.1:8000/nlp/extract';

// ── Symptom → herb property keyword map ──────────────────────────────────────
//  Each symptom maps to weighted herb fields to score against
const SYMPTOM_MAP: Record<string, { keywords: string[]; doshaImbalance: string }> = {
    // Mental & Nervous
    stress: { keywords: ['stress', 'anxiety', 'calming', 'nervine', 'adaptogen', 'mind', 'cortisol'], doshaImbalance: 'Vata' },
    anxiety: { keywords: ['anxiety', 'stress', 'calming', 'sedative', 'nervine', 'mind'], doshaImbalance: 'Vata' },
    insomnia: { keywords: ['sleep', 'insomnia', 'sedative', 'calming', 'rest', 'nervine'], doshaImbalance: 'Vata' },
    memory: { keywords: ['memory', 'cognitive', 'brain', 'focus', 'nootropic', 'concentration'], doshaImbalance: 'Vata' },
    depression: { keywords: ['depression', 'mood', 'uplifting', 'nervine', 'mind'], doshaImbalance: 'Kapha' },

    // Respiratory & Immune
    cough: { keywords: ['cough', 'respiratory', 'bronchial', 'expectorant', 'lung', 'throat'], doshaImbalance: 'Kapha' },
    cold: { keywords: ['cold', 'immunity', 'anti-viral', 'respiratory', 'mucus', 'nasal'], doshaImbalance: 'Kapha' },
    immunity: { keywords: ['immunity', 'immune', 'anti-viral', 'anti-bacterial', 'infection', 'resistance'], doshaImbalance: 'Kapha' },
    asthma: { keywords: ['asthma', 'bronchial', 'respiratory', 'wheezing', 'lung'], doshaImbalance: 'Kapha' },
    fever: { keywords: ['fever', 'antipyretic', 'cooling', 'anti-inflammatory', 'infection'], doshaImbalance: 'Pitta' },

    // Digestion & Metabolic
    digestion: { keywords: ['digestion', 'digestive', 'gut', 'stomach', 'constipation', 'bowel', 'gastric'], doshaImbalance: 'Kapha' },
    constipation: { keywords: ['constipation', 'laxative', 'bowel', 'digestive', 'stool', 'gut'], doshaImbalance: 'Vata' },
    acidity: { keywords: ['acidity', 'heartburn', 'cooling', 'pitta', 'stomach', 'ulcer'], doshaImbalance: 'Pitta' },
    bloating: { keywords: ['bloating', 'gas', 'carminative', 'flatulence', 'digestion'], doshaImbalance: 'Vata' },
    liver: { keywords: ['liver', 'hepato', 'detox', 'hepatitis', 'bile', 'jaundice'], doshaImbalance: 'Pitta' },
    diabetes: { keywords: ['diabetes', 'blood sugar', 'hypoglycemic', 'glucose', 'insulin', 'pancreas'], doshaImbalance: 'Kapha' },
    cholesterol: { keywords: ['cholesterol', 'lipid', 'heart', 'cardiovascular', 'fat', 'liver'], doshaImbalance: 'Kapha' },
    'weight gain': { keywords: ['weight', 'obesity', 'metabolism', 'fat', 'digestive', 'detox'], doshaImbalance: 'Kapha' },
    'weight loss': { keywords: ['weight loss', 'nourish', 'building', 'strength', 'tonic'], doshaImbalance: 'Vata' },

    // Pain & Inflammation
    headache: { keywords: ['headache', 'migraine', 'pain', 'inflammation', 'cooling'], doshaImbalance: 'Pitta' },
    inflammation: { keywords: ['inflammation', 'anti-inflammatory', 'pain', 'swelling', 'arthritis'], doshaImbalance: 'Pitta' },
    'joint pain': { keywords: ['joint', 'arthritis', 'pain', 'anti-inflammatory', 'rheumatic', 'vata'], doshaImbalance: 'Vata' },
    muscle: { keywords: ['muscle', 'spasm', 'cramp', 'relaxant', 'pain'], doshaImbalance: 'Vata' },
    'back pain': { keywords: ['back', 'spine', 'pain', 'sciatica', 'nerve', 'vata', 'disc', 'l4', 'l5'], doshaImbalance: 'Vata' },

    // Skin & Hair
    acne: { keywords: ['skin', 'acne', 'blood purifier', 'detox', 'anti-bacterial', 'pitta'], doshaImbalance: 'Pitta' },
    eczema: { keywords: ['eczema', 'skin', 'itch', 'cooling', 'blood purifier', 'rash'], doshaImbalance: 'Pitta' },
    'hair loss': { keywords: ['hair', 'scalp', 'alopecia', 'nourish', 'follicle', 'rejuvenate'], doshaImbalance: 'Pitta' },
    dandruff: { keywords: ['dandruff', 'scalp', 'flaky', 'anti-fungal', 'hair'], doshaImbalance: 'Kapha' },

    // Women's & Men's Health
    hormones: { keywords: ['hormone', 'endocrine', 'irregular', 'balance', 'reproductive'], doshaImbalance: 'Pitta' },
    pcos: { keywords: ['pcos', 'ovary', 'hormone', 'menstrual', 'cyst'], doshaImbalance: 'Kapha' },
    menopause: { keywords: ['menopause', 'hot flash', 'cooling', 'hormone', 'aging'], doshaImbalance: 'Pitta' },
    vitality: { keywords: ['vitality', 'strength', 'stamina', 'aphrodisiac', 'energy', 'rejuvenate'], doshaImbalance: 'Vata' },
    fatigue: { keywords: ['fatigue', 'energy', 'strength', 'vitality', 'tonic', 'adaptogen'], doshaImbalance: 'Vata' },

    // Renal & Urinary
    kidney: { keywords: ['kidney', 'urinary', 'stone', 'diuretic', 'renal', 'bladder'], doshaImbalance: 'Pitta' },
    uti: { keywords: ['uti', 'urinary', 'infection', 'cooling', 'burning'], doshaImbalance: 'Pitta' },

    // Eye & Dental
    eye: { keywords: ['eye', 'vision', 'cooling', 'sight'], doshaImbalance: 'Pitta' },
    dental: { keywords: ['dental', 'tooth', 'gum', 'oral', 'anti-bacterial'], doshaImbalance: 'Kapha' },
};

// ── Score a single herb against detected symptoms ─────────────────────────────
function scoreHerb(herb: any, searchTerms: string[]): number {
    let score = 0;
    const herbText = [
        herb.name,
        herb.description,
        ...(herb.benefits || []),
        ...(herb.uses || []),
        ...(herb.indications || []),
        ...(herb.category || []),
    ].join(' ').toLowerCase();

    for (const term of searchTerms) {
        const mapping = SYMPTOM_MAP[term];

        if (mapping) {
            // If it's a mapped symptom, use its specific keywords
            for (const keyword of mapping.keywords) {
                if (herbText.includes(keyword.toLowerCase())) {
                    score += 2; // +2 per matching keyword
                }
            }

            // Bonus: dosha alignment
            if (herb.dosha?.some((d: string) => d.toLowerCase().includes(mapping.doshaImbalance.toLowerCase()))) {
                score += 3;
            }
        } else {
            // Fallback: If no mapping, check if the raw term appears in the herb text
            // Prevent common english stop words and tiny words from matching random herbs
            const ignoreList = ['help', 'please', 'cure', 'fix', 'good', 'bad', 'very', 'much', 'have', 'need', 'want', 'some', 'what', 'this', 'that', 'with', 'also', 'just', 'like', 'feel'];
            const minLength = 4;

            if (!ignoreList.includes(term.toLowerCase()) && term.length >= minLength && herbText.includes(term.toLowerCase())) {
                score += 5; // Direct match on unmapped symptom is high intent
            }
        }
    }

    // Penalty: contraindications warning match
    const contraText = (herb.contraindications || []).join(' ').toLowerCase();
    if (contraText.length > 10) score -= 1; // slight penalty if many contraindications

    return score;
}

// ── Detect symptoms from free-text input ──────────────────────────────────────
function detectSymptoms(input: string): string[] {
    const lower = input.toLowerCase();
    const detected: string[] = [];
    for (const symptom of Object.keys(SYMPTOM_MAP)) {
        if (lower.includes(symptom)) detected.push(symptom);
    }
    return detected;
}

// ── Determine Dosha imbalance from detected symptoms ──────────────────────────
function detectDoshaImbalance(symptoms: string[]): { dosha: string; count: Record<string, number> } {
    const count: Record<string, number> = { Vata: 0, Pitta: 0, Kapha: 0 };
    for (const s of symptoms) {
        const d = SYMPTOM_MAP[s]?.doshaImbalance;
        if (d) count[d]++;
    }
    const dominant = Object.entries(count).sort((a, b) => b[1] - a[1])[0][0];
    return { dosha: dominant, count };
}

export const symptomController = {
    /**
     * POST /api/symptoms/analyze
     * Body: { symptoms: string, language?: string }
     * Returns: scored herbs + dosha analysis + AI explanation
     */
    async analyze(req: Request, res: Response): Promise<void> {
        try {
            const { symptoms: input, language = 'en', userDosha } = req.body;

            if (!input?.trim()) {
                res.status(400).json({ message: 'Please describe your symptoms.' });
                return;
            }

            // 1. Detect symptoms from text
            let detectedSymptoms: string[] = [];
            let analyzedQuery = input.trim();

            try {
                // Try to use the Python NLP Microservice
                const nlpResponse = await axios.post(NLP_SERVICE_URL, { text: analyzedQuery }, { timeout: 3000 });
                if (nlpResponse.data && nlpResponse.data.detected_symptoms) {
                    detectedSymptoms = nlpResponse.data.detected_symptoms;
                    analyzedQuery = nlpResponse.data.cleaned_text || analyzedQuery;
                    console.log(`[NLP] Used Python service for: "${analyzedQuery}" -> extracted:`, detectedSymptoms);
                }
            } catch (err: any) {
                console.warn(`[NLP] Python Microservice unavailable or timed out. Falling back to local text matching.`, err.message);
                detectedSymptoms = detectSymptoms(analyzedQuery);
            }

            // 2. Fetch all herbs from DB
            const allHerbs = await Herb.find()
                .select('name sanskritName description benefits uses indications contraindications precautions dosage dosageForms category dosha taste energy researchBadge activeCompounds pubmedLinks image');

            // 3. Find linked products for add-to-cart support
            const products = await Product.find().select('name price image _id category stock');

            // 4. Score and rank herbs (with Prakriti/userDosha personalization boost)
            const scoringSymptoms = detectedSymptoms.length > 0 ? detectedSymptoms : [analyzedQuery.toLowerCase()];
            const scoredCandidates = allHerbs
                .map(herb => {
                    let score = scoreHerb(herb, scoringSymptoms);
                    // Boost herbs that balance the user's known body type (Prakriti)
                    if (userDosha && herb.dosha?.some((d: string) => d.toLowerCase().includes(userDosha.toLowerCase()))) {
                        score += 2;
                    }
                    return { herb, score };
                })
                .filter(h => h.score > 0)
                .sort((a, b) => b.score - a.score);

            const pubmedEvidenceMap: Record<string, any[]> = {};

            // Evidence-aware rescoring for high-likelihood candidates
            // (limited subset to keep response fast)
            try {
                const evidenceCandidates = scoredCandidates.slice(0, 5);
                await Promise.all(evidenceCandidates.map(async (candidate) => {
                    const herbName = candidate.herb?.name;
                    if (!herbName) return;

                    const articles = await fetchHerbResearchForSymptoms(
                        herbName,
                        scoringSymptoms,
                        (candidate.herb as any).activeCompounds || [],
                        3
                    );

                    pubmedEvidenceMap[herbName] = articles;

                    // Evidence boost directly affects ranking:
                    // +2 per supporting article, capped to avoid overpowering symptom match
                    const evidenceBoost = Math.min(6, articles.length * 2);

                    // Small recency bonus if recent publication exists
                    const hasRecent = articles.some((a: any) => Number(a.pubYear) >= 2018);
                    candidate.score += evidenceBoost + (hasRecent ? 1 : 0);
                }));
            } catch (evidenceErr) {
                console.error('PubMed evidence scoring error (non-fatal):', evidenceErr);
            }

            const scored = scoredCandidates
                .sort((a, b) => b.score - a.score)
                .slice(0, 6); // final top 6 after evidence boost

            // If no DB herbs found, try generic AI fallback
            if (scored.length === 0) {
                // Return AI-only response
                const prakritiContext = userDosha ? `\nUser's Ayurvedic body type (Prakriti): ${userDosha} — factor this into your recommendations.` : '';
                const fallbackPrompt = `The user input is: "${analyzedQuery}".
${prakritiContext}

First, determine if the user's input describes a valid health condition, medical issue, symptom, or bodily complaint.
If IT IS NOT A SYMPTOM (e.g., they said "help", "hello", "good"), reply politely that you can only analyze health symptoms, and do NOT suggest any herbs. Start your response exactly like this:
DOSHA: None

If IT IS a valid symptom:
1. Determine the primary dosha vitiation (Vata, Pitta, or Kapha) causing this.
2. Suggest 3 herbs for these symptoms. 
3. For each herb give: name, why it helps, key benefits, and normal dosage. Keep it to 200 words. Language: ${language}.
Format your response exactly like this:
DOSHA: [Vata/Pitta/Kapha]

[Your explanation and herbs here]`;

                let aiSuggestion = '';
                let fallbackDosha = detectedSymptoms.length > 0
                    ? detectDoshaImbalance(detectedSymptoms)
                    : { dosha: 'Unknown', count: { Vata: 0, Pitta: 0, Kapha: 0 } };

                if (env.GROQ_API_KEY) {
                    const completion = await groq.chat.completions.create({
                        model: 'llama-3.3-70b-versatile',
                        messages: [
                            { role: 'system', content: 'You are an expert Ayurvedic practitioner. Always recommend consulting a doctor for serious conditions. You must start your response with "DOSHA: Vata" or "DOSHA: Pitta" or "DOSHA: Kapha".' },
                            { role: 'user', content: fallbackPrompt },
                        ],
                        max_tokens: 400,
                        temperature: 0.6,
                    });
                    aiSuggestion = completion.choices[0]?.message?.content || '';

                    // Extract the AI's predicted Dosha if the system couldn't figure it out
                    const doshaMatch = aiSuggestion.match(/DOSHA:\s*(Vata|Pitta|Kapha|None)/i);
                    if (doshaMatch) {
                        const predicted = doshaMatch[1];
                        if (predicted.toLowerCase() === 'none') {
                            fallbackDosha.dosha = 'Unknown';
                        } else if (fallbackDosha.dosha === 'Unknown') {
                            fallbackDosha.dosha = predicted.charAt(0).toUpperCase() + predicted.slice(1).toLowerCase();
                            fallbackDosha.count[fallbackDosha.dosha as keyof typeof fallbackDosha.count] = 3;
                        }
                    }
                    // Clean up the prefix from the user-facing text
                    aiSuggestion = aiSuggestion.replace(/DOSHA:\s*(Vata|Pitta|Kapha|None)\s*\n*/i, '').trim();
                }

                res.status(200).json({
                    detectedSymptoms,
                    doshaAnalysis: fallbackDosha,
                    results: [],
                    aiExplanation: aiSuggestion,
                    fallback: true,
                });
                return;
            }

            // 5. Dosha analysis
            const doshaAnalysis = detectDoshaImbalance(detectedSymptoms);

            // 6. Build result list with matched product links
            const results = scored.map(({ herb, score }) => {
                const herbNames = [
                    herb.name.toLowerCase(),
                    (herb.sanskritName || '').toLowerCase(),
                    ...(herb.otherNames || []).map((n: string) => n.toLowerCase())
                ].filter(Boolean);

                const matchedProduct = products.find(p => {
                    const prodName = p.name.toLowerCase();
                    return herbNames.some(hn => prodName.includes(hn) || hn.includes(prodName.split(' ')[0]));
                });

                // Safety flag
                const safetyFlags: string[] = [];
                if (herb.contraindications?.length > 0) safetyFlags.push('Has contraindications — read label before use');
                if (herb.precautions?.length > 0) safetyFlags.push('Note precautions — consult a practitioner');

                return {
                    herb: {
                        _id: herb._id,
                        name: herb.name,
                        sanskritName: herb.sanskritName,
                        description: herb.description,
                        benefits: herb.benefits?.slice(0, 3),
                        dosage: herb.dosage,
                        dosageForms: herb.dosageForms,
                        category: herb.category,
                        dosha: herb.dosha,
                        image: herb.image,
                        researchBadge: (herb as any).researchBadge || false,
                        activeCompounds: (herb as any).activeCompounds || [],
                        pubmedLinks: pubmedEvidenceMap[herb.name]?.map((a: any) => a.url) || (herb as any).pubmedLinks || [],
                        // if evidence already fetched during scoring, reuse it
                        pubmedArticles: (pubmedEvidenceMap[herb.name] || []) as any[],
                    },
                    score,
                    matchScore: Math.min(100, score * 10),
                    safetyFlags,
                    product: matchedProduct ? {
                        _id: matchedProduct._id,
                        name: matchedProduct.name,
                        price: matchedProduct.price,
                        image: matchedProduct.image,
                        inStock: matchedProduct.stock > 0,
                    } : null,
                };
            });

            // 7. Fetch real PubMed articles for top herbs in parallel (non-blocking)
            try {
                const pubmedFetches = results.slice(0, 3).map(async (r) => {
                    if ((r.herb as any).researchBadge && (!(r.herb as any).pubmedArticles || (r.herb as any).pubmedArticles.length === 0)) {
                        const articles = await fetchHerbResearch(r.herb.name, r.herb.activeCompounds);
                        (r.herb as any).pubmedArticles = articles;
                        // Also update pubmedLinks to the real ones if we got results
                        if (articles.length > 0) {
                            (r.herb as any).pubmedLinks = articles.map((a: any) => a.url);
                        }
                    }
                });
                await Promise.all(pubmedFetches);
            } catch (pubmedErr) {
                console.error('PubMed enrichment error (non-fatal):', pubmedErr);
            }

            // 8. AI explanation using Groq (Prakriti-personalized)
            let aiExplanation = '';
            if (env.GROQ_API_KEY && results.length > 0) {
                const topHerbs = results.slice(0, 3).map(r => r.herb.name).join(', ');
                const prakritiLine = userDosha ? `\nUser's Prakriti (base constitution): ${userDosha} — personalize advice considering this body type.` : '';
                const prompt = `User symptoms: "${analyzedQuery}"
Detected Ayurvedic imbalance: ${doshaAnalysis.dosha} dosha vitiation${prakritiLine}
Top recommended herbs from our database: ${topHerbs}

In 2-3 short paragraphs:
1. Briefly explain the Ayurvedic view of these symptoms (mention their Prakriti if known)
2. Why these herbs help
3. General lifestyle advice tailored to their constitution

Keep under 180 words. ${language !== 'en' ? `Respond in ${language === 'te' ? 'Telugu' : language === 'hi' ? 'Hindi' : language === 'ta' ? 'Tamil' : language === 'ml' ? 'Malayalam' : 'English'}.` : ''}
Always end with: "Please consult an Ayurvedic practitioner for personalized advice."`;

                try {
                    const completion = await groq.chat.completions.create({
                        model: 'llama-3.3-70b-versatile',
                        messages: [
                            { role: 'system', content: 'You are an expert Ayurvedic health advisor. Be concise, empathetic, and always recommend professional consultation.' },
                            { role: 'user', content: prompt },
                        ],
                        max_tokens: 350,
                        temperature: 0.65,
                    });
                    aiExplanation = completion.choices[0]?.message?.content || '';
                } catch (aiErr) {
                    console.error('AI explanation error:', aiErr);
                    aiExplanation = `Based on your symptoms, the highlighted herbs may help address ${doshaAnalysis.dosha} dosha imbalance. Please consult an Ayurvedic practitioner for personalized advice.`;
                }
            }

            // Save to history if logged in
            const authHeader = req.headers.authorization;
            let userId = null;
            if (authHeader && authHeader.startsWith('Bearer ')) {
                const token = authHeader.split(' ')[1];
                const decoded = userService.verifyToken(token);
                if (decoded) userId = decoded.id;
            }

            if (userId) {
                try {
                    await SymptomHistory.create({
                        user: userId,
                        query: analyzedQuery, // Save the cleaned/spell-checked query if available
                        detectedSymptoms: detectedSymptoms,
                        dosha: doshaAnalysis.dosha,
                        doshaCount: doshaAnalysis.count,
                        topHerbs: results.slice(0, 3).map(r => r.herb.name),
                    });
                } catch (historyErr) {
                    console.error('Failed to save symptom history:', historyErr);
                }
            }

            res.status(200).json({
                detectedSymptoms,
                doshaAnalysis,
                results,
                aiExplanation,
                fallback: false,
            });
        } catch (error) {
            console.error('Symptom analysis error:', error);
            res.status(500).json({ message: 'Failed to analyze symptoms. Please try again.' });
        }
    },

    /**
     * GET /api/symptoms/history
     * Get the logged-in user's symptom analysis history
     */
    async getHistory(req: Request, res: Response): Promise<void> {
        try {
            const userId = (req as any).user?.id;
            const history = await SymptomHistory.find({ user: userId })
                .sort({ createdAt: -1 })
                .limit(20);
            res.status(200).json({ history });
        } catch (error) {
            console.error('Get symptom history error:', error);
            res.status(500).json({ message: 'Failed to fetch history' });
        }
    },

    /**
     * DELETE /api/symptoms/history
     * Clear the logged-in user's symptom analysis history
     */
    async clearHistory(req: Request, res: Response): Promise<void> {
        try {
            const userId = (req as any).user?.id;
            await SymptomHistory.deleteMany({ user: userId });
            res.status(200).json({ message: 'Symptom history cleared' });
        } catch (error) {
            console.error('Clear symptom history error:', error);
            res.status(500).json({ message: 'Failed to clear history' });
        }
    },
};
