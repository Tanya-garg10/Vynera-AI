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
    { color: string; bg: string; Icon: typeof CheckCircle2 }
  > = {
    Approved: {
      color: 'text-[#c4f000]',
      bg: 'bg-[#c4f000]/10 border-[#c4f000]/25',
      Icon: CheckCircle2,
    },
    'Partially Approved': {
      color: 'text-[#9ad400]',
      bg: 'bg-[#7ab800]/12 border-[#7ab800]/30',
      Icon: Clock,
    },
    'On Hold': {
      color: 'text-[#e8a800]',
      bg: 'bg-[#e8a800]/10 border-[#e8a800]/25',
      Icon: AlertTriangle,
    },
    Rejected: {
      color: 'text-[#e86400]',
      bg: 'bg-[#c44400]/15 border-[#c44400]/30',
      Icon: XCircle,
    },
    'Needs Clarification': {
      color: 'text-[#d4cfcc]',
      bg: 'bg-[#8a9a7a]/15 border-[#8a9a7a]/35',
      Icon: HelpCircle,
    },
  };
  const { color, bg, Icon } = map[decision];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-medium whitespace-nowrap ${color} ${bg}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{decision}</span>
    </span>
  );
}

export function ApprovalText({ status }: { status: ApprovalStatus }) {
  const map: Record<ApprovalStatus, string> = {
    'Pending Review': 'text-[#e8a800] bg-[#e8a800]/10 border-[#e8a800]/25',
    Approved: 'text-[#c4f000] bg-[#c4f000]/10 border-[#c4f000]/25',
    Rejected: 'text-[#e86400] bg-[#c44400]/15 border-[#c44400]/30',
    'Changes Requested': 'text-[#8a9a7a] bg-[#8a9a7a]/15 border-[#8a9a7a]/30',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-medium whitespace-nowrap ${map[status]}`}
    >
      {status}
    </span>
  );
}

export function RuleStatusText({ status }: { status: 'PASS' | 'WARN' | 'FAIL' }) {
  if (status === 'PASS') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-mono font-medium text-[#c4f000]">
        <CheckCircle2 className="w-3.5 h-3.5" /> PASS
      </span>
    );
  }
  if (status === 'WARN') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-mono font-medium text-[#e8a800]">
        <AlertTriangle className="w-3.5 h-3.5" /> WARN
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-mono font-medium text-[#e86400]">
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
