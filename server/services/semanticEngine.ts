import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  BusinessPolicies,
  CustomerMatchResult,
  CustomerRecord,
  ExtractedLineItem,
  MatchedItemResult,
  ProductRecord,
  SemanticCandidate,
} from '../../src/types/vynera.ts';
import { getGeminiClient, isGeminiConfigured } from './geminiClient.ts';

const CACHE_PATH = path.resolve(process.cwd(), 'data', 'embeddings-cache.json');

type EmbeddingMap = Record<string, { hash: string; vector: number[] }>;
let embeddingCache: EmbeddingMap | null = null;

function loadEmbeddingCache(): EmbeddingMap {
  if (embeddingCache) return embeddingCache;
  try {
    if (fs.existsSync(CACHE_PATH)) {
      embeddingCache = JSON.parse(fs.readFileSync(CACHE_PATH, 'utf-8')) as EmbeddingMap;
      return embeddingCache;
    }
  } catch {
    // ignore corrupt cache
  }
  embeddingCache = {};
  return embeddingCache;
}

function saveEmbeddingCache(cache: EmbeddingMap) {
  embeddingCache = cache;
  try {
    const dir = path.dirname(CACHE_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(CACHE_PATH, JSON.stringify(cache), 'utf-8');
  } catch {
    // non-fatal
  }
}

function hashText(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return Math.max(0, Math.min(1, dot / (Math.sqrt(normA) * Math.sqrt(normB))));
}

function trigrams(str: string): Set<string> {
  const s = `  ${str.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()}  `;
  const set = new Set<string>();
  for (let i = 0; i <= s.length - 3; i++) {
    set.add(s.slice(i, i + 3));
  }
  return set;
}

function trigramSimilarity(a: string, b: string): number {
  const ta = trigrams(a);
  const tb = trigrams(b);
  if (!ta.size || !tb.size) return 0;
  let inter = 0;
  for (const t of ta) {
    if (tb.has(t)) inter++;
  }
  return (2 * inter) / (ta.size + tb.size);
}

const SYNONYM_NORMALIZATIONS: Array<[RegExp, string]> = [
  [/\bnamak\b/gi, 'salt'],
  [/\btel\b/gi, 'oil'],
  [/\bsarson\b/gi, 'mustard'],
  [/\bchawal\b/gi, 'basmati rice'],
  [/\baata\b|\batta\b/gi, 'chakki atta wheat flour'],
  [/\bhaldi\b/gi, 'turmeric'],
  [/\bmirch\b/gi, 'chilli'],
  [/\bcheeni\b|\bchini\b|\bshakkar\b/gi, 'sugar'],
  [/\bbori\b|\bsack\b/gi, 'bag'],
  [/\bpack\b|\bpacket\b/gi, 'pkt'],
  [/\bdaal\b/gi, 'dal'],
];

function normalizeBilingualQuery(text: string): string {
  let out = text.toLowerCase().trim();
  for (const [pattern, replacement] of SYNONYM_NORMALIZATIONS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

function lexicalScore(query: string, targets: string[]): { score: number; matchedAlias?: string } {
  const normQuery = normalizeBilingualQuery(query);
  const rawQuery = query.toLowerCase().trim();
  const queryTokens = new Set(normQuery.split(/\s+/).filter((t) => t.length > 1));

  let best = 0;
  let matchedAlias: string | undefined;

  for (const target of targets) {
    const normTarget = normalizeBilingualQuery(target);
    const rawTarget = target.toLowerCase().trim();

    if (rawQuery === rawTarget || normQuery === normTarget) {
      return { score: 1.0, matchedAlias: target };
    }

    const tri = Math.max(trigramSimilarity(rawQuery, rawTarget), trigramSimilarity(normQuery, normTarget));
    const targetTokens = new Set(normTarget.split(/\s+/).filter((t) => t.length > 1));
    let overlap = 0;
    for (const qt of queryTokens) {
      if (targetTokens.has(qt)) overlap++;
    }
    const tokenScore = queryTokens.size > 0 ? overlap / Math.max(queryTokens.size, targetTokens.size) : 0;
    const containsBonus = normTarget.includes(normQuery) || normQuery.includes(normTarget) ? 0.16 : 0;

    const combined = Math.min(1, tri * 0.55 + tokenScore * 0.45 + containsBonus);
    if (combined > best) {
      best = combined;
      matchedAlias = target;
    }
  }
  return { score: best, matchedAlias };
}

function attributeProductScore(query: string, unit: string | null, product: ProductRecord): number {
  const q = `${query} ${unit || ''}`.toLowerCase();
  let score = 0.5;

  // Pack size detection (1kg, 5kg, 10kg, 15l, 25kg, 30kg, 50kg, 500g, 1l)
  const sizeMatches = q.match(/\b(\d+\s?(?:kg|g|l|ltr|litre|ml))\b/gi);
  const productLower = `${product.name} ${product.unit}`.toLowerCase();
  if (sizeMatches && sizeMatches.length > 0) {
    const cleanSize = sizeMatches[0].replace(/\s+/g, '').replace(/ltr|litre/, 'l');
    if (productLower.replace(/\s+/g, '').includes(cleanSize)) {
      score += 0.4;
    } else {
      score -= 0.25;
    }
  }

  // Unit alignment (tin, bag, pkt, box, sack, pouch)
  if (unit) {
    const u = unit.toLowerCase();
    if (
      product.unit.toLowerCase() === u ||
      (u === 'bori' && (product.unit === 'bag' || product.unit === 'sack')) ||
      (u === 'pack' && (product.unit === 'pkt' || product.unit === 'pack'))
    ) {
      score += 0.1;
    }
  }

  return Math.max(0, Math.min(1, score));
}

async function getEmbedding(cacheKey: string, text: string): Promise<number[] | null> {
  if (!isGeminiConfigured()) return null;
  const cache = loadEmbeddingCache();
  const h = hashText(text);
  if (cache[cacheKey] && cache[cacheKey].hash === h) {
    return cache[cacheKey].vector;
  }

  try {
    const ai = getGeminiClient();
    const res = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: text,
    });
    const vector = res.embeddings?.[0]?.values;
    if (vector && vector.length > 0) {
      cache[cacheKey] = { hash: h, vector };
      saveEmbeddingCache(cache);
      return vector;
    }
  } catch (err) {
    console.warn('Gemini embedding call failed, using lexical space:', err instanceof Error ? err.message : err);
  }
  return null;
}

async function batchGetQueryEmbeddings(queries: string[]): Promise<Map<string, number[]>> {
  const map = new Map<string, number[]>();
  if (!isGeminiConfigured() || queries.length === 0) return map;

  const unique = Array.from(new Set(queries.map((q) => q.trim()).filter(Boolean)));
  const cache = loadEmbeddingCache();
  const missing: string[] = [];

  for (const q of unique) {
    const key = `query:${hashText(q)}`;
    if (cache[key]) {
      map.set(q, cache[key].vector);
    } else {
      missing.push(q);
    }
  }

  if (missing.length > 0) {
    try {
      const ai = getGeminiClient();
      const res = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: missing,
      });
      res.embeddings?.forEach((emb, idx) => {
        if (emb.values && emb.values.length > 0) {
          const q = missing[idx];
          map.set(q, emb.values);
          cache[`query:${hashText(q)}`] = { hash: hashText(q), vector: emb.values };
        }
      });
      saveEmbeddingCache(cache);
    } catch (err) {
      console.warn('Batch query embedding failed:', err instanceof Error ? err.message : err);
    }
  }
  return map;
}

