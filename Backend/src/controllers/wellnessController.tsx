import { Request, Response } from 'express';
import { Herb } from '../models/Herb';
import { Product } from '../models/Product';
import { userService } from '../services/userService';

// ── Dosha → herb keyword map ──────────────────────────────────────────────────
const DOSHA_HERB_KEYWORDS: Record<string, string[]> = {
    Vata: ['vata', 'anxiety', 'nervine', 'adaptogen', 'grounding', 'warming', 'nourish', 'calming', 'joint', 'constipation'],
    Pitta: ['pitta', 'cooling', 'anti-inflammatory', 'liver', 'acidity', 'skin', 'blood purifier', 'detox', 'inflammation'],
    Kapha: ['kapha', 'metabolism', 'weight', 'mucus', 'respiratory', 'stimulating', 'digestive', 'diuretic', 'immunity'],
};

// ── Dosha → aggravating keywords to penalise ─────────────────────────────────
const DOSHA_AVOID_KEYWORDS: Record<string, string[]> = {
    Vata: ['dry', 'cold', 'bitter', 'astringent'],
    Pitta: ['heating', 'pungent', 'spicy', 'hot'],
    Kapha: ['heavy', 'oily', 'sweet', 'moistening'],
};

// ── Score a herb for a given dosha ────────────────────────────────────────────
function scoreDoshaHerb(herb: any, dosha: string): number {
    const herbText = [
        herb.name,
        herb.description,
        ...(herb.benefits || []),
        ...(herb.uses || []),
        ...(herb.indications || []),
        ...(herb.category || []),
        ...(herb.dosha || []),
    ].join(' ').toLowerCase();

    let score = 0;

    // Keyword match boost
    for (const keyword of DOSHA_HERB_KEYWORDS[dosha] || []) {
        if (herbText.includes(keyword.toLowerCase())) score += 2;
    }

    // Direct dosha field match — strongest signal
    if (herb.dosha?.some((d: string) => d.toLowerCase().includes(dosha.toLowerCase()))) {
        score += 5;
    }

    // Penalty for aggravating keywords
    for (const avoidWord of DOSHA_AVOID_KEYWORDS[dosha] || []) {
        if (herbText.includes(avoidWord.toLowerCase())) score -= 1;
    }

    return score;
}

