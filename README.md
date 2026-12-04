# Vynera AI — From Every Conversation to Intelligent Action

## Workflow
Vynera AI performs the daily order-intake, catalogue reconciliation, credit-control, and dispatch-confirmation workflow of an **Indian MSME wholesale operations coordinator and sales-desk supervisor**. Currently, distributors receive hundreds of unstructured orders across WhatsApp texts, Hindi/English voice notes, handwritten shop-counter slips, and PDF purchase orders, requiring staff to manually read messages, guess slang product names, check stock and buyer credit in spreadsheets, and draft replies by hand.

## Input
Vynera AI ingests unstructured, multilingual (Hindi, Hinglish, English, and mixed) business communications across four modalities:
- **WhatsApp / Text Messages**: Informal Hindi, Romanized Hinglish, and English order requests (`"20 bag Tata namak 1kg aur 12 bori Aashirvaad atta"`).
- **Voice Notes**: Pre-recorded audio files or live microphone recordings transcribed via `gemini-3.5-transcribe`.
- **Handwritten Order Photographs**: Shop-counter notebook slips and delivery chits read via `gemini-4-hydrogen` multimodal vision.
- **PDF Invoices & Purchase Orders**: Digital or scanned purchase orders parsed directly via multimodal document extraction.

## Action
For every incoming request, Vynera AI executes a deterministic, auditable pipeline:
1. **Extracts** structured JSON (`customerName`, `items[]`, `quantity`, `unit`, `deliveryDate`, `deliveryLocation`, `paymentTerms`, `missingFields`) without inventing unstated values.
2. **Matches** messy/transliterated product and customer references against master records using a **Multi-Space Semantic Index** (`gemini-embedding-2` dense vectors + Hindi/English bilingual lexical trigrams + pack-size/location attributes, or an external Superlinked SIE server when configured).
3. **Detects Ambiguity**: Computes top-1 vs. top-2 score margin; when ambiguous (e.g., `"Fortune tel"` matching both Mustard Oil 15L and Sunflower Oil 15L), pauses and asks targeted clarification questions instead of guessing.
4. **Evaluates Business Rules**: Checks free warehouse stock, wholesale MOQ, buyer credit ceiling, overdue invoice age, delivery zone coverage, and monetary approval gates.
5. **Gates Monetary Commitments**: Routes recommendations (`Approved`, `Partially Approved`, `On Hold`, `Needs Clarification`) to the **Human Approval Center** with a safety-checked Hindi/English reply draft and reserves stock only upon explicit human sign-off.

## Proof
Every processed workflow produces a verifiable, exportable **Structured JSON Record** and an immutable **Activity & Audit Trail** containing:
- Exact verbatim OCR/transcription output and `missingFields` list.
- Top-3 semantic candidates with per-subspace scores (`vectorScore`, `lexicalScore`, `attributeScore`) and calculated `ambiguityGap`.
- Per-rule pass/warn/fail diagnostics with exact INR credit exposure and stock counts.
- Safety validation notes on the drafted multilingual reply and timestamped human approval signature.

---

## Problem Statement
Indian MSMEs process over 80% of B2B wholesale orders through conversational channels (WhatsApp, phone calls, paper chits) in mixed Hindi and English. Generic chatbots fail because they hallucinate missing quantities, blindly pick wrong SKU variants, ignore overdue accounts, and send unapproved monetary commitments.

## Solution Overview
Vynera AI bridges unstructured conversation and ERP-grade operations by combining Gemini multimodal extraction, multi-space semantic entity resolution, deterministic business-rule enforcement, and mandatory human-in-the-loop approval.

