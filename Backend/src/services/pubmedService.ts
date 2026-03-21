/**
 * PubMed E-Utilities Service
 * Fetches real, verified research article data from NCBI PubMed.
 * No API key required for free usage (rate-limited to 3 req/s).
 * With API key: 10 req/s (set NCBI_API_KEY in .env for higher throughput)
 */

const EUTILS_BASE = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';

export interface PubmedArticle {
    pmid: string;
    title: string;
    url: string;
    source: string;
    pubYear: string;
}

/**
 * Search PubMed for articles related to an herb and/or compound.
 * Returns up to `maxResults` PMIDs.
 */
async function searchPmids(query: string, maxResults = 3): Promise<string[]> {
    try {
        const encoded = encodeURIComponent(query);
        const apiKey = process.env.NCBI_API_KEY ? `&api_key=${process.env.NCBI_API_KEY}` : '';
        const url = `${EUTILS_BASE}/esearch.fcgi?db=pubmed&term=${encoded}&retmax=${maxResults}&retmode=json&sort=relevance${apiKey}`;

        const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
        if (!response.ok) throw new Error(`ESearch HTTP ${response.status}`);

        const data: any = await response.json();
        return data?.esearchresult?.idlist || [];
    } catch (err) {
        console.error('PubMed ESearch error:', err);
        return [];
    }
}

/**
 * Fetch article summaries (title, source, year) for a list of PMIDs.
 */
async function fetchSummaries(pmids: string[]): Promise<PubmedArticle[]> {
    if (!pmids.length) return [];

    try {
        const apiKey = process.env.NCBI_API_KEY ? `&api_key=${process.env.NCBI_API_KEY}` : '';
        const ids = pmids.join(',');
        const url = `${EUTILS_BASE}/esummary.fcgi?db=pubmed&id=${ids}&retmode=json${apiKey}`;

        const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
        if (!response.ok) throw new Error(`ESummary HTTP ${response.status}`);

        const data: any = await response.json();
        const result = data?.result;
        if (!result) return [];

        return pmids
            .filter(id => result[id] && !result[id].error)
            .map(id => ({
                pmid: id,
                title: result[id].title || 'Research Article',
                url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
                source: result[id].source || 'PubMed',
                pubYear: result[id].pubdate?.split(' ')[0] || '',
            }));
    } catch (err) {
        console.error('PubMed ESummary error:', err);
        return [];
    }
}

/**
 * Main helper: search PubMed for an herb and return formatted article links.
 * Uses "ayurvedic {herbName}" as the query for targeted results.
 */
export async function fetchHerbResearch(herbName: string, compounds: string[] = []): Promise<PubmedArticle[]> {
    // Build a targeted query: herb name + key compound (if any) + "ayurvedic OR Traditional Medicine"
    const compoundTerm = compounds.length > 0 ? `AND "${compounds[0]}"` : '';
    const query = `"${herbName}" ${compoundTerm} AND (ayurvedic[Title/Abstract] OR "traditional medicine"[Title/Abstract] OR "herbal medicine"[Title/Abstract])`;

    const pmids = await searchPmids(query, 3);
    const articles = await fetchSummaries(pmids);

    // Fallback: if no targeted results, try a broader query
    if (articles.length === 0) {
        const fallbackPmids = await searchPmids(`"${herbName}" medicinal properties`, 3);
        return fetchSummaries(fallbackPmids);
    }

    return articles;
}

/**
 * Symptom-targeted PubMed lookup for a herb.
 * This makes evidence retrieval relevant to the user's current complaint.
 */
export async function fetchHerbResearchForSymptoms(
    herbName: string,
    symptoms: string[] = [],
    compounds: string[] = [],
    maxResults = 3
): Promise<PubmedArticle[]> {
    const symptomTerms = symptoms
        .map((term) => term?.trim())
        .filter(Boolean)
        .slice(0, 3)
        .map((term) => `"${term}"[Title/Abstract]`)
        .join(' OR ');

    const symptomClause = symptomTerms ? ` AND (${symptomTerms})` : '';
    const compoundTerm = compounds.length > 0 ? ` AND "${compounds[0]}"` : '';

    const targetedQuery = `"${herbName}"[Title/Abstract]${compoundTerm}${symptomClause} AND (ayurvedic[Title/Abstract] OR "traditional medicine"[Title/Abstract] OR "herbal medicine"[Title/Abstract])`;

    const targetedPmids = await searchPmids(targetedQuery, maxResults);
    const targetedArticles = await fetchSummaries(targetedPmids);
    if (targetedArticles.length > 0) {
        return targetedArticles;
    }

    return fetchHerbResearch(herbName, compounds);
}
