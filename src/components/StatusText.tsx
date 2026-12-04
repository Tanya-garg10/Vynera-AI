import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  HelpCircle,
  XCircle,
} from 'lucide-react';
import { AgentDecision, ApprovalStatus } from '../types/vynera';

export function DecisionText({ decision }: { decision: AgentDecision }) {
  const map: Record<
    AgentDecision,
    { color: string; Icon: typeof CheckCircle2 }
  > = {
    Approved: { color: 'text-emerald-400', Icon: CheckCircle2 },
    'Partially Approved': { color: 'text-cyan-400', Icon: Clock },
    'On Hold': { color: 'text-amber-400', Icon: AlertTriangle },
    Rejected: { color: 'text-rose-400', Icon: XCircle },
    'Needs Clarification': { color: 'text-violet-400', Icon: HelpCircle },
  };
  const { color, Icon } = map[decision];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{decision}</span>
    </span>
  );
}

export function ApprovalText({ status }: { status: ApprovalStatus }) {
  const map: Record<ApprovalStatus, string> = {
    'Pending Review': 'text-amber-300',
    Approved: 'text-emerald-400',
    Rejected: 'text-rose-400',
    'Changes Requested': 'text-violet-300',
  };
  return (
    <span className={`text-xs font-medium whitespace-nowrap ${map[status]}`}>
      {status}
    </span>
  );
}

export function RuleStatusText({ status }: { status: 'PASS' | 'WARN' | 'FAIL' }) {
  if (status === 'PASS') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-mono font-medium text-emerald-400">
        <CheckCircle2 className="w-3.5 h-3.5" /> PASS
      </span>
    );
  }
  if (status === 'WARN') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-mono font-medium text-amber-400">
        <AlertTriangle className="w-3.5 h-3.5" /> WARN
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-mono font-medium text-rose-400">
      <XCircle className="w-3.5 h-3.5" /> FAIL
    </span>
  );
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatChannel(channel: string): string {
  switch (channel) {
    case 'whatsapp_text':
      return 'WhatsApp Text';
    case 'voice_note':
      return 'Voice Note';
    case 'handwritten_photo':
      return 'Handwritten Photo';
    case 'pdf_invoice':
      return 'PDF Invoice';
    default:
      return 'Manual Entry';
  }
}
