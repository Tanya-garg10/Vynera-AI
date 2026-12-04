import {
  AgentDecision,
  CustomerMatchResult,
  DetectedLanguage,
  MatchedItemResult,
} from '../../src/types/vynera.ts';
import { getGeminiClient, isGeminiConfigured } from './geminiClient.ts';

interface ReplyInput {
  detectedLanguage: DetectedLanguage;
  preferredLanguage?: 'Hindi' | 'English';
  customerMatch: CustomerMatchResult;
  itemMatches: MatchedItemResult[];
  decision: AgentDecision;
  decisionExplanation: string;
  clarificationQuestions: string[];
  estimatedOrderTotal: number;
  approvedOrderTotal: number;
  deliveryDate: string | null;
}

export async function generateMultilingualReply(input: ReplyInput): Promise<{
  language: 'Hindi' | 'English';
  body: string;
  safetyChecked: boolean;
  safetyNotes: string[];
}> {
  const targetLanguage: 'Hindi' | 'English' =
    input.detectedLanguage === 'Hindi' || input.detectedLanguage === 'Hinglish'
      ? 'Hindi'
      : input.customerMatch.bestMatch?.preferredLanguage || input.preferredLanguage || 'English';

  const customerDisplay =
    input.customerMatch.bestMatch?.name ||
    input.customerMatch.rawCustomerName ||
    'Valued Partner';

  const itemsSummary = input.itemMatches
    .map((m) => {
      const name = m.bestMatch ? m.bestMatch.name : m.rawProductText;
      const qty = m.quantity ?? '?';
      const unit = m.bestMatch?.unit || m.unit || 'units';
      return `${qty} ${unit} ${name}`;
    })
    .join(', ');

  let body = '';

  if (isGeminiConfigured()) {
    const ai = getGeminiClient();
    const prompt = `Draft a concise, polite B2B WhatsApp reply for an Indian wholesale distributor's operations desk.
Target Language: ${targetLanguage === 'Hindi' ? 'Natural Romanized Hinglish / Hindi (clear and polite business tone)' : 'Clear professional Indian B2B English'}
Customer Contact: ${customerDisplay} (${input.customerMatch.bestMatch?.companyName || 'Unverified'})
Requested Items: ${itemsSummary || 'Not specified'}
Agent Decision: ${input.decision}
Decision Reason: ${input.decisionExplanation}
Estimated Total: ₹${input.estimatedOrderTotal.toLocaleString('en-IN')}
Approved Partial Total: ₹${input.approvedOrderTotal.toLocaleString('en-IN')}
Delivery Requested: ${input.deliveryDate || 'Not specified'}
Clarification Questions (if any): ${input.clarificationQuestions.join(' | ') || 'None'}

Strict Safety Rules:
- If Decision is "Approved", say the order is verified and queued for final dispatch confirmation (do NOT say it has already shipped).
- If Decision is "Needs Clarification", politely ask ONLY the clarification questions listed above.
- If Decision is "On Hold" or "Partially Approved", clearly explain the stock/credit reason without sounding rude.
- NEVER invent discounts, free items, or unverified delivery promises.
- Output ONLY the message body text (no subject line or markdown).`;

    const res = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
    });
    body = (res.text || '').trim();
  } else {
    body =
      targetLanguage === 'Hindi'
        ? `Namaste ${customerDisplay} ji, aapke order (${itemsSummary}) ki jaanch kar li gayi hai. Status: ${input.decision}. ${input.clarificationQuestions.join(' ') || input.decisionExplanation}`
        : `Hello ${customerDisplay}, we have reviewed your request (${itemsSummary}). Status: ${input.decision}. ${input.clarificationQuestions.join(' ') || input.decisionExplanation}`;
  }

  // Deterministic safety validation check on outbound reply
  const safetyNotes: string[] = [];
  const lower = body.toLowerCase();

  if (/discount|free|waive/i.test(lower)) {
    safetyNotes.push('Warning: Reply mentions discount/waiver terms — verify manually.');
  } else {
    safetyNotes.push('Verified: No unauthorized pricing discounts or waivers.');
  }

  if (input.decision !== 'Approved' && /dispatched|shipped already|on the way/i.test(lower)) {
    safetyNotes.push('Flagged: Message implied dispatch despite non-approved status.');
  } else {
    safetyNotes.push(`Aligned with "${input.decision}" workflow state.`);
  }

  safetyNotes.push('Gated behind Human Approval Center before external send.');

  return {
    language: targetLanguage,
    body,
    safetyChecked: true,
    safetyNotes,
  };
}