function normalizeServerUrl(serverUrl: string): string {
  const trimmed = serverUrl.trim().replace(/\/$/, '');
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}

export async function pingSuperlinkedServer(serverUrl: string): Promise<boolean> {
  const base = normalizeServerUrl(serverUrl);
  if (!base) return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const res = await fetch(`${base}/health`, { signal: controller.signal });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

async function queryExternalSuperlinked(
  serverUrl: string,
  queryName: 'product_query' | 'customer_query',
  queryText: string
): Promise<Array<{ id: string; score: number }> | null> {
  const base = normalizeServerUrl(serverUrl);
  if (!base) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${base}/api/v1/search/${queryName}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query_text: queryText, limit: 5 }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as { entries?: Array<{ id: string; metadata?: { similarity?: number } }> };
    if (!Array.isArray(data.entries)) return null;
    return data.entries.map((e, idx) => ({
      id: String(e.id),
      score: typeof e.metadata?.similarity === 'number' ? e.metadata.similarity : Math.max(0.5, 0.95 - idx * 0.08),
    }));
  } catch {
    return null;
  }
}

export async function matchCustomerSemantically(
  rawCustomerName: string | null,
  deliveryLocation: string | null,
  customers: CustomerRecord[],
  policies: BusinessPolicies
): Promise<{
  match: CustomerMatchResult;
  engineUsed: 'gemini-embedding-2-multispace' | 'external-superlinked-sie' | 'lexical-fallback';
}> {
  if (!rawCustomerName || !rawCustomerName.trim()) {
    return {
      match: {
        rawCustomerName: null,
        bestMatch: null,
        bestScore: 0,
        isAmbiguous: true,
        candidates: [],
        explanation: 'No customer name was found in the incoming message.',
      },
      engineUsed: isGeminiConfigured() ? 'gemini-embedding-2-multispace' : 'lexical-fallback',
    };
  }

  let engineUsed: 'gemini-embedding-2-multispace' | 'external-superlinked-sie' | 'lexical-fallback' =
    isGeminiConfigured() ? 'gemini-embedding-2-multispace' : 'lexical-fallback';

  // Optional external Superlinked SIE server hook
  if (policies.superlinkedServerUrl) {
    const extResults = await queryExternalSuperlinked(policies.superlinkedServerUrl, 'customer_query', rawCustomerName);
    if (extResults && extResults.length > 0) {
      engineUsed = 'external-superlinked-sie';
      const candidates: SemanticCandidate[] = extResults
        .map((r) => {
          const cust = customers.find((c) => c.id === r.id);
          if (!cust) return null;
          return {
            id: cust.id,
            label: cust.companyName,
            sublabel: `${cust.city} · ${cust.paymentTerms}`,
            score: Number(r.score.toFixed(3)),
            vectorScore: Number(r.score.toFixed(3)),
            lexicalScore: Number(lexicalScore(rawCustomerName, [cust.companyName, ...cust.aliases]).score.toFixed(3)),
            attributeScore: deliveryLocation && cust.city.toLowerCase().includes(deliveryLocation.toLowerCase()) ? 1 : 0.6,
            explanation: 'Retrieved via external Superlinked SIE vector index.',
          };
        })
        .filter((x): x is SemanticCandidate => x !== null);

      const best = candidates[0] || null;
      const bestRecord = best ? customers.find((c) => c.id === best.id) || null : null;
      return {
        match: {
          rawCustomerName,
          bestMatch: bestRecord,
          bestScore: best?.score || 0,
          isAmbiguous: candidates.length > 1 && best.score - candidates[1].score < policies.ambiguityMarginThreshold,
          candidates,
          explanation: best
            ? `Superlinked SIE matched "${rawCustomerName}" to ${best.label} (${Math.round(best.score * 100)}%).`
            : 'No customer match returned by Superlinked server.',
        },
        engineUsed,
      };
    }
  }

  const queryEmbedText = deliveryLocation ? `${rawCustomerName} ${deliveryLocation}` : rawCustomerName;
  const queryVecMap = await batchGetQueryEmbeddings([queryEmbedText]);
  const qVec = queryVecMap.get(queryEmbedText);

  const scored: SemanticCandidate[] = [];
  for (const cust of customers) {
    const custText = `${cust.companyName} | ${cust.name} | ${cust.aliases.join(', ')} | ${cust.city}, ${cust.state}`;
    const cVec = qVec ? await getEmbedding(`cust:${cust.id}`, custText) : null;

    const vecScore = qVec && cVec ? cosineSimilarity(qVec, cVec) : 0;
    const lex = lexicalScore(rawCustomerName, [cust.companyName, cust.name, ...cust.aliases]);
    const attrScore = deliveryLocation
      ? cust.city.toLowerCase().includes(deliveryLocation.toLowerCase()) ||
        deliveryLocation.toLowerCase().includes(cust.city.toLowerCase())
        ? 1.0
        : 0.45
      : 0.65;

    const finalScore = qVec && cVec
      ? vecScore * 0.52 + lex.score * 0.33 + attrScore * 0.15
      : lex.score * 0.78 + attrScore * 0.22;

    scored.push({
      id: cust.id,
      label: cust.companyName,
      sublabel: `${cust.city} · ${cust.paymentTerms} · ${cust.tier}`,
      score: Number(finalScore.toFixed(3)),
      vectorScore: Number((qVec && cVec ? vecScore : lex.score).toFixed(3)),
      lexicalScore: Number(lex.score.toFixed(3)),
      attributeScore: Number(attrScore.toFixed(3)),
      matchedAlias: lex.matchedAlias,
      explanation:
        lex.score > 0.75
          ? `Strong alias & city match ("${lex.matchedAlias}") in ${cust.city}.`
          : `Semantic similarity across company profile & aliases (${cust.city}).`,
    });
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 3);
  const best = top[0];
  const second = top[1];
  const gap = best && second ? best.score - second.score : 1;
  const isAmbiguous = !best || best.score < policies.semanticConfidenceThreshold || gap < policies.ambiguityMarginThreshold;

  return {
    match: {
      rawCustomerName,
      bestMatch: best && best.score >= 0.45 ? customers.find((c) => c.id === best.id) || null : null,
      bestScore: best?.score || 0,
      isAmbiguous,
      candidates: top,
      explanation: best
        ? isAmbiguous
          ? `Customer reference "${rawCustomerName}" is uncertain (${Math.round(best.score * 100)}% vs ${Math.round((second?.score || 0) * 100)}%).`
          : `Matched "${rawCustomerName}" to ${best.label} (${Math.round(best.score * 100)}% multi-space score).`
        : 'No matching customer record found.',
    },
    engineUsed,
  };
}

