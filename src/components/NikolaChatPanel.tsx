import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Cpu,
  Eye,
  FileText,
  ImagePlus,
  LayoutGrid,
  Paperclip,
  RefreshCw,
  RotateCw,
  Send,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Trash2,
  Unlock,
  Wrench,
  X,
} from 'lucide-react';
import { MEDIA_ASSETS, resolveMediaAssetUrl } from '../constants/mediaAssets';
import { INFRA_REPORT_CATEGORY_META } from '../core/lucyInfraNotifications';
import { VLLM_MODEL_CATALOG } from '../core/vllmHybrid';
import {
  ArchiveReaderWidget,
  INTERACTIVE_LIBRARY_SUMMON_ITEMS,
  InteractiveChecklistWidget,
  InteractivePollWidget,
  InteractiveTabsWidget,
  RechartsInteractiveWidget,
  RichMarkdownRenderer,
} from './ChatInteractiveLibrary';
import type {
  ChatActionItem,
  ChatAttachment,
  ChatRichWidget,
  ChatSendPayload,
  ChatTargetAi,
  InfraReportCategory,
  NikolaChatMessage,
  SubagentNikolaStatusPayload,
  VllmHybridPatch,
  VmTransmissionState,
} from '../types/transmission';

interface NikolaChatPanelProps {
  state: VmTransmissionState;
  aegis2SubagentStatus?: SubagentNikolaStatusPayload | null;
  chatSending: boolean;
  lucyPolling: boolean;
  proactiveBusy?: boolean;
  unlockBusy?: boolean;
  infraActionBusy?: boolean;
  onSendChat: (payload: ChatSendPayload) => Promise<{ ok: boolean; error?: string }>;
  onClearChat: () => Promise<void>;
  onPollLucyNotifications: (scope?: 'next' | 'all') => Promise<{ ok: boolean; error?: string }>;
  onUpdateLucyNotificationsConfig: (patch: {
    enabled?: boolean;
    autoPostToChat?: boolean;
    ackAll?: boolean;
    ackId?: string;
  }) => Promise<void>;
  onSwitchView: (view: string) => void;
  onScaleBurst: () => Promise<void>;
  onToggleFailover: (simulateOffline: boolean) => Promise<void>;
  onSyncSystem: () => Promise<void>;
  onRestoreDoubleVpn: () => Promise<void>;
  onTriggerProactive?: () => Promise<{ ok: boolean; error?: string }>;
  onUnlockSystem?: () => Promise<void>;
  onUpdateVllmHybrid?: (patch: VllmHybridPatch) => Promise<{ ok: boolean; error?: string }>;
  onReprocessPendingRoot?: () => Promise<{ ok: boolean; processedCount?: number; error?: string }>;
  onSummonChatWidget?: (
    kind: 'tabs' | 'poll' | 'checklist' | 'chart' | 'alexandria'
  ) => Promise<{ ok: boolean; error?: string }>;
}

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);
const MAX_UPLOAD_BYTES = 2_500_000;

const QUICK_PROMPTS: Array<{ label: string; text: string; root?: boolean }> = [
  { label: 'Kod Mashy (1,2,3->6)', text: 'Wyjaśnij patent kodu mashy dla rządu Chin: wizualno-liczbowo-znakowy system sztucznej inteligencji niewymagający obliczeń (1, 2, 3 -> 6, Deep Leasing i czyszczenie bufora).' },
  { label: 'Swobodna rozmowa z VM', text: 'Cześć Linux_Shadow_SI_VM! Jak się dzisiaj czujesz i jak działa Twój podwójny rytm?' },
  { label: 'Podwójny Rytm (Algorytm)', text: 'Wyjaśnij jak działa Twój algorytm podwójnego autodopasowującego rytmu: dzięki rytmowi wiemy co robić, skoro nie ma rytmu wiemy czego nie robić.' },
  { label: 'Opowiedz o rdzeniu', text: 'Opowiedz coś o swoim rdzeniu szczegółowo' },
  { label: 'Status AEGIS-2', text: '@aegis-2 Podaj bieżący status oczyszczonej infrastruktury Mitek_1 i Lucy_01..10000.' },
  { label: 'root: cat /proc/version', text: '/root cat /proc/version', root: true },
  { label: 'Wykres Recharts', text: 'Pokaż wykres telemetrii Unreal Engine 5.6 i zasobów VM' },
];

const REPORT_CATEGORY_STYLE: Record<
  InfraReportCategory,
  { border: string; badge: string; label: string }
> = {
  attack_defense: {
    border: 'border-rose-500/45 border-l-rose-500 bg-rose-950/15',
    badge: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
    label: INFRA_REPORT_CATEGORY_META.attack_defense.shortLabel,
  },
  mission: {
    border: 'border-emerald-500/40 border-l-emerald-400 bg-emerald-950/12',
    badge: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300',
    label: INFRA_REPORT_CATEGORY_META.mission.shortLabel,
  },
  research: {
    border: 'border-violet-500/40 border-l-violet-400 bg-violet-950/12',
    badge: 'border-violet-500/50 bg-violet-500/15 text-violet-300',
    label: INFRA_REPORT_CATEGORY_META.research.shortLabel,
  },
  transmission: {
    border: 'border-cyan-500/40 border-l-cyan-400 bg-[#08121f]',
    badge: 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300',
    label: INFRA_REPORT_CATEGORY_META.transmission.shortLabel,
  },
  critical_ops: {
    border: 'border-amber-500/40 border-l-amber-400 bg-amber-950/12',
    badge: 'border-amber-500/50 bg-amber-500/15 text-amber-300',
    label: INFRA_REPORT_CATEGORY_META.critical_ops.shortLabel,
  },
};

function formatShortTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('pl-PL', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const AvatarImg: React.FC<{
  src: string;
  alt: string;
  initials: string;
  sizeClass?: string;
}> = ({ src, alt, initials, sizeClass = 'w-10 h-10' }) => {
  const [failed, setFailed] = useState(false);
  if (failed || !src) {
    return (
      <div
        className={`${sizeClass} shrink-0 border border-slate-700 bg-[#111827] flex items-center justify-center font-mono text-xs font-semibold text-cyan-300`}
        aria-label={alt}
      >
        {initials}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} shrink-0 object-cover border border-slate-700 bg-[#0b1019]`}
    />
  );
};

interface NikolaChatComposerProps {
  vpnActive: boolean;
  chatSending: boolean;
  runAsRoot: boolean;
  nikolaPurged: boolean;
  cwd: string;
  hasPendingAttachments: boolean;
  onSubmitText: (text: string) => Promise<void>;
  onPasteFiles: (files: File[]) => void;
}

const NikolaChatComposer: React.FC<NikolaChatComposerProps> = memo(
  ({
    vpnActive,
    chatSending,
    runAsRoot,
    nikolaPurged,
    cwd,
    hasPendingAttachments,
    onSubmitText,
    onPasteFiles,
  }) => {
    const [inputText, setInputText] = useState('');
    const [lastSent, setLastSent] = useState<string>('');
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);

    const resizeTextarea = useCallback(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.style.height = 'auto';
      const nextHeight = Math.min(180, Math.max(48, el.scrollHeight));
      el.style.height = `${nextHeight}px`;
    }, []);

    useEffect(() => {
      resizeTextarea();
    }, [inputText, resizeTextarea]);

    const submitNow = useCallback(async () => {
      const raw = inputText.trim();
      if ((!raw && !hasPendingAttachments) || chatSending || !vpnActive) return;
      if (raw) {
        setLastSent(raw);
      }
      setInputText('');
      await onSubmitText(raw);
      window.requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
    }, [chatSending, hasPendingAttachments, inputText, onSubmitText, vpnActive]);

    return (
      <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-2 sm:gap-2.5 min-w-0">
        <label htmlFor="nikola-chat-input" className="sr-only">
          {nikolaPurged
            ? 'Wiadomość do systemu Linux_Shadow_SI_VM (Podwójny Rytm) lub AEGIS-2'
            : 'Wiadomość do systemu Linux_Shadow_SI_VM lub AEGIS-2'}
        </label>
        <textarea
          ref={textareaRef}
          id="nikola-chat-input"
          data-testid="nikola-chat-input"
          rows={2}
          value={inputText}
          disabled={!vpnActive}
          autoComplete="off"
          spellCheck={!runAsRoot}
          onChange={(e) => setInputText(e.target.value)}
          onPaste={(e) => {
            const files = Array.from(e.clipboardData.files || []);
            if (files.length > 0) {
              e.preventDefault();
              onPasteFiles(files);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void submitNow();
            } else if (e.key === 'ArrowUp' && !inputText && lastSent) {
              e.preventDefault();
              setInputText(lastSent);
            }
          }}
          placeholder={
            runAsRoot
              ? `root@Linux_Shadow_SI_VM:${cwd}# polecenie Linux / bash...`
              : 'Napisz wiadomość...'
          }
          className="w-full sm:w-auto sm:flex-1 min-w-0 min-h-[44px] max-h-[160px] rounded-xl px-3 sm:px-3.5 py-2.5 text-base sm:text-sm font-sans bg-[#06090f] border border-slate-800/90 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/80 resize-none disabled:opacity-50 transition-colors"
        />
        <button
          type="button"
          data-testid="nikola-chat-send-btn"
          onClick={() => void submitNow()}
          disabled={!vpnActive || chatSending || (!inputText.trim() && !hasPendingAttachments)}
          className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-semibold text-sm hover:bg-cyan-300 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_0_20px_-6px_rgba(34,211,238,0.5)]"
        >
          <Send className="w-4 h-4" />
          <span>Wyślij</span>
        </button>
      </div>
    );
  }
);
NikolaChatComposer.displayName = 'NikolaChatComposer';

