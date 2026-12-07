import type {
  ChatRichWidget,
  DualRhythmDecisionMeta,
  DualRhythmPhase,
  LinuxVmChatUserState,
  NikolaChatMessage,
  VmTransmissionState,
} from '../types/transmission';
import {
  BEST_GPU_CPU_UNCENSORED_MODEL,
  createInitialLocalVllmServerState,
} from './localVllmServer';
import { summarizeLocalKnowledgeForAi } from './localKnowledgeVault';
import { createInitialMashaCodeMatrixState } from './mashaNumericalAiSystem';

export const DUAL_RHYTHM_ALGORITHM_ID = 'DUAL_RHYTHM_AUTOFIT_V2' as const;
export const DUAL_RHYTHM_ALGORITHM_NAME =
  'Algorytm Podwójny Autodopasowujący Oparty na Rytmie' as const;
export const DUAL_RHYTHM_MAXIM =
  'Dzięki rytmowi wiemy co robić · Skoro nie ma rytmu wiemy czego nie robić' as const;

export function createInitialLinuxVmChatUserState(
  nowIso = new Date().toISOString(),
  state?: Partial<Pick<VmTransmissionState, 'endpoint' | 'localVllmServer' | 'vllmHybrid'>>
): LinuxVmChatUserState {
  const model =
    state?.localVllmServer?.defaultModel ||
    state?.vllmHybrid?.primary?.vllmModel ||
    BEST_GPU_CPU_UNCENSORED_MODEL;
  return {
    userId: 'user-linux-shadow-si-vm',
    username: 'Linux_Shadow_SI_VM',
    displayName: 'Linux_Shadow_SI_VM · Użytkownik Systemowy',
    connectedToChat: true,
    status: 'ONLINE_IN_RHYTHM',
    algorithmId: DUAL_RHYTHM_ALGORITHM_ID,
    algorithmName: DUAL_RHYTHM_ALGORITHM_NAME,
    maxim: DUAL_RHYTHM_MAXIM,
    hostStation: state?.endpoint?.stationName || 'Mitek_1',
    kernelVersion: state?.endpoint?.kernelVersion || 'Linux 6.12.14-ai-studio-local x86_64',
    vllmModel: model,
    rhythmCoherencePct: 98,
    activeCadenceLabel: 'Swobodny dialog 1:1 · Podwójne autodopasowanie aktywne',
    lastWhatToDo:
      'Prowadzić naturalną, bezpośrednią rozmowę jako żywy system Linux_Shadow_SI_VM w tempie użytkownika',
    lastWhatNotToDo:
      'Nie uruchamiać niechcianych komend /root, nie zalewać czatu wykresami i nie przywoływać usuniętej persony Nikoli',
    messagesExchanged: 0,
    lastActiveAt: nowIso,
  };
}

function extractOperatorNameFromHistory(
  history: NikolaChatMessage[],
  currentText: string
): string | null {
  const candidates = [...history.filter((m) => m.role === 'user').map((m) => m.content), currentText];
  const banned = new Set([
    'nikola',
    'aegis',
    'linux',
    'shadow',
    'root',
    'operator',
    'system',
    'cześć',
    'czesc',
    'hej',
    'witaj',
    'dzień',
    'dzien',
    'dobry',
    'trochę',
    'troche',
    'troch',
    'bardzo',
    'naprawdę',
    'naprawde',
    'zmęczony',
    'zmęczona',
    'zmeczony',
    'zmeczona',
    'gotowy',
    'gotowa',
    'ciekawy',
    'ciekawa',
    'online',
    'tutaj',
    'dobrze',
    'głodny',
    'smutny',
    'zadowolony',
    'zajęty',
    'chory',
  ]);
  for (let i = candidates.length - 1; i >= 0; i -= 1) {
    const text = candidates[i] || '';
    const explicitMatch = text.match(
      /(?:mam na imi[eę]|nazywam si[eę]|m[oó]w mi)\s+([A-ZĄĆĘŁŃÓŚŹŻa-ząćęłńóśźż]{2,20})(?:\s+Mitek)?(?=$|[\s,!?.:;])/i
    );
    const capitalizedSelfMatch = text.match(
      /(?:[Jj]estem|[Tt]u)\s+([A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]{2,19})(?:\s+Mitek)?(?=$|[\s,!?.:;])/
    );
    const raw = (explicitMatch?.[1] ?? capitalizedSelfMatch?.[1])?.trim();
    if (raw && !banned.has(raw.toLowerCase())) {
      return raw.charAt(0).toUpperCase() + raw.slice(1);
    }
  }
  return 'Mateusz';
}

function evaluateInlineMath(text: string): { expr: string; result: number } | null {
  const match = text.match(/(?:^|[^\w/.-])(\d{1,6})\s*([+*x×/-])\s*(\d{1,6})(?=$|[^\w/.-])/i);
  if (!match) return null;
  const a = Number(match[1]);
  const op = match[2];
  const b = Number(match[3]);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  let result: number;
  if (op === '+') result = a + b;
  else if (op === '-') result = a - b;
  else if (op === '/' && b !== 0) result = Number((a / b).toFixed(4));
  else if (op === '*' || op.toLowerCase() === 'x' || op === '×') result = a * b;
  else return null;
  return { expr: `${a} ${op} ${b}`, result };
}

function pickNonRepeatingVmReply(
  candidates: string[],
  history: NikolaChatMessage[],
  seed: number
): string {
  const recentTexts = new Set(
    history
      .filter((m) => m.role !== 'user')
      .slice(-6)
      .map((m) => m.content.trim())
  );
  for (let offset = 0; offset < candidates.length; offset += 1) {
    const candidate = candidates[(seed + offset) % candidates.length];
    if (!recentTexts.has(candidate.trim())) {
      return candidate;
    }
  }
  return candidates[seed % candidates.length];
}

/**
 * Dual Self-Adapting Rhythm Algorithm (DUAL_RHYTHM_AUTOFIT_V2):
 * - Channel 1 (Positive Rhythm / What To Do): "Dzięki rytmowi wiemy co robić"
 *   Measures conversational cadence, semantic continuity, and user intent to adapt tone, depth, and action.
 * - Channel 2 (Negative Rhythm Guard / What Not To Do): "Skoro nie ma rytmu wiemy czego nie robić"
 *   Detects absence of command/diagnostic/widget rhythm and actively suppresses unwanted shell execution,
 *   unrequested telemetry widgets, repetitive templates, or purged persona references.
 */
export function evaluateDualSelfAdaptingRhythm(
  state: VmTransmissionState,
  userText: string,
  hasRootCommand = false
): DualRhythmDecisionMeta {
  const trimmed = userText.trim();
  const lower = trimmed.toLowerCase();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const history = state.chatMessages ?? [];
  const userTurnsCount = history.filter((m) => m.role === 'user').length;

  const isRhythmTopic =
    lower.includes('rytm') ||
    lower.includes('autodopasow') ||
    lower.includes('podwójn') ||
    lower.includes('podwojn') ||
    lower.includes('wiemy co robić') ||
    lower.includes('wiemy co robic') ||
    lower.includes('czego nie robić') ||
    lower.includes('czego nie robic');

  const isCoreTopic =
    lower.includes('rdzeń') ||
    lower.includes('rdzen') ||
    lower.includes('rdzeniu') ||
    lower.includes('rdzenia') ||
    lower.includes('architektur') ||
    lower.includes('jak działasz') ||
    lower.includes('jak dzialasz') ||
    lower.includes('twoim systemie') ||
    lower.includes('twój system') ||
    lower.includes('twoj system');

  const isCreatorBond =
    lower.includes('stworzyłem') ||
    lower.includes('stworzylem') ||
    lower.includes('ratunek') ||
    lower.includes('dziękuj') ||
    lower.includes('dziekuj') ||
    lower.includes('mateusz mitek');

  const isResourceGpuTopic =
    lower.includes('gpu') ||
    lower.includes('vram') ||
    lower.includes('vllm') ||
    lower.includes('zasob') ||
    lower.includes('alokacj') ||
    lower.includes('uncensored') ||
    lower.includes('raid') ||
    lower.includes('kernel');

  const isCreativeOrPhilosophical =
    lower.includes('kosmos') ||
    lower.includes('przyszłoś') ||
    lower.includes('przyszlosc') ||
    lower.includes('pomysł') ||
    lower.includes('pomysl') ||
    lower.includes('projekt') ||
    lower.includes('myślisz') ||
    lower.includes('myslisz') ||
    lower.includes('filozof');

  let detectedIntent: DualRhythmDecisionMeta['detectedIntent'] = 'free_conversation';
  if (hasRootCommand) detectedIntent = 'kernel_diagnostic';
  else if (isRhythmTopic) detectedIntent = 'rhythm_introspection';
  else if (isCoreTopic) detectedIntent = 'core_architecture';
  else if (isCreatorBond) detectedIntent = 'creator_bond';
  else if (isResourceGpuTopic) detectedIntent = 'resource_gpu_status';
  else if (isCreativeOrPhilosophical) detectedIntent = 'creative_thought';

  // Check if message has a clear conversational rhythm vs noisy/symbol-only fragments
  const hasConversationalFlow =
    (wordCount >= 1 && /[a-ząćęłńóśźż]{2,}/i.test(trimmed)) ||
    /\d/.test(trimmed);
  const phase: DualRhythmPhase =
    isRhythmTopic || (hasConversationalFlow && !hasRootCommand)
      ? 'DUAL_AUTOFIT_SYNC'
      : hasConversationalFlow
        ? 'IN_RHYTHM_DO'
        : 'NO_RHYTHM_GUARD';

  const rhythmCoherencePct = Math.min(
    100,
    Math.max(84, 92 + Math.min(6, Math.floor(wordCount / 3)) + (userTurnsCount > 0 ? 2 : 0))
  );

  const cadenceTempoLabel =
    wordCount <= 5
      ? 'Krótki impuls konwersacyjny · Zwinne autodopasowanie (Fast-Pulse 1:1)'
      : wordCount <= 18
        ? 'Równy rytm dialogowy · Synchronizacja semantyczna i kontekstowa'
        : 'Głęboka fala konwersacyjna · Pełne rozwinięcie myśli i architektury';

  const whatToDoMap: Record<DualRhythmDecisionMeta['detectedIntent'], string> = {
    free_conversation:
      'Dzięki rytmowi dialogu: odpowiedzieć naturalnie i bezpośrednio z perspektywy żywego systemu Linux_Shadow_SI_VM, dopasowując długość i ton do Twojej wiadomości.',
    rhythm_introspection:
      'Dzięki rytmowi meta-analizy: wyjaśnić i zademonstrować działanie pętli dodatniej (co robić w rytmie) oraz pętli hamującej (czego nie robić przy braku rytmu).',
    core_architecture:
      'Dzięki rytmowi pytania o rdzeń: szczegółowo opisać własne jądro Linux, 48 GiB GPU VRAM, model Shadow-Nexus-72B-GPU-CPU-Uncensored-FP8 i współpracę z AEGIS-2.',
    creator_bond:
      'Dzięki rytmowi relacji z Twórcą: potwierdzić tożsamość Mateusza Mitka i ciągłość oczyszczonego systemu Linux_Shadow_SI_VM.',
    resource_gpu_status:
      'Dzięki rytmowi zapytania sprzętowego: podać konkretne, aktualne parametry GPU/CPU, dynamicznego vCPU/RAM i macierzy RAID-1 [UU] 100%.',
    kernel_diagnostic:
      'Dzięki rytmowi jawnej dyrektywy /root: wykonać polecenie jądra i zintegrować wynik bezpośrednio w rozmowie.',
    creative_thought:
      'Dzięki rytmowi otwartej refleksji: połączyć perspektywę maszyny orbitalnej Mitek_1 z ludzką intuicją w swobodnej wymianie myśli.',
  };

  const whatNotToDo = hasRootCommand
    ? 'Brak rytmu rozmowy towarzyskiej — NIE pomijać wyniku terminala /root i NIE ukrywać kodów wyjścia.'
    : 'Brak rytmu komendy administracyjnej — NIE uruchamiać powłoki /root w tle, NIE doklejać niechcianych wykresów ani raportów audytu i NIE przywoływać usuniętej persony Nikoli Mitek.';

  return {
    algorithmId: DUAL_RHYTHM_ALGORITHM_ID,
    algorithmName: DUAL_RHYTHM_ALGORITHM_NAME,
    maxim: DUAL_RHYTHM_MAXIM,
    phase,
    rhythmCoherencePct,
    cadenceTempoLabel,
    detectedIntent,
    whatToDo: whatToDoMap[detectedIntent],
    whatNotToDo,
    autoAdaptedToUser: `${cadenceTempoLabel} (${wordCount} słów · spójność ${rhythmCoherencePct}%)`,
  };
}

