import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Bot,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Compass,
  Cpu,
  Lock,
  Menu,
  MessageSquare,
  Monitor,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldOff,
  Terminal,
  X,
} from 'lucide-react';
import { CommandPaletteModal, type CommandPaletteAction } from './components/CommandPaletteModal';
import { EndpointConfigPanel } from './components/EndpointConfigPanel';
import { FleetModulePanel } from './components/FleetModulePanel';
import { HyperspaceChannelPanel } from './components/HyperspaceChannelPanel';
import { LiveDisplayCanvas } from './components/LiveDisplayCanvas';
import { NikolaChatPanel } from './components/NikolaChatPanel';
import { ResourceAllocationPanel } from './components/ResourceAllocationPanel';
import { SnapshotsLogPanel } from './components/SnapshotsLogPanel';
import { SubagentNikolaPanel } from './components/SubagentNikolaPanel';
import { VmConsolePanel } from './components/VmConsolePanel';
import { MashaNumericalAiPanel } from './components/MashaNumericalAiPanel';
import { useLiveTransmission } from './hooks/useLiveTransmission';

type ActiveView = 'chat' | 'subagent' | 'masha_ai' | 'hyperspace' | 'fleet' | 'live' | 'console' | 'connection';

interface NavGroup {
  title: string;
  items: Array<{
    id: ActiveView;
    label: string;
    shortDesc: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Komunikacja & AI',
    items: [
      { id: 'chat', label: 'Czat VM & AEGIS-2', shortDesc: 'Swobodny dialog 1:1 i /root', icon: MessageSquare },
      { id: 'subagent', label: 'Subagenci AI', shortDesc: 'Narzędzia projektu i audyt AEGIS-2', icon: Bot },
      { id: 'masha_ai', label: 'Bot AI & Matryca Mashy', shortDesc: 'Wizualno-znakowe O(1) Zero-Compute', icon: Cpu },
    ],
  },
  {
    title: 'Operacje & Sieć',
    items: [
      { id: 'hyperspace', label: 'Hiperprzestrzeń', shortDesc: 'RAID-1, QVAULT-2.0 i Prywatna Baza', icon: Radio },
      { id: 'fleet', label: 'Flota', shortDesc: 'Mapa Układu Słonecznego i jednostki', icon: Compass },
      { id: 'live', label: 'Transmisja UE 5.6', shortDesc: 'Podgląd pulpitu 3D i sterowanie', icon: Monitor },
    ],
  },
  {
    title: 'System & Host',
    items: [
      { id: 'console', label: 'Konsola i Zasoby', shortDesc: 'Terminal vLLM i alokacja GPU/vCPU', icon: Terminal },
      { id: 'connection', label: 'Połączenie', shortDesc: 'Double VPN, GitHub i zrzuty logów', icon: Network },
    ],
  },
];

