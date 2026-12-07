import {
  CheckCircle2,
  Clock,
  FileText,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  Mic,
  Play,
  Plus,
  Search,
  Sparkles,
  Square,
  Upload,
} from 'lucide-react';
import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { NavPageId } from '../components/Sidebar';
import {
  ApprovalText,
  DecisionText,
  formatChannel,
  formatInr,
  RuleStatusText,
} from '../components/StatusText';
import { Modal } from '../components/ui/ModalDrawer';
import {
  DemoScenarioSpec,
  InputChannel,
  OrderWorkflowRecord,
} from '../types/vynera';

interface InboxPageProps {
  workflows: OrderWorkflowRecord[];
  demoScenarios: DemoScenarioSpec[];
  selectedWorkflowId: string | null;
  onSelectWorkflow: (id: string) => void;
  onProcessRequest: (formData: FormData) => Promise<void>;
  onRunDemoScenario: (scenario: DemoScenarioSpec) => Promise<void>;
  onNavigate: (page: NavPageId) => void;
  isSubmitting: boolean;
  processingScenarioKey: string | null;
}

export function InboxPage({
  workflows,
  demoScenarios,
  selectedWorkflowId,
  onSelectWorkflow,
  onProcessRequest,
  onRunDemoScenario,
  onNavigate,
  isSubmitting,
  processingScenarioKey,
}: InboxPageProps) {
  const [channelFilter, setChannelFilter] = useState<'all' | InputChannel>('all');
  const [localQuery, setLocalQuery] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);

  // Composer form state
  const [channel, setChannel] = useState<InputChannel>('whatsapp_text');
  const [sourceLabel, setSourceLabel] = useState('');
  const [textInput, setTextInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);

  // Live microphone recording
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

  const filteredWorkflows = workflows.filter((wf) => {
    if (channelFilter !== 'all' && wf.channel !== channelFilter) return false;
    if (!localQuery.trim()) return true;
    const q = localQuery.toLowerCase();
    return (
      wf.id.toLowerCase().includes(q) ||
      wf.sourceLabel.toLowerCase().includes(q) ||
      (wf.customerMatch.bestMatch?.companyName.toLowerCase().includes(q) ?? false) ||
      wf.extracted.transcriptionOrOcrText.toLowerCase().includes(q)
    );
  });

  const active =
    filteredWorkflows.find((w) => w.id === selectedWorkflowId) ||
    filteredWorkflows[0] ||
    workflows[0] ||
    null;

  useEffect(() => {
    if (active && active.id !== selectedWorkflowId) {
      onSelectWorkflow(active.id);
    }
  }, [active, selectedWorkflowId, onSelectWorkflow]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    if (file.type.startsWith('image/')) {
      setFilePreviewUrl(URL.createObjectURL(file));
      setChannel('handwritten_photo');
    } else if (file.type === 'application/pdf') {
      setFilePreviewUrl(null);
      setChannel('pdf_invoice');
    } else if (file.type.startsWith('audio/')) {
      setFilePreviewUrl(null);
      setChannel('voice_note');
    }
  };

  const startRecording = async () => {
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const recordedFile = new File([blob], `voice-order-${Date.now()}.webm`, {
          type: blob.type,
        });
        setSelectedFile(recordedFile);
        setChannel('voice_note');
        setFilePreviewUrl(null);
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setMicError('Microphone permission denied or unavailable. You can upload an audio file instead.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim() && !selectedFile) return;

    const fd = new FormData();
    fd.append('channel', channel);
    fd.append('sourceLabel', sourceLabel.trim() || formatChannel(channel));
    if (textInput.trim()) fd.append('textInput', textInput.trim());
    if (selectedFile) fd.append('file', selectedFile);

    await onProcessRequest(fd);
    setTextInput('');
    setSourceLabel('');
    setSelectedFile(null);
    setFilePreviewUrl(null);
    setComposerOpen(false);
  };

  const ChannelIcon = ({ ch }: { ch: InputChannel }) => {
    if (ch === 'voice_note') return <Mic className="w-3.5 h-3.5 text-[#c4f000]" />;
    if (ch === 'handwritten_photo') return <ImageIcon className="w-3.5 h-3.5 text-[#c4f000]" />;
    if (ch === 'pdf_invoice') return <FileText className="w-3.5 h-3.5 text-[#c4f000]" />;
    return <MessageSquare className="w-3.5 h-3.5 text-[#c4f000]" />;
  };

  return (
    <div className="space-y-5">
      {/* Top Action Strip */}
      <div className="vynera-surface rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h2 className="font-display text-lg font-semibold text-[#f5f0e6]">
            Unified Multimodal Inbox ({filteredWorkflows.length})
          </h2>
          <p className="text-xs text-[#9a958a]">
            Select any incoming WhatsApp thread, voice memo, order slip, or PDF to inspect extraction, SIE matching, and processing timeline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] text-xs font-semibold transition-all shadow-[0_0_20px_rgba(196,240,0,0.18)]"
          >
            <Plus className="w-4 h-4" />
            <span>Ingest Message / Upload Document</span>
          </button>
        </div>
      </div>

      {/* Two-Panel Interface */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT PANEL: Incoming Conversations & Uploaded Documents */}
        <section className="xl:col-span-5 vynera-surface rounded-2xl overflow-hidden flex flex-col">
          <div className="p-4 border-b border-[rgba(245,240,230,0.08)] space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8a9a7a] absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                placeholder="Filter inbox conversations or IDs..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.09)] text-xs text-[#f5f0e6] placeholder:text-[#6a6560] focus:outline-none focus:border-[#c4f000]/45"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'whatsapp_text', label: 'WhatsApp' },
                  { id: 'voice_note', label: 'Voice' },
                  { id: 'handwritten_photo', label: 'Photo' },
                  { id: 'pdf_invoice', label: 'PDF' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChannelFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                    channelFilter === tab.id
                      ? 'bg-[#c4f000]/15 text-[#c4f000] border border-[#c4f000]/30'
                      : 'bg-[#050a08] text-[#9a958a] border border-[rgba(245,240,230,0.07)] hover:text-[#f5f0e6]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[rgba(245,240,230,0.06)] max-h-[680px] overflow-y-auto">
            {filteredWorkflows.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-medium text-[#f5f0e6]">No matching conversations</p>
                <p className="text-xs text-[#9a958a]">
                  Clear the filter or ingest a new WhatsApp message, voice note, or document.
                </p>
              </div>
            ) : (
              filteredWorkflows.map((wf) => {
                const selected = active?.id === wf.id;
                return (
                  <button
                    key={wf.id}
                    type="button"
                    onClick={() => onSelectWorkflow(wf.id)}
                    className={`w-full text-left p-4 transition-colors space-y-2 border-l-2 ${
                      selected
                        ? 'bg-[#c4f000]/8 border-l-[#c4f000]'
                        : 'border-l-transparent hover:bg-[rgba(245,240,230,0.03)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <ChannelIcon ch={wf.channel} />
                        <span className="text-sm font-medium text-[#f5f0e6] truncate">
                          {wf.customerMatch.bestMatch?.companyName ||
                            wf.extracted.customerName ||
                            wf.sourceLabel}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-[#8a9a7a] shrink-0">
                        {wf.id}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#8a9a7a]">
                      <span>
                        {formatChannel(wf.channel)} · {wf.extracted.detectedLanguage}
                      </span>
                      {wf.mediaFileName && (
                        <span className="font-mono text-[#d4cfcc] truncate max-w-[140px]">
                          📎 {wf.mediaFileName}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#d4cfcc] line-clamp-2 leading-relaxed">
                      {wf.extracted.transcriptionOrOcrText}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <DecisionText decision={wf.agentDecision} />
                      <span className="font-mono text-xs text-[#f5f0e6] tabular-nums">
                        {formatInr(wf.estimatedOrderTotal)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* One-Click Demo Scenarios Tray */}
          <div className="p-4 border-t border-[rgba(245,240,230,0.08)] bg-[#070d0a] space-y-2.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#8a9a7a]">
              Quick Test Scenarios ({demoScenarios.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {demoScenarios.map((sc) => {
                const running = processingScenarioKey === sc.key;
                return (
                  <button
                    key={sc.key}
                    type="button"
                    disabled={isSubmitting || Boolean(processingScenarioKey)}
                    onClick={() => onRunDemoScenario(sc)}
                    title={sc.highlightNote}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[#0c1410] hover:border-[#c4f000]/40 text-[#d4cfcc] border border-[rgba(245,240,230,0.09)] disabled:opacity-50 transition-colors"
                  >
                    {running ? (
                      <Loader2 className="w-3 h-3 animate-spin text-[#c4f000]" />
                    ) : (
                      <Play className="w-3 h-3 text-[#c4f000]" />
                    )}
                    <span className="truncate max-w-[165px]">{sc.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Extracted Business Info, Matching Results & Processing Timeline */}
        <section className="xl:col-span-7 vynera-surface-elevated rounded-2xl p-6 space-y-6">
          {!active ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-sm text-[#9a958a]">
                Select a conversation on the left or ingest a new request.
              </p>
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="px-4 py-2 rounded-xl bg-[#c4f000] text-[#050a08] text-xs font-semibold"
              >
                Ingest Request
              </button>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[rgba(245,240,230,0.08)]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs text-[#c4f000]">{active.id}</span>
                    <span className="text-xs text-[#8a9a7a]">·</span>
                    <span className="text-xs text-[#9a958a]">{formatChannel(active.channel)}</span>
                    <span className="text-xs text-[#8a9a7a]">·</span>
                    <span className="text-xs font-mono text-[#d4cfcc]">
                      {active.extracted.detectedLanguage}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#f5f0e6]">
                    {active.customerMatch.bestMatch?.companyName ||
                      active.extracted.customerName ||
                      active.sourceLabel}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <DecisionText decision={active.agentDecision} />
                  <ApprovalText status={active.approvalStatus} />
                </div>
              </div>

              {/* Media / Raw Input */}
              <div className="space-y-3">
                <div className="text-xs font-mono uppercase tracking-wider text-[#8a9a7a]">
                  01 · Original Input & Transcription
                </div>
                {active.mediaUrl && active.mediaMimeType?.startsWith('image/') && (
                  <div className="rounded-xl overflow-hidden border border-[rgba(245,240,230,0.08)] bg-[#050a08] max-h-56 flex items-center justify-center">
                    <img
                      src={active.mediaUrl}
                      alt="Uploaded order slip"
                      referrerPolicy="no-referrer"
                      className="max-h-56 object-contain"
                    />
                  </div>
                )}
                {active.mediaUrl && active.mediaMimeType?.startsWith('audio/') && (
                  <audio controls src={active.mediaUrl} className="w-full" />
                )}
                <div className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] text-sm text-[#f5f0e6] leading-relaxed whitespace-pre-wrap">
                  {active.extracted.transcriptionOrOcrText}
                </div>
              </div>

              {/* Extracted Business Information */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#8a9a7a]">
                    02 · Extracted Business Information
                  </span>
                  <span className="text-xs font-mono text-[#c4f000] tabular-nums">
                    {Math.round(active.extracted.extractionConfidence * 100)}% confidence
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.07)]">
                    <div className="text-[11px] text-[#8a9a7a]">Buyer Mentioned</div>
                    <div className="text-xs font-medium text-[#f5f0e6] mt-1">
                      {active.extracted.customerName || 'Not stated'}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.07)]">
                    <div className="text-[11px] text-[#8a9a7a]">Delivery City</div>
                    <div className="text-xs font-medium text-[#f5f0e6] mt-1">
                      {active.extracted.deliveryLocation || 'Not stated'}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.07)]">
                    <div className="text-[11px] text-[#8a9a7a]">Requested Date</div>
                    <div className="text-xs font-medium text-[#f5f0e6] mt-1">
                      {active.extracted.deliveryDate || 'Standard'}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.07)]">
                    <div className="text-[11px] text-[#8a9a7a]">Est. Commitment</div>
                    <div className="text-xs font-mono font-semibold text-[#c4f000] mt-1 tabular-nums">
                      {formatInr(active.estimatedOrderTotal)}
                    </div>
                  </div>
                </div>

                {active.extracted.missingFields.length > 0 && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-[#e8a800]/10 border border-[#e8a800]/25 text-xs text-[#e8a800]">
                    Unmentioned fields (never hallucinated): {active.extracted.missingFields.join(', ')}
                  </div>
                )}
              </div>

              {/* Matching Results & Policy Summary */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#8a9a7a]">
                    03 · SIE Semantic Matching Results
                  </span>
                  <span className="text-[11px] font-mono text-[#9a958a]">
                    {active.semanticEngineUsed}
                  </span>
                </div>

                <div className="space-y-2">
                  {active.itemMatches.map((item, idx) => (
                    <div
                      key={`${item.rawProductText}-${idx}`}
                      className="p-3.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#f5f0e6]">
                          "{item.rawProductText}" →{' '}
                          <span className="text-[#c4f000]">
                            {item.bestMatch?.name || 'Unmatched SKU'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#8a9a7a] mt-0.5">{item.explanation}</div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 font-mono text-xs">
                        <span className="text-[#d4cfcc]">
                          {item.quantity ?? '?'} {item.unit || item.bestMatch?.unit || ''}
                        </span>
                        <span
                          className={item.isAmbiguous ? 'text-[#e8a800]' : 'text-[#c4f000]'}
                        >
                          {Math.round(item.bestScore * 100)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-2.5 pt-1">
                  {active.ruleChecks.slice(0, 4).map((rule) => (
                    <div
                      key={rule.ruleId}
                      className="p-3 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.07)] flex items-center justify-between gap-2"
                    >
                      <span className="text-xs text-[#d4cfcc] truncate">{rule.ruleName}</span>
                      <RuleStatusText status={rule.status} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Processing Timeline */}
              <div className="space-y-3">
                <div className="text-xs font-mono uppercase tracking-wider text-[#8a9a7a]">
                  04 · Processing Timeline
                </div>
                <div className="space-y-2 border-l border-[rgba(245,240,230,0.12)] ml-2 pl-4">
                  {active.auditTrail.length === 0 ? (
                    <div className="text-xs text-[#9a958a] flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-[#8a9a7a]" />
                      <span>Created {active.createdAt.replace('T', ' ').slice(0, 19)}</span>
                    </div>
                  ) : (
                    active.auditTrail.map((entry) => (
                      <div key={entry.id} className="relative space-y-0.5">
                        <span className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full bg-[#c4f000]" />
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-[#f5f0e6]">
                            {entry.actor} · <span className="font-mono text-[#c4f000]">{entry.action}</span>
                          </span>
                          <span className="font-mono text-[11px] text-[#6a6560]">
                            {entry.timestamp.replace('T', ' ').slice(0, 19)}
                          </span>
                        </div>
                        <p className="text-xs text-[#9a958a]">{entry.details}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[rgba(245,240,230,0.08)]">
                <button
                  type="button"
                  onClick={() => {
                    onSelectWorkflow(active.id);
                    onNavigate('orders');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[rgba(245,240,230,0.06)] hover:bg-[rgba(245,240,230,0.1)] text-xs font-medium text-[#f5f0e6] border border-[rgba(245,240,230,0.1)]"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#c4f000]" />
                  <span>Inspect / Clarify in Orders</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onSelectWorkflow(active.id);
                    onNavigate('approvals');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] text-xs font-semibold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Open in Approval Center</span>
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Multimodal Request Composer Modal */}
      <Modal
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        title="Ingest Multilingual Business Request"
        subtitle="Paste Hindi, Hinglish, or English text, record a live voice note, or upload a handwritten slip or PDF invoice."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)]">
            {(
              [
                { id: 'whatsapp_text', label: 'WhatsApp', Icon: MessageSquare },
                { id: 'voice_note', label: 'Voice Note', Icon: Mic },
                { id: 'handwritten_photo', label: 'Order Photo', Icon: ImageIcon },
                { id: 'pdf_invoice', label: 'PDF Invoice', Icon: FileText },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setChannel(id)}
                className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  channel === id
                    ? 'bg-[#c4f000] text-[#050a08]'
                    : 'text-[#9a958a] hover:text-[#f5f0e6]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#d4cfcc] mb-1.5">
                Sender / Source Reference
              </label>
              <input
                type="text"
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                placeholder="e.g. WhatsApp · Sharma Kirana"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6] placeholder:text-[#6a6560] focus:outline-none focus:border-[#c4f000]/50"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#d4cfcc] mb-1.5">
                Audio Recording or Document
              </label>
              <div className="flex items-center gap-2">
                <label className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] hover:border-[#c4f000]/45 text-xs font-medium text-[#f5f0e6] cursor-pointer truncate">
                  <Upload className="w-3.5 h-3.5 text-[#c4f000] shrink-0" />
                  <span className="truncate">
                    {selectedFile ? selectedFile.name : 'Upload Audio / Image / PDF'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,audio/*,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-medium border shrink-0 ${
                    isRecording
                      ? 'bg-[#c44400]/20 border-[#c44400]/50 text-[#e86400]'
                      : 'bg-[#050a08] border-[rgba(245,240,230,0.1)] text-[#f5f0e6] hover:border-[#c4f000]/45'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <Square className="w-3.5 h-3.5" />
                      <span className="font-mono">{recordingSeconds}s</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5 text-[#c4f000]" />
                      <span>Record</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {micError && (
            <div className="p-3 rounded-xl bg-[#c44400]/15 border border-[#c44400]/35 text-xs text-[#f5f0e6]">
              {micError}
            </div>
          )}

          {filePreviewUrl && (
            <div className="rounded-xl border border-[rgba(245,240,230,0.08)] overflow-hidden bg-[#050a08] max-h-48 flex items-center justify-center">
              <img src={filePreviewUrl} alt="Upload preview" className="max-h-48 object-contain" />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#d4cfcc] mb-1.5">
              Message Text or Context (Hindi, Hinglish, or English)
            </label>
            <textarea
              rows={4}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="e.g. Namaste bhaiya, Sharma Kirana Jaipur ke liye 20 bag Tata namak 1kg aur 10 bori Aashirvaad atta bhej dena..."
              className="w-full px-3.5 py-3 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6] placeholder:text-[#6a6560] focus:outline-none focus:border-[#c4f000]/50 leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-between gap-4 pt-2 border-t border-[rgba(245,240,230,0.08)]">
            <span className="text-xs text-[#9a958a]">
              Runs Gemini extraction, SIE matching & business rules.
            </span>
            <button
              type="submit"
              disabled={isSubmitting || (!textInput.trim() && !selectedFile)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] text-xs font-semibold disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <span>Run Vynera Pipeline</span>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
