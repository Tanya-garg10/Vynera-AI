export type InputChannel = 'whatsapp_text' | 'voice_note' | 'handwritten_photo' | 'pdf_invoice' | 'manual_entry';

export type DetectedLanguage = 'Hindi' | 'English' | 'Hinglish' | 'Mixed';

export type AgentDecision =
  | 'Approved'
  | 'Partially Approved'
  | 'On Hold'
  | 'Rejected'
  | 'Needs Clarification';

export type ApprovalStatus =
  | 'Pending Review'
  | 'Approved'
  | 'Rejected'
  | 'Changes Requested';

export interface CustomerRecord {
  id: string;
  name: string;
  companyName: string;
  aliases: string[];
  phone: string;
  city: string;
  state: string;
  gstin: string;
  preferredLanguage: 'Hindi' | 'English';
  creditLimit: number;
  outstandingBalance: number;
  overdueDays: number;
  paymentTerms: string;
  tier: 'Platinum' | 'Gold' | 'Standard' | 'Watchlist';
  totalOrders: number;
  lastOrderDate: string;
}

export interface ProductRecord {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  unit: string;
  unitPrice: number;
  moq: number;
  stockAvailable: number;
  stockReserved: number;
  reorderLevel: number;
  warehouseLocation: string;
  aliases: string[];
  description: string;
  gstRate: number;
}

export interface ExtractedLineItem {
  rawProductText: string;
  quantity: number | null;
  unit: string | null;
  unitPriceProvided: number | null;
  notes?: string | null;
}

export interface ExtractedOrderData {
  customerName: string | null;
  customerPhone: string | null;
  deliveryDate: string | null;
  deliveryLocation: string | null;
  paymentTerms: string | null;
  additionalInstructions: string | null;
  detectedLanguage: DetectedLanguage;
  transcriptionOrOcrText: string;
  items: ExtractedLineItem[];
  extractionConfidence: number;
  missingFields: string[];
}

export interface SemanticCandidate {
  id: string;
  label: string;
  sublabel: string;
  score: number;
  vectorScore: number;
  lexicalScore: number;
  attributeScore: number;
  matchedAlias?: string;
  explanation: string;
}

export interface MatchedItemResult {
  rawProductText: string;
  quantity: number | null;
  unit: string | null;
  unitPriceProvided: number | null;
  bestMatch: ProductRecord | null;
  bestScore: number;
  ambiguityGap: number;
  isAmbiguous: boolean;
  needsClarification: boolean;
  clarificationQuestion: string | null;
  candidates: SemanticCandidate[];
  explanation: string;
}

export interface CustomerMatchResult {
  rawCustomerName: string | null;
  bestMatch: CustomerRecord | null;
  bestScore: number;
  isAmbiguous: boolean;
  candidates: SemanticCandidate[];
  explanation: string;
}

export interface RuleCheckResult {
  ruleId: string;
  ruleName: string;
  status: 'PASS' | 'WARN' | 'FAIL';
  details: string;
  metricValue?: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
  workflowId?: string;
}

export interface OrderWorkflowRecord {
  id: string;
  scenarioKey?: string;
  createdAt: string;
  updatedAt: string;
  channel: InputChannel;
  sourceLabel: string;
  rawTextInput?: string;
  mediaUrl?: string;
  mediaMimeType?: string;
  mediaFileName?: string;
  extracted: ExtractedOrderData;
  customerMatch: CustomerMatchResult;
  itemMatches: MatchedItemResult[];
  ruleChecks: RuleCheckResult[];
  estimatedOrderTotal: number;
  approvedOrderTotal: number;
  agentDecision: AgentDecision;
  decisionExplanation: string;
  clarificationQuestions: string[];
  clarificationResponse?: string;
  approvalStatus: ApprovalStatus;
  approvedBy?: string;
  approvalNotes?: string;
  generatedReply: {
    language: 'Hindi' | 'English';
    body: string;
    safetyChecked: boolean;
    safetyNotes: string[];
    sentToCustomer: boolean;
    sentAt?: string;
  };
  semanticEngineUsed: 'gemini-embedding-2-multispace' | 'external-superlinked-sie' | 'lexical-fallback';
  aiModelUsed: string;
  isDemoScenario: boolean;
  auditTrail: AuditEntry[];
}

export interface BusinessPolicies {
  enforceCreditLimit: boolean;
  maxOverdueDaysAllowed: number;
  allowPartialStockApproval: boolean;
  enforceMoq: boolean;
  semanticConfidenceThreshold: number;
  ambiguityMarginThreshold: number;
  autoRequireHumanApprovalAboveInr: number;
  superlinkedServerUrl: string;
  activeDeliveryZones: string[];
}

export interface DemoScenarioSpec {
  key: string;
  title: string;
  subtitle: string;
  channel: InputChannel;
  language: DetectedLanguage;
  previewText: string;
  mediaUrl?: string;
  mediaMimeType?: string;
  highlightNote: string;
}

export interface WorkspaceState {
  customers: CustomerRecord[];
  products: ProductRecord[];
  workflows: OrderWorkflowRecord[];
  auditLogs: AuditEntry[];
  policies: BusinessPolicies;
  demoScenarios: DemoScenarioSpec[];
  systemInfo: {
    geminiConfigured: boolean;
    superlinkedServerConnected: boolean;
    semanticEngineMode: string;
  };
}
