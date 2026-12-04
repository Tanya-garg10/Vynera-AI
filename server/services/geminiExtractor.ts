import { Type } from '@google/genai';
import { DetectedLanguage, ExtractedOrderData, InputChannel } from '../../src/types/vynera.ts';
import { getGeminiClient, isGeminiConfigured } from './geminiClient.ts';

interface ExtractionInput {
  channel: InputChannel;
  textInput?: string;
  fileBuffer?: Buffer;
  mimeType?: string;
  fileName?: string;
}

const extractionSchema = {
  type: Type.OBJECT,
  properties: {
    customerName: {
      type: Type.STRING,
      description: 'Customer or shop/company name explicitly mentioned in the input, or empty string if missing.',
    },
    customerPhone: {
      type: Type.STRING,
      description: 'Phone number if explicitly mentioned, else empty string.',
    },
    deliveryDate: {
      type: Type.STRING,
      description: 'Delivery date/time preference explicitly mentioned (e.g. "kal subah", "tomorrow morning", "2026-12-05"), else empty string.',
    },
    deliveryLocation: {
      type: Type.STRING,
      description: 'City, address, or unloading gate explicitly mentioned, else empty string.',
    },
    paymentTerms: {
      type: Type.STRING,
      description: 'Payment terms explicitly mentioned (e.g. "15 days credit", "Net 15", "Cash"), else empty string.',
    },
    additionalInstructions: {
      type: Type.STRING,
      description: 'Any special delivery/handling instructions, else empty string.',
    },
    detectedLanguage: {
      type: Type.STRING,
      description: 'One of: Hindi, English, Hinglish, Mixed',
    },
    transcriptionOrOcrText: {
      type: Type.STRING,
      description: 'Exact verbatim transcription (for audio) or OCR text (for image/PDF) or cleaned original text.',
    },
    extractionConfidence: {
      type: Type.NUMBER,
      description: 'Confidence score between 0 and 1 based on legibility and clarity of the input.',
    },
    missingFields: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'List of important order fields that were NOT provided (e.g. customerName, deliveryDate, unitPrice).',
    },
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          rawProductText: {
            type: Type.STRING,
            description: 'Exact product phrase mentioned by customer, without guessing unmentioned variants.',
          },
          quantity: {
            type: Type.NUMBER,
            description: 'Numeric quantity requested, or 0 if not specified.',
          },
          unit: {
            type: Type.STRING,
            description: 'Unit mentioned (bag, tin, pkt, box, sack, pouch, kg, L), or empty string if omitted.',
          },
          unitPriceProvided: {
            type: Type.NUMBER,
            description: 'Unit price explicitly quoted by customer, or 0 if not provided.',
          },
          notes: {
            type: Type.STRING,
            description: 'Any item-specific note, else empty string.',
          },
        },
        required: ['rawProductText', 'quantity', 'unit', 'unitPriceProvided'],
      },
    },
  },
  required: [
    'customerName',
    'detectedLanguage',
    'transcriptionOrOcrText',
    'extractionConfidence',
    'missingFields',
    'items',
  ],
};

