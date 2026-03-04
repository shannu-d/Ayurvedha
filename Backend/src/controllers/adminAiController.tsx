import { Request, Response } from 'express';
import { llmService } from '../services/llmService';
import { fetchHerbResearch } from '../services/pubmedService';

export const adminAiController = {
    /**
     * POST /api/admin/ai/auto-fill
     * Generates herb metadata based on product name, enriched with real PubMed links.
     */
    async autoFillHerbDetails(req: Request, res: Response): Promise<void> {
        try {
            const { productName } = req.body;

            if (!productName) {
                res.status(400).json({ message: 'Product name is required' });
                return;
            }

            // 1. Generate herb details via LLM (no fake PubMed links)
            const result = await llmService.generateHerbDetails(productName);

            // 2. Enrich with REAL PubMed articles (run in background-style; won't fail the request)
            try {
                const articles = await fetchHerbResearch(productName, result.activeCompounds || []);
                result.pubmedLinks = articles.map(a => a.url);
                result.pubmedArticles = articles; // Include full metadata for UI
                result.researchBadge = articles.length > 0; // Only badge if real articles found
            } catch (pubmedErr) {
                console.error('PubMed fetch error (non-fatal):', pubmedErr);
                result.pubmedLinks = [];
                result.pubmedArticles = [];
                result.researchBadge = false;
            }

            res.status(200).json(result);
        } catch (error: any) {
            console.error('AI Auto-fill error:', error);
            res.status(500).json({ message: 'Failed to generate details' });
        }
    },

    /**
     * POST /api/admin/ai/translate
     * Translates herb details into multiple languages
     */
    async autoTranslateHerb(req: Request, res: Response): Promise<void> {
        try {
            const { content, targetLangs } = req.body;

            if (!content) {
                res.status(400).json({ message: 'Content to translate is required' });
                return;
            }

            // Defaults to all if not specified, but we'll likely call this per-lang from frontend
            const langs = targetLangs || ['te', 'hi', 'ta', 'ml'];
            const results: Record<string, any> = {};

            // If multiple langs are requested, we iterate here (but frontend will likely just send one)
            for (const lang of langs) {
                results[lang] = await llmService.translateHerbContent(content, lang);
            }

            res.status(200).json(results);
        } catch (error: any) {
            console.error('AI Translation error:', error);
            res.status(500).json({ message: 'Failed to translate details' });
        }
    },

    /**
     * POST /api/admin/ai/pubmed
     * Fetch real PubMed articles for a herb (standalone endpoint for admin use)
     */
    async fetchPubmedArticles(req: Request, res: Response): Promise<void> {
        try {
            const { herbName, compounds } = req.body;

            if (!herbName) {
                res.status(400).json({ message: 'Herb name is required' });
                return;
            }

            const articles = await fetchHerbResearch(herbName, compounds || []);
            res.status(200).json({ articles, pubmedLinks: articles.map(a => a.url) });
        } catch (error: any) {
            console.error('PubMed fetch error:', error);
            res.status(500).json({ message: 'Failed to fetch PubMed articles' });
        }
    }
};