## Architecture Diagram
```
[WhatsApp Text / Voice Note / Handwritten Photo / PDF]
                         │
                         ▼
         [Gemini Multimodal Extraction Engine]
      (gemini-3.5-transcribe + gemini-4-hydrogen)
                         │
                         ▼
       [Multi-Space Semantic Matching Layer]
   ┌─────────────────────┴─────────────────────┐
   ▼                                           ▼
[Gemini Embedding-2 Multi-Space]   [Optional External Superlinked SIE]
   └─────────────────────┬─────────────────────┘
                         │  (Ambiguity Margin Check -> Clarify if uncertain)
                         ▼
        [Deterministic Business Rules Engine]
   (Stock · MOQ · Credit Limit · Overdue Days · Zone)
                         │
                         ▼
      [Human Approval Center + Multilingual Reply]
   (Approve / Reject / Request Changes -> Reserve Stock)
                         │
                         ▼
    [Persistent Workspace Store + Immutable Audit Log]
```

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Motion (Framer Motion), Lucide Icons
- **Backend**: Node.js, Express, TypeScript (`tsx`), Multer file uploads, persistent JSON store (`/data/vynera-db.json`)
- **AI & Multimodal**: `@google/genai` (`gemini-4-hydrogen`, `gemini-3.5-transcribe`, `gemini-embedding-2`)
- **Semantic Indexing**: Native Multi-Space Semantic Engine + `/superlinked_sie/app.py` Superlinked SIE reference server

## Superlinked SIE Integration Explanation
Vynera AI implements a multi-space semantic retrieval architecture aligned with Superlinked SIE:
- **Space 1 (Dense Semantic Embedding Space)**: Embeds product names, Hindi/Hinglish aliases (`namak`, `sarson tel`, `chawal`, `bori`), and descriptions using `gemini-embedding-2`.
- **Space 2 (Lexical & Bilingual Alias Space)**: Computes trigram similarity and bilingual trade-term normalization.
- **Space 3 (Structured Attribute Space)**: Scores pack-size (`1kg`, `5kg`, `15L`), unit (`tin`, `bag`, `pkt`), and buyer city alignment.
- **Ambiguity Guardrail**: Calculates `ambiguityGap = top1.score - top2.score`. If the gap is below `ambiguityMarginThreshold`, Vynera triggers `Needs Clarification`.
- **Standalone Superlinked Server**: `/superlinked_sie/app.py` provides the exact `sl.Schema`, `sl.TextSimilaritySpace`, `sl.Index`, and `sl.Query` definitions for running an external Python Superlinked Server and connecting it via `SUPERLINKED_SERVER_URL` in **Settings**.

## Installation & Running Locally
```bash
npm install
cp .env.example .env
# Set GEMINI_API_KEY in .env
npm run dev
```
Open `http://localhost:3000`.

### Optional Standalone Superlinked SIE Server
```bash
cd superlinked_sie
pip install -r requirements.txt
```
Set `SUPERLINKED_SERVER_URL=http://localhost:8080` in Settings or `.env`.

## Environment Variables
| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Yes | Server-side Gemini extraction, transcription, embeddings, and reply drafting |
| `APP_URL` | No | Hosted application URL |
| `SUPERLINKED_SERVER_URL` | No | Optional external Python Superlinked SIE server URL |

## Five Included Demo Scenarios
1. **Hindi WhatsApp Text Order**: Sharma Kirana Store requests Tata namak and Aashirvaad atta in Hinglish with 15-day credit.
2. **English Voice Note Order**: Mahaveer Trading Co. requests Fortune Sunflower Oil & Amul Ghee (also supports live mic recording).
3. **Handwritten Order Photograph**: Real shop-counter handwritten notebook photo parsed via multimodal vision OCR.
4. **Ambiguous Product Reference**: `"10 tin Fortune tel"` and `"15 pack India Gate chawal"` trigger ambiguity detection and clarification questions.
5. **Credit & Inventory Rule Violation**: Gupta Wholesalers exceeds credit limit, has 38 overdue days, and exceeds free warehouse stock -> placed `On Hold` with detailed explanation.

## Limitations & Future Scope
- Currently uses a local atomic JSON datastore (`/data/vynera-db.json`); production multi-tenant deployments can swap `/server/db.ts` to PostgreSQL or Firestore.
- Direct WhatsApp Business Cloud API webhooks and Tally/Zoho Books invoice sync can be wired onto `/api/workflows/process` and `/api/workflows/:id/approve`.