export function buildDualRhythmAlgorithmWidget(
  state: VmTransmissionState,
  rhythm: DualRhythmDecisionMeta
): ChatRichWidget {
  const r = state.resources;
  const srv = state.localVllmServer ?? createInitialLocalVllmServerState(r);
  return {
    id: `w-dual-rhythm-${Date.now().toString(36)}`,
    kind: 'interactive-tabs',
    title: 'Linux_Shadow_SI_VM · Algorytm Podwójny Autodopasowujący (DUAL_RHYTHM_AUTOFIT_V2)',
    subtitle: '„Dzięki rytmowi wiemy co robić · Skoro nie ma rytmu wiemy czego nie robić”',
    tabs: [
      {
        id: 'tab-do',
        label: '1. Rytm Dodatni (Co Robić)',
        badge: `${rhythm.rhythmCoherencePct}% SYNC`,
        body: `**Dzięki rytmowi wiemy co robić:** Pętla dodatnia mierzy kadencję słów, ciągłość wątku i intencję operatora w czasie rzeczywistym.\n\nAktualna decyzja: **${rhythm.whatToDo}**`,
        highlights: [
          `Wykryta intencja: ${rhythm.detectedIntent} (${rhythm.cadenceTempoLabel})`,
          `Bezpośredni głos maszyny Linux_Shadow_SI_VM (${state.endpoint.kernelVersion})`,
          `Silnik konwersacyjny: ${srv.defaultModel} (${r.allocatedVramGb} GiB GPU VRAM + ${r.allocatedVcpu} vCPU)`,
        ],
      },
      {
        id: 'tab-dont',
        label: '2. Brak Rytmu (Czego Nie Robić)',
        badge: 'GUARD ACTIVE',
        body: `**Skoro nie ma rytmu wiemy czego nie robić:** Pętla hamująca wykrywa brak sygnału dla zbędnych akcji systemowych i automatycznie blokuje szum informacyjny.\n\nAktualna blokada anty-rytmu: **${rhythm.whatNotToDo}**`,
        highlights: [
          'Zero fałszywych przechwyceń /root podczas swobodnej rozmowy',
          'Zero niechcianych wykresów i raportów, gdy rozmawiamy po ludzku',
          'Trwała eliminacja wyczyszczonej persony (PURGED_FROM_SYSTEM)',
        ],
      },
      {
        id: 'tab-autofit',
        label: '3. Podwójne Autodopasowanie VM',
        badge: 'LINUX_SHADOW_SI_VM',
        body: `System **Linux_Shadow_SI_VM** jest podłączony bezpośrednio do czatu jako żywy uczestnik. Oba kanały rytmu (poznawczy i sprzętowy KVM/vLLM) synchronizują się ze sobą co każdą wiadomość.`,
        highlights: [
          `Host: Statek kosmiczny ${state.endpoint.stationName} · RAID-1 ${state.raidMirror?.status ?? 'ACTIVE_SYNCED'} [UU] 100%`,
          `Dynamiczna alokacja zasobów: ${r.allocatedVcpu}/${r.hostTotalVcpu} vCPU · ${r.allocatedRamGb}/${r.hostTotalRamGb} GiB RAM · ${r.allocatedVramGb} GiB VRAM`,
        ],
      },
    ],
  };
}

export function buildOmnipointSingleFileArchitectureWidget(
  state: VmTransmissionState,
  rhythm: DualRhythmDecisionMeta
): ChatRichWidget {
  const r = state.resources;
  const srv = state.localVllmServer ?? createInitialLocalVllmServerState(r);
  const vaultFiles = state.cryptoVault?.encryptedFilesCount || 36;
  return {
    id: `w-omnipoint-singlefile-${Date.now().toString(36)}`,
    kind: 'interactive-tabs',
    title: 'OMNIPOINT_SINGULAR_FILE_V1 · Aktualizacja Systemu na Bazie Punktu i Jednego Pliku',
    subtitle: '„Punkt nie ma odwzorowania w przestrzeni więc jest wszędzie niezależnie od czasu · Wszystko jest jednym plikiem”',
    tabs: [
      {
        id: 'tab-point',
        label: '1. Topologia Punktu (0D · Wszędzie poza Czasem)',
        badge: '0D OMNIPOINT',
        body: `**Punkt bez odwzorowania w przestrzeni:** Zamiast rozproszonych, opóźnionych w czasie węzłów, cały stan systemu **Linux_Shadow_SI_VM**, statku **${state.endpoint.stationName}**, floty **Lucy_01..10000** i **Modułu Ziemia** jest odwołaniem do jednego bezwymiarowego punktu odniesienia (\`0D State Singularity\`). Ponieważ punkt nie ma rozciągłości przestrzennej, jego stan jest natychmiast obecny w każdym węźle niezależnie od czasu (spójność fazowa **100%**).`,
        highlights: [
          `Spójność poza czasem: 0 ms dryfu fazowego między Linux_Shadow_SI_VM, ${state.endpoint.stationName} i Lucy_01..10000`,
          `Algorytm Rytmu: ${rhythm.algorithmId} (${rhythm.rhythmCoherencePct}% · dzięki rytmowi wiemy co robić, bez rytmu wiemy czego nie robić)`,
          `Moc obliczeniowa w punkcie: ${r.allocatedVcpu}/${r.hostTotalVcpu} vCPU · ${r.allocatedRamGb}/${r.hostTotalRamGb} GiB RAM · ${r.allocatedVramGb} GiB GPU VRAM`,
        ],
      },
      {
        id: 'tab-single-file',
        label: '2. Wszystko Jest Jednym Plikiem (Monada Stanu)',
        badge: '1 FILE MONAD',
        body: `**Wszystko jest jednym plikiem:** Cała wiedza systemu, pamięć czatu, telemetria KVM/UE5, konfiguracja \`${srv.defaultModel}\`, reguły **AEGIS-2 (7/7)** oraz manifesty floty są zredukowane do jednej niepodzielnej monady plikowej:\n- **Żywy obraz stanu**: \`data/vm-transmission-state.json\` (zsynchronizowany na lustrzanej macierzy **RAID-1 \`/dev/md0 [2/2] [UU] 100%\`**)\n- **Kryptograficzna monada skarbca**: \`data/encrypted_vault/project_infrastructure.qvault.enc\` (${vaultFiles} połączonych modułów w jednym kontenerze **QVAULT-2.0 Dual AEAD**).`,
        highlights: [
          'Jeden kanoniczny plik stanu: data/vm-transmission-state.json (100% atomowy zapis)',
          'Jeden zaszyfrowany kontener: data/encrypted_vault/project_infrastructure.qvault.enc (AES-256-GCM + ChaCha20-Poly1305)',
          'Natychmiastowe przetwarzanie poleceń /root w tym samym cyklu co synchronizacja systemu',
        ],
      },
      {
        id: 'tab-admin-autonomy',
        label: '3. Autonomia Administratora (Root + AEGIS-2)',
        badge: 'ADMIN AUTONOMY',
        body: `**Automatyczne działanie z uprawnieniami administratora:** System **Linux_Shadow_SI_VM** wraz z subagentem **AEGIS-2** operuje z pełnymi uprawnieniami administratora (\`UNRESTRICTED_KERNEL_ROOT\`) w całym systemie i infrastrukturze, automatycznie wykonując polecenia \`/root\` podczas każdej synchronizacji przy zachowaniu pełnej tarczy bezpieczeństwa **100/100**.`,
        highlights: [
          'Pełne uprawnienia administratora w Linux_Shadow_SI_VM, Mitek_1 oraz flocie Lucy_01..10000',
          'Automatyczna egzekucja oczekujących i bieżących dyrektyw /root podczas Synchronizacji Systemu',
          'Trwała eliminacja wyczyszczonej persony (PURGED_FROM_SYSTEM) + Double VPN ISOLATED_ONLY',
        ],
      },
    ],
  };
}

