import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { appendAuditLog, loadDb, resetDbToSeed, saveDb } from './server/db.ts';
import { DEMO_SCENARIOS } from './server/seedData.ts';
import { evaluateBusinessRules } from './server/services/businessRules.ts';
import { isGeminiConfigured } from './server/services/geminiClient.ts';
import { extractOrderWithGemini } from './server/services/geminiExtractor.ts';
import { generateMultilingualReply } from './server/services/replyGenerator.ts';
import {
  matchCustomerSemantically,
  matchProductsSemantically,
  pingSuperlinkedServer,
} from './server/services/semanticEngine.ts';
import {
  ApprovalStatus,
  BusinessPolicies,
  CustomerRecord,
  InputChannel,
  OrderWorkflowRecord,
  ProductRecord,
} from './src/types/vynera.ts';

const PORT = Number(process.env.PORT) || 4242;
const UPLOAD_DIR = path.resolve(process.cwd(), 'data', 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

function generateWorkflowId(): string {
  const num = Math.floor(1050 + Math.random() * 8900);
  return `WF-2026-${num}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));
  app.use('/uploads', express.static(UPLOAD_DIR));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, geminiConfigured: isGeminiConfigured() });
  });

  // Full workspace state
  app.get('/api/state', async (_req, res) => {
    const db = loadDb();
    const superlinkedConnected = db.policies.superlinkedServerUrl
      ? await pingSuperlinkedServer(db.policies.superlinkedServerUrl)
      : false;

    res.json({
      customers: db.customers,
      products: db.products,
      workflows: db.workflows,
      auditLogs: db.auditLogs,
      policies: db.policies,
      demoScenarios: DEMO_SCENARIOS,
      systemInfo: {
        geminiConfigured: isGeminiConfigured(),
        superlinkedServerConnected: superlinkedConnected,
        semanticEngineMode: superlinkedConnected
          ? 'External Superlinked SIE Server'
          : isGeminiConfigured()
          ? 'Gemini Embedding-2 Multi-Space Index'
          : 'Lexical Bilingual Fallback',
      },
    });
  });

  // Process incoming multimodal request (text, voice audio, image, PDF, or demo scenario)
  app.post('/api/workflows/process', upload.single('file'), async (req, res) => {
    try {
      const db = loadDb();
      const channel = (req.body.channel || 'whatsapp_text') as InputChannel;
      const textInput = typeof req.body.textInput === 'string' ? req.body.textInput : undefined;
      const sourceLabel =
        typeof req.body.sourceLabel === 'string' && req.body.sourceLabel.trim()
          ? req.body.sourceLabel.trim()
          : channel === 'voice_note'
          ? 'Voice Note'
          : channel === 'handwritten_photo'
          ? 'Order Photo'
          : channel === 'pdf_invoice'
          ? 'PDF Document'
          : 'WhatsApp Message';
      const scenarioKey = typeof req.body.scenarioKey === 'string' ? req.body.scenarioKey : undefined;
      const demoMediaPath = typeof req.body.demoMediaPath === 'string' ? req.body.demoMediaPath : undefined;

      let fileBuffer: Buffer | undefined;
      let mimeType: string | undefined;
      let fileName: string | undefined;
      let mediaUrl: string | undefined;

      if (req.file) {
        fileBuffer = req.file.buffer;
        mimeType = req.file.mimetype;
        fileName = req.file.originalname;
        const safeName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        fs.writeFileSync(path.join(UPLOAD_DIR, safeName), fileBuffer);
        mediaUrl = `/uploads/${safeName}`;
      } else if (demoMediaPath && demoMediaPath.startsWith('/src/assets/')) {
        const resolved = path.resolve(process.cwd(), demoMediaPath.replace(/^\//, ''));
        if (fs.existsSync(resolved)) {
          fileBuffer = fs.readFileSync(resolved);
          mimeType = resolved.endsWith('.png') ? 'image/png' : 'image/jpeg';
          fileName = path.basename(resolved);
          mediaUrl = demoMediaPath;
        }
      }

      if (!textInput?.trim() && !fileBuffer) {
        res.status(400).json({ error: 'Please provide a message or upload an audio, image, or PDF file.' });
        return;
      }

      // 1. Multimodal Extraction
      const { extracted, aiModelUsed } = await extractOrderWithGemini({
        channel,
        textInput,
        fileBuffer,
        mimeType,
        fileName,
      });

      // 2. Semantic Matching (Customer & Products)
      const custRes = await matchCustomerSemantically(
        extracted.customerName,
        extracted.deliveryLocation,
        db.customers,
        db.policies
      );

      const prodRes = await matchProductsSemantically(extracted.items, db.products, db.policies);
      const semanticEngineUsed =
        prodRes.engineUsed === 'external-superlinked-sie' || custRes.engineUsed === 'external-superlinked-sie'
          ? 'external-superlinked-sie'
          : prodRes.engineUsed;

      // 3. Deterministic Business Rules Evaluation
      const rules = evaluateBusinessRules(
        custRes.match,
        prodRes.results,
        extracted.deliveryLocation,
        db.policies
      );

      // 4. Multilingual Reply Drafting + Safety Check
      const reply = await generateMultilingualReply({
        detectedLanguage: extracted.detectedLanguage,
        preferredLanguage: custRes.match.bestMatch?.preferredLanguage,
        customerMatch: custRes.match,
        itemMatches: prodRes.results,
        decision: rules.agentDecision,
        decisionExplanation: rules.decisionExplanation,
        clarificationQuestions: rules.clarificationQuestions,
        estimatedOrderTotal: rules.estimatedOrderTotal,
        approvedOrderTotal: rules.approvedOrderTotal,
        deliveryDate: extracted.deliveryDate,
      });

      const workflowId = generateWorkflowId();
      const now = new Date().toISOString();

      const workflow: OrderWorkflowRecord = {
        id: workflowId,
        scenarioKey,
        createdAt: now,
        updatedAt: now,
        channel,
        sourceLabel,
        rawTextInput: textInput,
        mediaUrl,
        mediaMimeType: mimeType,
        mediaFileName: fileName,
        extracted,
        customerMatch: custRes.match,
        itemMatches: prodRes.results,
        ruleChecks: rules.ruleChecks,
        estimatedOrderTotal: rules.estimatedOrderTotal,
        approvedOrderTotal: rules.approvedOrderTotal,
        agentDecision: rules.agentDecision,
        decisionExplanation: rules.decisionExplanation,
        clarificationQuestions: rules.clarificationQuestions,
        approvalStatus: 'Pending Review',
        generatedReply: {
          ...reply,
          sentToCustomer: false,
        },
        semanticEngineUsed,
        aiModelUsed,
        isDemoScenario: Boolean(scenarioKey),
        auditTrail: [],
      };

      db.workflows.unshift(workflow);
      saveDb(db);

      appendAuditLog({
        actor: 'Vynera Multimodal Engine',
        action: 'WORKFLOW_CREATED',
        details: `Processed ${channel} (${extracted.detectedLanguage}) via ${aiModelUsed} -> Decision: ${rules.agentDecision}`,
        workflowId,
      });

      appendAuditLog({
        actor: 'Semantic Intelligence Layer',
        action: 'SEMANTIC_MATCH_COMPLETED',
        details: `Engine: ${semanticEngineUsed}. Matched ${prodRes.results.length} item(s); ${
          prodRes.results.filter((i) => i.isAmbiguous).length
        } flagged ambiguous.`,
        workflowId,
      });

      const updatedDb = loadDb();
      const saved = updatedDb.workflows.find((w) => w.id === workflowId);
      res.json({ workflow: saved });
    } catch (err) {
      console.error('Workflow processing failed:', err);
      const message = err instanceof Error ? err.message : 'Failed to process order workflow.';
      res.status(500).json({ error: message });
    }
  });

  // Resolve clarification on an existing workflow
  app.post('/api/workflows/:id/clarify', async (req, res) => {
    try {
      const db = loadDb();
      const wf = db.workflows.find((w) => w.id === req.params.id);
      if (!wf) {
        res.status(404).json({ error: 'Workflow not found.' });
        return;
      }

      const { clarificationText, selectedProductByIndex, selectedCustomerId } = req.body as {
        clarificationText?: string;
        selectedProductByIndex?: Record<string, string>;
        selectedCustomerId?: string;
      };

      // Direct SKU / Customer overrides if user picked candidates in UI
      if (selectedCustomerId) {
        const cust = db.customers.find((c) => c.id === selectedCustomerId);
        if (cust) {
          wf.customerMatch.bestMatch = cust;
          wf.customerMatch.bestScore = 1.0;
          wf.customerMatch.isAmbiguous = false;
          wf.customerMatch.explanation = `Manually confirmed customer account ${cust.companyName}.`;
        }
      }

      if (selectedProductByIndex) {
        for (const [idxStr, prodId] of Object.entries(selectedProductByIndex)) {
          const idx = Number(idxStr);
          const prod = db.products.find((p) => p.id === prodId);
          if (!Number.isNaN(idx) && wf.itemMatches[idx] && prod) {
            wf.itemMatches[idx].bestMatch = prod;
            wf.itemMatches[idx].bestScore = 1.0;
            wf.itemMatches[idx].isAmbiguous = false;
            wf.itemMatches[idx].needsClarification = wf.itemMatches[idx].quantity === null;
            wf.itemMatches[idx].clarificationQuestion = null;
            wf.itemMatches[idx].explanation = `Clarified selection to ${prod.name} (${prod.sku}).`;
          }
        }
      }

      if (clarificationText && clarificationText.trim()) {
        wf.clarificationResponse = clarificationText.trim();
        const combined = `${wf.extracted.transcriptionOrOcrText}\nCustomer Clarification: ${clarificationText.trim()}`;
        const { extracted } = await extractOrderWithGemini({
          channel: wf.channel,
          textInput: combined,
        });
        wf.extracted = {
          ...extracted,
          customerName: extracted.customerName || wf.extracted.customerName,
          deliveryDate: extracted.deliveryDate || wf.extracted.deliveryDate,
          deliveryLocation: extracted.deliveryLocation || wf.extracted.deliveryLocation,
        };
        const custRes = await matchCustomerSemantically(
          wf.extracted.customerName,
          wf.extracted.deliveryLocation,
          db.customers,
          db.policies
        );
        const prodRes = await matchProductsSemantically(wf.extracted.items, db.products, db.policies);
        wf.customerMatch = custRes.match;
        wf.itemMatches = prodRes.results;
      }

      const rules = evaluateBusinessRules(
        wf.customerMatch,
        wf.itemMatches,
        wf.extracted.deliveryLocation,
        db.policies
      );

      wf.ruleChecks = rules.ruleChecks;
      wf.estimatedOrderTotal = rules.estimatedOrderTotal;
      wf.approvedOrderTotal = rules.approvedOrderTotal;
      wf.agentDecision = rules.agentDecision;
      wf.decisionExplanation = rules.decisionExplanation;
      wf.clarificationQuestions = rules.clarificationQuestions;
      wf.approvalStatus = 'Pending Review';

      const reply = await generateMultilingualReply({
        detectedLanguage: wf.extracted.detectedLanguage,
        preferredLanguage: wf.customerMatch.bestMatch?.preferredLanguage,
        customerMatch: wf.customerMatch,
        itemMatches: wf.itemMatches,
        decision: wf.agentDecision,
        decisionExplanation: wf.decisionExplanation,
        clarificationQuestions: wf.clarificationQuestions,
        estimatedOrderTotal: wf.estimatedOrderTotal,
        approvedOrderTotal: wf.approvedOrderTotal,
        deliveryDate: wf.extracted.deliveryDate,
      });

      wf.generatedReply = { ...reply, sentToCustomer: false };
      wf.updatedAt = new Date().toISOString();
      saveDb(db);

      appendAuditLog({
        actor: 'Operations Clarifier',
        action: 'CLARIFICATION_APPLIED',
        details: `Re-evaluated ${wf.id} -> New Decision: ${wf.agentDecision} (₹${wf.estimatedOrderTotal.toLocaleString('en-IN')})`,
        workflowId: wf.id,
      });

      res.json({ workflow: wf });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to clarify workflow.';
      res.status(500).json({ error: message });
    }
  });

  // Human Approval Center action
  app.post('/api/workflows/:id/approve', (req, res) => {
    const db = loadDb();
    const wf = db.workflows.find((w) => w.id === req.params.id);
    if (!wf) {
      res.status(404).json({ error: 'Workflow not found.' });
      return;
    }

    const { decision, notes, editedReplyBody, approvedBy, sendImmediately } = req.body as {
      decision: ApprovalStatus;
      notes?: string;
      editedReplyBody?: string;
      approvedBy?: string;
      sendImmediately?: boolean;
    };

    if (!['Approved', 'Rejected', 'Changes Requested'].includes(decision)) {
      res.status(400).json({ error: 'Invalid approval decision.' });
      return;
    }

    wf.approvalStatus = decision;
    wf.approvedBy = approvedBy || 'Arjun Mehta (Ops Director)';
    wf.approvalNotes = notes || '';
    if (typeof editedReplyBody === 'string' && editedReplyBody.trim()) {
      wf.generatedReply.body = editedReplyBody.trim();
    }

    // Reserve stock upon human approval if not already reserved
    if (decision === 'Approved') {
      for (const item of wf.itemMatches) {
        if (!item.bestMatch || !item.quantity) continue;
        const prod = db.products.find((p) => p.id === item.bestMatch?.id);
        if (prod) {
          const free = Math.max(0, prod.stockAvailable - prod.stockReserved);
          const reserveQty = Math.min(free, item.quantity);
          prod.stockReserved += reserveQty;
        }
      }
      if (sendImmediately) {
        wf.generatedReply.sentToCustomer = true;
        wf.generatedReply.sentAt = new Date().toISOString();
      }
    }

    wf.updatedAt = new Date().toISOString();
    saveDb(db);

    appendAuditLog({
      actor: wf.approvedBy,
      action: `HUMAN_${decision.toUpperCase().replace(/\s+/g, '_')}`,
      details: `${decision} workflow ${wf.id}${notes ? ` — Note: ${notes}` : ''}`,
      workflowId: wf.id,
    });

    res.json({ workflow: wf, products: db.products });
  });

  // Send reply (gated by approval unless purely asking clarification)
  app.post('/api/workflows/:id/send-reply', (req, res) => {
    const db = loadDb();
    const wf = db.workflows.find((w) => w.id === req.params.id);
    if (!wf) {
      res.status(404).json({ error: 'Workflow not found.' });
      return;
    }

    const canSend =
      wf.approvalStatus === 'Approved' ||
      (wf.agentDecision === 'Needs Clarification' && wf.approvalStatus !== 'Rejected');

    if (!canSend) {
      res.status(403).json({
        error: 'Monetary commitments and order confirmations require Human Approval before sending.',
      });
      return;
    }

    wf.generatedReply.sentToCustomer = true;
    wf.generatedReply.sentAt = new Date().toISOString();
    wf.updatedAt = wf.generatedReply.sentAt;
    saveDb(db);

    appendAuditLog({
      actor: wf.approvedBy || 'Ops Desk',
      action: 'CUSTOMER_REPLY_DISPATCHED',
      details: `Sent ${wf.generatedReply.language} reply for ${wf.id}`,
      workflowId: wf.id,
    });

    res.json({ workflow: wf });
  });

  // Live Semantic Intelligence Explorer query
  app.post('/api/semantic/query', async (req, res) => {
    try {
      const db = loadDb();
      const { query, target, unitHint } = req.body as {
        query: string;
        target: 'product' | 'customer';
        unitHint?: string;
      };
      if (!query || !query.trim()) {
        res.status(400).json({ error: 'Query text is required.' });
        return;
      }

      if (target === 'customer') {
        const result = await matchCustomerSemantically(query.trim(), null, db.customers, db.policies);
        res.json(result);
        return;
      }

      const result = await matchProductsSemantically(
        [{ rawProductText: query.trim(), quantity: 10, unit: unitHint || null, unitPriceProvided: null }],
        db.products,
        db.policies
      );
      res.json({ match: result.results[0], engineUsed: result.engineUsed });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Semantic query failed.' });
    }
  });

  // Customers CRUD
  app.post('/api/customers', (req, res) => {
    const db = loadDb();
    const payload = req.body as Partial<CustomerRecord>;
    if (!payload.companyName || !payload.name) {
      res.status(400).json({ error: 'Company name and contact name are required.' });
      return;
    }
    const newCust: CustomerRecord = {
      id: `cust-${Date.now().toString(36)}`,
      name: payload.name.trim(),
      companyName: payload.companyName.trim(),
      aliases: Array.isArray(payload.aliases) ? payload.aliases : [payload.companyName.trim()],
      phone: payload.phone || '+91 98000 00000',
      city: payload.city || 'Jaipur',
      state: payload.state || 'Rajasthan',
      gstin: payload.gstin || '08AABCV0000M1Z1',
      preferredLanguage: payload.preferredLanguage === 'Hindi' ? 'Hindi' : 'English',
      creditLimit: Number(payload.creditLimit) || 150000,
      outstandingBalance: Number(payload.outstandingBalance) || 0,
      overdueDays: Number(payload.overdueDays) || 0,
      paymentTerms: payload.paymentTerms || 'Net 15 Days',
      tier: payload.tier || 'Standard',
      totalOrders: 0,
      lastOrderDate: new Date().toISOString().slice(0, 10),
    };
    db.customers.unshift(newCust);
    saveDb(db);
    appendAuditLog({
      actor: 'Operations Admin',
      action: 'CUSTOMER_CREATED',
      details: `Added customer ${newCust.companyName} (${newCust.city})`,
    });
    res.json({ customer: newCust });
  });

  // Products CRUD & Inventory restock
  app.post('/api/products', (req, res) => {
    const db = loadDb();
    const p = req.body as Partial<ProductRecord>;
    if (!p.name || !p.sku) {
      res.status(400).json({ error: 'Product name and SKU are required.' });
      return;
    }
    const newProd: ProductRecord = {
      id: `prod-${Date.now().toString(36)}`,
      sku: p.sku.trim().toUpperCase(),
      name: p.name.trim(),
      brand: p.brand || 'Generic',
      category: p.category || 'Staples & Grains',
      unit: p.unit || 'unit',
      unitPrice: Number(p.unitPrice) || 100,
      moq: Number(p.moq) || 1,
      stockAvailable: Number(p.stockAvailable) || 50,
      stockReserved: 0,
      reorderLevel: Number(p.reorderLevel) || 15,
      warehouseLocation: p.warehouseLocation || 'Rack A-01',
      aliases: Array.isArray(p.aliases) ? p.aliases : [p.name.toLowerCase()],
      description: p.description || p.name,
      gstRate: Number(p.gstRate) || 5,
    };
    db.products.unshift(newProd);
    saveDb(db);
    appendAuditLog({
      actor: 'Catalogue Manager',
      action: 'PRODUCT_ADDED',
      details: `Added ${newProd.sku}: ${newProd.name}`,
    });
    res.json({ product: newProd });
  });

  app.patch('/api/products/:id', (req, res) => {
    const db = loadDb();
    const prod = db.products.find((p) => p.id === req.params.id);
    if (!prod) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const { stockAvailable, stockReserved, unitPrice, reorderLevel } = req.body as Partial<ProductRecord>;
    if (typeof stockAvailable === 'number') prod.stockAvailable = Math.max(0, stockAvailable);
    if (typeof stockReserved === 'number') prod.stockReserved = Math.max(0, stockReserved);
    if (typeof unitPrice === 'number') prod.unitPrice = Math.max(1, unitPrice);
    if (typeof reorderLevel === 'number') prod.reorderLevel = Math.max(0, reorderLevel);
    saveDb(db);
    appendAuditLog({
      actor: 'Inventory Control',
      action: 'INVENTORY_UPDATED',
      details: `Updated ${prod.sku}: stock ${prod.stockAvailable}, reserved ${prod.stockReserved}`,
    });
    res.json({ product: prod });
  });

  // Update business policies
  app.patch('/api/policies', (req, res) => {
    const db = loadDb();
    const patch = req.body as Partial<BusinessPolicies>;
    db.policies = { ...db.policies, ...patch };
    saveDb(db);
    appendAuditLog({
      actor: 'Policy Admin',
      action: 'POLICIES_UPDATED',
      details: `Updated operational policies (Confidence threshold ${Math.round(
        db.policies.semanticConfidenceThreshold * 100
      )}%, Max overdue ${db.policies.maxOverdueDaysAllowed}d)`,
    });
    res.json({ policies: db.policies });
  });

  // Reset demo database
  app.post('/api/workspace/reset', (_req, res) => {
    const fresh = resetDbToSeed();
    appendAuditLog({
      actor: 'System',
      action: 'WORKSPACE_RESET',
      details: 'Reset workspace records to initial Indian MSME demo seed.',
    });
    res.json({ ok: true, workflowsCount: fresh.workflows.length });
  });

  // Vite dev middleware or production static build
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vynera AI server listening on http://localhost:${PORT}`);
  });
}

startServer();