const VIEW_LABELS: Record<ActiveView, string> = {
  chat: 'Czat VM & AEGIS-2',
  subagent: 'Subagenci AI',
  masha_ai: 'Bot AI & System Liczbowy (Kod Mashy)',
  hyperspace: 'Hiperprzestrzeń',
  fleet: 'Flota',
  live: 'Transmisja UE 5.6',
  console: 'Konsola i Zasoby',
  connection: 'Połączenie',
};

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('chat');
  const [consoleSubTab, setConsoleSubTab] = useState<'terminal' | 'resources'>('terminal');
  const [connectionSubTab, setConnectionSubTab] = useState<'config' | 'logs'>('config');
  const [vncPassword, setVncPassword] = useState('');
  const [showFirewallDetails, setShowFirewallDetails] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  const {
    state,
    clientId,
    wsStatus,
    rttMs,
    syncing,
    chatSending,
    fleetScanning,
    lucyPolling,
    lockdownBusy,
    hyperspaceBusy,
    unlockBusy,
    proactiveBusy,
    githubSyncing,
    raidBusy,
    subagentStatus,
    aegis2SubagentStatus,
    linuxVmSubagentStatus,
    subagentBusy,
    worldRestorationBusy,
    infraActionBusy,
    vllmServerBusy,
    syncNotice,
    errorMessage,
    clearError,
    sendCommand,
    sendPower,
    sendPointer,
    sendKey,
    sendChatMessage,
    clearChat,
    pollLucyNotifications,
    updateLucyNotificationsConfig,
    toggleLocalFleetLockdown,
    scanHyperspace,
    replyHyperspace,
    dispatchHyperspaceRescue,
    broadcastEmergencyHyperspace,
    scanFleet,
    sendFleetCommand,
    updateEndpoint,
    updateVllmHybrid,
    configureVllmServer,
    testVllmServer,
    updateResources,
    updateDoubleVpn,
    triggerSync,
    unlockSystem,
    triggerProactiveNikola,
    syncGithub,
    updateGithubConfig,
    syncRaidMirror,
    verifyRaidMirror,
    updateRaidVmNode,
    saveSnapshot,
    deleteSnapshot,
    refreshSubagentStatus,
    launchAegis2Subagent,
    launchLinuxVmSubagent,
    executeSubagentCommand,
    dispatchWorldRestoration,
    reprocessPendingRoot,
    summonChatWidget,
    downloadAlexandriaArchive,
    encryptCryptoVault,
    verifyCryptoVault,
    triggerEmergencyAiAction,
    runAegisSecurityAudit,
    updateNikolaPrivileges,
    importKnowledgeItem,
    deleteKnowledgeItem,
    mashaBusy,
    calculateMashaConvergence,
    generateMashaQnA,
    clearMashaBuffer,
    simulateMashaBufferLock,
    configureUniversalBot,
    exportMashaIntegration,
  } = useLiveTransmission();

  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  const localLockdownActive = Boolean(state.localLockdown?.active);
  const vpnActive = state.doubleVpn.tunnelActive;
  const streamAllowed = vpnActive || localLockdownActive;
  const nikolaPurged =
    state.securityAudit?.nikolaPrivileges.status === 'PURGED_FROM_SYSTEM';
  const nikolaRevoked =
    nikolaPurged || state.securityAudit?.nikolaPrivileges.status === 'REVOKED_BY_AEGIS2';
  const hyperspaceUnreadCount = state.lucyNotifications?.unreadCount ?? 0;
  const latestUnreadHyperspaceNotif =
    state.lucyNotifications?.items?.find((item) => !item.acknowledged) ?? null;

  const streamStatusText = localLockdownActive
    ? 'Air-Gap lokalny (0 WAN)'
    : !vpnActive
      ? 'Kill Switch (wymagany Double VPN)'
      : wsStatus === 'connected'
        ? state.powerState === 'RUNNING'
          ? `Host: ${state.endpoint.stationName} · Na żywo`
          : state.powerState === 'PAUSED'
            ? 'Strumień wstrzymany'
            : 'VM zatrzymana'
        : wsStatus === 'connecting'
          ? 'Łączenie z węzłem...'
          : 'Ponawianie połączenia...';

  const streamDotTone = localLockdownActive
    ? 'bg-amber-400'
    : !streamAllowed
      ? 'bg-rose-400'
      : wsStatus === 'connected' && state.powerState === 'RUNNING'
        ? 'bg-emerald-400'
        : wsStatus === 'connected' && state.powerState === 'PAUSED'
          ? 'bg-amber-400'
          : 'bg-rose-400';

  const vcpuPct = Math.min(
    100,
    Math.round((state.resources.allocatedVcpu / Math.max(1, state.resources.hostTotalVcpu)) * 100)
  );
  const vramPct = Math.min(
    100,
    Math.round((state.resources.allocatedVramGb / Math.max(1, state.resources.hostTotalVramGb)) * 100)
  );

  const handleSelectView = (view: ActiveView) => {
    setActiveView(view);
    setMobileNavOpen(false);
  };

  const handleChatSwitchView = (target: string) => {
    if (target === 'hyperspace') {
      setActiveView('hyperspace');
    } else if (target === 'subagent') {
      setActiveView('subagent');
    } else if (target === 'masha_ai' || target === 'masha') {
      setActiveView('masha_ai');
    } else if (target === 'fleet') {
      setActiveView('fleet');
    } else if (target === 'live') {
      setActiveView('live');
    } else if (target === 'resources') {
      setActiveView('console');
      setConsoleSubTab('resources');
    } else if (target === 'console') {
      setActiveView('console');
      setConsoleSubTab('terminal');
    } else if (target === 'logs') {
      setActiveView('connection');
      setConnectionSubTab('logs');
    } else if (target === 'connection') {
      setActiveView('connection');
      setConnectionSubTab('config');
    }
  };

  const commandPaletteActions: CommandPaletteAction[] = useMemo(
    () => [
      {
        id: 'nav-chat',
        label: 'Czat VM & AEGIS-2',
        description: 'Swobodna rozmowa z Linux_Shadow_SI_VM (Podwójny Rytm) oraz AEGIS-2',
        group: 'Nawigacja',
        icon: 'chat',
        onSelect: () => handleSelectView('chat'),
      },
      {
        id: 'nav-subagent',
        label: 'Subagenci AI',
        description: 'Zarządzanie subagentami projektu AI Studio i audyt 7/7 AEGIS-2',
        group: 'Nawigacja',
        icon: 'subagent',
        onSelect: () => handleSelectView('subagent'),
      },
      {
        id: 'nav-masha-ai',
        label: 'Bot AI & Matryca Mashy (System Liczbowy)',
        description: 'Zero-Compute O(1), 1, 2, 3 -> 6, Deep Leasing i czyszczenie bufora',
        group: 'Nawigacja',
        icon: 'masha',
        onSelect: () => handleSelectView('masha_ai'),
      },
      {
        id: 'nav-hyperspace',
        label: 'Hiperprzestrzeń i Prywatna Baza Materiałów',
        description: 'Lokalne projekty, notatki, zdjęcia, QVAULT-2.0 i macierz RAID-1',
        group: 'Nawigacja',
        icon: 'vault',
        onSelect: () => handleSelectView('hyperspace'),
      },
      {
        id: 'nav-fleet',
        label: 'Flota · Mapa Taktyczna',
        description: 'Mapa Układu Słonecznego Mitek_1 i roju Lucy_01..10000',
        group: 'Nawigacja',
        icon: 'fleet',
        onSelect: () => handleSelectView('fleet'),
      },
      {
        id: 'nav-live',
        label: 'Transmisja Unreal Engine 5.6',
        description: 'Strumień wideo 3D, kontrola zasilania i zrzuty ekranu',
        group: 'Nawigacja',
        icon: 'live',
        onSelect: () => handleSelectView('live'),
      },
      {
        id: 'nav-console',
        label: 'Konsola VM i Zasoby',
        description: 'Terminal SSH+MCP vLLM oraz dynamiczna alokacja vCPU/RAM/GPU',
        group: 'Nawigacja',
        icon: 'console',
        onSelect: () => handleSelectView('console'),
      },
      {
        id: 'nav-connection',
        label: 'Połączenie, Double VPN i Logi',
        description: 'Konfiguracja tunelu Double VPN, GitHub Nicole i dziennik zdarzeń',
        group: 'Nawigacja',
        icon: 'connection',
        onSelect: () => handleSelectView('connection'),
      },
      {
        id: 'act-sync',
        label: 'Synchronizuj system teraz',
        description: 'Pełna synchronizacja stanu, RAID-1 i natychmiastowe przetwarzanie /root',
        group: 'Akcje systemu',
        icon: 'sync',
        onSelect: () => void triggerSync('Synchronizacja z palety poleceń'),
      },
      {
        id: 'act-airgap',
        label: localLockdownActive ? 'Wyłącz tryb Flota lokalnie (Air-Gap)' : 'Włącz tryb Flota lokalnie (Air-Gap)',
        description: localLockdownActive
          ? 'Przywróć szyfrowany tunel Double VPN'
          : 'Natychmiast odłącz połączenia zewnętrzne i zablokuj WAN',
        group: 'Akcje systemu',
        icon: 'airgap',
        onSelect: () => void toggleLocalFleetLockdown(!localLockdownActive),
      },
    ],
    [localLockdownActive, toggleLocalFleetLockdown, triggerSync]
  );

  const isChatView = activeView === 'chat';

  return (
    <div
      className={`${
        isChatView ? 'min-h-screen lg:h-screen lg:overflow-hidden' : 'min-h-screen'
      } bg-[#06090f] text-slate-100 block lg:flex w-full max-w-full`}
    >
      {/* Desktop Collapsible Workspace Sidebar (252px expanded / 72px icon rail) */}
      <aside
        data-testid="workspace-sidebar"
        className={`hidden lg:flex flex-col shrink-0 border-r border-slate-800/80 bg-[#080c14] transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[252px]'
        } ${isChatView ? 'h-screen' : 'sticky top-0 h-screen'}`}
      >
        {/* Brand Header */}
        <div className="h-14 px-3.5 border-b border-slate-800/80 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/12 border border-cyan-400/35 flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4 text-cyan-400" />
            </div>
            {!sidebarCollapsed && (
              <span className="font-display text-sm font-semibold tracking-tight text-slate-100 truncate">
                {state.endpoint.vmName}
              </span>
            )}
          </div>
          <button
            type="button"
            data-testid="sidebar-collapse-btn"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Rozwiń pasek boczny' : 'Zwiń pasek boczny'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 transition-colors cursor-pointer shrink-0"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation Groups */}
        <nav
          aria-label="Główna nawigacja klienta transmisji"
          className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5"
        >
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              {!sidebarCollapsed && (
                <div className="px-2.5 pb-1 text-[11px] font-medium text-slate-500">
                  {group.title}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={sidebarCollapsed ? item.label : undefined}
                    onClick={() => handleSelectView(item.id)}
                    className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-cyan-500/12 text-cyan-300 border border-cyan-400/25'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-400' : 'text-slate-400'}`} />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </span>
                    {!sidebarCollapsed && item.id === 'hyperspace' && hyperspaceUnreadCount > 0 && (
                      <span
                        data-testid="nav-hyperspace-unread-badge"
                        className="text-[11px] font-mono font-semibold text-cyan-300 tabular-nums shrink-0"
                      >
                        {hyperspaceUnreadCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Compact System Pulse & Air-Gap Footer */}
        <div className="p-3 border-t border-slate-800/80 space-y-2.5 shrink-0 bg-[#070b12]">
          {!sidebarCollapsed && (
            <div className="space-y-2 text-[11px] font-mono">
              <div className="flex items-center justify-between text-slate-400">
                <span>vCPU / GPU</span>
                <span className="text-slate-200 tabular-nums">
                  {state.resources.allocatedVcpu}/{state.resources.hostTotalVcpu} · {state.resources.allocatedVramGb}G
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="h-1 rounded-full bg-slate-800 overflow-hidden" title={`vCPU ${vcpuPct}%`}>
                  <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${vcpuPct}%` }} />
                </div>
                <div className="h-1 rounded-full bg-slate-800 overflow-hidden" title={`GPU VRAM ${vramPct}%`}>
                  <div className="h-full bg-sky-400 rounded-full" style={{ width: `${vramPct}%` }} />
                </div>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                <span className={vpnActive ? 'text-emerald-400' : 'text-rose-400'}>
                  {localLockdownActive ? 'Air-Gap 0-WAN' : vpnActive ? 'Double VPN OK' : 'VPN Blokada'}
                </span>
                <span className="tabular-nums text-slate-500">
                  RAID-1 {state.raidMirror?.syncPercent ?? 100}% · #{state.syncRevision}
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            data-testid="fleet-local-lockdown-btn"
            onClick={() => void toggleLocalFleetLockdown(!localLockdownActive)}
            disabled={lockdownBusy}
            title={
              localLockdownActive
                ? 'Wyłącz tryb Flota lokalnie i przywróć szyfrowany tunel Double VPN'
                : 'Natychmiast odepnij wszystkie połączenia zewnętrzne i zablokuj firewall (Air-Gap)'
            }
            className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 ${
              localLockdownActive
                ? 'bg-rose-600 border-rose-400 text-white hover:bg-rose-500'
                : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-rose-500/50 hover:text-rose-200'
            }`}
          >
            {localLockdownActive ? (
              <Lock className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ShieldOff className="w-3.5 h-3.5 shrink-0" />
            )}
            {!sidebarCollapsed && (
              <span>{localLockdownActive ? 'Flota lokalnie: AKTYWNA' : 'Flota lokalnie'}</span>
            )}
          </button>
        </div>
      </aside>

      {/* Right Main Column: Clean Top Bar + Viewport */}
      <div className={`flex-1 min-w-0 flex flex-col ${isChatView ? 'lg:h-screen lg:min-h-0 lg:overflow-hidden' : ''}`}>
        {/* Clean Top Bar (wraps gracefully under Opera mobile zoom; sticky on desktop) */}
        <header
          className={`${
            isChatView ? 'relative' : 'relative lg:sticky lg:top-0'
          } z-30 min-h-14 shrink-0 border-b border-slate-800/80 bg-[#06090f] lg:bg-[#06090f]/90 lg:backdrop-blur-md`}
        >
          <div className="min-h-14 px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
            {/* Left Zone: Mobile Menu + Breadcrumb & Real Live Telemetry Status */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                data-testid="mobile-menu-btn"
                onClick={() => setMobileNavOpen((v) => !v)}
                aria-label="Otwórz nawigację"
                className="lg:hidden p-2 -ml-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>

              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="hidden sm:inline font-display font-semibold text-slate-400 whitespace-nowrap">
                  {state.endpoint.vmName}
                </span>
                <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-slate-600 shrink-0" />
                <span className="font-display font-semibold text-slate-100 truncate">
                  {VIEW_LABELS[activeView]}
                </span>
              </div>

              <span className="hidden xl:inline text-slate-700" aria-hidden="true">·</span>

              <div className="hidden xl:flex items-center gap-2 text-xs font-mono text-slate-400 truncate">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${streamDotTone}`} />
                <span className="text-slate-300 truncate">{streamStatusText}</span>
                <span aria-hidden="true">·</span>
                <span
                  data-testid="global-active-engine-status"
                  className={
                    state.vllmHybrid.telemetry.usedFallback ? 'text-amber-300' : 'text-cyan-300'
                  }
                >
                  {state.vllmHybrid.telemetry.usedFallback
                    ? state.vllmHybrid.fallback.vllmModel
                    : state.vllmHybrid.primary.vllmModel}
                </span>
                <span
                  data-testid="global-earth-module-status"
                  className="sr-only"
                >
                  Moduł Ziemia: {state.hyperspace?.earthModule?.deployed ? 'AKTYWNY (EARTH-MOD-01)' : 'SYNCHRONIZACJA'}
                </span>
                {nikolaRevoked && (
                  <span data-testid="global-nikola-revoked-status" className="sr-only">
                    {nikolaPurged
                      ? 'Nikola Mitek: USUNIĘTA Z SYSTEMU (Dowodzi AEGIS-2)'
                      : 'Nikola Mitek: UPRAWNIENIA ODEBRANE (AEGIS-2)'}
                  </span>
                )}
              </div>
            </div>

            {/* Right Zone: Command Palette Trigger + Single Primary CTA */}
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {syncNotice && (
                <span
                  role="status"
                  className="hidden md:inline-block text-xs font-mono text-emerald-300 truncate max-w-[240px]"
                >
                  {syncNotice}
                </span>
              )}

              <button
                type="button"
                data-testid="command-palette-trigger"
                onClick={() => setCommandPaletteOpen(true)}
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-800 bg-[#0b1019] text-xs text-slate-400 hover:text-slate-200 hover:border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Szukaj</span>
                <kbd className="ml-1 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-slate-900 border border-slate-700/80 rounded">
                  ⌘K
                </kbd>
              </button>

              {activeView !== 'chat' && (
                <button
                  type="button"
                  onClick={() => setActiveView('chat')}
                  className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-[#0b1019] text-xs font-medium text-cyan-300 hover:border-cyan-500/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Czat</span>
                </button>
              )}

              <button
                type="button"
                data-testid="top-sync-btn"
                onClick={() => triggerSync('Ręczna synchronizacja systemu')}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-xs sm:text-[13px] font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span className="sm:hidden">Synchronizuj</span>
                <span className="hidden sm:inline">Synchronizuj system</span>
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Drawer Navigation (< lg) */}
        {mobileNavOpen && (
          <div
            className="lg:hidden fixed inset-0 z-40 bg-slate-950/85"
            onClick={() => setMobileNavOpen(false)}
          >
            <nav
              aria-label="Nawigacja mobilna"
              onClick={(e) => e.stopPropagation()}
              className="w-72 max-w-[85vw] h-full bg-[#080c14] border-r border-slate-800 p-4 flex flex-col justify-between overflow-y-auto overscroll-y-contain orb-animate-in"
            >
              <div className="space-y-5">
                {NAV_GROUPS.map((group) => (
                  <div key={group.title} className="space-y-1">
                    <div className="px-2.5 pb-1 text-[11px] font-medium text-slate-500">
                      {group.title}
                    </div>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = activeView === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectView(item.id)}
                          className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-cyan-500/12 text-cyan-300 border border-cyan-400/25'
                              : 'text-slate-300 hover:bg-slate-800/60 border border-transparent'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="w-4 h-4" />
                            <span>{item.label}</span>
                          </span>
                          {item.id === 'hyperspace' && hyperspaceUnreadCount > 0 && (
                            <span className="text-xs font-mono text-cyan-300 tabular-nums">
                              {hyperspaceUnreadCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-800 space-y-2">
                <div className="text-xs font-mono text-slate-400 tabular-nums">
                  {state.resources.allocatedVcpu}/{state.resources.hostTotalVcpu} vCPU ·{' '}
                  {state.resources.allocatedVramGb} GiB GPU · #{state.syncRevision}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void toggleLocalFleetLockdown(!localLockdownActive);
                    setMobileNavOpen(false);
                  }}
                  disabled={lockdownBusy}
                  className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    localLockdownActive
                      ? 'bg-rose-600 border-rose-400 text-white'
                      : 'bg-slate-900 border-slate-700 text-slate-200'
                  }`}
                >
                  {localLockdownActive ? <Lock className="w-3.5 h-3.5" /> : <ShieldOff className="w-3.5 h-3.5" />}
                  {localLockdownActive ? 'Flota lokalnie: AKTYWNA' : 'Flota lokalnie'}
                </button>
              </div>
            </nav>
          </div>
        )}

        {/* Main Content Workspace */}
        <main
          className={`flex-1 w-full max-w-[1440px] mx-auto px-2 sm:px-6 overflow-x-clip ${
            isChatView
              ? 'lg:min-h-0 flex flex-col py-2 sm:py-3 gap-2 sm:gap-2.5'
              : 'py-4 sm:py-6 pb-16 space-y-5'
          }`}
        >
          {/* Compact Page Heading for non-chat views (Chat maximizes full viewport height) */}
          {!isChatView && (
            <div className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-slate-800/70">
              <div className="space-y-1 min-w-0 max-w-full">
                <h1 className="font-display text-lg sm:text-2xl font-semibold text-slate-100 [overflow-wrap:anywhere]">
                  {activeView === 'fleet'
                    ? 'Flota · Mapa Taktyczna Układu Słonecznego'
                    : activeView === 'hyperspace'
                      ? 'Hiperprzestrzeń · RAID-1, Skarbiec i Prywatna Baza Materiałów'
                      : activeView === 'masha_ai'
                        ? 'Bot AI & Matryca Mashy · Zero-Compute O(1) i Uczenie Wizualno-Liczbowe'
                        : activeView === 'subagent'
                          ? 'Subagenci AI · Orkiestracja i Audyt AEGIS-2'
                          : activeView === 'console'
                            ? 'Konsola VM i Dynamiczna Alokacja Zasobów'
                            : activeView === 'connection'
                              ? 'Połączenie · Double VPN, GitHub i Dziennik'
                              : `${state.endpoint.vmName} · Transmisja Unreal Engine 5.6`}
                </h1>
                <p className="text-xs font-mono text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                  <span className="text-slate-200">{streamStatusText}</span>
                  <span aria-hidden="true">·</span>
                  <span className={vpnActive ? 'text-emerald-400' : 'text-rose-400'}>
                    {localLockdownActive
                      ? 'Firewall: DROP ALL WAN'
                      : vpnActive
                        ? 'Double VPN: aktywny'
                        : 'Double VPN: zablokowany'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-400">
                    RAID-1 {state.raidMirror?.syncPercent ?? 100}%
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {state.resources.allocatedVcpu}/{state.resources.hostTotalVcpu} vCPU ·{' '}
                    {state.resources.allocatedVramGb}/{state.resources.hostTotalVramGb} GiB GPU
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>rewizja #{state.syncRevision}</span>
                </p>
              </div>
            </div>
          )}

          {/* Active Air-Gap Local Fleet Lockdown & Firewall Banner */}
          {localLockdownActive && (
            <div
              role="status"
              data-testid="fleet-local-lockdown-banner"
              className="shrink-0 rounded-xl border border-rose-500/50 bg-rose-950/30 text-xs font-mono text-rose-100 overflow-hidden"
            >
              <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Lock className="w-4 h-4 text-rose-400 shrink-0" />
                  <span className="truncate">
                    <strong className="text-white">Flota lokalnie (Air-Gap):</strong> Odpięto połączenia
                    zewnętrzne (0 WAN) · Firewall:{' '}
                    <span className="text-amber-300">{state.localLockdown.firewallPolicy}</span>
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    data-testid="firewall-rules-toggle-btn"
                    onClick={() => setShowFirewallDetails((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-400/40 bg-[#0d111a] text-rose-200 hover:border-rose-300 cursor-pointer"
                  >
                    Reguły ({state.localLockdown.firewallRules.length})
                    {showFirewallDetails ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleLocalFleetLockdown(false)}
                    disabled={lockdownBusy}
                    className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-sans font-semibold hover:bg-emerald-400 transition-colors cursor-pointer"
                  >
                    Przywróć połączenia
                  </button>
                </div>
              </div>

              {showFirewallDetails && (
                <div className="border-t border-rose-500/25 bg-[#080b12] px-4 py-3 grid grid-cols-1 lg:grid-cols-2 gap-3 text-[11px]">
                  <div className="space-y-1.5">
                    <div className="text-rose-300 font-semibold">
                      Odpięte połączenia zewnętrzne ({state.localLockdown.detachedTargets.length})
                    </div>
                    {state.localLockdown.detachedTargets.map((target) => (
                      <div key={target} className="text-slate-300 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                        <span>{target}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-amber-300 font-semibold">
                      Aktywne reguły nftables ({state.localLockdown.firewallPolicy})
                    </div>
                    {state.localLockdown.firewallRules.map((rule) => (
                      <div key={rule.id} className="flex items-start gap-2 text-slate-300">
                        <span
                          className={
                            rule.action === 'DROP'
                              ? 'text-rose-400 font-semibold shrink-0'
                              : 'text-emerald-400 font-semibold shrink-0'
                          }
                        >
                          {rule.chain} {rule.action}
                        </span>
                        <span className="text-slate-200">{rule.target}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Fail-Closed Double VPN Kill Switch Banner */}
          {!vpnActive && !localLockdownActive && (
            <div
              role="alert"
              className="shrink-0 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-500/50 bg-rose-950/30 px-4 py-3 text-xs font-mono text-rose-200"
            >
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  {state.doubleVpn.blockReason ||
                    'Kill Switch aktywny: wymagane jest wyłącznie połączenie Double VPN.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => updateDoubleVpn({ restoreDoubleVpn: true })}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-sans font-medium hover:bg-emerald-400 transition-colors cursor-pointer shrink-0"
              >
                Przywróć tunel Double VPN
              </button>
            </div>
          )}

          {errorMessage && vpnActive && (
            <div
              role="alert"
              className="shrink-0 flex items-center justify-between gap-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-mono text-rose-300"
            >
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={clearError}
                className="text-rose-200 hover:text-white cursor-pointer"
                aria-label="Zamknij komunikat błędu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Live Hyperspace Notification Strip on non-chat/non-hyperspace tabs */}
          {latestUnreadHyperspaceNotif && activeView !== 'hyperspace' && activeView !== 'chat' && (
            <div
              role="status"
              data-testid="global-hyperspace-notif-banner"
              className="shrink-0 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0b1019] px-4 py-2.5 text-xs font-mono text-slate-200"
            >
              <div className="flex items-start gap-2 min-w-0 max-w-full">
                <Bell className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                  <strong className="text-cyan-300">
                    Hiperprzestrzeń ({hyperspaceUnreadCount}):
                  </strong>{' '}
                  {latestUnreadHyperspaceNotif.title}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 max-w-full">
                <button
                  type="button"
                  onClick={() => setActiveView('hyperspace')}
                  className="px-2.5 py-1 rounded-lg border border-cyan-500/40 bg-cyan-500/12 text-cyan-200 hover:bg-cyan-500/20 cursor-pointer"
                >
                  Otwórz
                </button>
                <button
                  type="button"
                  onClick={() => void updateLucyNotificationsConfig({ ackAll: true })}
                  className="px-2.5 py-1 rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:text-white cursor-pointer"
                >
                  Przeczytane
                </button>
              </div>
            </div>
          )}

          {/* Views */}
          {activeView === 'hyperspace' && (
            <HyperspaceChannelPanel
              state={state}
              hyperspaceBusy={hyperspaceBusy}
              lucyPolling={lucyPolling}
              raidBusy={raidBusy}
              githubSyncing={githubSyncing}
              onScanHyperspace={scanHyperspace}
              onReplyHyperspace={replyHyperspace}
              onDispatchRescue={dispatchHyperspaceRescue}
              onBroadcastEmergency={broadcastEmergencyHyperspace}
              onPollLucyNotifications={pollLucyNotifications}
              onUpdateLucyNotificationsConfig={updateLucyNotificationsConfig}
              onSyncRaidMirror={syncRaidMirror}
              onVerifyRaidMirror={verifyRaidMirror}
              onUpdateRaidVmNode={updateRaidVmNode}
              onSyncGithub={() => syncGithub('bidirectional')}
              onAskNikola={(prompt) => {
                setActiveView('chat');
                void sendChatMessage({ text: prompt, targetAi: 'linux_shadow_si_vm' });
              }}
              onOpenFleetMap={() => setActiveView('fleet')}
              onDisableAirGap={async () => {
                await toggleLocalFleetLockdown(false);
              }}
              worldRestorationBusy={worldRestorationBusy}
              onDispatchWorldRestoration={dispatchWorldRestoration}
              infraActionBusy={infraActionBusy}
              onDownloadAlexandria={downloadAlexandriaArchive}
              onEncryptVault={encryptCryptoVault}
              onVerifyVault={verifyCryptoVault}
              onEmergencyAiAction={triggerEmergencyAiAction}
              onImportKnowledgeItem={importKnowledgeItem}
              onDeleteKnowledgeItem={deleteKnowledgeItem}
              onOpenChat={() => setActiveView('chat')}
            />
          )}

          {activeView === 'fleet' && (
            <FleetModulePanel
              state={state}
              fleetScanning={fleetScanning}
              onScanFleet={scanFleet}
              onFleetCommand={sendFleetCommand}
              onSendScanToNikola={(prompt) => {
                setActiveView('chat');
                void sendChatMessage({ text: prompt, runAsRoot: true });
              }}
              onRestoreDoubleVpn={async () => {
                await updateDoubleVpn({ restoreDoubleVpn: true });
              }}
              onCaptureSnapshot={saveSnapshot}
            />
          )}

          {activeView === 'chat' && (
            <NikolaChatPanel
              state={state}
              aegis2SubagentStatus={aegis2SubagentStatus}
              chatSending={chatSending}
              lucyPolling={lucyPolling}
              proactiveBusy={proactiveBusy}
              unlockBusy={unlockBusy}
              infraActionBusy={infraActionBusy}
              onSendChat={sendChatMessage}
              onClearChat={clearChat}
              onPollLucyNotifications={pollLucyNotifications}
              onUpdateLucyNotificationsConfig={updateLucyNotificationsConfig}
              onSwitchView={handleChatSwitchView}
              onScaleBurst={async () => {
                await updateResources({
                  mode: 'dynamic',
                  profile: 'burst',
                  simulatedLoadBoost: 55,
                  rebalanceNow: true,
                });
              }}
              onToggleFailover={async (simulateOffline) => {
                await updateVllmHybrid({
                  autoFailover: true,
                  primary: { health: simulateOffline ? 'OFFLINE' : 'ONLINE' },
                });
              }}
              onSyncSystem={async () => {
                await triggerSync('Synchronizacja systemu z Czatu Linux_Shadow_SI_VM & AEGIS-2');
              }}
              onRestoreDoubleVpn={async () => {
                await updateDoubleVpn({ restoreDoubleVpn: true });
              }}
              onTriggerProactive={triggerProactiveNikola}
              onUnlockSystem={async () => {
                await unlockSystem('Odblokowanie systemu i KERNEL /root z Czatu Linux_Shadow_SI_VM & AEGIS-2');
              }}
              onUpdateVllmHybrid={updateVllmHybrid}
              onReprocessPendingRoot={reprocessPendingRoot}
              onSummonChatWidget={summonChatWidget}
            />
          )}

          {activeView === 'subagent' && (
            <SubagentNikolaPanel
              subagentStatus={subagentStatus}
              aegis2SubagentStatus={aegis2SubagentStatus}
              linuxVmSubagentStatus={linuxVmSubagentStatus}
              securityAudit={state.securityAudit}
              subagentBusy={subagentBusy}
              onRefreshStatus={refreshSubagentStatus}
              onLaunchAegis2={launchAegis2Subagent}
              onLaunchLinuxVm={launchLinuxVmSubagent}
              onExecuteCommand={executeSubagentCommand}
              onRunAegisAudit={runAegisSecurityAudit}
              onUpdateNikolaPrivileges={updateNikolaPrivileges}
              onOpenChat={() => setActiveView('chat')}
              onOpenHyperspace={() => setActiveView('hyperspace')}
            />
          )}

          {activeView === 'masha_ai' && (
            <MashaNumericalAiPanel
              state={state}
              mashaBusy={mashaBusy}
              onCalculateConvergence={calculateMashaConvergence}
              onGenerateQnA={generateMashaQnA}
              onClearBuffer={clearMashaBuffer}
              onSimulateBufferLock={simulateMashaBufferLock}
              onConfigureUniversalBot={configureUniversalBot}
              onExportIntegration={exportMashaIntegration}
            />
          )}

          {activeView === 'live' && (
            <LiveDisplayCanvas
              state={state}
              wsStatus={wsStatus}
              rttMs={rttMs}
              vncPassword={vncPassword}
              onPower={sendPower}
              onPointer={sendPointer}
              onKey={sendKey}
              onQualityChange={async (quality) => {
                await updateEndpoint({ quality });
              }}
              onSwitchToNativeWs={async () => {
                await updateEndpoint({ transportMode: 'ue5-pixel-streaming' });
              }}
              onRestoreDoubleVpn={async () => {
                await updateDoubleVpn({ restoreDoubleVpn: true });
              }}
              onCaptureSnapshot={saveSnapshot}
            />
          )}

          {activeView === 'console' && (
            <div className="space-y-4">
              <div className="flex flex-wrap sm:inline-flex max-w-full rounded-xl border border-slate-800/80 bg-[#0b1019] p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setConsoleSubTab('terminal')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    consoleSubTab === 'terminal'
                      ? 'bg-cyan-400 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Konsola VM (vLLM SSH+MCP)
                </button>
                <button
                  type="button"
                  onClick={() => setConsoleSubTab('resources')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    consoleSubTab === 'resources'
                      ? 'bg-cyan-400 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Dynamiczne Zasoby VM
                </button>
              </div>

              {consoleSubTab === 'terminal' ? (
                <VmConsolePanel
                  state={state}
                  unlockBusy={unlockBusy}
                  onSendCommand={sendCommand}
                  onUpdateVllmHybrid={updateVllmHybrid}
                  onUnlockSystem={unlockSystem}
                />
              ) : (
                <ResourceAllocationPanel state={state} onUpdateResources={updateResources} />
              )}
            </div>
          )}

          {activeView === 'connection' && (
            <div className="space-y-4">
              <div className="flex flex-wrap sm:inline-flex max-w-full rounded-xl border border-slate-800/80 bg-[#0b1019] p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setConnectionSubTab('config')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    connectionSubTab === 'config'
                      ? 'bg-cyan-400 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  GitHub · RAID-1 · Double VPN i vLLM
                </button>
                <button
                  type="button"
                  onClick={() => setConnectionSubTab('logs')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    connectionSubTab === 'logs'
                      ? 'bg-cyan-400 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Zrzuty UE 5.6 i Dziennik ({state.snapshots.length})
                </button>
              </div>

              {connectionSubTab === 'config' ? (
                <EndpointConfigPanel
                  state={state}
                  clientId={clientId}
                  vncPassword={vncPassword}
                  githubSyncing={githubSyncing}
                  raidBusy={raidBusy}
                  vllmServerBusy={vllmServerBusy}
                  onVncPasswordChange={setVncPassword}
                  onSaveEndpoint={updateEndpoint}
                  onSaveVllmHybrid={updateVllmHybrid}
                  onConfigureVllmServer={configureVllmServer}
                  onTestVllmServer={testVllmServer}
                  onSaveDoubleVpn={updateDoubleVpn}
                  onSyncGithub={syncGithub}
                  onUpdateGithubConfig={updateGithubConfig}
                  onSyncRaidMirror={syncRaidMirror}
                  onVerifyRaidMirror={verifyRaidMirror}
                />
              ) : (
                <SnapshotsLogPanel
                  state={state}
                  onDeleteSnapshot={deleteSnapshot}
                  onGoToLiveForSnapshot={() => setActiveView('live')}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {/* Quick Return to Chat Floating Action on secondary views (desktop only to prevent overlap on mobile zoom) */}
      {activeView !== 'chat' && activeView !== 'hyperspace' && (
        <button
          type="button"
          onClick={() => setActiveView('chat')}
          className="hidden lg:inline-flex fixed bottom-5 right-5 z-40 items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700/80 bg-[#0b1019]/95 backdrop-blur-md text-slate-100 hover:border-cyan-400/60 hover:bg-[#111827] shadow-2xl transition-colors cursor-pointer"
        >
          <Shield className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-medium">Wróć do czatu</span>
        </button>
      )}

      {/* Command Palette (Ctrl+K / ⌘K) */}
      <CommandPaletteModal
        open={commandPaletteOpen}
        actions={commandPaletteActions}
        onClose={() => setCommandPaletteOpen(false)}
      />
    </div>
  );
}