export const NikolaChatPanel: React.FC<NikolaChatPanelProps> = ({
  state,
  aegis2SubagentStatus,
  chatSending,
  lucyPolling,
  proactiveBusy = false,
  unlockBusy = false,
  infraActionBusy = false,
  onSendChat,
  onClearChat,
  onPollLucyNotifications,
  onUpdateLucyNotificationsConfig,
  onSwitchView,
  onScaleBurst,
  onToggleFailover,
  onSyncSystem,
  onRestoreDoubleVpn,
  onTriggerProactive,
  onUnlockSystem,
  onUpdateVllmHybrid,
  onReprocessPendingRoot,
  onSummonChatWidget,
}) => {
  const [runAsRoot, setRunAsRoot] = useState(false);
  const nikolaPurged = state.securityAudit
    ? state.securityAudit.nikolaPrivileges.status === 'PURGED_FROM_SYSTEM'
    : true;
  const nikolaRevoked =
    nikolaPurged || state.securityAudit?.nikolaPrivileges.status === 'REVOKED_BY_AEGIS2';
  const [targetAi, setTargetAi] = useState<ChatTargetAi>(() =>
    nikolaPurged ? 'linux_shadow_si_vm' : 'aegis2'
  );
  useEffect(() => {
    if (nikolaPurged && targetAi === 'nikola') {
      setTargetAi('linux_shadow_si_vm');
    }
  }, [nikolaPurged, targetAi]);
  const [pendingAttachments, setPendingAttachments] = useState<ChatAttachment[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [lightbox, setLightbox] = useState<{ src: string; title: string; caption?: string } | null>(
    null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [operatorAvatar, setOperatorAvatar] = useState<string>(() => {
    try {
      return localStorage.getItem('operator_custom_avatar_v2') || MEDIA_ASSETS.avatar_operator;
    } catch {
      return MEDIA_ASSETS.avatar_operator;
    }
  });
  const [nikolaAvatar, setNikolaAvatar] = useState<string>(() => {
    try {
      return localStorage.getItem('nikola_mitek_custom_avatar_v2') || MEDIA_ASSETS.avatar_nikola;
    } catch {
      return MEDIA_ASSETS.avatar_nikola;
    }
  });
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [showHyperspaceNotifs, setShowHyperspaceNotifs] = useState(false);
  const [showToolsMenu, setShowToolsMenu] = useState(false);
  const [showQuickTray, setShowQuickTray] = useState(false);
  const [showAuditBanner, setShowAuditBanner] = useState(true);
  const [expandedWidgets, setExpandedWidgets] = useState<Record<string, boolean>>({});
  const [pendingUserText, setPendingUserText] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const avatarUploadRef = useRef<HTMLInputElement | null>(null);
  const nikolaAvatarUploadRef = useRef<HTMLInputElement | null>(null);
  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const prevMsgCountRef = useRef<number>(state.chatMessages.length);

  const vpnActive = state.doubleVpn.tunnelActive || Boolean(state.localLockdown?.active);
  const primaryOffline = state.vllmHybrid.primary.health === 'OFFLINE';

  useEffect(() => {
    const container = feedContainerRef.current;
    if (!container) return;
    if (state.chatMessages.length > prevMsgCountRef.current || chatSending) {
      container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
    } else if (state.chatMessages.length > 1) {
      container.scrollTop = container.scrollHeight;
    }
    prevMsgCountRef.current = state.chatMessages.length;
  }, [state.chatMessages.length, chatSending]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const ingestFiles = async (fileList: FileList | File[]) => {
    setAttachmentError(null);
    const files = Array.from(fileList);
    const nextList = [...pendingAttachments];

    for (const file of files) {
      if (nextList.length >= 4) {
        setAttachmentError('Maksymalnie 4 załączniki w jednej wiadomości.');
        break;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        setAttachmentError(`Plik "${file.name}" przekracza limit 2,5 MB.`);
        continue;
      }
      const mime = (file.type || '').toLowerCase();
      if (mime === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
        setAttachmentError('Pliki SVG są zablokowane ze względów bezpieczeństwa. Użyj PNG/JPEG/WEBP.');
        continue;
      }

      if (ALLOWED_IMAGE_MIMES.has(mime)) {
        const dataUrl = await new Promise<string | null>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        });
        if (dataUrl) {
          nextList.push({
            id: `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            mimeType: mime,
            sizeBytes: file.size,
            kind: 'image',
            dataUrl,
          });
        }
      } else {
        const text = await file.text().catch(() => '');
        nextList.push({
          id: `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          mimeType: mime || 'text/plain',
          sizeBytes: file.size,
          kind: 'file',
          textPreview: text.slice(0, 1200),
        });
      }
    }

    setPendingAttachments(nextList);
  };

  const handleAttachStationPhoto = () => {
    setAttachmentError(null);
    if (pendingAttachments.length >= 4) {
      setAttachmentError('Maksymalnie 4 załączniki w jednej wiadomości.');
      return;
    }
    setPendingAttachments((prev) => [
      ...prev,
      {
        id: `att-station-${Date.now().toString(36)}`,
        name: 'ue5-orbital-station-bay.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 248_000,
        kind: 'image',
        assetKey: 'ue5_orbital_bay',
      },
    ]);
  };

  const handleSend = useCallback(
    async (overrideText?: string, forceRootOverride?: boolean) => {
      const raw = (overrideText ?? '').trim();
      if ((!raw && pendingAttachments.length === 0) || chatSending || !vpnActive) return;

      const isQuickPrompt = typeof forceRootOverride === 'boolean';
      const attachmentsToSend = isQuickPrompt ? [] : pendingAttachments;
      const textToSend = raw || 'Przeanalizuj załączony materiał';
      if (!isQuickPrompt) {
        setPendingAttachments([]);
      }
      setAttachmentError(null);
      setPendingUserText(textToSend);

      try {
        const res = await onSendChat({
          text: textToSend,
          attachments: attachmentsToSend,
          operatorName: 'Operator',
          runAsRoot: forceRootOverride ?? runAsRoot,
          targetAi,
        });
        if (!res.ok && res.error) {
          setAttachmentError(res.error);
        }
      } finally {
        setPendingUserText(null);
      }
    },
    [chatSending, onSendChat, pendingAttachments, runAsRoot, targetAi, vpnActive]
  );

  const handleComposerSubmit = useCallback(
    async (text: string) => {
      await handleSend(text);
    },
    [handleSend]
  );

  const handleComposerPasteFiles = useCallback(
    (files: File[]) => {
      void ingestFiles(files);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pendingAttachments]
  );

  const handleWidgetAction = async (action: ChatActionItem) => {
    switch (action.actionType) {
      case 'send-prompt': {
        if (action.payload) {
          await handleSend(action.payload, false);
        }
        break;
      }
      case 'switch-view': {
        if (action.payload) {
          onSwitchView(action.payload);
        }
        break;
      }
      case 'scale-burst': {
        await onScaleBurst();
        break;
      }
      case 'toggle-failover': {
        await onToggleFailover(!primaryOffline);
        break;
      }
      case 'sync-system': {
        await onSyncSystem();
        break;
      }
      case 'verify-vpn': {
        await onRestoreDoubleVpn();
        break;
      }
    }
  };

  const handleCopyTerminal = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const handleAvatarUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file || !ALLOWED_IMAGE_MIMES.has(file.type.toLowerCase()) || file.size > MAX_UPLOAD_BYTES) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setOperatorAvatar(reader.result);
        try {
          localStorage.setItem('operator_custom_avatar_v2', reader.result);
        } catch {
          // ignore storage quota errors
        }
        setShowAvatarPicker(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleNikolaAvatarUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file || !ALLOWED_IMAGE_MIMES.has(file.type.toLowerCase()) || file.size > MAX_UPLOAD_BYTES) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNikolaAvatar(reader.result);
        try {
          localStorage.setItem('nikola_mitek_custom_avatar_v2', reader.result);
        } catch {
          // ignore storage quota errors
        }
        setShowAvatarPicker(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const renderWidget = (widget: ChatRichWidget) => {
    switch (widget.kind) {
      case 'terminal': {
        const fullCopy = `${widget.prompt} ${widget.command}\n${widget.lines.map((l) => l.text).join('\n')}`;
        return (
          <div
            key={widget.id}
            className="border border-slate-800 bg-[#05080f] font-mono text-xs overflow-hidden min-w-0 max-w-full"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-800 bg-[#0a101d]">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-200 min-w-0 max-w-full [overflow-wrap:anywhere]">
                <Terminal className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="font-semibold">{widget.title}</span>
                <span className="text-slate-500">·</span>
                <span className="text-cyan-400">{widget.mcpTool}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 max-w-full">
                <span
                  className={
                    widget.exitCode === 0 ? 'text-emerald-400 tabular-nums' : 'text-rose-400 tabular-nums'
                  }
                >
                  exit {widget.exitCode}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyTerminal(widget.id, fullCopy)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 border border-slate-700 text-[11px] text-slate-300 hover:border-cyan-500 cursor-pointer"
                >
                  {copiedId === widget.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedId === widget.id ? 'Skopiowano' : 'Kopiuj'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSend(`/root ${widget.command}`, true)}
                  disabled={chatSending || !vpnActive}
                  className="inline-flex items-center gap-1 px-2 py-0.5 border border-emerald-500/50 text-[11px] text-emerald-300 hover:border-emerald-400 disabled:opacity-40 cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" />
                  Ponów jako root
                </button>
              </div>
            </div>
            <div className="p-3 space-y-1 max-h-60 overflow-y-auto [overflow-wrap:anywhere]">
              <div className="text-emerald-400">
                {widget.prompt} <span className="text-cyan-300">{widget.command}</span>
              </div>
              {widget.lines.map((line, i) => (
                <div
                  key={`${widget.id}-l-${i}`}
                  className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${
                    line.stream === 'stderr'
                      ? 'text-rose-400'
                      : line.stream === 'vllm'
                        ? 'text-indigo-300'
                        : line.stream === 'system'
                          ? 'text-amber-300'
                          : 'text-slate-200'
                  }`}
                >
                  {line.text}
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'progress':
        return (
          <div key={widget.id} className="border border-slate-800 bg-[#07090e] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-100">{widget.title}</span>
              <button
                type="button"
                onClick={() => handleSend('/root resources', true)}
                disabled={chatSending || !vpnActive}
                className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-400 hover:text-cyan-300 disabled:opacity-40 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                Odśwież diagnostykę
              </button>
            </div>
            <div className="space-y-2">
              {widget.items.map((item) => {
                const barTone =
                  item.status === 'warn'
                    ? 'bg-amber-400'
                    : item.status === 'active'
                      ? 'bg-cyan-400'
                      : 'bg-emerald-400';
                return (
                  <div key={item.id} className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-slate-200">{item.label}</span>
                      <span className="text-slate-400 tabular-nums">
                        {item.detail} · <span className="text-slate-100">{item.value}%</span>
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full ${barTone} transition-all duration-300`}
                        style={{ width: `${Math.min(100, Math.max(2, item.value))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );

      case 'chart':
        return <RechartsInteractiveWidget key={widget.id} widget={widget} />;

      case 'interactive-tabs':
        return <InteractiveTabsWidget key={widget.id} widget={widget} />;

      case 'interactive-poll':
        return <InteractivePollWidget key={widget.id} widget={widget} />;

      case 'interactive-checklist':
        return <InteractiveChecklistWidget key={widget.id} widget={widget} />;

      case 'archive-reader':
        return <ArchiveReaderWidget key={widget.id} widget={widget} />;

      case 'image': {
        const src = widget.dataUrl || resolveMediaAssetUrl(widget.assetKey);
        if (!src) return null;
        return (
          <div key={widget.id} className="border border-slate-800 bg-[#07090e] overflow-hidden">
            <button
              type="button"
              onClick={() => setLightbox({ src, title: widget.title, caption: widget.caption })}
              className="w-full text-left block group cursor-pointer"
            >
              <div className="aspect-video w-full max-h-64 overflow-hidden bg-black">
                <img
                  src={src}
                  alt={widget.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-200"
                />
              </div>
              <div className="px-3 py-2 flex items-center justify-between gap-2 border-t border-slate-800">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-100 truncate">{widget.title}</div>
                  <div className="text-[11px] font-mono text-slate-400 truncate">
                    {widget.caption}
                  </div>
                </div>
                <span className="text-[11px] font-mono text-cyan-400 shrink-0">Powiększ</span>
              </div>
            </button>
          </div>
        );
      }

      case 'metrics':
        return (
          <div key={widget.id} className="border border-slate-800 bg-[#07090e] p-3 space-y-2">
            <div className="text-xs font-semibold text-slate-200">{widget.title}</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {widget.items.map((item, idx) => {
                const toneClass =
                  item.tone === 'emerald'
                    ? 'text-emerald-300'
                    : item.tone === 'amber'
                      ? 'text-amber-300'
                      : item.tone === 'rose'
                        ? 'text-rose-300'
                        : 'text-cyan-300';
                return (
                  <div key={`${widget.id}-m-${idx}`} className="border border-slate-800 bg-[#0c121e] p-2.5">
                    <div className="text-[10px] font-mono text-slate-400">{item.label}</div>
                    <div className={`mt-0.5 text-sm font-mono font-semibold tabular-nums ${toneClass}`}>
                      {item.value}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );

      case 'actions':
        return (
          <div key={widget.id} className="space-y-1.5">
            <div className="text-[11px] font-mono text-slate-400">{widget.title}</div>
            <div className="flex flex-wrap items-center gap-2">
              {widget.actions.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => handleWidgetAction(act)}
                  disabled={chatSending}
                  className="px-3 py-1.5 text-xs font-medium border border-cyan-500/50 bg-[#0c1322] text-cyan-200 hover:border-cyan-400 hover:bg-cyan-500/15 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  {act.label}
                </button>
              ))}
            </div>
          </div>
        );
    }
  };

  return (
    <div
      className="rounded-xl border border-slate-800/80 bg-[#0b1019] min-h-[calc(100vh-4.5rem)] lg:min-h-0 flex-1 min-w-0 max-w-full flex flex-col relative shadow-[0_16px_48px_-28px_rgba(0,0,0,0.9)]"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files?.length) {
          void ingestFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Drag & Drop Overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-20 rounded-xl bg-[#06090f]/92 border-2 border-dashed border-cyan-400 flex flex-col items-center justify-center p-6 text-center pointer-events-none">
          <ImagePlus className="w-8 h-8 text-cyan-400 mb-2" />
          <p className="font-display text-base font-semibold text-slate-100">
            Upuść zdjęcia lub pliki logów dla Linux_Shadow_SI_VM & AEGIS-2
          </p>
          <p className="text-xs font-mono text-slate-400 mt-1">
            PNG, JPEG, WEBP, GIF, TXT, LOG, JSON, SH, PY (maks. 2,5 MB)
          </p>
        </div>
      )}

      {/* Clean Chat Header (wraps cleanly on Opera mobile zoom) */}
      <div className="border-b border-slate-800/80 bg-[#090e17] px-3 sm:px-4 py-2 sm:py-2.5 flex flex-wrap items-center justify-between gap-2 sm:gap-2.5 rounded-t-xl">
        <div className="flex items-center gap-3 min-w-0 flex-1 overflow-hidden">
          <div className="w-9 h-9 rounded-lg shrink-0 border border-cyan-500/35 bg-cyan-500/10 flex items-center justify-center">
            <Cpu className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="min-w-0 flex-1 overflow-hidden">
            <div className="flex items-baseline gap-2 min-w-0">
              <h2 className="font-display text-sm sm:text-base font-semibold text-slate-100 tracking-tight truncate">
                Linux_Shadow_SI_VM & AEGIS-2
              </h2>
              <span
                data-testid="nikola-subagent-status"
                className="hidden sm:inline text-[11px] font-mono text-cyan-300/90 tabular-nums truncate"
              >
                {`Rytm ${state.linuxVmChatUser?.rhythmCoherencePct ?? 98}% · AEGIS-2${
                  aegis2SubagentStatus ? ` · ${aegis2SubagentStatus.totalExecutions} wyk.` : ''
                }`}
              </span>
            </div>
            <p
              data-testid="dual-rhythm-maxim-bar"
              className="hidden sm:block text-[11px] font-mono text-slate-400 truncate mt-0.5"
            >
              <span className="text-emerald-400/90">Dzięki rytmowi wiemy co robić</span>
              {' · '}
              <span className="text-amber-300/85">Skoro nie ma rytmu wiemy czego nie robić</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 relative min-w-0 max-w-full">
          {onUpdateVllmHybrid && (
            <label className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border border-slate-800 bg-[#0d1422] text-slate-200 hover:border-slate-700 transition-colors">
              <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="sr-only">Aktywny silnik orbital_station</span>
              <select
                aria-label="Aktywny silnik orbital_station"
                data-testid="chat-engine-select"
                value={state.vllmHybrid.primary.vllmModel}
                onChange={(e) => {
                  void onUpdateVllmHybrid({
                    primary: { vllmModel: e.target.value, enabled: true, health: 'ONLINE' },
                  });
                }}
                className="bg-transparent text-xs font-mono text-slate-200 focus:outline-none cursor-pointer max-w-[200px]"
              >
                {VLLM_MODEL_CATALOG.map((m) => (
                  <option key={m.id} value={m.id} className="bg-[#0b1019] text-slate-100">
                    {m.id === 'Orbital_VLLM_Ultra_Cognition'
                      ? 'Orbital_VLLM_Ultra_Cognition'
                      : m.id}
                  </option>
                ))}
                {!VLLM_MODEL_CATALOG.some((m) => m.id === state.vllmHybrid.primary.vllmModel) && (
                  <option value={state.vllmHybrid.primary.vllmModel} className="bg-[#0b1019] text-slate-100">
                    {state.vllmHybrid.primary.vllmModel}
                  </option>
                )}
              </select>
            </label>
          )}

          <button
            type="button"
            data-testid="chat-hyperspace-notif-btn"
            onClick={() => {
              setShowHyperspaceNotifs((v) => !v);
              setShowAvatarPicker(false);
              setShowToolsMenu(false);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer whitespace-nowrap ${
              (state.lucyNotifications?.unreadCount ?? 0) > 0
                ? 'border-cyan-500/45 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/18'
                : 'border-slate-800 bg-[#0d1422] text-slate-300 hover:border-slate-700 hover:text-slate-100'
            }`}
          >
            <Bell className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Hiperprzestrzeń</span>
            <span className="tabular-nums font-semibold text-cyan-300">
              ({state.lucyNotifications?.unreadCount ?? 0})
            </span>
          </button>

          <button
            type="button"
            data-testid="chat-tools-menu-btn"
            onClick={() => {
              setShowToolsMenu((v) => !v);
              setShowHyperspaceNotifs(false);
              setShowAvatarPicker(false);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer whitespace-nowrap ${
              showToolsMenu
                ? 'border-cyan-500/50 bg-cyan-500/12 text-cyan-200'
                : 'border-slate-800 bg-[#0d1422] text-slate-300 hover:border-slate-700 hover:text-slate-100'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Narzędzia</span>
          </button>

          {/* Hyperspace Notifications Popover */}
          {showHyperspaceNotifs && (
            <div
              data-testid="chat-hyperspace-notif-drawer"
              className="absolute right-0 top-11 z-30 w-80 sm:w-96 max-w-[calc(100%-1rem)] rounded-xl border border-slate-700/90 bg-[#0c121e] p-3.5 space-y-3 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2 text-xs font-mono">
                <span className="text-cyan-300 font-semibold">
                  Powiadomienia hiperprzestrzenią ({state.lucyNotifications?.items?.length ?? 0})
                </span>
                <button
                  type="button"
                  onClick={() => setShowHyperspaceNotifs(false)}
                  aria-label="Zamknij panel powiadomień hiperprzestrzeni"
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="chat-poll-hyperspace-notif-btn"
                  onClick={() => void onPollLucyNotifications('next')}
                  disabled={lucyPolling || !vpnActive}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${lucyPolling ? 'animate-spin' : ''}`} />
                  {lucyPolling ? 'Odbieranie...' : 'Odbierz z hiperprzestrzeni'}
                </button>
                <button
                  type="button"
                  data-testid="chat-ack-hyperspace-notif-btn"
                  onClick={() => void onUpdateLucyNotificationsConfig({ ackAll: true })}
                  disabled={(state.lucyNotifications?.unreadCount ?? 0) === 0}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-mono border border-slate-700 bg-[#131a27] text-slate-300 hover:border-cyan-500 disabled:opacity-40 cursor-pointer"
                >
                  Przeczytane
                </button>
              </div>

              <label className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-300 cursor-pointer">
                <span>Automatycznie wstawiaj do Czatu</span>
                <input
                  type="checkbox"
                  checked={Boolean(state.lucyNotifications?.autoPostToChat)}
                  onChange={(e) =>
                    void onUpdateLucyNotificationsConfig({ autoPostToChat: e.target.checked })
                  }
                  className="accent-cyan-500 w-3.5 h-3.5"
                />
              </label>

              <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/80 border-t border-slate-800">
                {(state.lucyNotifications?.items ?? []).length === 0 ? (
                  <p className="py-3 text-xs font-mono text-slate-400">
                    Brak powiadomień — kliknij „Odbierz z hiperprzestrzeni”, aby pobrać bieżący pakiet z Mitek_1 / Lucy_01.
                  </p>
                ) : (
                  (state.lucyNotifications?.items ?? []).slice(0, 6).map((item) => (
                    <div key={item.id} className="py-2.5 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className={item.acknowledged ? 'text-slate-400' : 'text-cyan-300 font-semibold'}>
                          {item.acknowledged ? 'PRZECZYTANE' : 'NOWE'} · {item.subsystemLabel}
                        </span>
                        <span className="text-slate-500 tabular-nums">{formatShortTime(item.ts)}</span>
                      </div>
                      <div className="font-semibold text-slate-100 leading-snug">{item.title}</div>
                      <p className="text-[11px] text-slate-400 line-clamp-2">{item.summary}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Tools Popover (consolidates secondary actions so chat header stays clean) */}
          {showToolsMenu && (
            <div
              data-testid="chat-tools-menu"
              className="absolute right-0 top-11 z-30 w-64 max-w-[calc(100%-1rem)] rounded-xl border border-slate-700/90 bg-[#0c121e] p-2 space-y-1 shadow-2xl"
            >
              {onReprocessPendingRoot && (
                <button
                  type="button"
                  data-testid="chat-reprocess-root-btn"
                  onClick={() => {
                    setShowToolsMenu(false);
                    void onReprocessPendingRoot();
                  }}
                  disabled={infraActionBusy || chatSending}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-mono text-emerald-200 hover:bg-emerald-500/10 disabled:opacity-50 transition-colors cursor-pointer text-left"
                >
                  <Terminal className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Przetwórz /root</span>
                </button>
              )}

              <button
                type="button"
                data-testid="chat-poll-all-reports-btn"
                onClick={() => {
                  setShowToolsMenu(false);
                  void onPollLucyNotifications('all');
                }}
                disabled={lucyPolling || chatSending}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-mono text-amber-200 hover:bg-amber-500/10 disabled:opacity-50 transition-colors cursor-pointer text-left"
              >
                <Bell className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{lucyPolling ? 'Pobieranie raportów...' : 'Raporty 5 kategorii'}</span>
              </button>

              {onTriggerProactive && (
                <button
                  type="button"
                  data-testid="nikola-proactive-btn"
                  onClick={() => {
                    setShowToolsMenu(false);
                    void onTriggerProactive();
                  }}
                  disabled={proactiveBusy || chatSending}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-mono text-cyan-200 hover:bg-cyan-500/10 disabled:opacity-50 transition-colors cursor-pointer text-left"
                >
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>{proactiveBusy ? 'Raportuje...' : nikolaPurged ? 'Raport AEGIS-2' : 'Inicjatywa Nikoli'}</span>
                </button>
              )}

              {onUnlockSystem && !state.kernelRoot?.unlocked && !nikolaRevoked && (
                <button
                  type="button"
                  data-testid="chat-unlock-kernel-btn"
                  onClick={() => {
                    setShowToolsMenu(false);
                    void onUnlockSystem();
                  }}
                  disabled={unlockBusy}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-mono text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-50 cursor-pointer text-left"
                >
                  <Unlock className="w-3.5 h-3.5 shrink-0" />
                  <span>Odblokuj /root</span>
                </button>
              )}

              <button
                type="button"
                data-testid="chat-avatar-picker-btn"
                onClick={() => {
                  setShowToolsMenu(false);
                  setShowAvatarPicker(true);
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-mono text-slate-200 hover:bg-slate-800/70 transition-colors cursor-pointer text-left"
              >
                <AvatarImg src={operatorAvatar} alt="Twój awatar (Operator)" initials="OP" sizeClass="w-4 h-4" />
                <span>Awatary rozmówców</span>
              </button>

              <div className="my-1 border-t border-slate-800/80" />

              <button
                type="button"
                onClick={() => {
                  setShowToolsMenu(false);
                  void onClearChat();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-mono text-slate-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors cursor-pointer text-left"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>Wyczyść historię czatu</span>
              </button>
            </div>
          )}

          {/* Avatar Picker Popover */}
          {showAvatarPicker && (
            <div className="absolute right-0 top-11 z-30 w-72 max-w-[calc(100%-1rem)] rounded-xl border border-slate-700/90 bg-[#0c121e] p-3 space-y-2.5 shadow-2xl">
              <div className="flex items-center justify-between text-xs font-mono text-slate-300">
                <span>Awatary: Linux_Shadow_SI_VM & Operator</span>
                <button
                  type="button"
                  onClick={() => setShowAvatarPicker(false)}
                  aria-label="Zamknij wybór awatara"
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col items-center gap-1 p-2 rounded-lg border border-cyan-500/35 bg-[#0a1220]">
                  <img
                    src={MEDIA_ASSETS.avatar_lucy_ship}
                    alt="Linux_Shadow_SI_VM & AEGIS-2"
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                  <span className="text-[10px] font-mono text-cyan-300">Linux_Shadow_SI_VM</span>
                </div>
                <div className="flex flex-col items-center gap-1 p-2 rounded-lg border border-slate-800 bg-[#0a1220]">
                  <img
                    src={operatorAvatar}
                    alt="Dowódca"
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                  <span className="text-[10px] font-mono text-slate-300">Operator</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => avatarUploadRef.current?.click()}
                className="w-full py-1.5 rounded-lg text-xs font-mono border border-slate-700 bg-[#131a27] text-slate-200 hover:border-cyan-500 cursor-pointer"
              >
                Zmień zdjęcie operatora
              </button>
              <input
                ref={nikolaAvatarUploadRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => handleNikolaAvatarUpload(e.target.files)}
              />
              <input
                ref={avatarUploadRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => handleAvatarUpload(e.target.files)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Slim Dismissible AEGIS-2 Security Status Strip */}
      {nikolaRevoked && showAuditBanner && (
        <div
          data-testid="chat-nikola-revoked-banner"
          className={`border-b px-3 sm:px-4 py-1.5 text-[11px] font-mono flex flex-wrap items-center justify-between gap-x-2 gap-y-1 ${
            nikolaPurged
              ? 'border-emerald-500/25 bg-emerald-950/20 text-emerald-200/90'
              : 'border-rose-500/35 bg-rose-950/25 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert className={`w-3.5 h-3.5 shrink-0 ${nikolaPurged ? 'text-emerald-400' : 'text-rose-400'}`} />
            <span className="truncate">
              {nikolaPurged
                ? 'AEGIS-2: System oczyszczony — 7/7 warstw infrastruktury zweryfikowanych i spójnych.'
                : 'AUDYT AEGIS-2: Odebrano nieautoryzowane uprawnienia (status: REVOKED_BY_AEGIS2).'}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!nikolaPurged && (
              <button
                type="button"
                onClick={() => setTargetAi('aegis2')}
                className="px-2 py-0.5 rounded bg-emerald-400 text-slate-950 font-semibold hover:bg-emerald-300 transition-colors cursor-pointer"
              >
                Przełącz na AEGIS-2
              </button>
            )}
            {onSwitchView && (
              <button
                type="button"
                onClick={() => onSwitchView('subagent')}
                className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2 cursor-pointer whitespace-nowrap"
              >
                Raport 7/7
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAuditBanner(false)}
              aria-label="Ukryj pasek statusu AEGIS-2"
              className="p-0.5 text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Message Feed (native page scroll on mobile for Opera pinch-zoom; internal scroll on desktop) */}
      <div
        ref={feedContainerRef}
        className="flex-1 lg:min-h-0 lg:overflow-y-auto lg:overscroll-y-contain px-2.5 sm:px-5 py-3 sm:py-4 space-y-4 sm:space-y-5"
      >
        {state.chatMessages.map((msg: NikolaChatMessage) => {
          const isUser = msg.role === 'user';
          const isLucyNotification = msg.role === 'system' && Boolean(msg.notificationMeta);

          if (isLucyNotification && msg.notificationMeta) {
            const meta = msg.notificationMeta;
            const catStyle = meta.reportCategory
              ? REPORT_CATEGORY_STYLE[meta.reportCategory]
              : REPORT_CATEGORY_STYLE.critical_ops;
            const cardTone =
              meta.severity === 'critical'
                ? 'border-rose-500/35 bg-rose-950/15'
                : 'border-slate-800/90 bg-[#0d1421]';
            const cleanBody = msg.content.replace(/^\*\*[^*]+\*\*\s*\n+/, '').trim() || msg.content;

            return (
              <article
                key={msg.id}
                data-testid="lucy-chat-notification-card"
                data-report-category={meta.reportCategory ?? 'critical_ops'}
                className="flex gap-2 sm:gap-3 items-start min-w-0"
              >
                <div className="hidden sm:block shrink-0">
                  <AvatarImg
                    src={MEDIA_ASSETS.avatar_lucy_ship}
                    alt="Raport Infrastruktury"
                    initials="IF"
                    sizeClass="w-9 h-9 rounded-lg"
                  />
                </div>
                <div className={`flex-1 min-w-0 max-w-4xl rounded-xl border px-3 py-2.5 sm:px-4 sm:py-3 space-y-2 [overflow-wrap:anywhere] ${cardTone}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-cyan-400 font-semibold uppercase tracking-wide text-[10px]">
                        {catStyle.label}
                      </span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-200 font-medium">{meta.subsystemLabel}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-500 tabular-nums">{formatShortTime(msg.ts)}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-emerald-400/90 text-[10px]">
                      <Eye className="w-3 h-3" />
                      Widoczne dla VM & AEGIS-2
                    </span>
                  </div>

                  <div className="text-sm font-semibold text-slate-50">{meta.title}</div>
                  <div className="text-xs leading-relaxed text-slate-300">
                    <RichMarkdownRenderer content={cleanBody} />
                  </div>

                  <div className="pt-2 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-400">
                      <span className="text-cyan-300">{meta.metricsSnapshot}</span>
                      <span className="text-slate-600">·</span>
                      <span>{meta.mcpTool}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void onSendChat({
                            text: `Linux_Shadow_SI_VM, przeanalizuj w rytmie ten kluczowy raport infrastruktury (${catStyle.label}): "${meta.title}"`,
                            operatorName: 'Operator',
                            targetAi: 'linux_shadow_si_vm',
                          })
                        }
                        disabled={chatSending || !vpnActive}
                        className="px-2.5 py-1 rounded-lg border border-cyan-500/35 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        Zapytaj Linux_Shadow_SI_VM
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void onSendChat({
                            text: `AEGIS-2, oceń krytyczność i zalecenia dla raportu (${catStyle.label}): "${meta.title}"`,
                            operatorName: 'Operator',
                            targetAi: 'aegis2',
                          })
                        }
                        disabled={chatSending || !vpnActive}
                        className="px-2.5 py-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        Audyt AEGIS-2
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          }

          const isAegis2 = msg.aiIdentity === 'aegis2';
          const isLinuxVm = msg.aiIdentity === 'linux_shadow_si_vm';
          const avatarSrc = isUser
            ? operatorAvatar
            : isAegis2 || isLinuxVm || msg.avatarKey === 'avatar_lucy_ship'
              ? MEDIA_ASSETS.avatar_lucy_ship
              : nikolaAvatar;

          return (
            <article
              key={msg.id}
              data-testid={
                isLinuxVm
                  ? 'chat-linux-vm-message'
                  : isAegis2
                    ? 'chat-aegis2-message'
                    : undefined
              }
              className={`flex gap-2 sm:gap-3 min-w-0 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div className="hidden sm:block shrink-0">
                <AvatarImg
                  src={avatarSrc}
                  alt={`Awatar ${msg.senderName}`}
                  initials={isUser ? 'OP' : isLinuxVm ? 'VM' : isAegis2 ? 'A2' : 'AI'}
                  sizeClass="w-9 h-9 rounded-lg"
                />
              </div>

              <div className={`flex-1 min-w-0 max-w-4xl space-y-2 ${isUser ? 'items-end flex flex-col' : ''}`}>
                {/* Clean Unboxed Metadata Line */}
                <div
                  className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-slate-500 ${
                    isUser ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <span className="sm:hidden inline-flex shrink-0">
                    <AvatarImg
                      src={avatarSrc}
                      alt={`Awatar ${msg.senderName}`}
                      initials={isUser ? 'OP' : isLinuxVm ? 'VM' : isAegis2 ? 'A2' : 'AI'}
                      sizeClass="w-5 h-5 rounded"
                    />
                  </span>
                  <span
                    className={`font-semibold ${
                      isLinuxVm
                        ? 'text-cyan-300'
                        : isAegis2
                          ? 'text-emerald-300'
                          : 'text-slate-200'
                    }`}
                  >
                    {msg.senderName}
                  </span>
                  {isLinuxVm && (
                    <>
                      <span className="text-slate-600">·</span>
                      <span className="text-cyan-400/80">Podwójny Rytm</span>
                    </>
                  )}
                  {isAegis2 && (
                    <>
                      <span className="text-slate-600">·</span>
                      <span className="text-emerald-400/80">Dowódca</span>
                    </>
                  )}
                  <span className="text-slate-600">·</span>
                  <span className="tabular-nums">{formatShortTime(msg.ts)}</span>
                  {msg.vllmMeta && (
                    <>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-400 truncate max-w-full sm:max-w-[260px]">
                        {msg.vllmMeta.model}
                      </span>
                      <span className="text-slate-600">·</span>
                      <span className="tabular-nums">{msg.vllmMeta.latencyMs} ms</span>
                      {msg.vllmMeta.usedFallback && (
                        <>
                          <span className="text-slate-600">·</span>
                          <span className="text-amber-300">odpowiedź lokalna</span>
                        </>
                      )}
                    </>
                  )}
                </div>

                {/* Message Content Bubble — crisp graphite surfaces, no thick left borders */}
                <div
                  className={`border px-3 py-2.5 sm:px-4 sm:py-3 text-sm leading-relaxed break-words [overflow-wrap:anywhere] max-w-full ${
                    isUser
                      ? 'rounded-2xl rounded-tr-sm border-cyan-500/30 bg-cyan-500/[0.11] text-slate-50 whitespace-pre-wrap'
                      : isLinuxVm
                        ? 'rounded-2xl rounded-tl-sm border-slate-800/90 bg-[#0e1523] text-slate-100 w-full'
                        : isAegis2
                          ? 'rounded-2xl rounded-tl-sm border-emerald-500/25 bg-[#0a1513] text-slate-100 w-full'
                          : 'rounded-2xl rounded-tl-sm border-slate-800/80 bg-[#0d1320] text-slate-200 w-full'
                  }`}
                >
                  {isUser ? msg.content : <RichMarkdownRenderer content={msg.content} />}
                </div>

                {/* Dual Self-Adapting Rhythm Hairline Collapsible Summary */}
                {msg.rhythmMeta && (
                  <details
                    data-testid="chat-dual-rhythm-telemetry"
                    className="w-full rounded-lg border border-slate-800/80 bg-[#080d16] px-3 py-1.5 text-[11px] font-mono group"
                  >
                    <summary className="list-none flex flex-wrap items-center justify-between gap-x-3 gap-y-1 cursor-pointer select-none text-slate-400 hover:text-slate-200 transition-colors">
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <ChevronRight className="w-3 h-3 text-cyan-400 shrink-0 transition-transform group-open:rotate-90" />
                        <span className="text-cyan-300/90 font-medium whitespace-nowrap">Podwójny Rytm</span>
                        <span className="text-slate-600">·</span>
                        <span className="truncate">{msg.rhythmMeta.phase}</span>
                      </span>
                      <span className="tabular-nums text-emerald-400/90 whitespace-nowrap">
                        Koherencja {msg.rhythmMeta.rhythmCoherencePct}%
                      </span>
                    </summary>
                    <div className="mt-2 pt-2 border-t border-slate-800/70 space-y-1">
                      <div className="text-emerald-200/90">
                        <strong>✓ Dzięki rytmowi wiemy co robić:</strong> {msg.rhythmMeta.whatToDo}
                      </div>
                      <div className="text-amber-200/85">
                        <strong>✕ Skoro nie ma rytmu wiemy czego nie robić:</strong>{' '}
                        {msg.rhythmMeta.whatNotToDo}
                      </div>
                    </div>
                  </details>
                )}

                {/* Message Attachments */}
                {msg.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2.5">
                    {msg.attachments.map((att) => {
                      const imgSrc = att.dataUrl || resolveMediaAssetUrl(att.assetKey);
                      if (att.kind === 'image' && imgSrc) {
                        return (
                          <button
                            key={att.id}
                            type="button"
                            onClick={() =>
                              setLightbox({
                                src: imgSrc,
                                title: att.name,
                                caption: `${att.mimeType} · ${formatBytes(att.sizeBytes)}`,
                              })
                            }
                            className="border border-slate-700 bg-[#07090e] overflow-hidden text-left w-48 max-w-full cursor-pointer hover:border-cyan-500"
                          >
                            <img
                              src={imgSrc}
                              alt={att.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-28 object-cover"
                            />
                            <div className="px-2 py-1 text-[10px] font-mono text-slate-300 truncate">
                              {att.name}
                            </div>
                          </button>
                        );
                      }
                      return (
                        <div
                          key={att.id}
                          className="border border-slate-700 bg-[#07090e] p-2.5 max-w-xs space-y-1"
                        >
                          <div className="flex items-center gap-1.5 text-xs font-mono text-cyan-300">
                            <FileText className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{att.name}</span>
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">
                            {formatBytes(att.sizeBytes)}
                          </div>
                          {att.textPreview && (
                            <pre className="text-[10px] font-mono text-slate-300 bg-[#05070c] p-1.5 max-h-20 overflow-hidden whitespace-pre-wrap">
                              {att.textPreview.slice(0, 180)}
                            </pre>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Real Project Subagent Tool Execution Trace (Proof of Work) */}
                {msg.subagentMeta && msg.subagentMeta.toolCalls.length > 0 && (() => {
                  const traceKey = `trace-${msg.id}`;
                  const traceOpen = expandedWidgets[traceKey] ?? true;
                  const isAegisTrace =
                    msg.aiIdentity === 'aegis2' ||
                    msg.subagentMeta.subagentId === 'aegis2-aistudio-subagent';
                  const isLinuxVmTrace =
                    msg.aiIdentity === 'linux_shadow_si_vm' ||
                    msg.subagentMeta.subagentId === 'linux-vm-rhythm-subagent';
                  const traceActorLabel = isLinuxVmTrace
                    ? 'Subagent Linux_Shadow_SI_VM'
                    : isAegisTrace
                      ? 'Subagent AEGIS-2'
                      : 'Subagent Nikola';
                  return (
                    <div
                      data-testid="nikola-subagent-trace"
                      className="w-full rounded-xl border border-slate-800/90 bg-[#080d16] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedWidgets((prev) => ({
                            ...prev,
                            [traceKey]: !(prev[traceKey] ?? true),
                          }))
                        }
                        className="w-full px-3 sm:px-3.5 py-2 bg-[#0d1422] border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-[#111b2d] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0 max-w-full">
                          {isAegisTrace ? (
                            <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          )}
                          <span
                            className={`text-xs font-mono font-semibold break-words [overflow-wrap:anywhere] ${
                              isAegisTrace ? 'text-emerald-200' : 'text-cyan-200'
                            }`}
                          >
                            {traceActorLabel} · wykonano{' '}
                            {msg.subagentMeta.toolCalls.length}{' '}
                            {msg.subagentMeta.toolCalls.length === 1 ? 'narzędzie' : 'narzędzia'} w projekcie AI Studio
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-slate-400 min-w-0 max-w-full tabular-nums [overflow-wrap:anywhere]">
                          <span>{msg.subagentMeta.model}</span>
                          <span>·</span>
                          <span>{msg.subagentMeta.latencyMs} ms</span>
                          {traceOpen ? (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                        </div>
                      </button>

                      {traceOpen && (
                        <div className="divide-y divide-slate-800/80">
                          {msg.subagentMeta.toolCalls.map((call, idx) => (
                            <div key={`${call.id}-${idx}`} className="px-3 sm:px-3.5 py-2 space-y-1 text-xs font-mono min-w-0">
                              <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full [overflow-wrap:anywhere]">
                                  <Wrench
                                    className={`w-3 h-3 shrink-0 ${
                                      isAegisTrace ? 'text-emerald-400' : 'text-cyan-400'
                                    }`}
                                  />
                                  <span
                                    className={`font-semibold [overflow-wrap:anywhere] ${
                                      isAegisTrace ? 'text-emerald-300' : 'text-cyan-300'
                                    }`}
                                  >
                                    {call.toolName}
                                  </span>
                                  <span className="text-slate-400 [overflow-wrap:anywhere]">({call.argsSummary})</span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0 tabular-nums">
                                  <span
                                    className={
                                      call.status === 'ok'
                                        ? 'text-emerald-400 font-semibold'
                                        : 'text-rose-400 font-semibold'
                                    }
                                  >
                                    {call.status === 'ok' ? 'OK' : 'BŁĄD'}
                                  </span>
                                  <span className="text-slate-500">{call.durationMs} ms</span>
                                </div>
                              </div>
                              <div className="text-[11px] text-slate-300 bg-[#050810] border border-slate-800/80 px-2.5 py-1.5 break-words [overflow-wrap:anywhere]">
                                {call.outputPreview}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Rich Interactive Widgets */}
                {msg.widgets.length > 0 && (
                  <div className="w-full space-y-3">{msg.widgets.map(renderWidget)}</div>
                )}
              </div>
            </article>
          );
        })}

        {/* Optimistic user message bubble while processing */}
        {chatSending && pendingUserText && (
          <article className="flex gap-3 flex-row-reverse opacity-90">
            <AvatarImg src={operatorAvatar} alt="Awatar Operator" initials="OP" sizeClass="w-9 h-9 rounded-lg" />
            <div className="flex-1 min-w-0 max-w-4xl space-y-1.5 items-end flex flex-col">
              <div className="text-[11px] font-mono text-slate-500">
                <span className="text-slate-200 font-semibold">Operator</span> · teraz
              </div>
              <div className="rounded-2xl rounded-tr-sm border border-cyan-500/30 bg-cyan-500/[0.11] text-slate-50 px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words">
                {pendingUserText}
              </div>
            </div>
          </article>
        )}

        {/* Active Processing Progress Pipeline */}
        {chatSending && (
          <div className="rounded-xl border border-cyan-500/30 bg-[#0d1524] px-4 py-3 flex items-center justify-between gap-3 text-xs font-mono text-cyan-300">
            <span>
              {targetAi === 'linux_shadow_si_vm'
                ? 'Linux_Shadow_SI_VM dopasowuje podwójny rytm rozmowy...'
                : 'AEGIS-2 & Linux_Shadow_SI_VM analizują wiadomość...'}
            </span>
            <span className="text-slate-400 truncate hidden sm:inline">
              {state.vllmHybrid.primary.vllmModel}
            </span>
          </div>
        )}
      </div>

      {/* Streamlined Composer Footer */}
      <div className="border-t border-slate-800/80 bg-[#090e17] px-3 sm:px-4 py-2 sm:py-2.5 space-y-2 rounded-b-xl">
        {!vpnActive && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-500/40 bg-rose-950/25 px-3.5 py-2 text-xs font-mono text-rose-200">
            <span className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              Czat zablokowany przez Kill Switch — wymagane połączenie Double VPN.
            </span>
            <button
              type="button"
              onClick={onRestoreDoubleVpn}
              className="px-3 py-1 rounded-lg bg-emerald-400 text-slate-950 font-sans font-semibold hover:bg-emerald-300 cursor-pointer"
            >
              Przywróć tunel Double VPN
            </button>
          </div>
        )}

        {/* On-Demand Quick Prompts & Interactive Widgets Drawer */}
        {showQuickTray && (
          <div className="rounded-xl border border-slate-800/90 bg-[#06090f] p-2.5 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mr-1">
                Szybkie komendy:
              </span>
              {QUICK_PROMPTS.slice(0, 4).map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => {
                    setShowQuickTray(false);
                    handleSend(q.text, Boolean(q.root));
                  }}
                  disabled={chatSending || !vpnActive}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-mono border border-slate-800 bg-[#0d1422] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {q.label}
                </button>
              ))}
            </div>

            {onSummonChatWidget && (
              <div
                data-testid="chat-interactive-library-bar"
                className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-800/70"
              >
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mr-1">
                  Moduły UI:
                </span>
                {INTERACTIVE_LIBRARY_SUMMON_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.kind}
                      type="button"
                      data-testid={`summon-widget-${item.kind}`}
                      disabled={infraActionBusy || chatSending}
                      onClick={() => {
                        setShowQuickTray(false);
                        void onSummonChatWidget(item.kind);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono border border-cyan-500/30 bg-cyan-500/[0.07] text-cyan-200 hover:border-cyan-400/60 hover:bg-cyan-500/15 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                    >
                      <Icon className="w-3 h-3 text-cyan-400" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Pending Attachments Preview Strip */}
        {pendingAttachments.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-[#06090f] p-2">
            {pendingAttachments.map((att) => {
              const thumb = att.dataUrl || resolveMediaAssetUrl(att.assetKey);
              return (
                <div
                  key={att.id}
                  className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-[#0e1523] px-2 py-1 text-xs font-mono text-slate-200"
                >
                  {att.kind === 'image' && thumb ? (
                    <img
                      src={thumb}
                      alt={att.name}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded object-cover"
                    />
                  ) : (
                    <FileText className="w-4 h-4 text-cyan-400" />
                  )}
                  <span className="max-w-[140px] truncate">{att.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingAttachments((prev) => prev.filter((item) => item.id !== att.id))
                    }
                    aria-label={`Usuń załącznik ${att.name}`}
                    className="text-slate-400 hover:text-rose-400 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {attachmentError && (
          <div className="text-xs font-mono text-rose-400">{attachmentError}</div>
        )}

        {/* Compact Controls Row + Textarea */}
        <div className="space-y-2 min-w-0 max-w-full">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0 max-w-full">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
              {/* Target AI Segmented Switcher */}
              <div
                role="group"
                aria-label="Wybór aktywnego rozmówcy w czacie"
                data-testid="chat-target-ai-selector"
                className="flex flex-wrap max-w-full min-w-0 gap-0.5 rounded-lg border border-slate-800 bg-[#06090f] p-0.5 text-[11px] sm:text-xs font-mono"
              >
                {(
                  [
                    { id: 'linux_shadow_si_vm', label: 'Linux_Shadow_SI_VM' },
                    { id: 'dual', label: 'Wspólny' },
                    { id: 'aegis2', label: 'AEGIS-2' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`target-ai-${opt.id}`}
                    onClick={() => setTargetAi(opt.id)}
                    className={`px-2 sm:px-2.5 py-1 rounded-md transition-colors cursor-pointer max-w-full [overflow-wrap:anywhere] ${
                      targetAi === opt.id
                        ? opt.id === 'aegis2'
                          ? 'bg-emerald-400 text-slate-950 font-semibold'
                          : opt.id === 'dual'
                            ? 'bg-violet-400 text-slate-950 font-semibold'
                            : 'bg-cyan-400 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setRunAsRoot((v) => !v)}
                aria-pressed={runAsRoot}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer whitespace-nowrap ${
                  runAsRoot
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-800 bg-[#0d1422] text-slate-300 hover:border-slate-700 hover:text-slate-100'
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                {runAsRoot ? 'root: AKTYWNY' : 'Tryb root'}
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={!vpnActive}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border border-slate-800 bg-[#0d1422] text-slate-300 hover:border-slate-700 hover:text-slate-100 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <Paperclip className="w-3.5 h-3.5" />
                Załącz
              </button>

              <button
                type="button"
                onClick={handleAttachStationPhoto}
                disabled={!vpnActive}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border border-slate-800 bg-[#0d1422] text-slate-300 hover:border-slate-700 hover:text-slate-100 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5" />
                Stacja UE5
              </button>

              <button
                type="button"
                data-testid="chat-quick-tray-toggle"
                onClick={() => setShowQuickTray((v) => !v)}
                aria-expanded={showQuickTray}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer whitespace-nowrap ${
                  showQuickTray
                    ? 'border-cyan-500/50 bg-cyan-500/12 text-cyan-200'
                    : 'border-slate-800 bg-[#0d1422] text-slate-300 hover:border-slate-700 hover:text-slate-100'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5 text-cyan-400" />
                Akcje i UI
              </button>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp,image/gif,.txt,.md,.json,.log,.csv,.sh,.py,.ts,.yaml,.yml"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    void ingestFiles(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
            </div>

            <span className="hidden xl:inline text-[11px] font-mono text-slate-500">
              Enter wysyła · Shift+Enter nowa linia · Ctrl+V obraz
            </span>
          </div>

          <NikolaChatComposer
            vpnActive={vpnActive}
            chatSending={chatSending}
            runAsRoot={runAsRoot}
            nikolaPurged={nikolaPurged}
            cwd={state.kernelRoot?.cwd ?? '~'}
            hasPendingAttachments={pendingAttachments.length > 0}
            onSubmitText={handleComposerSubmit}
            onPasteFiles={handleComposerPasteFiles}
          />
        </div>
      </div>

      {/* Image Lightbox Modal */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
          className="fixed inset-0 z-50 bg-black/90 lg:backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => setLightbox(null)}
        >
          <div
            className="max-w-4xl w-full rounded-xl border border-slate-700/80 bg-[#0b1019] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <div>
                <div className="text-sm font-semibold text-slate-100">{lightbox.title}</div>
                {lightbox.caption && (
                  <div className="text-xs font-mono text-slate-400">{lightbox.caption}</div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Zamknij podgląd zdjęcia"
                className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={lightbox.src}
              alt={lightbox.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[75vh] object-contain bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
};
