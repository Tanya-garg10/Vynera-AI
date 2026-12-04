import {
  AgentDecision,
  BusinessPolicies,
  CustomerMatchResult,
  MatchedItemResult,
  RuleCheckResult,
} from '../../src/types/vynera.ts';

export interface BusinessEvaluationResult {
  ruleChecks: RuleCheckResult[];
  estimatedOrderTotal: number;
  approvedOrderTotal: number;
  agentDecision: AgentDecision;
  decisionExplanation: string;
  clarificationQuestions: string[];
}

export function evaluateBusinessRules(
  customerMatch: CustomerMatchResult,
  itemMatches: MatchedItemResult[],
  deliveryLocation: string | null,
  policies: BusinessPolicies
): BusinessEvaluationResult {
  const ruleChecks: RuleCheckResult[] = [];
  const clarificationQuestions: string[] = [];

  // 1. Entity & Ambiguity Validation
  const ambiguousItems = itemMatches.filter((m) => m.needsClarification);
  if (customerMatch.isAmbiguous || !customerMatch.bestMatch) {
    clarificationQuestions.push(
      customerMatch.rawCustomerName
        ? `Please confirm the registered customer account for "${customerMatch.rawCustomerName}".`
        : 'Customer name was not detected. Please confirm which buyer account this order is for.'
    );
  }
  for (const amb of ambiguousItems) {
    if (amb.clarificationQuestion) {
      clarificationQuestions.push(amb.clarificationQuestion);
    }
  }

  if (clarificationQuestions.length > 0) {
    ruleChecks.push({
      ruleId: 'R-ENTITY',
      ruleName: 'Semantic Entity Confidence',
      status: 'FAIL',
      details: `${clarificationQuestions.length} entity/quantity clarification(s) required before commitment.`,
      metricValue: `${ambiguousItems.length} ambiguous`,
    });
  } else {
    const minScore = Math.min(
      customerMatch.bestScore,
      ...itemMatches.map((m) => m.bestScore)
    );
    ruleChecks.push({
      ruleId: 'R-ENTITY',
      ruleName: 'Semantic Entity Confidence',
      status: 'PASS',
      details: 'Customer and all line items resolved cleanly above ambiguity margin.',
      metricValue: `${Math.round(minScore * 100)}% min`,
    });
  }

  // Compute totals & check stock + MOQ
  let estimatedOrderTotal = 0;
  let approvedOrderTotal = 0;
  let hasFullStockFailure = false;
  let hasPartialStock = false;
  let hasMoqFailure = false;
  const stockDetails: string[] = [];
  const moqDetails: string[] = [];

  for (const item of itemMatches) {
    if (!item.bestMatch || !item.quantity) continue;
    const price = item.unitPriceProvided || item.bestMatch.unitPrice;
    const lineTotal = price * item.quantity;
    estimatedOrderTotal += lineTotal;

    const freeStock = Math.max(0, item.bestMatch.stockAvailable - item.bestMatch.stockReserved);
    if (freeStock === 0) {
      hasFullStockFailure = true;
      stockDetails.push(`${item.bestMatch.sku}: 0 free (req ${item.quantity})`);
    } else if (freeStock < item.quantity) {
      hasPartialStock = true;
      approvedOrderTotal += price * freeStock;
      stockDetails.push(`${item.bestMatch.sku}: only ${freeStock} free (req ${item.quantity})`);
    } else {
      approvedOrderTotal += lineTotal;
      stockDetails.push(`${item.bestMatch.sku}: ${freeStock} free (req ${item.quantity})`);
    }

    if (policies.enforceMoq && item.quantity < item.bestMatch.moq) {
      hasMoqFailure = true;
      moqDetails.push(`${item.bestMatch.sku} qty ${item.quantity} < MOQ ${item.bestMatch.moq}`);
    }
  }

  ruleChecks.push({
    ruleId: 'R-STOCK',
    ruleName: 'Inventory Availability',
    status: hasFullStockFailure ? 'FAIL' : hasPartialStock ? 'WARN' : 'PASS',
    details:
      stockDetails.length > 0
        ? stockDetails.join(' | ')
        : 'Inventory cannot be checked until items are clarified.',
    metricValue: hasFullStockFailure ? 'Out of Stock' : hasPartialStock ? 'Partial Stock' : 'In Stock',
  });

  if (policies.enforceMoq) {
    ruleChecks.push({
      ruleId: 'R-MOQ',
      ruleName: 'Minimum Order Quantity',
      status: hasMoqFailure ? 'WARN' : 'PASS',
      details: hasMoqFailure ? moqDetails.join(' | ') : 'All items satisfy wholesale MOQ.',
      metricValue: hasMoqFailure ? 'Below MOQ' : 'Compliant',
    });
  }

  // 3. Customer Credit Limit & Overdue Checks
  let creditViolation = false;
  let overdueViolation = false;

  if (customerMatch.bestMatch) {
    const c = customerMatch.bestMatch;
    const projectedExposure = c.outstandingBalance + estimatedOrderTotal;
    const creditPct = Math.round((projectedExposure / c.creditLimit) * 100);

    if (policies.enforceCreditLimit && projectedExposure > c.creditLimit) {
      creditViolation = true;
      ruleChecks.push({
        ruleId: 'R-CREDIT',
        ruleName: 'Customer Credit Limit',
        status: 'FAIL',
        details: `Projected exposure ₹${projectedExposure.toLocaleString('en-IN')} exceeds credit limit ₹${c.creditLimit.toLocaleString('en-IN')} (current outstanding ₹${c.outstandingBalance.toLocaleString('en-IN')}).`,
        metricValue: `${creditPct}% cap`,
      });
    } else {
      ruleChecks.push({
        ruleId: 'R-CREDIT',
        ruleName: 'Customer Credit Limit',
        status: 'PASS',
        details: `Projected exposure ₹${projectedExposure.toLocaleString('en-IN')} within ₹${c.creditLimit.toLocaleString('en-IN')} limit.`,
        metricValue: `${creditPct}% used`,
      });
    }

    if (c.overdueDays > policies.maxOverdueDaysAllowed) {
      overdueViolation = true;
      ruleChecks.push({
        ruleId: 'R-OVERDUE',
        ruleName: 'Overdue Payment Policy',
        status: 'FAIL',
        details: `Account has overdue balance from ${c.overdueDays} days ago (policy max ${policies.maxOverdueDaysAllowed} days).`,
        metricValue: `${c.overdueDays}d overdue`,
      });
    } else {
      ruleChecks.push({
        ruleId: 'R-OVERDUE',
        ruleName: 'Overdue Payment Policy',
        status: 'PASS',
        details: `Account overdue age (${c.overdueDays} days) within policy (${policies.maxOverdueDaysAllowed} days).`,
        metricValue: `${c.overdueDays} days`,
      });
    }
  }

  // 4. Delivery Zone Check
  const zoneTarget = deliveryLocation || customerMatch.bestMatch?.city || null;
  if (zoneTarget) {
    const inZone = policies.activeDeliveryZones.some(
      (z) =>
        zoneTarget.toLowerCase().includes(z.toLowerCase()) ||
        z.toLowerCase().includes(zoneTarget.toLowerCase())
    );
    ruleChecks.push({
      ruleId: 'R-ZONE',
      ruleName: 'Dispatch Zone Coverage',
      status: inZone ? 'PASS' : 'WARN',
      details: inZone
        ? `Delivery city "${zoneTarget}" is inside active fleet coverage.`
        : `"${zoneTarget}" is outside primary fleet zones; third-party transporter required.`,
      metricValue: inZone ? 'Covered' : '3PL Needed',
    });
  }

  // 5. Monetary Human-Approval Gate
  if (estimatedOrderTotal >= policies.autoRequireHumanApprovalAboveInr) {
    ruleChecks.push({
      ruleId: 'R-APPROVAL',
      ruleName: 'Human Approval Gate',
      status: 'WARN',
      details: `Estimated value ₹${estimatedOrderTotal.toLocaleString('en-IN')} requires human sign-off (threshold ₹${policies.autoRequireHumanApprovalAboveInr.toLocaleString('en-IN')}).`,
      metricValue: `₹${estimatedOrderTotal.toLocaleString('en-IN')}`,
    });
  }

  // Final Decision Logic (Priority: Clarification -> Credit/Overdue Hold -> Stock Partial/Hold -> Approved)
  let agentDecision: AgentDecision = 'Approved';
  let decisionExplanation = '';

  if (clarificationQuestions.length > 0) {
    agentDecision = 'Needs Clarification';
    decisionExplanation = `Agent paused automatic processing to avoid guessing: ${clarificationQuestions.join(' ')}`;
  } else if (overdueViolation || creditViolation) {
    agentDecision = 'On Hold';
    const reasons: string[] = [];
    if (creditViolation) reasons.push('order exceeds customer credit limit');
    if (overdueViolation) reasons.push(`account is ${customerMatch.bestMatch?.overdueDays} days overdue`);
    if (hasPartialStock || hasFullStockFailure) reasons.push('multiple SKUs also have insufficient free warehouse stock');
    decisionExplanation = `Placed On Hold because ${reasons.join(' and ')}. Payment settlement or supervisor override required before dispatch.`;
  } else if (hasFullStockFailure && !policies.allowPartialStockApproval) {
    agentDecision = 'On Hold';
    decisionExplanation = 'Placed On Hold due to zero available stock on one or more requested items.';
  } else if (hasPartialStock || hasFullStockFailure) {
    agentDecision = policies.allowPartialStockApproval && approvedOrderTotal > 0 ? 'Partially Approved' : 'On Hold';
    decisionExplanation =
      agentDecision === 'Partially Approved'
        ? `Available stock covers ₹${approvedOrderTotal.toLocaleString('en-IN')} of the ₹${estimatedOrderTotal.toLocaleString('en-IN')} request. Recommended partial dispatch awaiting supervisor confirmation.`
        : 'Insufficient warehouse stock across requested SKUs; held for replenishment.';
  } else if (hasMoqFailure) {
    agentDecision = 'Needs Clarification';
    decisionExplanation = `One or more items fall below minimum wholesale order quantity (${moqDetails.join(', ')}).`;
  } else {
    agentDecision = 'Approved';
    decisionExplanation = `All entity matches, inventory checks, and credit rules passed for ${customerMatch.bestMatch?.companyName}. Ready for human approval and customer confirmation.`;
  }

  return {
    ruleChecks,
    estimatedOrderTotal,
    approvedOrderTotal,
    agentDecision,
    decisionExplanation,
    clarificationQuestions,
  };
}
