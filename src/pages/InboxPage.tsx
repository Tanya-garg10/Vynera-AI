import {
  FileText,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  Mic,
  Play,
  Square,
  Upload,
} from 'lucide-react';
import { ChangeEvent, useRef, useState } from 'react';
import {
  DecisionText,
  formatChannel,
  formatInr,
} from '../components/StatusText';
import {
  DemoScenarioSpec,
  InputChannel,
  OrderWorkflowRecord,
} from '../types/vynera';

interface InboxPageProps {
  workflows: OrderWorkflowRecord[];
  demoScenarios: DemoScenarioSpec[];
  onProcessRequest: (formData: FormData) => Promise<void>;
  onRunDemoScenario: (scenario: DemoScenarioSpec) => Promise<void>;
  onOpenWorkflow: (id: string) => void;
  isSubmitting: boolean;
  processingScenarioKey: string | null;
}

export function InboxPage({
  workflows,
  demoScenarios,
  onProcessRequest,
  onRunDemoScenario,
  onOpenWorkflow,
  isSubmitting,
  processingScenarioKey,
}: InboxPageProps) {
  const [channel, setChannel] = useState<InputChannel>('whatsapp_text');
  const [sourceLabel, setSourceLabel] = useState('');
  const [textInput, setTextInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);

  // Live microphone recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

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
      alert('Microphone permission is required to record a live voice note, or you can upload an audio file.');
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
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left 7 cols: Multimodal Composer + Scenarios */}
      <div className="xl:col-span-7 space-y-6">
        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-[#0B101E] border border-white/[0.08] p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Ingest Multilingual Business Request
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Paste Hindi/Hinglish/English WhatsApp text, record a voice note, or upload a handwritten slip or PDF invoice.
              </p>
            </div>
          </div>

          {/* Channel Segmented Selector */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1 rounded-lg bg-[#060913] border border-white/[0.06]">
            {(
              [
                { id: 'whatsapp_text', label: 'Text Message', Icon: MessageSquare },
                { id: 'voice_note', label: 'Voice Note', Icon: Mic },
                { id: 'handwritten_photo', label: 'Order Photo', Icon: ImageIcon },
                { id: 'pdf_invoice', label: 'PDF Invoice', Icon: FileText },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setChannel(id)}
                className={`flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  channel === id
                    ? 'bg-violet-600/25 text-white border border-violet-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Sender / Source Reference
              </label>
              <input
                type="text"
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                placeholder="e.g. WhatsApp · Sharma Kirana"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#060913] border border-white/[0.08] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500/60"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Audio Recording or File Attachment
              </label>
              <div className="flex items-center gap-2">
                <label className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#060913] border border-white/[0.08] hover:border-cyan-500/40 text-xs font-medium text-slate-200 cursor-pointer transition-colors truncate">
                  <Upload className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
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
                  className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    isRecording
                      ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                      : 'bg-[#060913] border-white/[0.08] text-slate-200 hover:border-violet-500/50'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <Square className="w-3.5 h-3.5" />
                      <span className="font-mono tabular-nums">{recordingSeconds}s</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5 text-violet-400" />
                      <span>Record</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {filePreviewUrl && (
            <div className="rounded-lg border border-white/[0.08] overflow-hidden bg-[#060913] max-h-56 flex items-center justify-center">
              <img
                src={filePreviewUrl}
                alt="Uploaded order attachment preview"
                className="max-h-56 object-contain"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Message Text or Additional Context (Hindi, Hinglish, or English)
            </label>
            <textarea
              rows={4}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="e.g. Namaste bhaiya, Sharma Kirana Jaipur ke liye 20 bag Tata namak 1kg aur 10 bori Aashirvaad atta bhej dena..."
              className="w-full px-3.5 py-3 rounded-lg bg-[#060913] border border-white/[0.08] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500/60 leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-between gap-4 pt-1">
            <span className="text-xs text-slate-400">
              Extracts structured JSON, runs semantic matching & evaluates business rules.
            </span>
            <button
              type="submit"
              disabled={isSubmitting || (!textInput.trim() && !selectedFile)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-medium text-white bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 disabled:opacity-50 transition-all whitespace-nowrap shrink-0"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing with Vynera...</span>
                </>
              ) : (
                <span>Process Request</span>
              )}
            </button>
          </div>
        </form>

        {/* Quick Demo Scenario Launchers */}
        <section className="rounded-xl bg-[#0B101E] border border-white/[0.08] p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-white">
            5 Test Scenarios (One-Click Execution)
          </h3>
          <div className="divide-y divide-white/[0.06]">
            {demoScenarios.map((sc) => {
              const running = processingScenarioKey === sc.key;
              return (
                <div
                  key={sc.key}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-sm font-medium text-white">{sc.title}</div>
                    <div className="text-xs text-slate-400">{sc.subtitle}</div>
                    <div className="text-xs text-cyan-400/90">{sc.highlightNote}</div>
                  </div>
                  <button
                    type="button"
                    disabled={isSubmitting || Boolean(processingScenarioKey)}
                    onClick={() => onRunDemoScenario(sc)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-white/[0.06] hover:bg-violet-600 text-slate-100 hover:text-white border border-white/[0.08] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    {running ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>{running ? 'Running...' : 'Run'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Right 5 cols: Unified Inbox Stream */}
      <section className="xl:col-span-5 rounded-xl bg-[#0B101E] border border-white/[0.08] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-white">
            Unified Request Stream ({workflows.length})
          </h3>
        </div>

        <div className="divide-y divide-white/[0.06] max-h-[760px] overflow-y-auto">
          {workflows.map((wf) => (
            <button
              key={wf.id}
              type="button"
              onClick={() => onOpenWorkflow(wf.id)}
              className="w-full text-left p-4 hover:bg-white/[0.03] transition-colors space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-white truncate">
                  {wf.customerMatch.bestMatch?.companyName ||
                    wf.extracted.customerName ||
                    wf.sourceLabel}
                </span>
                <span className="font-mono text-xs text-slate-400 shrink-0">
                  {wf.id}
                </span>
              </div>

              <div className="text-xs text-slate-400">
                {formatChannel(wf.channel)} · {wf.extracted.detectedLanguage} ·{' '}
                {wf.itemMatches.length} line item(s)
              </div>

              <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                {wf.extracted.transcriptionOrOcrText}
              </p>

              <div className="flex items-center justify-between gap-2 pt-1">
                <DecisionText decision={wf.agentDecision} />
                <span className="font-mono text-xs text-slate-200 tabular-nums">
                  {formatInr(wf.estimatedOrderTotal)}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