function normalizeNullableString(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeDetectedLanguage(val: unknown): DetectedLanguage {
  if (val === 'Hindi' || val === 'English' || val === 'Hinglish' || val === 'Mixed') {
    return val;
  }
  return 'Mixed';
}

export async function extractOrderWithGemini(input: ExtractionInput): Promise<{
  extracted: ExtractedOrderData;
  aiModelUsed: string;
}> {
  if (!isGeminiConfigured()) {
    throw new Error(
      'GEMINI_API_KEY is missing. Please configure GEMINI_API_KEY in Settings > Secrets to run live multimodal AI extraction.'
    );
  }

  const ai = getGeminiClient();
  let workingText = (input.textInput || '').trim();
  let modelLabel = 'gemini-4-hydrogen';

  // Step 1: Dedicated speech transcription when audio file is provided
  if (input.fileBuffer && input.mimeType?.startsWith('audio/')) {
    const audioPart = {
      inlineData: {
        mimeType: input.mimeType,
        data: input.fileBuffer.toString('base64'),
      },
    };
    const transcriptRes = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          audioPart,
          {
            text: 'Transcribe this Indian B2B business voice note verbatim. Preserve Hindi, Hinglish, and English words accurately including product names, numbers, and customer names.',
          },
        ],
      },
    });
    const transcriptText = (transcriptRes.text || '').trim();
    workingText = workingText ? `${transcriptText}\n\nNote: ${workingText}` : transcriptText;
    modelLabel = 'gemini-3.5-transcribe + gemini-4-hydrogen';
  }

  const systemInstruction = `You are Vynera AI's Precision Extraction Engine for Indian MSME B2B wholesale operations.
Rules:
1. Understand Hindi (Devanagari & Romanized Hinglish) and English seamlessly.
2. Extract ONLY facts explicitly present in the message, audio transcript, handwritten photo, or PDF invoice.
3. NEVER invent missing customer names, quantities, unit prices, or specific product variants (for example, if the customer wrote "Fortune tel", extract rawProductText as "Fortune tel" — do NOT guess Mustard vs Sunflower).
4. If quantity or unitPrice is not stated, set 0 in the numeric field and record the missing field in missingFields.
5. For handwritten photos or PDFs, transcribe all readable text verbatim into transcriptionOrOcrText.`;

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

  if (
    input.fileBuffer &&
    input.mimeType &&
    (input.mimeType.startsWith('image/') || input.mimeType === 'application/pdf')
  ) {
    parts.push({
      inlineData: {
        mimeType: input.mimeType,
        data: input.fileBuffer.toString('base64'),
      },
    });
  }

  const promptText = workingText
    ? `Channel: ${input.channel}\nInput text / context:\n"""\n${workingText}\n"""\nExtract all structured order fields accurately.`
    : `Channel: ${input.channel}\nFile: ${input.fileName || 'uploaded media'}\nRead the attached image or PDF document completely, transcribe its contents into transcriptionOrOcrText, and extract all structured order fields accurately.`;

  parts.push({ text: promptText });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: extractionSchema,
    },
  });

  const rawJson = (response.text || '{}').trim();
  const parsed = JSON.parse(rawJson);

  const items = Array.isArray(parsed.items)
    ? parsed.items
        .filter((it: Record<string, unknown>) => typeof it?.rawProductText === 'string' && it.rawProductText.trim())
        .map((it: Record<string, unknown>) => ({
          rawProductText: String(it.rawProductText).trim(),
          quantity: typeof it.quantity === 'number' && it.quantity > 0 ? it.quantity : null,
          unit: normalizeNullableString(it.unit),
          unitPriceProvided:
            typeof it.unitPriceProvided === 'number' && it.unitPriceProvided > 0 ? it.unitPriceProvided : null,
          notes: normalizeNullableString(it.notes),
        }))
    : [];

  const extracted: ExtractedOrderData = {
    customerName: normalizeNullableString(parsed.customerName),
    customerPhone: normalizeNullableString(parsed.customerPhone),
    deliveryDate: normalizeNullableString(parsed.deliveryDate),
    deliveryLocation: normalizeNullableString(parsed.deliveryLocation),
    paymentTerms: normalizeNullableString(parsed.paymentTerms),
    additionalInstructions: normalizeNullableString(parsed.additionalInstructions),
    detectedLanguage: normalizeDetectedLanguage(parsed.detectedLanguage),
    transcriptionOrOcrText:
      normalizeNullableString(parsed.transcriptionOrOcrText) || workingText || 'No readable text detected.',
    items,
    extractionConfidence:
      typeof parsed.extractionConfidence === 'number'
        ? Math.max(0, Math.min(1, parsed.extractionConfidence))
        : 0.85,
    missingFields: Array.isArray(parsed.missingFields)
      ? parsed.missingFields.map((x: unknown) => String(x)).filter(Boolean)
      : [],
  };

  return { extracted, aiModelUsed: modelLabel };
}