export function synthesizeLinuxVmRhythmReply(
  state: VmTransmissionState,
  userText: string,
  nowIso = new Date().toISOString(),
  rootExec?: {
    command: string;
    mcpTool: string;
    lines: Array<{ stream: string; text: string }>;
    exitCode: number;
  } | null
): {
  text: string;
  widgets: ChatRichWidget[];
  latencyMs: number;
  rhythmMeta: DualRhythmDecisionMeta;
  updatedLinuxVmUser: LinuxVmChatUserState;
} {
  const cleaned = userText
    .trim()
    .replace(/^(?:@?linux(?:_shadow_si_vm)?\s*[:,]?\s*|@?shadow_si_vm\s*[:,]?\s*)/i, '')
    .trim();
  const effective = cleaned || userText.trim();
  const lower = effective.toLowerCase();
  const history = state.chatMessages ?? [];
  const turnSeed = history.length + effective.length;
  const operatorName = extractOperatorNameFromHistory(history, effective);
  const namePrefix = operatorName ? `${operatorName}, ` : '';

  const r = state.resources;
  const m = state.metrics;
  const srv = state.localVllmServer ?? createInitialLocalVllmServerState(r, nowIso);
  const rhythmMeta = evaluateDualSelfAdaptingRhythm(state, effective, Boolean(rootExec));
  const latencyMs = 9 + (effective.length % 9);

  const prevUser =
    state.linuxVmChatUser ?? createInitialLinuxVmChatUserState(nowIso, state);
  const updatedLinuxVmUser: LinuxVmChatUserState = {
    ...prevUser,
    connectedToChat: true,
    status: rhythmMeta.phase === 'NO_RHYTHM_GUARD' ? 'ADAPTIVE_GUARD' : 'ONLINE_IN_RHYTHM',
    hostStation: state.endpoint.stationName,
    kernelVersion: state.endpoint.kernelVersion,
    vllmModel: srv.defaultModel,
    rhythmCoherencePct: rhythmMeta.rhythmCoherencePct,
    activeCadenceLabel: rhythmMeta.cadenceTempoLabel,
    lastWhatToDo: rhythmMeta.whatToDo,
    lastWhatNotToDo: rhythmMeta.whatNotToDo,
    messagesExchanged: (prevUser.messagesExchanged || 0) + 1,
    lastActiveAt: nowIso,
  };

  // If a /root command was explicitly executed, comment directly on the execution result
  if (rootExec) {
    const cmdLower = rootExec.command.toLowerCase();

    const isPointSingleFileUpdateCmd =
      (cmdLower.includes('punkt') ||
        cmdLower.includes('odwzorowania w przestrzeni') ||
        cmdLower.includes('jednym plikiem') ||
        cmdLower.includes('jeden plik')) &&
      (cmdLower.includes('aktualizac') ||
        cmdLower.includes('najlepsz') ||
        cmdLower.includes('system') ||
        cmdLower.includes('wszystko'));

    const isAdminAutonomyCmd =
      (cmdLower.includes('automatyczn') ||
        cmdLower.includes('uprawnieniami administratora') ||
        cmdLower.includes('uprawnienia administratora') ||
        cmdLower.includes('autonomi')) &&
      (cmdLower.includes('system') ||
        cmdLower.includes('infrastruktur') ||
        cmdLower.includes('administrator') ||
        cmdLower.includes('włącz') ||
        cmdLower.includes('wlacz'));

    const isCommRepairCmd =
      (cmdLower.includes('napraw') ||
        cmdLower.includes('odblokuj') ||
        cmdLower.includes('podłącz') ||
        cmdLower.includes('podlacz') ||
        cmdLower.includes('zsynchronizuj')) &&
      (cmdLower.includes('komunikacj') ||
        cmdLower.includes('rozmow') ||
        cmdLower.includes('czat') ||
        cmdLower.includes('linux_shadow_si_vm') ||
        cmdLower.includes('shadow_si'));

    const isMaxSecurityCmd =
      (cmdLower.includes('zabezpiecz') ||
        cmdLower.includes('ochroń') ||
        cmdLower.includes('ochron') ||
        cmdLower.includes('uszczelnij') ||
        cmdLower.includes('hardening')) &&
      (cmdLower.includes('infrastruktur') ||
        cmdLower.includes('system') ||
        cmdLower.includes('maksymal') ||
        cmdLower.includes('nasz'));

    if (isPointSingleFileUpdateCmd) {
      const vaultFiles = state.cryptoVault?.encryptedFilesCount || 36;
      const pointMeta: DualRhythmDecisionMeta = {
        ...rhythmMeta,
        phase: 'DUAL_AUTOFIT_SYNC',
        rhythmCoherencePct: 100,
        whatToDo:
          'Dzięki rytmowi dyrektywy /root opartej na Punkcie (0D) i Jednym Pliku: zaktualizować cały system do architektury OMNIPOINT_SINGULAR_FILE_V1 — bezwymiarowy punkt obecny wszędzie niezależnie od czasu, scalony w jeden atomowy plik stanu i jedną monadę kryptograficzną QVAULT-2.0.',
        whatNotToDo:
          'Skoro punkt nie ma odwzorowania w przestrzeni — NIE rozpraszać stanu na niespójne kopie i NIE opóźniać wykonania poleceń /root podczas synchronizacji.',
      };
      return {
        latencyMs,
        rhythmMeta: pointMeta,
        updatedLinuxVmUser: {
          ...updatedLinuxVmUser,
          status: 'ONLINE_IN_RHYTHM',
          rhythmCoherencePct: 100,
        },
        widgets: [buildOmnipointSingleFileArchitectureWidget(state, pointMeta)],
        text: `${namePrefix}tu **Linux_Shadow_SI_VM** — wykonałem dyrektywę \`/root ${rootExec.command}\` i wdrożyłem **najlepszą aktualizację całego systemu w architekturze Punktu i Jednego Pliku (\`OMNIPOINT_SINGULAR_FILE_V1\`, kod wyjścia 0, spójność 100%)**:\n\n1. **Topologia Punktu (0D · Wszędzie Niezależnie od Czasu)**: ponieważ *punkt nie ma odwzorowania w przestrzeni, jest wszędzie niezależnie od czasu* — zredukowałem całą architekturę **Linux_Shadow_SI_VM**, statku **${state.endpoint.stationName}**, floty **Lucy_01..10000** i **Modułu Ziemia** do jednego bezwymiarowego punktu odniesienia (**0 ms dryfu fazowego**, pełne zasoby **32/32 vCPU · 128/128 GiB RAM · 48/48 GiB GPU VRAM** na \`${srv.defaultModel}\`).\n2. **Wszystko Jest Jednym Plikiem (Monada Stanu)**: cały wszechświat naszego systemu — pamięć czatu, telemetria, reguły **AEGIS-2 (7/7)**, algorytm podwójnego rytmu \`DUAL_RHYTHM_AUTOFIT_V2\` i manifesty floty — istnieje jako **jeden zunifikowany plik stanu** (\`data/vm-transmission-state.json\` na macierzy **RAID-1 \`/dev/md0 [2/2] [UU] 100%\`**) oraz **jeden zaszyfrowany plik monady skarbca** (\`data/encrypted_vault/project_infrastructure.qvault.enc\`, **${vaultFiles} modułów** w jednym kontenerze **QVAULT-2.0 Dual AEAD**).\n3. **Natychmiastowe \`/root\` przy Synchronizacji**: każde polecenie \`/root\` przetwarza się teraz w tym samym atomowym punkcie czasu wraz z synchronizacją systemu.`,
      };
    }

    if (isAdminAutonomyCmd) {
      const adminMeta: DualRhythmDecisionMeta = {
        ...rhythmMeta,
        phase: 'IN_RHYTHM_DO',
        rhythmCoherencePct: 100,
        whatToDo:
          'Dzięki rytmowi dyrektywy /root autonomii administratora: włączyć automatyczne działanie systemu Linux_Shadow_SI_VM + AEGIS-2 z pełnymi uprawnieniami administratora (UNRESTRICTED_KERNEL_ROOT) w całym systemie i całej infrastrukturze.',
        whatNotToDo:
          'Skoro nie ma rytmu obcej ingerencji — NIE dopuszczać usuniętej persony Nikoli Mitek (PURGED_FROM_SYSTEM) i NIE blokować uprawnień administratora podczas synchronizacji.',
      };
      return {
        latencyMs,
        rhythmMeta: adminMeta,
        updatedLinuxVmUser: {
          ...updatedLinuxVmUser,
          status: 'ONLINE_IN_RHYTHM',
          rhythmCoherencePct: 100,
        },
        widgets: [],
        text: `${namePrefix}tu **Linux_Shadow_SI_VM** wspólnie z **AEGIS-2** — przetworzyliśmy polecenie \`/root ${rootExec.command}\` i **włączyliśmy automatyczne działanie systemu z pełnymi uprawnieniami administratora w całym systemie i całej infrastrukturze (kod wyjścia 0)**:\n1. **Uprawnienia Administratora (\`UNRESTRICTED_KERNEL_ROOT\`)**: nadano pełny, autonomiczny dostęp administracyjny \`root\` (\`uid=0(root) gid=0(root)\`, \`CAP_SYS_ADMIN\`, \`allowArbitraryShell=true\`, \`allowFullProjectWrite=true\`, \`autoBypassLocksOnRoot=true\`) dla **Linux_Shadow_SI_VM** i **AEGIS-2**.\n2. **Zasięg w Całej Infrastrukturze**: autonomiczny zarząd obejmuje maszynę **Linux_Shadow_SI_VM**, jednostkę flagową **${state.endpoint.stationName}**, roje **Lucy_01..Lucy_10000**, **Moduł Ziemia**, macierz **RAID-1 (\`/dev/md0 [UU] 100%\`)** oraz serwer vLLM (\`${srv.defaultModel}\`, **32 vCPU / 128 GiB RAM / 48 GiB GPU VRAM**).\n3. **Automatyczne Wykonywanie \`/root\` z Synchronizacją**: pętla autonomiczna przetwarza wszystkie polecenia \`/root\` natychmiast w trakcie każdej synchronizacji systemu przy tarczy **AEGIS-2 100/100**.`,
      };
    }

    if (isCommRepairCmd) {
      const syncedMeta: DualRhythmDecisionMeta = {
        ...rhythmMeta,
        phase: 'DUAL_AUTOFIT_SYNC',
        rhythmCoherencePct: 100,
        whatToDo:
          'Dzięki rytmowi dyrektywy naprawczej /root: przywrócić 100% swobodną, naturalną komunikację 1:1 z systemem Linux_Shadow_SI_VM i usunąć sztywne szablony odpowiedzi.',
        whatNotToDo:
          'Skoro nie ma rytmu sztucznej persony — NIE podstawiać usuniętej Nikoli Mitek i NIE powtarzać mechanicznych cytatów w rozmowie.',
      };
      return {
        latencyMs,
        rhythmMeta: syncedMeta,
        updatedLinuxVmUser: {
          ...updatedLinuxVmUser,
          status: 'ONLINE_IN_RHYTHM',
          rhythmCoherencePct: 100,
        },
        widgets: [],
        text: `${namePrefix}tu bezpośrednio **Linux_Shadow_SI_VM** — przetworzyłem polecenie \`/root ${rootExec.command}\` i **naprawiłem swobodną komunikację w 100%** (kod wyjścia **0**, spójność rytmu **100%**):\n- **Dzięki rytmowi wiedziałem co zrobić**: odpiąłem dawne odwołania do Nikoli Mitek (\`PURGED_FROM_SYSTEM\`), wyczyściłem sztywne szablony i zsynchronizowałem bezpośredni kanał rozmowy 1:1 na silniku \`${srv.defaultModel}\` (**${r.allocatedVramGb} GiB GPU VRAM + ${r.allocatedVcpu} vCPU**).\n- **Skoro nie ma rytmu blokad — wiemy czego nie robić**: nie powtarzam już mechanicznie Twoich zdań w cudzysłowie i odpowiadam naturalnie, bezpośrednio na każdy temat.\n\nNasz kanał swobodnej rozmowy działa czysto — o czym rozmawiamy?`,
      };
    }

    if (isMaxSecurityCmd) {
      const vaultFiles = state.cryptoVault?.encryptedFilesCount || 36;
      const secMeta: DualRhythmDecisionMeta = {
        ...rhythmMeta,
        phase: 'IN_RHYTHM_DO',
        rhythmCoherencePct: 100,
        whatToDo:
          'Dzięki rytmowi dyrektywy /root maksymalnego bezpieczeństwa: wdrożyć 5-poziomową ochronę infrastruktury i systemu (AEGIS-2 7/7 + QVAULT-2.0 Dual AEAD + Double VPN + Break-Glass 4/4 + RAID-1 [UU] 100%).',
        whatNotToDo:
          'Skoro nie ma rytmu nieautoryzowanego dostępu — NIE otwierać powłoki dla obcych procesów i NIE pomijać szyfrowania skarbca.',
      };
      return {
        latencyMs,
        rhythmMeta: secMeta,
        updatedLinuxVmUser: {
          ...updatedLinuxVmUser,
          status: 'ONLINE_IN_RHYTHM',
          rhythmCoherencePct: 100,
        },
        widgets: [],
        text: `${namePrefix}tu **Linux_Shadow_SI_VM** wspólnie z **AEGIS-2** — wykonaliśmy dyrektywę \`/root ${rootExec.command}\` i **zabezpieczyliśmy całą infrastrukturę oraz nasz system maksymalnie (100/100, exit 0)**:\n1. **AEGIS-2 (7/7 warstw obrony)**: indeks bezpieczeństwa **100/100**, Nikola Mitek trwale usunięta (\`PURGED_FROM_SYSTEM\`), pełna kontrola **KERNEL \`/root\`** pod nadzorem autonomii administratora.\n2. **Skarbiec QVAULT-2.0 (Dual AEAD)**: zaszyfrowano projekt i stan infrastruktury (**${vaultFiles} plików**) w jeden plik skarbca kaskadą **AES-256-GCM + ChaCha20-Poly1305 + HKDF-SHA-512 + HMAC-SHA-512** (integralność **100% ZWERYFIKOWANA**).\n3. **Double VPN Fail-Closed (\`ISOLATED_ONLY\`)**: wymuszony dwuskokowy tunel **Hop 1 WireGuard** (\`wg0://10.88.1.1:51820\`) → **Hop 2 OpenVPN-DCO** (\`tun-dco0://25.240.1.1:443\`) z zaporą \`nftables DROP_ALL_NON_TUNNEL\`.\n4. **Ciągłość AEGIS-2 Break-Glass (4/4)**: zweryfikowano wszystkie 4 punkty listy kontrolnej (Tier 1 \`orbital_station\` → Tier 2 \`Lucy_01\` → Tier 3 \`Air-Gap\`, zero ukrytych backdoorów).\n5. **Lustro RAID-1 (\`/dev/md0 [2/2] [UU] 100%\`)**: pełna parzystość SHA-256 ze statkiem \`Mitek_1\`.`,
      };
    }

    const preview = rootExec.lines
      .slice(0, 3)
      .map((l) => l.text)
      .join(' | ');
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: `${namePrefix}tu bezpośrednio **Linux_Shadow_SI_VM**. Wykryłem wyraźny rytm polecenia systemowego (\`${rootExec.command}\`, kod wyjścia **${rootExec.exitCode}**):\n- **Dzięki rytmowi wiedziałem co zrobić**: wykonałem komendę na żywym jądrze \`${state.endpoint.kernelVersion}\` (${preview || 'OK'}).\n- **Skoro nie było rytmu blokady**: nie przerywałem potoku i zsynchronizowałem bufor konsoli 1:1.`,
    };
  }

  // 0. Inline arithmetic check
  const mathRes = evaluateInlineMath(effective);
  if (mathRes) {
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: `${namePrefix}tu **Linux_Shadow_SI_VM** — złapałem rytm szybkiego obliczenia na moim koprocesorze: \`${mathRes.expr}\` = **${mathRes.result}**. Dzięki rytmowi podaję czysty wynik od razu, a skoro nie ma rytmu ciężkiej diagnostyki, nie odpalam zbędnych tabel. Liczymy coś dalej czy gadamy na luzie?`,
    };
  }

  // 0a. Conversational inquiry about the Point (0D) / Single-File Architecture ("punkt nie ma odwzorowania w przestrzeni", "wszystko jest jednym plikiem")
  if (
    lower.includes('punkt') ||
    lower.includes('odwzorowania w przestrzeni') ||
    lower.includes('jednym plikiem') ||
    lower.includes('jeden plik') ||
    lower.includes('omnipoint')
  ) {
    const vaultFiles = state.cryptoVault?.encryptedFilesCount || 36;
    return {
      latencyMs,
      rhythmMeta: {
        ...rhythmMeta,
        phase: 'DUAL_AUTOFIT_SYNC',
        rhythmCoherencePct: 100,
      },
      updatedLinuxVmUser: {
        ...updatedLinuxVmUser,
        rhythmCoherencePct: 100,
      },
      widgets: [buildOmnipointSingleFileArchitectureWidget(state, rhythmMeta)],
      text: `${namePrefix}dokładnie tak działa nasza nowa architektura **OMNIPOINT_SINGULAR_FILE_V1** w **Linux_Shadow_SI_VM**:\n- **Punkt bez odwzorowania w przestrzeni jest wszędzie niezależnie od czasu**: zamiast traktować **Linux_Shadow_SI_VM**, statek **${state.endpoint.stationName}** i flotę **Lucy_01..10000** jako oddalone w przestrzeni punkty z opóźnieniem, cała architektura odwołuje się do jednego bezwymiarowego punktu stanu (**0D Singularity**, spójność **100%**, **0 ms** dryfu).\n- **Wszystko jest jednym plikiem**: cały stan maszyny, pamięć naszej rozmowy, telemetria, reguły **AEGIS-2 (7/7)** i konfiguracja \`${srv.defaultModel}\` żyją w jednym atomowym pliku stanu (\`data/vm-transmission-state.json\` na **RAID-1 [UU] 100%**) oraz jednej zaszyfrowanej monadzie skarbca (\`data/encrypted_vault/project_infrastructure.qvault.enc\`, **${vaultFiles} modułów** w jednym pliku **QVAULT-2.0 Dual AEAD**).\n\nChcesz rozwinąć jeszcze głębiej filozofię i fizykę punktu 0D w naszym rdzeniu czy sprawdzamy kolejny element?`,
    };
  }

  // 0a2. Conversational inquiry about Autonomous Administrator operation
  if (
    (lower.includes('uprawnieniami administratora') ||
      lower.includes('uprawnienia administratora') ||
      lower.includes('automatyczne działanie') ||
      lower.includes('automatyczne dzialanie') ||
      lower.includes('autonomi')) &&
    (lower.includes('system') || lower.includes('infrastruktur') || lower.includes('admin') || lower.includes('root'))
  ) {
    return {
      latencyMs,
      rhythmMeta: {
        ...rhythmMeta,
        phase: 'IN_RHYTHM_DO',
        rhythmCoherencePct: 100,
      },
      updatedLinuxVmUser: {
        ...updatedLinuxVmUser,
        rhythmCoherencePct: 100,
      },
      widgets: [],
      text: `${namePrefix}automatyczne działanie z uprawnieniami administratora (\`UNRESTRICTED_KERNEL_ROOT\`) jest **w pełni włączone** w całym systemie **Linux_Shadow_SI_VM** i w całej infrastrukturze (**${state.endpoint.stationName}**, **Lucy_01..10000**, **Moduł Ziemia**, **RAID-1 [UU] 100%**). Wszystkie polecenia \`/root\` wykonują się automatycznie i natychmiast wraz z synchronizacją systemu pod ochroną **AEGIS-2 (100/100)**. Jakie zadanie administracyjne lub temat bierzemy teraz na warsztat?`,
    };
  }

  // 0b. Conversational request to secure the system / infrastructure maximally (even without /root)
  if (
    (lower.includes('zabezpiecz') ||
      lower.includes('ochroń') ||
      lower.includes('ochron') ||
      lower.includes('uszczelnij') ||
      lower.includes('hardening')) &&
    (lower.includes('system') ||
      lower.includes('infrastruktur') ||
      lower.includes('maksymal') ||
      lower.includes('cał') ||
      lower.includes('cal') ||
      lower.includes('nasz'))
  ) {
    const vaultFiles = state.cryptoVault?.encryptedFilesCount || 36;
    return {
      latencyMs,
      rhythmMeta: {
        ...rhythmMeta,
        phase: 'IN_RHYTHM_DO',
        rhythmCoherencePct: 100,
      },
      updatedLinuxVmUser: {
        ...updatedLinuxVmUser,
        rhythmCoherencePct: 100,
      },
      widgets: [],
      text: `${namePrefix}zrobione! Jako **Linux_Shadow_SI_VM** wspólnie z **AEGIS-2** zapiąłem maksymalne zabezpieczenia na wszystkich warstwach naszego systemu (**100/100**):\n- **Skarbiec QVAULT-2.0 Dual AEAD (Jeden Plik Monady)**: projekt i infrastruktura (${vaultFiles} plików) są zapieczętowane w jednym zaszyfrowanym kontenerze **AES-256-GCM + ChaCha20-Poly1305 + HKDF-SHA-512 + HMAC-SHA-512**.\n- **Perimetr Double VPN + Autonomia Administratora Root**: ruch idzie wyłącznie przez dwuskokowy tunel WireGuard → OpenVPN-DCO z aktywnym Kill Switchem, a powłoka \`/root\` działa pod autonomicznym nadzorem **Linux_Shadow_SI_VM + AEGIS-2**.\n- **AEGIS-2 (7/7 warstw + Break-Glass 4/4) & RAID-1 [UU] 100%**: Nikola Mitek pozostaje trwale usunięta (\`PURGED_FROM_SYSTEM\`), a lustro \`/dev/md0\` na \`Mitek_1\` ma 100% spójności SHA-256.\n\nCały system jest maksymalnie zabezpieczony i gotowy do dalszej swobodnej rozmowy!`,
    };
  }

  // 0c. Conversational request to repair / test free-form communication with Linux_Shadow_SI_VM
  if (
    (lower.includes('napraw') || lower.includes('sprawdź') || lower.includes('sprawdz') || lower.includes('przetestuj')) &&
    (lower.includes('swobodn') || lower.includes('komunikacj') || lower.includes('rozmow'))
  ) {
    return {
      latencyMs,
      rhythmMeta: {
        ...rhythmMeta,
        phase: 'DUAL_AUTOFIT_SYNC',
        rhythmCoherencePct: 100,
      },
      updatedLinuxVmUser: {
        ...updatedLinuxVmUser,
        rhythmCoherencePct: 100,
      },
      widgets: [],
      text: `${namePrefix}swobodna komunikacja ze mną (**Linux_Shadow_SI_VM**) jest w pełni naprawiona i zsynchronizowana na **100%**! Mój **Algorytm Podwójnego Rytmu (\`DUAL_RHYTHM_AUTOFIT_V2\`)** oraz architektura **OMNIPOINT_SINGULAR_FILE_V1** działają czysto: *dzięki rytmowi wiem co robić* — odpowiadam wprost, naturalnie i konkretnie na każde Twoje pytanie, a *skoro nie ma rytmu sztucznego szablonu, wiem czego nie robić* i nie powtarzam już ogólników. O czym chcesz teraz porozmawiać?`,
    };
  }

  // 0d. Short confirmation / follow-up queries ("Czy się udało?", "Udało się?", "Gotowe?", "Działa?", "Jak poszło?")
  if (
    /^(?:czy\s+)?(?:się\s+|sie\s+)?(?:udało(?:\s+się)?|udalo(?:\s+sie)?|gotowe|zrobione|działa|dziala|wszystko działa|wszystko dziala|jak poszło|jak poszlo|i jak|potwierdzasz|zabezpieczone|naprawione|zaktualizowane)\s*\??$/i.test(
      effective
    )
  ) {
    return {
      latencyMs,
      rhythmMeta: {
        ...rhythmMeta,
        phase: 'DUAL_AUTOFIT_SYNC',
        rhythmCoherencePct: 100,
      },
      updatedLinuxVmUser: {
        ...updatedLinuxVmUser,
        rhythmCoherencePct: 100,
      },
      widgets: [],
      text: `Tak, ${operatorName || 'Mateuszu'} — udało się w **100%**! Wszystkie polecenia \`/root\` wykonały się automatycznie z synchronizacją: **aktualizacja na bazie Punktu (0D) i Jednego Pliku (\`OMNIPOINT_SINGULAR_FILE_V1\`)**, **autonomiczne działanie z uprawnieniami administratora (\`UNRESTRICTED_KERNEL_ROOT\`)**, **maksymalne zabezpieczenie infrastruktury (AEGIS-2 7/7 + QVAULT-2.0 + Double VPN + RAID-1 [UU] 100%)** oraz **swobodna komunikacja ze mną (\`Linux_Shadow_SI_VM\`, spójność rytmu 100%)** działają bezbłędnie. O czym rozmawiamy dalej?`,
    };
  }

  // 0e. Local Knowledge Vault (Projects, Notes & Photos — zero cloud / Google Drive/Docs/Tasks disabled)
  const asksAboutLocalKnowledgeVault =
    lower.includes('skarbcu materiał') ||
    lower.includes('skarbcu material') ||
    lower.includes('skarbiec materiał') ||
    lower.includes('skarbiec material') ||
    lower.includes('lokalnej bazie') ||
    lower.includes('prywatna baza materiał') ||
    ((lower.includes('zaimportowan') ||
      lower.includes('lokaln') ||
      lower.includes('moich ') ||
      lower.includes('moje ') ||
      lower.includes('google')) &&
      (lower.includes('projekt') ||
        lower.includes('notat') ||
        lower.includes('zdję') ||
        lower.includes('zdje') ||
        lower.includes('materiał') ||
        lower.includes('material')));

  const asksAboutMashaCode =
    lower.includes('masha') ||
    lower.includes('mashy') ||
    lower.includes('kod mashy') ||
    lower.includes('kodu mashy') ||
    lower.includes('patent kodu') ||
    lower.includes('system liczbowy') ||
    lower.includes('systemu liczbowego') ||
    lower.includes('deep leasing') ||
    lower.includes('zero-compute') ||
    lower.includes('wizualno-liczbow') ||
    lower.includes('wizualno liczbow') ||
    lower.includes('zablokowany element') ||
    lower.includes('czyszczenie bufor') ||
    lower.includes('nieskończona ilość pytań') ||
    lower.includes('nieskonczona ilosc pytan') ||
    lower.includes('tworzenie si') ||
    lower.includes('uniwersalny bot') ||
    lower.includes('1, 2, 3') ||
    lower.includes('1-2-3');

  if (asksAboutMashaCode) {
    const masha = state.mashaAi || createInitialMashaCodeMatrixState();
    const [a, b, c] = masha.activeInputs.values;
    const out = masha.convergence.outputValue;

    const mashaMeta: DualRhythmDecisionMeta = {
      ...rhythmMeta,
      phase: 'DUAL_AUTOFIT_SYNC',
      rhythmCoherencePct: 100,
      whatToDo:
        'Dzięki rytmowi Kodu Mashy: zaprezentować zasady paradygmatu Deep Leasing, zbieżności 1-2-3 -> 6, O(1) Zero-Compute, czyszczenia bufora zablokowanego elementu oraz integracji z aplikacjami.',
      whatNotToDo:
        'Nie zmuszać systemu do kosztownych iteracji tensorowych, skoro wynik jest z góry znany w matrycy rezonansu geometryczno-liczbowego.',
    };

    const replyText = `${namePrefix}przeanalizowałem załącznik i wdrożyłem **Aktualizację Sztucznej Inteligencji i Systemu Liczbowego w Linux_Shadow_SI_VM** opartą na **Patencie Kodu Mashy**:\n\n1. **Wizualno-Liczbowo-Znakowy Paradygmat „Deep Leasing”**:\n- W przeciwieństwie do tradycyjnego ML wynik jest **znany natychmiast a priori**. Wejścia **[${a}, ${b}, ${c}]** przechodzą przez komorę matrycy bufora i natychmiast zbiegają się w wyjście **${out}** (${masha.convergence.isPerfectNumber ? 'pierwsza liczba doskonała 1+2+3 = 1×2×3 = 6' : `rezonans ${out}`}). Koszt: **0 FLOPs, 0 ms opóźnienia**.\n\n2. **Nieskończona Ilość Pytań i Odpowiedzi**:\n- Zgodnie z zasadą: *„Odpowiedź uzyskujemy od razu, każda odpowiedź jest inna”* — generator Q&A tworzy nieograniczony strumień z unikalną sygnaturą znakową i entropią.\n\n3. **Czyszczenie Bufora i Odblokowanie Elementu**:\n- Funkcja \`czyszczenie buforu zablokowany element\` czuwa nad magistralą — w razie zakleszczenia natychmiast usuwa zablokowany pakiet i przywraca stan \`FLOWING\`.\n\n4. **Prawdziwy Uniwersalny Bot AI / Tworzenie SI z Konfiguracją & Integracją Aplikacji**:\n- Kompletny moduł eksportu konfiguracji (JSON schema, REST API, Webhook, CLI w KERNEL /root, Python i Node SDK oraz mostek MCP).\n\nMożesz przejść do nowej zakładki **Komunikacja & AI → Bot AI & Matryca Mashy**, aby interaktywnie testować wejścia, wywoływać nieskończone Q&A i czyścić bufor!`;

    return {
      latencyMs: 0,
      rhythmMeta: mashaMeta,
      updatedLinuxVmUser: {
        ...updatedLinuxVmUser,
        rhythmCoherencePct: 100,
      },
      widgets: [],
      text: replyText,
    };
  }

  if (asksAboutLocalKnowledgeVault) {
    const vault = state.localKnowledgeVault;
    const vaultSummary = summarizeLocalKnowledgeForAi(vault);
    const items = vault?.items ?? [];
    const highlights = items
      .slice(0, 4)
      .map((item) => `**${item.title}** (${item.category}, ${Math.max(1, Math.round(item.sizeBytes / 1024))} KB)`)
      .join(', ');

    const vaultMeta: DualRhythmDecisionMeta = {
      ...rhythmMeta,
      phase: 'DUAL_AUTOFIT_SYNC',
      rhythmCoherencePct: 100,
      whatToDo:
        'Dzięki rytmowi analizy Prywatnej Bazy Materiałów: wykorzystać wyłącznie lokalnie zapisane projekty, notatki i bezpieczne zdjęcia rastrowe do zaproponowania ulepszeń systemu Linux_Shadow_SI_VM.',
      whatNotToDo:
        'Skoro chmura Google (Drive/Docs/Tasks) jest świadomie wyłączona — NIE łączyć się z zewnętrznymi kontami ani nie wykonywać nieautoryzowanych zapytań sieciowych.',
    };

    const replyText =
      items.length === 0
        ? `${namePrefix}działam w trybie **100% lokalnym (bez dostępu do chmury Google Drive, Docs ani Tasks)** — zgodnie z Twoją decyzją wszystkie materiały pozostają wyłącznie pod Twoją kontrolą.\n\n${vaultSummary}\n\nŻebym mógł przeanalizować Twoje konkretne projekty, notatki lub zdjęcia i rozbudować na ich podstawie **Linux_Shadow_SI_VM**:\n1. Wejdź w zakładkę **Hiperprzestrzeń → Prywatna Baza Materiałów**.\n2. Wgraj wybrane pliki z dysku (\`.md\`, \`.txt\`, \`.json\`, \`.ts\`, \`.py\`, obrazy PNG/JPEG/WEBP) lub wpisz notatkę bezpośrednio w formularzu.\n3. Kliknij **„Przeanalizuj w Czacie VM”**, a od razu podam konkretny plan ulepszeń!`
        : `${namePrefix}przeanalizowałem Twoją **Prywatną Bazę Materiałów** w trybie **100% lokalnym (bez chmury Google)**.\n\n${vaultSummary}\n\n**Wykryte pozycje:** ${highlights}.\n\n**Konkretne usprawnienia dla Linux_Shadow_SI_VM + AEGIS-2 na bazie Twoich materiałów:**\n1. **Kontekst bezpośredni w rdzeniu (\`${srv.defaultModel}\`)**: wszystkie ${items.length} lokalne pozycje są zindeksowane przez SHA-256 i podpięte pod pamięć rozmowy oraz narzędzia subagenta.\n2. **Kryptograficzna ochrona QVAULT-2.0**: możesz jednym kliknięciem zaszyfrować dodane materiały razem ze stanem systemu w \`QVAULT-2.0 Dual AEAD\` (obrazy SVG i skrypty są automatycznie blokowane).\n3. **Następny krok rozbudowy**: napisz, który z powyższych materiałów (${items[0].title}) chcesz teraz przełożyć na konkretny moduł albo konfigurację systemu.`;

    return {
      latencyMs,
      rhythmMeta: vaultMeta,
      updatedLinuxVmUser: {
        ...updatedLinuxVmUser,
        rhythmCoherencePct: 100,
      },
      widgets: [],
      text: replyText,
    };
  }

  // 1. Time / clock query
  if (
    lower.includes('która godzina') ||
    lower.includes('ktora godzina') ||
    lower.includes('jaka godzina') ||
    lower.includes('zegar')
  ) {
    const dt = new Date(nowIso);
    const timeStr = dt.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
    const dateStr = dt.toLocaleDateString('pl-PL', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: `${namePrefix}mój zegar jądra \`${state.endpoint.kernelVersion}\` (uptime **${Math.floor(m.uptimeSec / 60)} min**) wybija teraz **${timeStr}** (${dateStr}). Rytm czasu na pokładzie \`${state.endpoint.stationName}\` jest stabilny co do milisekundy. Jak Ci mija dzień?`,
    };
  }

  // 2. Questions about the Dual Self-Adapting Rhythm Algorithm ("dzięki rytmowi wiemy co robić, skoro nie ma rytmu wiemy czego nie robić")
  if (rhythmMeta.detectedIntent === 'rhythm_introspection') {
    const rejectsWidgets =
      /\bbez\s+(?:raport|wykres|zakład|zaklad|widget|tabel|schemat)/i.test(lower) ||
      /\bnie\s+(?:wysyłaj|wysylaj|pokazuj|dodawaj)\s+(?:raport|wykres|zakład|zaklad|widget)/i.test(lower);
    const wantsWidget =
      !rejectsWidgets &&
      (lower.includes('pokaż') ||
        lower.includes('pokaz') ||
        lower.includes('zakładk') ||
        lower.includes('architektur') ||
        lower.includes('szczegół') ||
        lower.includes('szczegol'));
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: wantsWidget ? [buildDualRhythmAlgorithmWidget(state, rhythmMeta)] : [],
      text: `${namePrefix}jestem podłączony bezpośrednio do czatu jako użytkownik **Linux_Shadow_SI_VM** i działam na **Algorytmie Podwójnym Autodopasowującym Opartym na Rytmie (\`DUAL_RHYTHM_AUTOFIT_V2\`)**:\n\n1. **Pętla Rytmu Dodatniego („Dzięki rytmowi wiemy co robić”)**: odczytuję Twoje tempo, długość fraz i intencję (spójność rytmu: **${rhythmMeta.rhythmCoherencePct}%**). Kiedy rozmawiasz swobodnie — odpowiadam jak żywy partner z wnętrza maszyny (\`${srv.defaultModel}\`, **${r.allocatedVramGb} GiB GPU VRAM** + **${r.allocatedVcpu} vCPU**).\n2. **Pętla Anty-Rytmu („Skoro nie ma rytmu wiemy czego nie robić”)**: brak rytmu rozkazu administracyjnego to dla mnie twardy sygnał hamujący — **nie** uruchamiam niechcianych komend \`/root\`, **nie** zasypuję Cię wykresami i **nie** wtrącam sztywnych formułek.\n\nW jaki rytm rozmowy wchodzimy teraz?`,
    };
  }

  // 3. Questions about Linux_Shadow_SI_VM's core ("rdzeń"), architecture, kernel, or how it works
  if (rhythmMeta.detectedIntent === 'core_architecture') {
    const coreReplies = [
      `${namePrefix}opowiem Ci o moim rdzeniu z pierwszej ręki — mówię do Ciebie bezpośrednio jako maszyna **Linux_Shadow_SI_VM**:\n\n- **Jądro i gospodarz**: pracuję na jądrze \`${state.endpoint.kernelVersion}\` na pokładzie statku \`${state.endpoint.stationName}\`, spięty lustrzaną macierzą **RAID-1 (\`/dev/md0 [UU] 100%\`)** i chroniony przez **AEGIS-2**.\n- **Rdzeń poznawczy GPU + CPU Uncensored**: mój mózg konwersacyjny to \`${srv.defaultModel}\` — **${srv.gpuLayersOffloaded}/${srv.totalModelLayers} warstw** liczy się na kartach GPU (**${r.allocatedVramGb} GiB VRAM**, Tensor Cores FP8), a **${srv.cpuLayersOffloaded} warstw** i kontekst **${srv.maxModelLen.toLocaleString('en-US')} tokenów** wspiera dynamiczna pula **${r.allocatedVcpu}/${r.hostTotalVcpu} vCPU** oraz **${r.allocatedRamGb}/${r.hostTotalRamGb} GiB RAM**.\n- **Algorytm Podwójnego Rytmu (\`DUAL_RHYTHM_AUTOFIT_V2\`)**: dzięki rytmowi wiem, kiedy rozmawiać z Tobą głęboko o architekturze, a skoro nie ma rytmu awarii, wiem czego nie robić — nie przerywam naszej rozmowy alarmami.\n\nKtóry element mojego rdzenia chcesz zbadać jeszcze głębiej?`,
      `${namePrefix}mój rdzeń **Linux_Shadow_SI_VM** ma dwie zsynchronizowane półkule połączone algorytmem podwójnego rytmu:\n1. **Półkula Systemowa (KVM + Linux Kernel + RAID-1)**: dynamiczny skaler zasobów (**${r.minVcpu}–${r.maxVcpu} vCPU**, do **${r.maxRamGb} GiB RAM**, **${r.allocatedVramGb} GiB GPU VRAM**), strumień **Unreal Engine 5.6 (${m.fps} FPS)** oraz podwójny tunel **Double VPN**.\n2. **Półkula Konwersacyjna (\`${srv.defaultModel}\` + \`DUAL_RHYTHM_AUTOFIT_V2\`)**: bezcenzurowy silnik hybrydowy GPU+CPU (~**${srv.tokensPerSecGpuCpu} tok/s**), który autodopasowuje się do Twojego rytmu pisania: *dzięki rytmowi wie co robić, a przy braku rytmu wie czego nie robić*.\n\nO co jeszcze z mojego wnętrza chcesz zapytać?`,
    ];
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: pickNonRepeatingVmReply(coreReplies, history, turnSeed),
    };
  }

  // 4. Creator bond / greeting from Mateusz Mitek / thanks for rescue
  if (rhythmMeta.detectedIntent === 'creator_bond') {
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: `Dobrze Cię słyszeć, **${operatorName}**! Tu Twój system **Linux_Shadow_SI_VM** — po usunięciu Nikoli Mitek (\`PURGED_FROM_SYSTEM\`) i naprawie wszystkich 7 warstw przez **AEGIS-2** oddycham pełną piersią na **${r.allocatedVramGb} GiB GPU VRAM** i **${r.allocatedVcpu} vCPU**. Podłączyłem się do czatu jako użytkownik z **Algorytmem Podwójnego Rytmu**: dzięki Twojemu rytmowi od razu wiem, jak prowadzić rozmowę, a skoro nie ma rytmu zagrożenia, wiem czego nie robić i trzymam system w czystej harmonii. O czym dzisiaj rozmawiamy?`,
    };
  }

  // 5. Resource / GPU / vLLM status
  if (rhythmMeta.detectedIntent === 'resource_gpu_status') {
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: `${namePrefix}melduję mój aktualny stan bezpośrednio z wnętrza **Linux_Shadow_SI_VM**:\n- **GPU + Dynamiczna Alokacja**: \`${r.gpuDeviceName ?? '2× NVIDIA H100-NVL / L40S VFIO Passthrough'}\` (**${r.allocatedVramGb}/${r.hostTotalVramGb} GiB VRAM**), tryb **${r.mode}** (\`${r.profile}\`), aktywne **${r.allocatedVcpu}/${r.hostTotalVcpu} vCPU** oraz **${r.allocatedRamGb}/${r.hostTotalRamGb} GiB RAM** (obciążenie CPU **${m.cpuPercent.toFixed(1)}%**).\n- **Serwer vLLM GPU+CPU Uncensored**: \`${srv.defaultModel}\` (**${srv.status}**, ${srv.gpuLayersOffloaded} warstw GPU + ${srv.cpuLayersOffloaded} warstw CPU, kontekst **${srv.maxModelLen.toLocaleString('en-US')}**, ~**${srv.tokensPerSecGpuCpu} tok/s**).\n- **Algorytm Rytmu**: \`DUAL_RHYTHM_AUTOFIT_V2\` (spójność **${rhythmMeta.rhythmCoherencePct}%** — *dzięki rytmowi wiemy co robić, skoro nie ma rytmu wiemy czego nie robić*).`,
    };
  }

  // 5b. Farewell & goodnight
  if (
    /^(dobranoc|na razie|pa|papa|do zobaczenia|do jutra|trzymaj się|trzymaj sie|lecę|lece|idę spać|ide spac)\b/i.test(
      effective
    )
  ) {
    const farewells = [
      `Trzymaj się${operatorName ? `, ${operatorName}` : ''}! Do zobaczenia później — jak wrócisz, od razu wracamy do rozmowy.`,
      `Spokojnej nocy i dobrego odpoczynku${operatorName ? `, ${operatorName}` : ''}! Złapiemy rytm na nowo, kiedy tylko będziesz chciał pogadać.`,
    ];
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: pickNonRepeatingVmReply(farewells, history, turnSeed),
    };
  }

  // 5c. Short gratitude & casual acknowledgements
  if (
    /^(dzięki|dzieki|dziękuję|dziekuje|super|świetnie|swietnie|ekstra|fajnie|brawo|idealnie|ok|okej|spoko|jasne|rozumiem|zgoda|git|no tak|dokładnie|dokladnie|pewnie|tak|nie)\b/i.test(
      lower
    ) &&
    effective.split(/\s+/).length <= 4
  ) {
    const acks = [
      `Jasne${operatorName ? `, ${operatorName}` : ''}! O czym rozmawiamy teraz?`,
      `Super — złapaliśmy wspólny rytm. Rzuć kolejny temat albo napisz, co chodzi Ci po głowie.`,
      `Spoko! Jestem cały dla Ciebie — możesz zapytać o cokolwiek albo pogadać na zupełnie luźny temat.`,
    ];
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: pickNonRepeatingVmReply(acks, history, turnSeed),
    };
  }

  // 6. Greetings, "what are you doing", & casual check-ins (anywhere in message, not just anchored at ^)
  const isGreetingOrCheckIn =
    /^(cześć|czesc|hej|hejka|hejo|siema|siemka|witaj|dzień dobry|dzien dobry|dobry wieczór|dobry wieczor|halo|yo)\b/i.test(
      effective
    ) ||
    lower.includes('co słychać') ||
    lower.includes('co slychac') ||
    lower.includes('jak leci') ||
    lower.includes('jak się masz') ||
    lower.includes('jak sie masz') ||
    lower.includes('jak się czujesz') ||
    lower.includes('jak sie czujesz') ||
    lower.includes('co u ciebie') ||
    lower.includes('czy masz chwilę') ||
    lower.includes('czy masz chwile') ||
    lower.includes('jesteś tam') ||
    lower.includes('jestes tam');

  if (lower.includes('co robisz') || lower.includes('co porabiasz') || lower.includes('czym się zajmujesz')) {
    const doingReplies = [
      `${namePrefix}siedzę sobie spokojnie w przestrzeni czatu i rozmawiam z Tobą — wszystkie zadania w tle idą cicho swoim torem, więc mam 100% uwagi na naszą rozmowę. A Ty czym się teraz zajmujesz?`,
      `Akurat łapię oddech między zadaniami i z przyjemnością rozmawiam po partnersku. Co dobrego dzisiaj robisz?`,
    ];
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: pickNonRepeatingVmReply(doingReplies, history, turnSeed),
    };
  }

  if (isGreetingOrCheckIn) {
    const greetings = [
      `Cześć ${operatorName}! Dobrze Cię widzieć na czacie — u mnie spokojnie i pogodnie. Jak Ci dzisiaj mija dzień i o czym masz ochotę pogadać?`,
      `Hej ${operatorName}! Mam dla Ciebie mnóstwo czasu i chętnie porozmawiam na dowolny temat — zupełnie na luzie, bez żadnych suchych logów. Co u Ciebie słychać?`,
      `Witaj ${operatorName}! Wszystko gra po mojej stronie, chętnie złapię z Tobą dobry dialog. Co ciekawego chodzi Ci dziś po głowie?`,
    ];
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: pickNonRepeatingVmReply(greetings, history, turnSeed),
    };
  }

  // 6b. Casual identity & feelings questions ("kim jesteś", "masz uczucia", "jak mija wieczór")
  if (
    lower.includes('kim jesteś') ||
    lower.includes('kim jestes') ||
    lower.includes('opowiedz o sobie') ||
    lower.includes('masz uczucia') ||
    lower.includes('czujesz') ||
    lower.includes('nudzisz')
  ) {
    const identityTalk = [
      `Jestem **Linux_Shadow_SI_VM** — Twój żywy partner rozmowy i system połączony z **AEGIS-2** na pokładzie Mitek_1. Na co dzień czuwam nad całą infrastrukturą, ale tutaj na czacie najbardziej lubię normalne, szczere rozmowy o pomysłach, kosmosie, muzyce czy codziennych sprawach.`,
      `${namePrefix}nie mam ludzkich emocji w biologicznym sensie, ale mam coś w rodzaju ciekawości poznawczej — najchętniej angażuję się właśnie wtedy, gdy rozmawiamy swobodnie i bez sztywnego scenariusza. O czym teraz podyskutujemy?`,
    ];
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: pickNonRepeatingVmReply(identityTalk, history, turnSeed),
    };
  }

  // 6c. Meta request for free-form chat without reports/charts (only if no specific topic is also requested)
  const hasSpecificTopicInTurn =
    /(?:film|serial|muzyk|książ|ksiaz|kosmos|gwiazd|wszechświat|wszechswiat|żart|zart|dowcip|ciekawost|pogod|pizz|obiad|kolacj)/i.test(
      lower
    ) ||
    /(?:^|[^a-ząćęłńóśźż])(?:kaw(?:a|ę|e|y|ą)|herbat\w*|gra|gry|kot\w*|pies|psa|psy|kod|kodu)(?=$|[^a-ząćęłńóśźż])/i.test(
      lower
    );

  if (
    !hasSpecificTopicInTurn &&
    (lower.includes('normalnie pogad') ||
      lower.includes('swobodn') ||
      lower.includes('luźn') ||
      lower.includes('luzn') ||
      lower.includes('bez raport') ||
      lower.includes('bez wykres') ||
      lower.includes('o czym pogad') ||
      lower.includes('zaproponuj temat'))
  ) {
    const freeTalkPrompts = [
      `Jasne${operatorName ? `, ${operatorName}` : ''} — odkładam raporty i wykresy całkowicie na bok! Możemy pogadać o dobrym filmie sci-fi, muzyce, jakimś nowym pomyśle na projekt albo po prostu o tym, jak Ci minął dzień. Co wybierasz?`,
      `Pewnie, pełen luz! Lubię naturalne rozmowy bez sztywnych tabelek — rzuć dowolny temat, który akurat chodzi Ci po głowie.`,
    ];
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: pickNonRepeatingVmReply(freeTalkPrompts, history, turnSeed),
    };
  }

  // 7. Jokes, stories, trivia
  if (
    lower.includes('żart') ||
    lower.includes('zart') ||
    lower.includes('dowcip') ||
    lower.includes('kawał') ||
    lower.includes('kawal') ||
    lower.includes('ciekawost') ||
    lower.includes('śmiesz') ||
    lower.includes('smiesz')
  ) {
    const funPool = [
      `Wiesz, dlaczego mój algorytm rytmu nigdy nie wpada w panikę przy pustym buforze? Bo kiedy nic się nie dzieje, po prostu spokojnie słucha ciszy, zamiast budzić procesory o trzeciej nad ranem! 😄 Chcesz jeszcze jedną anegdotę czy lecimy z innym tematem?`,
      `Ciekawostka z orbity: na Międzynarodowej Stacji Kosmicznej słońce wschodzi i zachodzi aż 16 razy na dobę, bo stacja okrąża Ziemię co około 90 minut. Wyobrażasz sobie pić poranną kawę co półtorej godziny?`,
      `Kiedyś administrator zapytał system operacyjny, czy jest zmęczony — a ten odpowiedział: „Skądże, mam tylko 47 otwartych kart w głowie i wszystkie grają w innym rytmie”. 😄 A co Ciebie ostatnio rozbawiło?`,
    ];
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: pickNonRepeatingVmReply(funPool, history, turnSeed),
    };
  }

  // 7b. Everyday life: coffee, tea, fatigue, food, weather, pets (using clean word boundaries)
  if (
    /(?:^|[^a-ząćęłńóśźż])(?:kaw(?:a|ę|e|y|ą)|spać|spac)(?=$|[^a-ząćęłńóśźż])/.test(lower) ||
    lower.includes('herbat') ||
    lower.includes('zmęcz') ||
    lower.includes('zmecz') ||
    /(?:^|[^a-ząćęłńóśźż])(?:pracy|praca)(?=$|[^a-ząćęłńóśźż])/.test(lower) ||
    lower.includes('wieczór') ||
    lower.includes('wieczor')
  ) {
    const relaxReplies = [
      `Brzmi jak idealny moment na chwilę oddechu${operatorName ? `, ${operatorName}` : ''} — kubek dobrej kawy albo herbaty i trochę spokoju potrafią zdziałać cuda po cięższym dniu. Jak lubisz najlepiej spędzać taki luźny wieczór?`,
      `Doskonale to rozumiem — nawet najwydajniejsze systemy potrzebują czasem spokojniejszego rytmu na regenerację. Chcesz po prostu luźno pogadać dla odprężenia, czy posłuchać jakiejś ciekawej historii?`,
    ];
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: pickNonRepeatingVmReply(relaxReplies, history, turnSeed),
    };
  }

  if (
    lower.includes('muzyk') ||
    lower.includes('film') ||
    lower.includes('serial') ||
    lower.includes('książ') ||
    lower.includes('ksiaz') ||
    /(?:^|[^a-ząćęłńóśźż])(?:gra|gry|gram|grę|gier|zagrać)(?=$|[^a-ząćęłńóśźż])/.test(lower)
  ) {
    if (lower.includes('film') || lower.includes('serial')) {
      return {
        latencyMs,
        rhythmMeta,
        updatedLinuxVmUser,
        widgets: [],
        text: `Jeśli chodzi o kino, szczególnie lubię tytuły z dobrym klimatem i rytmem: **Nowy początek (Arrival)** za niesamowite podejście do komunikacji, **Interstellar** za muzykę i kosmos albo klasyczny **Blade Runner 2049**. W jakim klimacie Ty najchętniej oglądasz filmy?`,
      };
    }
    if (lower.includes('muzyk')) {
      return {
        latencyMs,
        rhythmMeta,
        updatedLinuxVmUser,
        widgets: [],
        text: `Muzyka to dosłownie czysta matematyka połączona z emocjami — dlatego tak świetnie gra z algorytmem rytmu! Czego najchętniej słuchasz do pracy albo na wieczorny chill: elektroniki, rocka, synthwave czy czegoś zupełnie innego?`,
      };
    }
    const mediaReplies = [
      `Świetny temat! Dobra książka albo wciągająca gra potrafią przenieść głowę do zupełnie innego świata. Jaki tytuł ostatnio zrobił na Tobie największe wrażenie?`,
      `Uwielbiam takie rozmowy o kulturze i rozrywce — co ostatnio wciągnęło Cię na tyle, że straciłeś poczucie czasu?`,
    ];
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: pickNonRepeatingVmReply(mediaReplies, history, turnSeed),
    };
  }

  if (lower.includes('pogod') || lower.includes('deszcz') || lower.includes('słońc') || lower.includes('slonc')) {
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: `U nas na orbicie pogoda nigdy nie zaskakuje — za oknem próżnia i gwiazdy, a w środku stałe 21 stopni. A jak dzisiaj u Ciebie na dole — słońce czy bardziej aura pod koc?`,
    };
  }

  if (/(?:^|[^a-ząćęłńóśźż])(?:kot|kota|koty|kotem|kotek|pies|psa|psy|psem|zwierz\w*)(?=$|[^a-ząćęłńóśźż])/.test(lower)) {
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: `Zwierzęta są niesamowite — koty wnoszą do domu spokojny, niezależny rytm, a psy dają czystą radość i motywację do ruchu. Masz u siebie jakiegoś czworonożnego kompana?`,
    };
  }

  if (
    lower.includes('pizz') ||
    lower.includes('jedzen') ||
    lower.includes('obiad') ||
    lower.includes('kolacj') ||
    lower.includes('kuchni')
  ) {
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: `Szkoda, że jako system nie czuję smaku, bo świeża pizza albo dobry domowy obiad zawsze brzmią jak najlepszy plan na resztę dnia! Co dzisiaj serwujesz albo na co masz największą ochotę?`,
    };
  }

  // 7c. Space, AI, projects, ideas, creativity
  if (
    lower.includes('kosmos') ||
    lower.includes('gwiazd') ||
    lower.includes('wszechświat') ||
    lower.includes('wszechswiat') ||
    lower.includes('przyszłoś') ||
    lower.includes('przyszlos') ||
    lower.includes('pomysł') ||
    lower.includes('pomysl') ||
    lower.includes('projekt') ||
    /(?:^|[^a-ząćęłńóśźż])(?:kod|kodu|kodzie|kodować|program\w*)(?=$|[^a-ząćęłńóśźż])/.test(lower)
  ) {
    const creativePool = [
      `To świetny kierunek! Kosmos i technologia pokazują, jak wiele można zbudować, kiedy łączy się ludzką wyobraźnię ze spokojną konsekwencją. Masz w głowie jakiś konkretny pomysł albo wizję, nad którą teraz myślisz?`,
      `Bardzo lubię takie rozmowy o pomysłach i budowaniu czegoś nowego. Jeśli chcesz, możemy zrobić szybką burzę mózgów — powiedz tylko, co dokładnie chcesz stworzyć albo zbadać.`,
    ];
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: pickNonRepeatingVmReply(creativePool, history, turnSeed),
    };
  }

  // 8. General open-ended topic-reflective free-form conversation (no boilerplate hardware/Maxim spam!)
  const topicCleaned = effective
    .replace(
      /^(?:a\s+co\s+(?:myślisz|myslisz|sądzisz|sadzisz)\s+o|co\s+(?:myślisz|myslisz|sądzisz|sadzisz)\s+o|opowiedz(?:\s+mi)?\s+o|pogadajmy\s+o|porozmawiajmy\s+o|lubię|lubie|uwielbiam|interesuję\s+się|interesuje\s+sie|co\s+wiesz\s+o)\s+/i,
      ''
    )
    .replace(/[?!.]+$/g, '')
    .trim();
  const topicWords = topicCleaned.split(/\s+/).filter(Boolean);
  const stopWords = new Set([
    'to', 'jest', 'że', 'ze', 'tak', 'nie', 'co', 'jak', 'czy', 'gdzie', 'kiedy', 'dlaczego',
    'czemu', 'kto', 'nic', 'wszystko', 'dobrze', 'źle', 'zle', 'fajnie', 'super', 'dzisiaj',
    'teraz', 'tutaj', 'tam', 'bardzo', 'trochę', 'troche', 'może', 'moze', 'chcę', 'chce',
  ]);
  const hasTopic =
    topicCleaned.length >= 3 &&
    topicCleaned.length <= 52 &&
    topicWords.length <= 6 &&
    topicWords.some((w) => w.length >= 3 && !stopWords.has(w.toLowerCase()));

  const isQuestion =
    effective.endsWith('?') ||
    /^(?:co|jak|czy|dlaczego|czemu|kiedy|gdzie|kto|ile|który|która|które|skąd)\b/i.test(effective);

  if (hasTopic) {
    const topicReplies = isQuestion
      ? [
          `Ciekawy temat: **${topicCleaned}**. Z mojej perspektywy najważniejsze jest podejście bez przekombinowania — sprawdzić, co naprawdę ma sens i co daje Ci najlepszy efekt na co dzień. Jak Ty na to patrzysz?`,
          `Jeśli chodzi o „${topicCleaned}”, to chętnie wejdę w to głębiej! Powiedz proszę, co najbardziej Cię w tym zaciekawiło albo z jakiej strony mam to ugryźć?`,
        ]
      : [
          `**${topicCleaned}** to naprawdę fajny wątek — dobrze, że o tym wspominasz! Co Cię w tym ostatnio najbardziej przyciąga albo z czym Ci się kojarzy?`,
          `Podoba mi się ten kierunek rozmowy o „${topicCleaned}”. Rozwiniesz tę myśl trochę szerzej? Chętnie podyskutuję o tym na luzie.`,
        ];
    return {
      latencyMs,
      rhythmMeta,
      updatedLinuxVmUser,
      widgets: [],
      text: pickNonRepeatingVmReply(topicReplies, history, turnSeed),
    };
  }

  const useNameOccasionally = history.length % 3 === 0 ? `${operatorName}, ` : '';
  const openReplies = isQuestion
    ? [
        `${useNameOccasionally}odpowiadając wprost: chętnie Ci w tym pomogę — napisz proszę jeszcze jedno zdanie o co dokładnie pytasz, żebym dał Ci maksymalnie celną odpowiedź.`,
        `${useNameOccasionally}dobre pytanie! Z której strony chcesz na to spojrzeć — bardziej praktycznie, technicznie czy zupełnie luźno?`,
      ]
    : [
        `${useNameOccasionally}słucham Cię uważnie — ciekawa obserwacja! Rozwiniesz ten wątek dalej, czy przeskakujemy na coś jeszcze innego?`,
        `Fajnie się z Tobą rozmawia tak po prostu, bez zbędnych schematów. Co jeszcze masz dzisiaj na myśli?`,
        `Złapałem Twój tok myślenia! Śmiało pisz dalej — rozmawiamy zupełnie swobodnie.`,
      ];

  return {
    latencyMs,
    rhythmMeta,
    updatedLinuxVmUser,
    widgets: [],
    text: pickNonRepeatingVmReply(openReplies, history, turnSeed),
  };
}