export const wellnessController = {

    /**
     * GET /api/wellness/dosha-recommend
     * Query: ?dosha=Pitta  OR reads from logged-in user's doshaProfile
     *
     * Returns top herbs and products matched to the given Dosha.
     */
    async doshaRecommend(req: Request, res: Response): Promise<void> {
        try {
            let dosha = (req.query.dosha as string) || '';

            // Optional auth to get user's dosha from profile if not provided in query
            if (!dosha) {
                const authHeader = req.headers.authorization;
                if (authHeader && authHeader.startsWith('Bearer ')) {
                    const token = authHeader.split(' ')[1];
                    const decoded = userService.verifyToken(token);
                    if (decoded) {
                        const user = await userService.findById(decoded.id);
                        if (user?.doshaProfile?.dosha) {
                            dosha = user.doshaProfile.dosha;
                        }
                    }
                }
            }

            const validDoshas = ['Vata', 'Pitta', 'Kapha'];
            if (!dosha || !validDoshas.includes(dosha)) {
                res.status(400).json({
                    message: 'Please provide a valid dosha. Accepted values: Vata, Pitta, Kapha',
                    example: '/api/wellness/dosha-recommend?dosha=Pitta',
                });
                return;
            }

            // Fetch all herbs and score them
            const allHerbs = await Herb.find()
                .select('name sanskritName description benefits uses indications dosha category image dosage dosageForms activeCompounds researchBadge');

            const scoredHerbs = allHerbs
                .map(herb => ({ herb, score: scoreDoshaHerb(herb, dosha) }))
                .filter(h => h.score > 0)
                .sort((a, b) => b.score - a.score)
                .slice(0, 6);

            // Match products to top herbs
            const products = await Product.find({ stock: { $gt: 0 } })
                .select('name price image _id category stock description');

            const matchedProducts = products
                .filter(p => {
                    const prodName = p.name.toLowerCase();
                    return scoredHerbs.some(({ herb }) =>
                        prodName.includes(herb.name.toLowerCase()) ||
                        herb.name.toLowerCase().includes(prodName.split(' ')[0])
                    );
                })
                .slice(0, 4);

            // Dosha-specific lifestyle tips
            const lifestyleTips: Record<string, string[]> = {
                Vata: [
                    'Maintain a regular daily routine (same sleep/wake times)',
                    'Eat warm, oily, and nourishing foods',
                    'Avoid cold drinks and raw foods',
                    'Practice gentle yoga and meditation',
                    'Stay warm and avoid excessive travel',
                ],
                Pitta: [
                    'Avoid spicy, oily, and fried foods',
                    'Stay cool — prefer early morning exercise',
                    'Eat sweet, bitter, and astringent foods',
                    'Avoid excessive sun exposure',
                    'Practice cooling pranayama (Sheetali breathing)',
                ],
                Kapha: [
                    'Wake up early (before 6 AM) to beat Kapha time',
                    'Exercise vigorously every day',
                    'Eat light, dry, and warm foods',
                    'Avoid daytime naps and excess sleep',
                    'Use warming spices: ginger, black pepper, turmeric',
                ],
            };

            res.status(200).json({
                dosha,
                doshaDescription: {
                    Vata: 'Air + Space — governs movement, breathing, circulation',
                    Pitta: 'Fire + Water — governs digestion, metabolism, intelligence',
                    Kapha: 'Earth + Water — governs structure, immunity, stability',
                }[dosha],
                recommendedHerbs: scoredHerbs.map(({ herb, score }) => ({
                    _id: herb._id,
                    name: herb.name,
                    sanskritName: herb.sanskritName,
                    description: herb.description,
                    benefits: (herb.benefits || []).slice(0, 3),
                    dosage: herb.dosage,
                    dosageForms: herb.dosageForms,
                    category: herb.category,
                    dosha: herb.dosha,
                    image: herb.image,
                    matchScore: Math.min(100, score * 8),
                    researchBadge: (herb as any).researchBadge || false,
                    activeCompounds: (herb as any).activeCompounds || [],
                })),
                recommendedProducts: matchedProducts,
                lifestyleTips: lifestyleTips[dosha] || [],
                totalHerbsFound: scoredHerbs.length,
            });

        } catch (error) {
            console.error('Dosha recommend error:', error);
            res.status(500).json({ message: 'Failed to generate Dosha recommendations' });
        }
    },

    /**
     * GET /api/wellness/herb-lookup
     * Query: ?name=Ashwagandha
     *
     * Returns full herb detail by name (case-insensitive partial match).
     */
    async herbLookup(req: Request, res: Response): Promise<void> {
        try {
            const nameQuery = req.query.name as string;

            if (!nameQuery || nameQuery.trim().length < 2) {
                res.status(400).json({
                    message: 'Please provide a herb name to look up',
                    example: '/api/wellness/herb-lookup?name=Ashwagandha',
                });
                return;
            }

            // Case-insensitive search on name or sanskritName
            const herb = await Herb.findOne({
                $or: [
                    { name: { $regex: nameQuery.trim(), $options: 'i' } },
                    { sanskritName: { $regex: nameQuery.trim(), $options: 'i' } },
                ]
            });

            if (!herb) {
                res.status(404).json({
                    message: `No herb found matching "${nameQuery}". Try using the common name (e.g., Amla, Brahmi, Neem).`,
                });
                return;
            }

            // Find any linked product
            const linkedProduct = await Product.findOne({
                name: { $regex: herb.name, $options: 'i' },
                stock: { $gt: 0 },
            }).select('name price image _id');

            res.status(200).json({
                herb: {
                    _id: herb._id,
                    name: herb.name,
                    sanskritName: herb.sanskritName,
                    otherNames: (herb as any).otherNames || [],
                    description: herb.description,
                    benefits: herb.benefits,
                    uses: herb.uses,
                    indications: herb.indications,
                    contraindications: herb.contraindications,
                    precautions: herb.precautions,
                    dosage: herb.dosage,
                    dosageForms: herb.dosageForms,
                    category: herb.category,
                    dosha: herb.dosha,
                    taste: (herb as any).taste || [],
                    energy: (herb as any).energy || '',
                    image: herb.image,
                    activeCompounds: (herb as any).activeCompounds || [],
                    researchBadge: (herb as any).researchBadge || false,
                    pubmedLinks: (herb as any).pubmedLinks || [],
                    healthBenefitGroups: (herb as any).healthBenefitGroups || [],
                },
                availableProduct: linkedProduct || null,
            });

        } catch (error) {
            console.error('Herb lookup error:', error);
            res.status(500).json({ message: 'Failed to look up herb' });
        }
    },

    /**
     * POST /api/wellness/score
     * Body: { symptoms: string[], doshaProfile: { Vata: number, Pitta: number, Kapha: number } }
     *
     * Returns a wellness score (0–100) and personalised Ayurvedic advice.
     */
    async wellnessScore(req: Request, res: Response): Promise<void> {
        try {
            const { symptoms = [], doshaProfile } = req.body;

            if (!doshaProfile || typeof doshaProfile.Vata !== 'number') {
                res.status(400).json({
                    message: 'Please provide a doshaProfile with Vata, Pitta, Kapha scores',
                    example: {
                        symptoms: ['acidity', 'anger', 'stress'],
                        doshaProfile: { Vata: 20, Pitta: 50, Kapha: 30 }
                    },
                });
                return;
            }

            // Symptom → Dosha imbalance map
            const SYMPTOM_DOSHA: Record<string, string> = {
                stress: 'Vata', anxiety: 'Vata', insomnia: 'Vata', constipation: 'Vata',
                'joint pain': 'Vata', fatigue: 'Vata', bloating: 'Vata', 'hair loss': 'Pitta',
                acidity: 'Pitta', anger: 'Pitta', inflammation: 'Pitta', fever: 'Pitta',
                rash: 'Pitta', headache: 'Pitta', acne: 'Pitta', uti: 'Pitta',
                'weight gain': 'Kapha', lethargy: 'Kapha', depression: 'Kapha',
                cough: 'Kapha', cold: 'Kapha', mucus: 'Kapha', diabetes: 'Kapha',
            };

            // Count imbalances per dosha from symptoms
            const imbalanceCount: Record<string, number> = { Vata: 0, Pitta: 0, Kapha: 0 };
            const detectedSymptoms: string[] = [];

            for (const symptom of symptoms) {
                const sl = symptom.toLowerCase().trim();
                const dosha = SYMPTOM_DOSHA[sl];
                if (dosha) {
                    imbalanceCount[dosha]++;
                    detectedSymptoms.push(sl);
                }
            }

            // Dominant dosha by quiz profile
            const dominant = Object.entries(doshaProfile)
                .sort((a: any, b: any) => b[1] - a[1])[0][0] as string;

            // Wellness score: start at 100, deduct for each symptom linked to dominant dosha
            const dominantImbalances = imbalanceCount[dominant] || 0;
            const totalImbalances = Object.values(imbalanceCount).reduce((a: number, b: number) => a + b, 0);

            let wellnessScore = 100;
            wellnessScore -= dominantImbalances * 12; // -12 per dominant dosha symptom
            wellnessScore -= (totalImbalances - dominantImbalances) * 5; // -5 per other symptoms
            wellnessScore = Math.max(10, Math.min(100, wellnessScore));

            // Severity label
            const severity =
                wellnessScore >= 80 ? 'Good'
                    : wellnessScore >= 60 ? 'Mild Imbalance'
                        : wellnessScore >= 40 ? 'Moderate Imbalance'
                            : 'Significant Imbalance';

            // Fetch top 3 recommended herbs for the dominant dosha
            const allHerbs = await Herb.find()
                .select('name description benefits dosha image dosage');

            const topHerbs = allHerbs
                .map(herb => ({ herb, score: scoreDoshaHerb(herb, dominant) }))
                .filter(h => h.score > 0)
                .sort((a, b) => b.score - a.score)
                .slice(0, 3)
                .map(({ herb }) => ({
                    name: herb.name,
                    description: herb.description,
                    benefits: (herb.benefits || []).slice(0, 2),
                    dosage: herb.dosage,
                    image: herb.image,
                }));

            // Advice per dosha
            const doshaAdvice: Record<string, string> = {
                Vata: `Your Vata is elevated. Focus on warmth, routine, and grounding practices. Eat warm, cooked, oily foods. Avoid cold, raw, and dry foods. Herbs like Ashwagandha and Shatavari will help restore balance.`,
                Pitta: `Your Pitta is elevated. Cool down your body and mind. Avoid spicy, oily, and acidic foods. Prefer sweet, bitter, and cooling foods. Herbs like Amla, Brahmi, and Neem are excellent Pitta pacifiers.`,
                Kapha: `Your Kapha is elevated. Increase movement and warmth. Avoid cold, heavy, and oily foods. Eat light, spicy, and dry foods. Herbs like Ginger, Trikatu, and Triphala will stimulate and rebalance.`,
            };

            res.status(200).json({
                wellnessScore,
                severity,
                dominantDosha: dominant,
                imbalancedDosha: dominant,
                doshaScores: doshaProfile,
                imbalanceBreakdown: imbalanceCount,
                detectedSymptoms,
                advice: doshaAdvice[dominant] || 'Focus on balancing all three Doshas through a regular routine, meditation, and seasonal diet.',
                recommendedHerbs: topHerbs,
                disclaimer: 'This wellness score is for educational purposes only. Please consult an Ayurvedic practitioner for personalised treatment.',
            });

        } catch (error) {
            console.error('Wellness score error:', error);
            res.status(500).json({ message: 'Failed to calculate wellness score' });
        }
    },
};