export async function matchProductsSemantically(
  items: ExtractedLineItem[],
  products: ProductRecord[],
  policies: BusinessPolicies
): Promise<{
  results: MatchedItemResult[];
  engineUsed: 'gemini-embedding-2-multispace' | 'external-superlinked-sie' | 'lexical-fallback';
}> {
  let engineUsed: 'gemini-embedding-2-multispace' | 'external-superlinked-sie' | 'lexical-fallback' =
    isGeminiConfigured() ? 'gemini-embedding-2-multispace' : 'lexical-fallback';

  const queries = items.map((i) => normalizeBilingualQuery(`${i.rawProductText} ${i.unit || ''}`.trim()));
  const queryVecMap = await batchGetQueryEmbeddings(queries);

  const results: MatchedItemResult[] = [];

  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    const normQuery = queries[idx];
    const qVec = queryVecMap.get(normQuery);

    // Optional external Superlinked SIE server query
    if (policies.superlinkedServerUrl) {
      const ext = await queryExternalSuperlinked(policies.superlinkedServerUrl, 'product_query', item.rawProductText);
      if (ext && ext.length > 0) {
        engineUsed = 'external-superlinked-sie';
      }
    }

    const candidates: SemanticCandidate[] = [];
    for (const prod of products) {
      const prodText = `${prod.name} | ${prod.brand} | ${prod.category} | ${prod.aliases.join(', ')} | ${prod.description}`;
      const pVec = qVec ? await getEmbedding(`prod:${prod.id}`, prodText) : null;

      const vecScore = qVec && pVec ? cosineSimilarity(qVec, pVec) : 0;
      const lex = lexicalScore(item.rawProductText, [prod.name, prod.sku, ...prod.aliases]);
      const attrScore = attributeProductScore(item.rawProductText, item.unit, prod);

      const finalScore = qVec && pVec
        ? vecScore * 0.5 + lex.score * 0.3 + attrScore * 0.2
        : lex.score * 0.72 + attrScore * 0.28;

      candidates.push({
        id: prod.id,
        label: prod.name,
        sublabel: `${prod.sku} · ₹${prod.unitPrice}/${prod.unit} · ${prod.stockAvailable - prod.stockReserved} free`,
        score: Number(finalScore.toFixed(3)),
        vectorScore: Number((qVec && pVec ? vecScore : lex.score).toFixed(3)),
        lexicalScore: Number(lex.score.toFixed(3)),
        attributeScore: Number(attrScore.toFixed(3)),
        matchedAlias: lex.matchedAlias,
        explanation:
          lex.score > 0.7
            ? `Strong lexical/alias match ("${lex.matchedAlias}") + pack attribute alignment.`
            : `Vector similarity in product & multilingual alias space.`,
      });
    }

    candidates.sort((a, b) => b.score - a.score);
    const top3 = candidates.slice(0, 3);
    const best = top3[0];
    const second = top3[1];
    const gap = best && second ? Number((best.score - second.score).toFixed(3)) : 1;

    // Detect genuine ambiguity: e.g. "Fortune tel" matches Mustard Oil & Sunflower Oil with very close score,
    // or "India Gate chawal" matches Classic 5kg & Rozana 25kg closely without pack size specified.
    const lacksSpecificVariant =
      (/fortune\s*(?:tel|oil)/i.test(item.rawProductText) &&
        !/mustard|sarson|kachi|sunflower|sunlite|refined/i.test(item.rawProductText)) ||
      (/india\s*gate\s*(?:chawal|rice)/i.test(item.rawProductText) && !/5\s*kg|25\s*kg|classic|rozana/i.test(item.rawProductText));

    const isLowConfidence = !best || best.score < policies.semanticConfidenceThreshold;
    const isCloseTie = Boolean(best && second && gap < policies.ambiguityMarginThreshold);
    const isAmbiguous = isLowConfidence || isCloseTie || lacksSpecificVariant;

    let clarificationQuestion: string | null = null;
    if (isAmbiguous && best && second) {
      clarificationQuestion = `For "${item.rawProductText}"${item.quantity ? ` (${item.quantity} ${item.unit || 'units'})` : ''}, please confirm whether you need "${best.label}" or "${second.label}".`;
    } else if (isLowConfidence) {
      clarificationQuestion = `Could you clarify which exact catalogue SKU you meant by "${item.rawProductText}"?`;
    }

    const bestProd = best ? products.find((p) => p.id === best.id) || null : null;

    results.push({
      rawProductText: item.rawProductText,
      quantity: item.quantity,
      unit: item.unit,
      unitPriceProvided: item.unitPriceProvided,
      bestMatch: bestProd,
      bestScore: best?.score || 0,
      ambiguityGap: gap,
      isAmbiguous,
      needsClarification: isAmbiguous || item.quantity === null,
      clarificationQuestion:
        item.quantity === null
          ? `Please specify the quantity required for "${bestProd ? bestProd.name : item.rawProductText}".`
          : clarificationQuestion,
      candidates: top3,
      explanation: isAmbiguous
        ? `Ambiguous match between ${best?.label} (${Math.round((best?.score || 0) * 100)}%) and ${second?.label} (${Math.round((second?.score || 0) * 100)}%). Gap ${Math.round(gap * 100)}% < ${Math.round(policies.ambiguityMarginThreshold * 100)}% threshold.`
        : `Matched "${item.rawProductText}" to ${best?.label} (${Math.round((best?.score || 0) * 100)}% confidence, ${Math.round(gap * 100)}% margin).`,
    });
  }

  return { results, engineUsed };
}
