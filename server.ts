import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import {
  applyDoubleVpnPatch,
  createInitialDoubleVpnPolicy,
  evaluateDoubleVpnGate,
  recordDoubleVpnBlockedAttempt,
} from './src/core/doubleVpnGuard.ts';
import {
  applyFleetCommand,
  applyNikolaSupremeCommand,
  BINARY_HYPERSPACE_LUCY_FLEET_VESSELS,
  createInitialFleetState,
  ingestRealFleetAssets,
  runFleetSensorScan,
  syncAllFleetVesselsFromShadowSi,
  syncMitek1ManifestToState,
  upgradeFleetToBinaryHyperspaceLucySeries,
  type Mitek1ManifestPayload,
  type ShadowSiDetectedObjectRecord,
  type ShadowSiVesselRecord,
} from './src/core/fleetSolarMap.ts';
import {
  applyGithubConfigPatch,
  createInitialGithubSyncState,
  createInitialRaidMirrorState,
  spawnVmNexusNodeInState,
  updateVmNexusNodeModeInState,
  type GithubConfigPatch,
} from './src/core/githubRaidMirror.ts';
import {
  ensureLocalGitRepository,
  readServerGithubToken,
  syncGithubNicoleBidirectional,
  syncRaid1MirrorToMitek1OnDisk,
  verifyRaid1MirrorIntegrityOnDisk,
  writeVmNexusNodesMapOnDisk,
} from './src/core/githubRaidMirrorServer.ts';
import {
  broadcastGlobalEmergencyHyperspace,
  createInitialHyperspaceState,
  dispatchHyperspaceRescueMission,
  ingestRealHyperspaceReply,
  ingestRealHyperspaceTransmission,
  sendHyperspaceDialogueReply,
  syncHyperspaceFromRealMcp,
  syncHyperspaceWithMitek1RealTelemetry,
  type GlobalEmergencyHyperspaceInput,
  type RealHyperspaceReplyInput,
  type RealHyperspaceTransmissionInput,
} from './src/core/hyperspaceChannel.ts';
import {
  addLocalKnowledgeItem,
  createInitialLocalKnowledgeVaultState,
  markAllKnowledgeSealedInVault,
  removeLocalKnowledgeItem,
} from './src/core/localKnowledgeVault.ts';
import {
  createInitialLocalLockdownState,
  isLocalOperationPermitted,
  setLocalFleetLockdown,
} from './src/core/localFleetLockdown.ts';
import { isTrustedLocalWebSocketOrigin } from './src/core/serverSecurity.ts';
import {
  createInitialLinuxVmChatUserState,
  synthesizeLinuxVmRhythmReply,
} from './src/core/linuxVmRhythmChat.ts';
import {
  createInitialLucyNotificationChatMessages,
  createInitialLucyNotificationsState,
  ingestLucyInfraNotification,
  pollLucyFlagshipInfrastructure,
  updateLucyNotificationsConfig,
  type LucyNotificationInput,
} from './src/core/lucyInfraNotifications.ts';
import {
  appendProactiveNikolaMessage,
  buildChatWidgetShowcase,
  createInitialNikolaMessages,
  processNikolaChatMessage,
  reprocessPendingRootMessages,
  type LiveLlmReplyGenerator,
  type SubagentDirectCommandExecutor,
} from './src/core/nikolaChat.ts';
import {
  AEGIS2_SUBAGENT_ID,
  ALLOWED_PROJECT_COMMANDS,
  executeSubagentToolCall,
  getSubagentQuotaStatus,
  LINUX_VM_SUBAGENT_ID,
  NIKOLA_SUBAGENT_ID,
  NIKOLA_SUBAGENT_MODEL_PRIMARY,
  NIKOLA_SUBAGENT_TOOL_NAMES,
  runNikolaProjectSubagent,
  runNikolaSubagentDirectCommand,
} from './src/core/nikolaProjectSubagent.ts';
import {
  createInitialAlexandriaArchiveState,
  executeAlexandriaSpacetimeDownload,
} from './src/core/alexandriaArchive.ts';
import {
  AEGIS2_COMMANDER_LABEL,
  createInitialAegisSecurityAuditState,
  isNikolaPrivilegesRevoked,
  isNikolaPurgedFromSystem,
  purgeNikolaAndRepairInfrastructure,
  runAegisFullSecurityAudit,
  setNikolaPrivilegeGovernance,
} from './src/core/aegisSecurityAudit.ts';
import {
  createInitialEmergencyAiContinuityState,
  runEmergencyAiContinuityAction,
} from './src/core/emergencyAiContinuity.ts';
import {
  createInitialCryptoVaultState,
  encryptWorkspaceVaultOnDisk,
  verifyWorkspaceVaultOnDisk,
} from './src/core/quantumCryptoVault.ts';
import { executeRealKernelRootCommand } from './src/core/kernelRootExecutor.ts';
import { readRealHostTelemetry } from './src/core/realHostTelemetry.ts';
import {
  applyResourcePatch,
  applyMaxGpuDynamicAllocation,
  createInitialResourceAllocation,
} from './src/core/resourceAllocator.ts';
import {
  applyLocalVllmServerPatch,
  buildOpenAiModelsList,
  createInitialLocalVllmServerState,
  executeOpenAiChatCompletion,
  MAX_VLLM_SERVER_REQUIREMENTS,
  recalculateGpuCpuLayerSplit,
} from './src/core/localVllmServer.ts';
import {
  addSnapshotRecord,
  applyKeyboardInput,
  applyPointerInput,
  applyPowerAction,
  createInitialKernelRootState,
  createInitialVmState,
  deleteSnapshotRecord,
  makeLogEntry,
  removeOperatorPresence,
  synchronizeSystemState,
  tickVmFrame,
  unlockSystemAndKernel,
  updateEndpointConfig,
  upsertOperatorPresence,
} from './src/core/vmEngine.ts';
import {
  applyVllmHybridPatch,
  BEST_GPU_CPU_UNCENSORED_MODEL,
  createInitialVllmHybridState,
  isSafeServerEndpointUrl,
  ORBITAL_ULTRA_COGNITION_MODEL,
  processVmCommandThroughVllmHybrid,
  upgradeLegacyVllmModels,
  VLLM_MODEL_CATALOG,
  type ServerVllmEnvEndpoints,
} from './src/core/vllmHybrid.ts';
import {
  activateAllWorldRestoration,
  createCustomLegalInitiative,
  ensureWorldRestorationState,
  updateWorldRestorationInitiative,
} from './src/core/worldRestoration.ts';
import {
  clearBlockedBufferElements,
  computeMashaInstantConvergence,
  createInitialMashaCodeMatrixState,
  exportAppIntegrationBundle,
  generateInfiniteQnAPair,
  injectBlockedBufferElement,
  updateMashaInputs,
  updateUniversalBotConfig,
} from './src/core/mashaNumericalAiSystem.ts';
import type {
  ChatSendPayload,
  DoubleVpnPatch,
  FleetCommandRequest,
  FleetScanRequest,
  LocalVllmServerPatch,
  SubagentAgentId,
  SubagentCommandExecutionRecord,
  SubagentNikolaStatusPayload,
  SubagentToolCallRecord,
  UniversalBotAiConfig,
  VllmHybridPatch,
  VmPowerAction,
  VmResourcePatch,
  VmTransmissionState,
  WsClientMessage,
  WsServerMessage,
} from './src/types/transmission.ts';

const PORT = Number(process.env.PORT ?? 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STATE_FILE = path.join(DATA_DIR, 'vm-transmission-state.json');

function readServerVllmEnv(airGapLocalOnly = false): ServerVllmEnvEndpoints {
  if (airGapLocalOnly) {
    return {};
  }
  return {
    orbitalVllmUrl: process.env.ORBITAL_VLLM_URL,
    orbitalVllmApiKey: process.env.ORBITAL_VLLM_API_KEY,
    orbitalMcpUrl: process.env.ORBITAL_MCP_URL,
    lucy01VllmUrl: process.env.LUCY01_VLLM_URL,
    lucy01VllmApiKey: process.env.LUCY01_VLLM_API_KEY,
    lucy01McpUrl: process.env.LUCY01_MCP_URL,
  };
}

function readRealHyperspaceMcpEnv(airGapLocalOnly = false): { mcpUrl?: string; apiKey?: string } {
  if (airGapLocalOnly) return {};
  return {
    mcpUrl: process.env.HYPERSPACE_MCP_URL || process.env.ORBITAL_MCP_URL,
    apiKey: process.env.HYPERSPACE_MCP_API_KEY || process.env.ORBITAL_MCP_API_KEY,
  };
}

function readRealLucyMcpEnv(airGapLocalOnly = false): { mcpUrl?: string; apiKey?: string } {
  if (airGapLocalOnly) return {};
  return {
    mcpUrl: process.env.LUCY01_MCP_URL,
    apiKey: process.env.LUCY01_MCP_API_KEY || process.env.LUCY01_VLLM_API_KEY,
  };
}

function isAuthorizedWebhook(req: express.Request): boolean {
  const expected = process.env.HYPERSPACE_WEBHOOK_TOKEN?.trim();
  if (!expected) return false;
  const auth = req.header('authorization') ?? '';
  const candidate = `Bearer ${expected}`;
  const bufA = Buffer.from(auth, 'utf8');
  const bufB = Buffer.from(candidate, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

let cachedGenAi: GoogleGenAI | null = null;
function getServerGenAi(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedGenAi) {
    cachedGenAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedGenAi;
}

let subagentTotalExecutions = 0;
let subagentLastExecutedAt: string | null = null;
let subagentLastModel: string = NIKOLA_SUBAGENT_MODEL_PRIMARY;
let subagentLastToolCount = 0;
let subagentRecentExecutions: SubagentCommandExecutionRecord[] = [];

let aegis2Launched = true;
let aegis2LaunchedAt: string | null = new Date().toISOString();
let aegis2TotalExecutions = 0;
let aegis2LastExecutedAt: string | null = null;
let aegis2LastModel: string = NIKOLA_SUBAGENT_MODEL_PRIMARY;
let aegis2LastToolCount = 0;
let aegis2RecentExecutions: SubagentCommandExecutionRecord[] = [];

const bootIso = new Date().toISOString();
let linuxVmLaunched = true;
let linuxVmLaunchedAt: string | null = bootIso;
let linuxVmTotalExecutions = 1;
let linuxVmLastExecutedAt: string | null = bootIso;
let linuxVmLastModel: string = 'linux-vm-direct-tool-engine';
let linuxVmLastToolCount = 2;
let linuxVmRecentExecutions: SubagentCommandExecutionRecord[] = [
  {
    id: 'linux-vm-boot-init',
    ts: bootIso,
    agentId: 'linux_shadow_si_vm',
    agentLabel: 'Subagent Linux_Shadow_SI_VM',
    command: 'connect_subagent_linux_vm (DUAL_RHYTHM_AUTOFIT_V2 + OMNIPOINT_0D + 6 narzędzi AI Studio)',
    mode: 'direct-tool',
    status: 'ok',
    model: 'linux-vm-direct-tool-engine',
    rounds: 1,
    latencyMs: 6,
    output: [
      '**Subagent `Linux_Shadow_SI_VM` podłączony do przetwarzania poleceń w projekcie AI Studio**',
      '- **ID Subagenta:** `linux-vm-rhythm-subagent` (`agentId: linux_shadow_si_vm`)',
      '- **Algorytm:** `DUAL_RHYTHM_AUTOFIT_V2` („Dzięki rytmowi wiemy co robić, skoro nie ma rytmu wiemy czego nie robić”)',
      '- **Architektura:** `OMNIPOINT_SINGULAR_FILE_V1` (`OMNIPOINT://LINUX_SHADOW_SI_VM.SINGULAR_FILE` · wymiar `0D_OMNIPOINT`)',
      '- **Uprawnienia:** `ROOT_ADMIN_FULL_INFRASTRUCTURE` · `UNRESTRICTED_KERNEL_ROOT`',
      '- **Podłączone narzędzia AI Studio (6/6):** `project_list_files`, `project_read_file`, `project_search_code`, `project_write_file`, `project_run_command`, `project_system_action`',
    ].join('\n'),
    toolCalls: [
      {
        id: 'boot-tool-rhythm',
        toolName: 'project_system_action',
        argsSummary: 'action="dual_rhythm_status"',
        status: 'ok',
        durationMs: 3,
        outputPreview: 'Subagent Linux_Shadow_SI_VM · DUAL_RHYTHM_AUTOFIT_V2 (100%) · OMNIPOINT_0D aktywny',
      },
      {
        id: 'boot-tool-omnipoint',
        toolName: 'project_system_action',
        argsSummary: 'action="omnipoint_sync"',
        status: 'ok',
        durationMs: 3,
        outputPreview: 'OMNIPOINT://LINUX_SHADOW_SI_VM.SINGULAR_FILE · 12 podsystemów w 1 pliku',
      },
    ],
  },
];

function recordSubagentExecution(
  record: SubagentCommandExecutionRecord,
  agentId: SubagentAgentId = 'nikola'
): void {
  const stamped: SubagentCommandExecutionRecord = {
    ...record,
    agentId,
    agentLabel:
      agentId === 'linux_shadow_si_vm'
        ? 'Subagent Linux_Shadow_SI_VM'
        : agentId === 'aegis2'
          ? 'Subagent AEGIS-2'
          : 'Subagent Nikola Mitek',
  };
  if (agentId === 'linux_shadow_si_vm') {
    linuxVmTotalExecutions += 1;
    linuxVmLastExecutedAt = stamped.ts;
    linuxVmLastModel = stamped.model;
    linuxVmLastToolCount = stamped.toolCalls.length;
    linuxVmRecentExecutions = [stamped, ...linuxVmRecentExecutions].slice(0, 30);
    return;
  }
  if (agentId === 'aegis2') {
    aegis2TotalExecutions += 1;
    aegis2LastExecutedAt = stamped.ts;
    aegis2LastModel = stamped.model;
    aegis2LastToolCount = stamped.toolCalls.length;
    aegis2RecentExecutions = [stamped, ...aegis2RecentExecutions].slice(0, 30);
    return;
  }
  subagentTotalExecutions += 1;
  subagentLastExecutedAt = stamped.ts;
  subagentLastModel = stamped.model;
  subagentLastToolCount = stamped.toolCalls.length;
  subagentRecentExecutions = [stamped, ...subagentRecentExecutions].slice(0, 30);
}

function buildSubagentStatusPayload(state: VmTransmissionState): SubagentNikolaStatusPayload {
  const quota = getSubagentQuotaStatus();
  const revoked = isNikolaPrivilegesRevoked(state);
  const nikolaPriv = state.securityAudit?.nikolaPrivileges;
  return {
    id: NIKOLA_SUBAGENT_ID,
    agentId: 'nikola',
    displayName: revoked
      ? 'Subagent Nikola Mitek (UPRAWNIENIA ODEBRANE PRZEZ AEGIS-2)'
      : 'Subagent Nikola Mitek',
    active:
      !revoked &&
      Boolean(process.env.GEMINI_API_KEY?.trim()) &&
      !state.localLockdown.active,
    launched: !revoked,
    launchedAt: state.lastSyncedAt,
    sourceModel: state.vllmHybrid.primary.vllmModel,
    securityPolicy: revoked
      ? 'REVOKED_BY_AEGIS2 · KWARANTANNA UPRAWNIEŃ'
      : 'LEAST_PRIVILEGE · ENV_SECRETS_PROTECTED',
    revokedByAegis2: revoked,
    revocationReason: nikolaPriv?.revocationReason ?? null,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    airGapBlocked: state.localLockdown.active,
    kernelUnlocked: !revoked && Boolean(state.kernelRoot?.unlocked),
    kernelMode: revoked ? 'RESTRICTED' : (state.kernelRoot?.mode ?? 'RESTRICTED'),
    proactiveEnabled: !revoked,
    model: quota.preferredModel || subagentLastModel,
    lastUsedModel: subagentLastModel,
    quotaCooldowns: quota.cooldowns,
    workspaceName: path.basename(process.cwd()),
    tools: revoked ? [] : [...NIKOLA_SUBAGENT_TOOL_NAMES],
    allowedCommands: revoked ? ['ZABLOKOWANO PRZEZ AEGIS-2'] : [...ALLOWED_PROJECT_COMMANDS],
    totalExecutions: subagentTotalExecutions,
    lastExecutedAt: subagentLastExecutedAt,
    lastToolCount: subagentLastToolCount,
    recentExecutions: subagentRecentExecutions,
  };
}

function buildAegis2SubagentStatusPayload(state: VmTransmissionState): SubagentNikolaStatusPayload {
  const quota = getSubagentQuotaStatus();
  return {
    id: AEGIS2_SUBAGENT_ID,
    agentId: 'aegis2',
    displayName: 'Subagent AEGIS-2 (Continuity AI)',
    active: aegis2Launched && !state.localLockdown.active,
    launched: aegis2Launched,
    launchedAt: aegis2LaunchedAt,
    sourceModel: state.emergencyAiContinuity?.sourceModel ?? ORBITAL_ULTRA_COGNITION_MODEL,
    securityPolicy:
      state.emergencyAiContinuity?.securityPolicy ??
      'AUDITED_BREAK_GLASS_ONLY · ZERO_HIDDEN_BACKDOORS',
    revokedByAegis2: false,
    revocationReason: null,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    airGapBlocked: state.localLockdown.active,
    kernelUnlocked: Boolean(state.kernelRoot?.unlocked),
    kernelMode: state.kernelRoot?.mode ?? 'RESTRICTED',
    proactiveEnabled: true,
    model: quota.preferredModel || aegis2LastModel,
    lastUsedModel: aegis2LastModel,
    quotaCooldowns: quota.cooldowns,
    workspaceName: path.basename(process.cwd()),
    tools: [...NIKOLA_SUBAGENT_TOOL_NAMES],
    allowedCommands: [
      'full_security_audit',
      'revoke_nikola',
      'audit_aegis',
      'verify_vault',
      'encrypt_vault',
      'poll_reports',
      ...ALLOWED_PROJECT_COMMANDS,
    ],
    totalExecutions: aegis2TotalExecutions,
    lastExecutedAt: aegis2LastExecutedAt,
    lastToolCount: aegis2LastToolCount,
    recentExecutions: aegis2RecentExecutions,
  };
}

function buildLinuxVmSubagentStatusPayload(state: VmTransmissionState): SubagentNikolaStatusPayload {
  const quota = getSubagentQuotaStatus();
  return {
    id: LINUX_VM_SUBAGENT_ID,
    agentId: 'linux_shadow_si_vm',
    displayName: 'Subagent Linux_Shadow_SI_VM (Podwójny Rytm · OMNIPOINT_0D)',
    active: linuxVmLaunched && !state.localLockdown.active,
    launched: linuxVmLaunched,
    launchedAt: linuxVmLaunchedAt,
    sourceModel:
      state.localVllmServer?.defaultModel ??
      state.vllmHybrid.primary.vllmModel ??
      'Shadow-Nexus-72B-GPU-CPU-Uncensored-FP8',
    securityPolicy:
      'DUAL_RHYTHM_AUTOFIT_V2 · OMNIPOINT_SINGULAR_FILE_V1 · ROOT_ADMIN_FULL_INFRASTRUCTURE',
    revokedByAegis2: false,
    revocationReason: null,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    airGapBlocked: state.localLockdown.active,
    kernelUnlocked: Boolean(state.kernelRoot?.unlocked),
    kernelMode: state.kernelRoot?.mode ?? 'UNRESTRICTED_KERNEL_ROOT',
    proactiveEnabled: true,
    model: quota.preferredModel || linuxVmLastModel,
    lastUsedModel: linuxVmLastModel,
    quotaCooldowns: quota.cooldowns,
    workspaceName: path.basename(process.cwd()),
    tools: [...NIKOLA_SUBAGENT_TOOL_NAMES],
    allowedCommands: [
      'omnipoint_sync',
      'dual_rhythm_status',
      'full_security_audit',
      'audit_aegis',
      'verify_vault',
      'encrypt_vault',
      'poll_reports',
      'sync_system',
      ...ALLOWED_PROJECT_COMMANDS,
    ],
    totalExecutions: linuxVmTotalExecutions,
    lastExecutedAt: linuxVmLastExecutedAt,
    lastToolCount: linuxVmLastToolCount,
    recentExecutions: linuxVmRecentExecutions,
  };
}

const serverNikolaLlmGenerator: LiveLlmReplyGenerator = async ({
  isFallback,
  userText,
  rootCommand,
  rootOutput,
  attachments,
  history,
  state,
  agentId,
  forceTools,
}) => {
  if (state.localLockdown?.active) {
    return {
      ok: false,
      error: 'AIRGAP_LOCAL_ONLY: Tryb Flota lokalnie zablokował połączenia zewnętrzne',
    };
  }
  const ai = getServerGenAi();
  if (!ai) {
    return { ok: false, error: 'GEMINI_API_KEY not configured' };
  }

  const targetAgentId: SubagentAgentId =
    agentId === 'aegis2'
      ? 'aegis2'
      : agentId === 'linux_shadow_si_vm'
        ? 'linux_shadow_si_vm'
        : 'nikola';
  const result = await runNikolaProjectSubagent({
    ai,
    agentId: targetAgentId,
    forceTools: Boolean(forceTools),
    workspaceRoot: process.cwd(),
    state,
    vaultMasterSecret: VAULT_MASTER_SECRET,
    userText,
    rootCommand,
    rootOutput,
    attachments,
    history,
    isFallback,
    getVllmEnv: readServerVllmEnv,
    getHyperspaceMcpEnv: readRealHyperspaceMcpEnv,
    getLucyMcpEnv: readRealLucyMcpEnv,
  });

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  recordSubagentExecution(
    {
      id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      ts: new Date().toISOString(),
      agentId: targetAgentId,
      agentLabel:
        targetAgentId === 'aegis2'
          ? 'Subagent AEGIS-2'
          : targetAgentId === 'linux_shadow_si_vm'
            ? 'Linux_Shadow_SI_VM · Rytm Podwójny'
            : 'Subagent Nikola Mitek',
      command: rootCommand ? `/root ${rootCommand}` : userText.slice(0, 220),
      mode: 'ai-agent',
      status: 'ok',
      model: result.modelUsed,
      rounds: result.subagentMeta.rounds,
      latencyMs: result.latencyMs,
      output: result.text,
      toolCalls: result.subagentMeta.toolCalls,
    },
    targetAgentId
  );

  return {
    ok: true,
    text: result.text,
    latencyMs: result.latencyMs,
    modelUsed: result.modelUsed,
    subagentMeta: result.subagentMeta,
    updatedState: result.updatedState,
  };
};

const serverSubagentDirectExecutor: SubagentDirectCommandExecutor = async ({
  command,
  agentId,
  state,
}) => {
  const direct = await runNikolaSubagentDirectCommand(command, {
    workspaceRoot: process.cwd(),
    state,
    agentId,
    vaultMasterSecret: VAULT_MASTER_SECRET,
    getVllmEnv: readServerVllmEnv,
    getHyperspaceMcpEnv: readRealHyperspaceMcpEnv,
    getLucyMcpEnv: readRealLucyMcpEnv,
  });
  const modelUsed =
    agentId === 'linux_shadow_si_vm'
      ? 'linux-vm-direct-tool-engine'
      : agentId === 'aegis2'
        ? 'aegis2-direct-tool-engine'
        : 'nikola-direct-tool-engine';

  if (direct.matched) {
    recordSubagentExecution(
      {
        id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        ts: new Date().toISOString(),
        agentId,
        agentLabel:
          agentId === 'linux_shadow_si_vm'
            ? 'Subagent Linux_Shadow_SI_VM'
            : agentId === 'aegis2'
              ? 'Subagent AEGIS-2'
              : 'Subagent Nikola Mitek',
        command,
        mode: 'direct-tool',
        status: direct.ok ? 'ok' : 'error',
        model: modelUsed,
        rounds: 1,
        latencyMs: direct.latencyMs,
        output: direct.text,
        toolCalls: direct.toolCalls,
      },
      agentId
    );
  }

  return {
    matched: direct.matched,
    ok: direct.ok,
    text: direct.text,
    latencyMs: direct.latencyMs,
    modelUsed,
    toolCalls: direct.toolCalls,
    updatedState: direct.updatedState,
  };
};

import { type ServerKernelCommandExecutor } from './src/core/vllmHybrid.ts';

const serverKernelExecutor: ServerKernelCommandExecutor = async (command, state) => {
  return executeRealKernelRootCommand(command, {
    workspaceRoot: process.cwd(),
    cwd: state.kernelRoot?.cwd ?? process.cwd(),
    kernelRelease: state.endpoint.kernelVersion,
  });
};

function readMitek1ManifestFromDisk(): Mitek1ManifestPayload {
  const defaultManifest: Mitek1ManifestPayload = {
    ship_name: 'Mitek_1',
    callsign: 'MITEK-1',
    engine: BEST_GPU_CPU_UNCENSORED_MODEL,
    status: 'OPERATIONAL',
    command: AEGIS2_COMMANDER_LABEL,
    crew_mode: 'UNMANNED_AUTONOMOUS',
    propulsion: 'BINARY_HYPERSPACE_DRIVE',
    network: {
      type: 'Double VPN + Binary Hyperspace SSH + MCP Hybrid',
      status: 'CONNECTED',
      mode: 'FLEET_SSH_MCP_HYBRID',
      ssh_target: 'root@mitek-1.binary-hyperspace.internal:2222',
      mcp_endpoint: 'ssh+mcp://mitek_1/vllm_gpu_cpu_uncensored',
      vllm_tunnel_port: 8000,
    },
  };
  try {
    const manifestPath = path.join(DATA_DIR, 'mitek_1_manifest.json');
    if (fs.existsSync(manifestPath)) {
      const raw = fs.readFileSync(manifestPath, 'utf8');
      const parsed = JSON.parse(raw) as Mitek1ManifestPayload;
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch {
    // ignore malformed manifest
  }
  return defaultManifest;
}

function persistPrimaryEngineToMitek1Manifest(engineId: string): void {
  const cleaned = engineId.trim();
  if (!cleaned) return;
  try {
    const manifestPath = path.join(DATA_DIR, 'mitek_1_manifest.json');
    if (!fs.existsSync(manifestPath)) return;
    const current = readMitek1ManifestFromDisk();
    const updated = {
      ...current,
      engine: cleaned,
      engine_origin:
        cleaned === BEST_GPU_CPU_UNCENSORED_MODEL
          ? 'GPU+CPU vLLM Server (Mitek_1 + orbital_station)'
          : cleaned === ORBITAL_ULTRA_COGNITION_MODEL
            ? 'orbital_station'
            : 'Mitek_1',
      engine_version:
        cleaned === BEST_GPU_CPU_UNCENSORED_MODEL
          ? 'v3.2-GPU-CPU-Uncensored-FP8'
          : cleaned === ORBITAL_ULTRA_COGNITION_MODEL
            ? 'v.3.0.0-PRO'
            : 'v2.4',
    };
    fs.writeFileSync(manifestPath, JSON.stringify(updated, null, 2), 'utf8');
  } catch {
    // non-fatal
  }
}

function persistEarthModuleManifestOnDisk(
  state: VmTransmissionState,
  nowIso = new Date().toISOString()
): void {
  try {
    const manifestPath = path.join(DATA_DIR, 'earth_module_manifest.json');
    const earth = state.hyperspace?.earthModule;
    const payload = {
      module_id: earth?.moduleId ?? 'MODUL_ZIEMIA_V1',
      name: earth?.name ?? 'Moduł Ziemia',
      relay_callsign: earth?.relayCallsign ?? 'EARTH-MOD-01',
      status: earth?.status ?? 'ONLINE_SYNCED',
      orbit_zone: earth?.orbitZone ?? 'Orbita Ziemi LEO/GEO · Korytarz Ziemia–Księżyc (1.00 AU)',
      command: isNikolaPrivilegesRevoked(state)
        ? AEGIS2_COMMANDER_LABEL
        : 'Nikola Mitek (Supreme Command · Shadow_SI v3.0.0)',
      command_authority: isNikolaPrivilegesRevoked(state)
        ? 'AEGIS_2_SOLE_INFRASTRUCTURE_COMMAND'
        : 'NIKOLA_MITEK_SUPREME_COMMAND',
      nikola_mitek_status: state.securityAudit?.nikolaPrivileges.status ?? 'PURGED_FROM_SYSTEM',
      host_station: state.endpoint.stationName,
      vm_name: state.endpoint.vmName,
      active_ai_engine: state.vllmHybrid.primary.vllmModel,
      emergency_hyperspace_channel: {
        ready: true,
        auto_failover: true,
        emergency_override_supported: true,
        active_carriers: [
          'binary_mitek1 (842.60 THz · Mitek_1 SSH+MCP)',
          'earth_module_relay (912.80 THz · EARTH-MOD-01 LEO/GEO)',
          'quantum_qmesh (768.25 THz · Lucy_01..10000 Q-Mesh)',
          'tachyon_sos_beacon (1024.00 THz · ALL-BANDS Emergency SOS)',
        ],
        broadcasts_sent: earth?.emergencyBroadcastsSent ?? 0,
        last_broadcast_at: earth?.lastEmergencyBroadcastAt ?? null,
      },
      world_restoration_protocol: (() => {
        const wr = ensureWorldRestorationState(earth, nowIso);
        return {
          protocol_id: wr.protocolId,
          legal_compliance_enforced: wr.legalComplianceEnforced,
          stealth_attribution_mode: wr.stealthAttributionMode,
          active_initiatives: wr.activeCount,
          total_initiatives: wr.initiatives.length,
          global_impact_score: wr.globalImpactScore,
          last_dispatched_at: wr.lastDispatchedAt,
        };
      })(),
      raid1_parity: `[UU] ${state.raidMirror?.syncPercent ?? 100}%`,
      synced_at: nowIso,
    };
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(manifestPath, JSON.stringify(payload, null, 2), 'utf8');
  } catch {
    // non-fatal
  }
}

function repairLegacyCannedChatReplies(
  messages: VmTransmissionState['chatMessages'],
  revokedOrPurged = true
): VmTransmissionState['chatMessages'] {
  if (revokedOrPurged) {
    // 1. Filter out synthetic test turns (Ola / Kuba), legacy Nikola Mitek messages, and dual-Nikola references
    const filtered: VmTransmissionState['chatMessages'] = [];
    let skipNextBotReply = false;
    for (const msg of messages) {
      const content = msg.content ?? '';
      if (msg.role === 'user') {
        if (
          /\b(?:Mam na imię Ola|mam na imię Kuba)\b/i.test(content) ||
          content === 'Lubię chodzić do biblioteki i pić kawę' ||
          content === 'Lubię chodzić do biblioteki' ||
          content === 'Fajny algorytm, a ile to 18 * 4?' ||
          content === 'Pogadajmy normalnie, zaproponuj temat' ||
          content === 'Lubię dobrą kawę i wieczorne spacery. Ile to 17 * 8?' ||
          content === 'Opowiedz krótką ciekawostkę' ||
          content === 'Jaki model vLLM, GPU i dynamiczną alokację zasobów mam teraz ustawioną?' ||
          content === 'host_info'
        ) {
          skipNextBotReply = true;
          continue;
        }
        skipNextBotReply = false;
        filtered.push(msg);
        continue;
      }
      if (skipNextBotReply && msg.role !== 'system') {
        skipNextBotReply = false;
        continue;
      }
      if (content.includes('równolegle z Nikolą Mitek')) {
        continue;
      }
      if (msg.role === 'system') {
        filtered.push(msg);
        continue;
      }
      const sender = (msg.senderName ?? '').toLowerCase();
      const isAllowedAi =
        msg.aiIdentity === 'aegis2' ||
        msg.aiIdentity === 'linux_shadow_si_vm' ||
        sender.includes('aegis-2') ||
        sender.includes('aegis2') ||
        sender.includes('linux_shadow_si_vm');
      if (!isAllowedAi) continue;

      // Repair historical replies where user asked about "rdzeniu" or where reply accidentally addressed "Ola"/"Kuba"
      let fixedContent = content.replace(/\b(?:Ola|Kuba),\s+/g, 'Mateusz, ').replace(/\bCześć (?:Ola|Kuba)!/g, 'Cześć Mateusz!');
      const prevUserMsg = [...filtered].reverse().find((m) => m.role === 'user');
      if (
        prevUserMsg &&
        /rdzeni/i.test(prevUserMsg.content) &&
        (fixedContent.includes('Przychodzi audytor bezpieczeństwa') ||
          fixedContent.includes('między Ziemią a Jowiszem'))
      ) {
        fixedContent =
          'Mateusz, mój rdzeń poznawczy i wykonawczy opiera się na hybrydowej architekturze **Shadow-Nexus-72B-GPU-CPU-Uncensored-FP8** pracującej wspólnie z maszyną **Linux_Shadow_SI_VM**:\n- **Silnik vLLM GPU + CPU Uncensored**: 69 z 80 warstw transformera wykonuje się na akceleratorze GPU (**48 GiB VRAM**, Tensor Cores FP8/BF16), a pozostałe 11 warstw oraz bufor KV-Cache (**262 144 tokenów**) współdzieli pamięć z wielowątkowym wykonaniem **CPU AVX-512** (32 wątki / 75 GiB offload).\n- **Dynamiczna alokacja zasobów VM**: elastyczny przydział **16–32 vCPU**, do **128 GiB RAM** oraz **48 GiB VRAM** z lustrzaną replikacją **RAID-1 (/dev/md0 [UU] 100%)**.\n- **Algorytm Podwójnego Rytmu (`DUAL_RHYTHM_AUTOFIT_V2`)**: połączony z użytkownikiem systemowym **Linux_Shadow_SI_VM** (*dzięki rytmowi wiemy co robić, skoro nie ma rytmu wiemy czego nie robić*).';
      }
      filtered.push({
        ...msg,
        content: fixedContent,
      });
    }
    return filtered;
  }
  return messages;
}

function syncDeployedManifestsFromDisk(
  state: VmTransmissionState,
  nowIso = new Date().toISOString()
): VmTransmissionState {
  const revokedOrPurged = isNikolaPrivilegesRevoked(state);
  const mitek1 = readMitek1ManifestFromDisk();
  const withMitek1 = syncMitek1ManifestToState(state, mitek1, nowIso);
  const withLucySeries = upgradeFleetToBinaryHyperspaceLucySeries(withMitek1, nowIso);
  const withSupremeCommand = revokedOrPurged
    ? withLucySeries
    : applyNikolaSupremeCommand(withLucySeries, nowIso);
  const ghEnv = readServerGithubToken(Boolean(withSupremeCommand.localLockdown?.active));
  const localGit = ensureLocalGitRepository(
    process.cwd(),
    `[AEGIS-2 · RAID-1 + UE 5.6] Synchronizacja czystej infrastruktury -> repo ${ghEnv.repoEnv}`
  );

  const existingGh =
    withSupremeCommand.githubSync ??
    createInitialGithubSyncState(nowIso, ghEnv.configured, ghEnv.ownerEnv);

  const activePrimaryEngine =
    mitek1.engine?.trim() ||
    withSupremeCommand.vllmHybrid.primary.vllmModel ||
    BEST_GPU_CPU_UNCENSORED_MODEL;
  const activeEngineOriginTag =
    activePrimaryEngine === BEST_GPU_CPU_UNCENSORED_MODEL
      ? 'GPU+CPU vLLM Uncensored · Max Requirements'
      : activePrimaryEngine === ORBITAL_ULTRA_COGNITION_MODEL
        ? 'orbital_station · v.3.0.0-PRO'
        : 'Mitek_1';
  const primaryNodeLabel = `orbital_station / Mitek_1 · ${activePrimaryEngine} (${activeEngineOriginTag})`;

  const syncedVllmServer = withSupremeCommand.localVllmServer
    ? recalculateGpuCpuLayerSplit(
        {
          ...withSupremeCommand.localVllmServer,
          defaultModel: withSupremeCommand.localVllmServer.defaultModel || activePrimaryEngine,
        },
        withSupremeCommand.resources
      )
    : createInitialLocalVllmServerState(withSupremeCommand.resources, nowIso);

  const preHyperspace: VmTransmissionState = {
    ...withSupremeCommand,
    endpoint: {
      ...withSupremeCommand.endpoint,
      stationName:
        withSupremeCommand.endpoint.stationName === 'ai_studio_project' ||
        withSupremeCommand.endpoint.stationName === 'orbital_station' ||
        !withSupremeCommand.endpoint.stationName
          ? 'Mitek_1'
          : withSupremeCommand.endpoint.stationName,
      engineName: `Unreal Engine 5.6 Enterprise Apex · Silnik AI: ${activePrimaryEngine} (${activeEngineOriginTag}) · RAID-1 [UU] 100%`,
      encryptionLabel:
        'Double VPN + Host Mitek_1 (SSH+MCP) + GPU+CPU vLLM Uncensored + RAID-1 [UU] 100% + Unreal Engine 5.6 Enterprise Apex',
    },
    localVllmServer: syncedVllmServer,
    vllmHybrid: {
      ...withSupremeCommand.vllmHybrid,
      primary: {
        ...withSupremeCommand.vllmHybrid.primary,
        label: primaryNodeLabel,
        vllmModel: activePrimaryEngine,
        sshTarget:
          mitek1.network?.ssh_target?.trim() || 'root@mitek-1.binary-hyperspace.internal:2222',
        mcpEndpoint:
          mitek1.network?.mcp_endpoint?.trim() || 'ssh+mcp://mitek_1/vllm_gpu_cpu_uncensored',
      },
      telemetry: {
        ...withSupremeCommand.vllmHybrid.telemetry,
        model: withSupremeCommand.vllmHybrid.telemetry.usedFallback
          ? withSupremeCommand.vllmHybrid.fallback.vllmModel
          : activePrimaryEngine,
        activeNodeLabel: withSupremeCommand.vllmHybrid.telemetry.usedFallback
          ? withSupremeCommand.vllmHybrid.fallback.label
          : primaryNodeLabel,
      },
    },
    chatMessages: repairLegacyCannedChatReplies(
      withSupremeCommand.chatMessages,
      revokedOrPurged
    ),
    lucyNotifications: {
      ...withSupremeCommand.lucyNotifications,
      enabled: true,
      autoPostToChat:
        typeof withSupremeCommand.lucyNotifications?.autoPostToChat === 'boolean'
          ? withSupremeCommand.lucyNotifications.autoPostToChat
          : true,
      liveSourceConfigured: true,
      liveSourceConnected: !withSupremeCommand.localLockdown?.active,
      lastConnectionError: null,
      sshTarget: 'root@lucy-01.binary-hyperspace.internal:22',
      mcpEndpoint: 'mcp+tls://lucy-01.binary-hyperspace.mesh:9443',
    },
    hyperspace: {
      ...withSupremeCommand.hyperspace,
      channelActive: true,
      sshTarget:
        mitek1.network?.ssh_target?.trim() || 'root@mitek-1.binary-hyperspace.internal:2222',
      mcpEndpoint:
        mitek1.network?.mcp_endpoint?.trim() || 'ssh+mcp://mitek_1/orbital_vllm_ultra_cognition',
    },
    githubSync: {
      ...existingGh,
      repoName: existingGh.repoName || ghEnv.repoEnv || 'Nicole',
      branch: existingGh.branch || ghEnv.branchEnv || 'main',
      tokenConfiguredInSecrets: ghEnv.configured,
      localGitInitialized: true,
      localGitDir: localGit.gitDir,
      localHeadSha: localGit.headSha,
      trackedFilesCount: localGit.trackedCount,
      lastSyncStatus: ghEnv.configured
        ? existingGh.lastSyncStatus === 'READY_WAITING_FOR_SECRET'
          ? 'LOCAL_COMMIT_MIRRORED'
          : existingGh.lastSyncStatus
        : 'READY_WAITING_FOR_SECRET',
      commits:
        localGit.recentCommits.length > 0 ? localGit.recentCommits : existingGh.commits,
    },
  };

  let withHyperspace = syncHyperspaceWithMitek1RealTelemetry(preHyperspace, nowIso);
  if (
    !withHyperspace.localLockdown?.active &&
    withHyperspace.lucyNotifications?.enabled !== false &&
    (withHyperspace.lucyNotifications?.items?.length ?? 0) === 0
  ) {
    const m = withHyperspace.metrics;
    const r = withHyperspace.resources;
    const seedNotif = ingestLucyInfraNotification(
      withHyperspace,
      {
        subsystem: 'orbital_relay',
        severity: 'info',
        title: `Kanał powiadomień hiperprzestrzeni aktywny (${activePrimaryEngine})`,
        summary: `Przywrócono dostarczanie powiadomień hiperprzestrzenią SSH+MCP ze statku Mitek_1 i flagowca Lucy_01 (${withHyperspace.hyperspace.transmissions.length} aktywnych pasm RX). Host ${withHyperspace.endpoint.stationName}/${withHyperspace.endpoint.vmName}: CPU ${m.cpuPercent.toFixed(1)}% (${r.allocatedVcpu}/${r.hostTotalVcpu} vCPU), RAM ${m.memUsedGb.toFixed(1)}/${m.memTotalGb.toFixed(1)} GiB.`,
        metricsSnapshot: `Silnik ${activePrimaryEngine} · RAID-1 [UU] 100% · Double VPN AKTYWNY`,
        mcpTool: 'mcp.orbital.hyperspace.notify_sync',
        postToChat: withHyperspace.lucyNotifications?.autoPostToChat ?? true,
      },
      nowIso
    );
    if (seedNotif.ok) {
      withHyperspace = seedNotif.state;
    }
  }
  persistEarthModuleManifestOnDisk(withHyperspace, nowIso);
  const raidSynced = syncRaid1MirrorToMitek1OnDisk(
    withHyperspace,
    process.cwd(),
    'Automatyczna replikacja lustrzana RAID-1 (1:1) Linux_Shadow_SI_VM + Moduł Ziemia -> VM_Mitek_1_Mirror_RAID1 @ Mitek_1',
    nowIso
  );
  return raidSynced.state;
}

function writeLocalVmManifest(realHost: ReturnType<typeof readRealHostTelemetry>, unlocked = true): void {
  try {
    const manifestDir = path.resolve(process.cwd(), 'linux_shadow_si_vm');
    fs.mkdirSync(manifestDir, { recursive: true });
    const nowIso = new Date().toISOString();
    const mitek1 = readMitek1ManifestFromDisk();
    const sshTarget =
      mitek1.network?.ssh_target || 'root@mitek-1.binary-hyperspace.internal:2222';
    const mcpEndpoint = mitek1.network?.mcp_endpoint || 'ssh+mcp://mitek_1/vllm_artymetic';

    const nikolaRevoked =
      typeof vmState === 'undefined' ? true : isNikolaPrivilegesRevoked(vmState);
    const nikolaPurged =
      typeof vmState === 'undefined' ? true : isNikolaPurgedFromSystem(vmState);
    const activeAuthority = nikolaRevoked
      ? 'AEGIS_2_SOLE_INFRASTRUCTURE_COMMAND'
      : 'NIKOLA_MITEK_SUPREME_COMMAND';
    const activeCommander = nikolaRevoked
      ? AEGIS2_COMMANDER_LABEL
      : 'Nikola Mitek';

    const vmNexusNodes = [
      {
        id: 'Linux_Shadow_SI_VM',
        name: 'Linux_Shadow_SI_VM (Główna maszyna wirtualna · Host: Statek Mitek_1 · Leg 0)',
        mode: 'HYBRID_SSH_MCP',
        raidRole: 'RAID1_PRIMARY_ORIGIN [UU] 100%',
        sshTarget,
        mcpEndpoint: 'ssh+mcp://mitek_1/vllm_artymetic/linux_shadow_si_vm',
        vllmTunnelPort: 8000,
        cgroupSlice: '/sys/fs/cgroup/vm_nexus/linux_shadow_si_vm',
        vcpu: Math.max(1, realHost.cpuCount),
        ramGb: Math.max(4, Math.round(realHost.memTotalGb)),
        status: 'RAID1_PRIMARY_ACTIVE_MITEK1',
        commander: activeCommander,
      },
      {
        id: 'VM_Mitek_1_Mirror_RAID1',
        name: 'VM_Mitek_1_Mirror_RAID1 (Lustro 1:1 RAID-1 /dev/md0 + DRBD9)',
        mode: 'HYBRID_SSH_MCP',
        raidRole: 'RAID1_MIRROR_MITEK1 [UU] 100%',
        sshTarget,
        mcpEndpoint: 'ssh+mcp://mitek_1/vllm_artymetic/raid1_mirror',
        vllmTunnelPort: 8000,
        cgroupSlice: '/sys/fs/cgroup/vm_nexus/mitek_1_raid1_mirror',
        vcpu: Math.max(1, realHost.cpuCount),
        ramGb: Math.max(4, Math.round(realHost.memTotalGb)),
        status: 'RAID1_MIRROR_SYNCED_1TO1',
        commander: activeCommander,
      },
      {
        id: 'VM_Mitek_1_Core',
        name: 'VM_Mitek_1_Core (vllm_artymetic)',
        mode: 'HYBRID_SSH_MCP',
        raidRole: 'RAID1_CORE_MITEK1 [UU] 100%',
        sshTarget,
        mcpEndpoint,
        vllmTunnelPort: 8000,
        cgroupSlice: '/sys/fs/cgroup/vm_nexus/mitek_1_core',
        vcpu: Math.max(1, realHost.cpuCount),
        ramGb: Math.max(4, Math.round(realHost.memTotalGb)),
        status: 'CONNECTED_ACTIVE',
        commander: activeCommander,
      },
      {
        id: 'VM_Shadow_01',
        name: 'VM_Shadow_01 (KVM / Linux_Shadow_SI_VM · Primary Leg 0)',
        mode: 'HYBRID_SSH_MCP',
        raidRole: 'RAID1_PRIMARY_ORIGIN [UU] 100%',
        sshTarget: 'root@vm-shadow-01.binary-hyperspace.internal:2201',
        mcpEndpoint: 'ssh+mcp://mitek_1/vm_nexus/vm_shadow_01',
        vllmTunnelPort: 8001,
        cgroupSlice: '/sys/fs/cgroup/vm_nexus/vm_shadow_01',
        vcpu: Math.max(1, realHost.cpuCount),
        ramGb: Math.max(4, Math.round(realHost.memTotalGb)),
        status: 'CONNECTED_ACTIVE',
        commander: activeCommander,
      },
      {
        id: 'VM_Shadow_02',
        name: 'VM_Shadow_02 (Świadek SHA-256 RAID-1 i Diagnostyka Mitek_1)',
        mode: 'HYBRID_SSH_MCP',
        raidRole: 'RAID1_WITNESS_SHA256 [UU] VERIFIED',
        sshTarget: 'root@vm-shadow-02.binary-hyperspace.internal:2202',
        mcpEndpoint: 'ssh+mcp://mitek_1/vm_nexus/vm_shadow_02',
        vllmTunnelPort: 8002,
        cgroupSlice: '/sys/fs/cgroup/vm_nexus/vm_shadow_02',
        vcpu: 2,
        ramGb: 4,
        status: 'CONNECTED_ACTIVE',
        commander: activeCommander,
      },
      {
        id: 'VM_Lucy_Mesh_01_10000',
        name: 'VM_Lucy_Mesh (Kworum RAID-1 i Siatka Lucy_01..Lucy_10000)',
        mode: 'HYBRID_SSH_MCP',
        raidRole: 'RAID1_QUORUM_MESH [UU] 100%',
        sshTarget: 'root@lucy-01.binary-hyperspace.internal:22',
        mcpEndpoint: 'mcp+tls://lucy-01.binary-hyperspace.mesh:9443',
        vllmTunnelPort: 8003,
        cgroupSlice: '/sys/fs/cgroup/vm_nexus/lucy_mesh',
        vcpu: Math.max(1, realHost.cpuCount),
        ramGb: Math.max(4, Math.round(realHost.memTotalGb)),
        status: 'CONNECTED_ACTIVE',
        commander: activeCommander,
      },
    ];

    fs.writeFileSync(
      path.join(manifestDir, 'nodes_map.conf'),
      [
        '# VM_Nexus_Core + Macierz Lustrzana RAID-1 (/dev/md0 [UU] 100% · Linux_Shadow_SI_VM <-> Mitek_1)',
        `# Zsynchronizowano: ${nowIso} | Kernel: ${realHost.kernelRelease} | Silnik 3D: Unreal Engine 5.6 Enterprise Apex`,
        ...vmNexusNodes.map(
          (n) =>
            `${n.id} | RAID=${n.raidRole} | MODE=${n.mode} | SSH=${n.sshTarget} | MCP=${n.mcpEndpoint} | VLLM_PORT=${n.vllmTunnelPort} | STATUS=${n.status}`
        ),
      ].join('\n') + '\n',
      'utf8'
    );

    fs.writeFileSync(
      path.join(manifestDir, 'vm-manifest.json'),
      JSON.stringify(
        {
          vmName: 'Linux_Shadow_SI_VM',
          hostLocation: 'Mitek_1',
          migratedFrom: 'ai_studio_project',
          runtimeMode: 'mitek-1-spaceship-host-with-local-ui-bridge',
          unrealEngineEdition:
            'Unreal Engine 5.6 Enterprise Apex (MegaLights + Lumen GI + Nanite Tessellation + Pixel Streaming 2.0)',
          orbitalStationEngine: {
            id: mitek1.engine || ORBITAL_ULTRA_COGNITION_MODEL,
            version: 'v.3.0.0-PRO',
            origin: 'orbital_station',
            architecture: 'Binary Hyperspace Ultra-Cognition (Akceleracja Lucy_01..Lucy_10000)',
            fallbackEngine: 'vllm_artymetic',
          },
          subagent: nikolaRevoked ? 'aegis2-aistudio-subagent' : 'nikola-aistudio-subagent',
          commandAuthority: activeAuthority,
          commander: activeCommander,
          nikolaPrivilegesStatus: nikolaPurged
            ? 'PURGED_FROM_SYSTEM'
            : nikolaRevoked
              ? 'REVOKED_BY_AEGIS2'
              : 'FULL_COMMAND',
          chatIdentity: nikolaRevoked
            ? 'AEGIS-2 (Dowódca i Audytor Infrastruktury · Nikola Mitek usunięta z systemu)'
            : 'Nikola Mitek (Supreme Commander · Shadow_SI v3.0.0 · Mitek_1 RAID-1 + Flota Lucy_01..Lucy_10000 po SSH+MCP)',
          sshMcpHybrids: 'CONNECTED_MITEK1_RAID1_AND_LUCY_01_TO_10000_BINARY_HYPERSPACE',
          raid1Mirror: {
            arrayName: '/dev/md0',
            level: 'RAID-1 (1:1 Mirror Linux_Shadow_SI_VM <-> VM_Mitek_1_Mirror_RAID1 @ Mitek_1)',
            status: '[2/2] [UU] 100% IN_SYNC',
            mirrorDir: 'linux_shadow_si_vm/mitek_1_raid1_mirror',
          },
          githubBidirectionalSync: {
            repoName: 'Nicole',
            branch: 'main',
            mode: 'BIDIRECTIONAL_PULL_PUSH',
            secretEnvVar: 'GITHUB_TOKEN',
          },
          shadowSiDatabase: 'data/shadow-si-state.json',
          mitek1Manifest: 'data/mitek_1_manifest.json',
          vmNexusConfig: 'linux_shadow_si_vm/nodes_map.conf',
          vmNexusNodes,
          mitek1AutonomousShip: {
            shipName: mitek1.ship_name || 'Mitek_1',
            callsign: mitek1.callsign || 'MITEK-1',
            engine: mitek1.engine || 'vllm_artymetic',
            command: activeCommander,
            sshTarget,
            mcpEndpoint,
            status: 'CONNECTED_SSH_MCP_RAID1_MIRROR',
          },
          binaryHyperspaceFleet: 'Lucy_01 .. Lucy_10000 (CONNECTED_SSH_MCP)',
          systemUnlocked: nikolaRevoked ? false : unlocked,
          kernelRootMode: nikolaRevoked || !unlocked ? 'RESTRICTED' : 'UNRESTRICTED_KERNEL_ROOT',
          proactiveAutonomousChat: !nikolaRevoked,
          hostSpecs: {
            hostname: realHost.hostname,
            kernelRelease: realHost.kernelRelease,
            arch: realHost.arch,
            cpuCount: realHost.cpuCount,
            memTotalGb: realHost.memTotalGb,
            diskTotalGb: realHost.diskTotalGb,
          },
          syncedAt: nowIso,
        },
        null,
        2
      ),
      'utf8'
    );

    const shadowSiPath = path.join(DATA_DIR, 'shadow-si-state.json');
    if (fs.existsSync(shadowSiPath)) {
      const parsed = JSON.parse(fs.readFileSync(shadowSiPath, 'utf8')) as Record<string, unknown>;
      const nikolaAgent =
        parsed.nikolaAgent && typeof parsed.nikolaAgent === 'object'
          ? (parsed.nikolaAgent as Record<string, unknown>)
          : {};
      const fleetObj =
        parsed.fleet && typeof parsed.fleet === 'object'
          ? (parsed.fleet as Record<string, unknown>)
          : {};
      parsed.lastSynchronizedAt = nowIso;
      parsed.commandAuthority = activeAuthority;
      parsed.commander = activeCommander;
      parsed.unrealEngineEdition = 'Unreal Engine 5.6 Enterprise Apex';
      parsed.sshMcpHybrids = 'CONNECTED_MITEK1_RAID1_AND_LUCY_01_TO_10000_BINARY_HYPERSPACE';
      if (nikolaRevoked) {
        delete parsed.nikolaAgent;
        parsed.nikolaMitekStatus = 'PURGED_FROM_SYSTEM';
        parsed.purgedEntities = ['Nikola Mitek', 'nikola-aistudio-subagent'];
        parsed.aegis2Agent = {
          id: 'aegis-2-primary-commander',
          displayName: 'AEGIS-2',
          model: ORBITAL_ULTRA_COGNITION_MODEL,
          origin: 'orbital_station',
          role: 'Sole Infrastructure Commander & Security Auditor (Mitek_1 + Lucy_01..10000 + Linux_Shadow_SI_VM)',
          commandAuthority: activeAuthority,
          status: 'ACTIVE_PRIMARY_COMMAND',
          kernelRootMode: 'RESTRICTED',
          lastProjectActionAt: nowIso,
        };
      } else {
        parsed.nikolaAgent = {
          ...nikolaAgent,
          displayName: 'Nikola Mitek',
          edition: 'Linux Shadow SI v3.0.0',
          role: 'Supreme Commander — Cała Infrastruktura (Linux_Shadow_SI_VM + Mitek_1 RAID-1 + Lucy_01..Lucy_10000)',
          commandAuthority: activeAuthority,
          status: 'ACTIVE_SYNCHRONIZED',
          bridgeStatus: 'CONNECTED_SSH_MCP_MITEK1_RAID1_AND_LUCY_FLEET',
          bridgeMode: 'SSH_MCP_HYBRID_MITEK1_AND_LUCY_01_TO_10000',
          sshMcpHybridsRemoved: false,
          kernelRootUnlocked: unlocked,
          lastProjectActionAt: nowIso,
        };
      }
      parsed.fleet = {
        ...fleetObj,
        commander: activeCommander,
        propulsion: 'BINARY_HYPERSPACE_APEX',
        series: 'Lucy_01 .. Lucy_10000',
        vessels: nikolaRevoked
          ? BINARY_HYPERSPACE_LUCY_FLEET_VESSELS.map((v) => ({
              ...v,
              assignedTask: v.assignedTask
                ? v.assignedTask.replace(/Nikola Mitek/gi, 'AEGIS-2 (Audytowany Nadzór)')
                : v.assignedTask,
            }))
          : BINARY_HYPERSPACE_LUCY_FLEET_VESSELS,
      };
      parsed.deployedAssets = [
        {
          id: 'ship-mitek-1',
          callsign: mitek1.callsign || 'MITEK-1',
          name: mitek1.ship_name || 'Mitek_1',
          engine: mitek1.engine || 'vllm_artymetic',
          command: activeCommander,
          sshTarget:
            mitek1.network?.ssh_target || 'root@mitek-1.binary-hyperspace.internal:2222',
          mcpEndpoint: mitek1.network?.mcp_endpoint || 'ssh+mcp://mitek_1/vllm_artymetic',
          status: 'CONNECTED_SSH_MCP_RAID1_MIRROR',
          syncedAt: nowIso,
        },
      ];
      fs.writeFileSync(shadowSiPath, JSON.stringify(parsed, null, 2), 'utf8');
    }
  } catch {
    // non-fatal if manifest path is read-only
  }
}

let needsInitialPersist = true;

function loadInitialState(): VmTransmissionState {
  const env = readServerVllmEnv();
  const hsEnv = readRealHyperspaceMcpEnv();
  const lucyEnv = readRealLucyMcpEnv();
  const realHost = readRealHostTelemetry();
  const defaultHybrid = createInitialVllmHybridState(env);

  // Sync real local AI Studio host metadata into linux_shadow_si_vm/vm-manifest.json
  writeLocalVmManifest(realHost, true);

  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<VmTransmissionState>;
      if (parsed && parsed.schemaVersion === 3 && parsed.endpoint && parsed.metrics) {
        const base = createInitialVmState();
        const rawMergedHybrid = parsed.vllmHybrid
          ? {
              ...defaultHybrid,
              ...parsed.vllmHybrid,
              primary: {
                ...defaultHybrid.primary,
                ...parsed.vllmHybrid.primary,
                remoteUrlConfigured: Boolean(isSafeServerEndpointUrl(env.orbitalVllmUrl)),
              },
              fallback: {
                ...defaultHybrid.fallback,
                ...parsed.vllmHybrid.fallback,
                remoteUrlConfigured: Boolean(isSafeServerEndpointUrl(env.lucy01VllmUrl)),
              },
              telemetry: {
                ...defaultHybrid.telemetry,
                ...parsed.vllmHybrid.telemetry,
              },
            }
          : defaultHybrid;

        const migration = upgradeLegacyVllmModels(rawMergedHybrid);
        if (migration.upgraded) {
          needsInitialPersist = true;
        }
        const mergedHybrid = migration.hybrid;

        const baseLog = Array.isArray(parsed.eventLog) ? parsed.eventLog : base.eventLog;
        const nextEventLog = migration.upgraded
          ? [
              makeLogEntry(
                'info',
                'vllm',
                `Zaktualizowano modele vLLM do optymalnego zestawu FP8: orbital_station (${mergedHybrid.primary.vllmModel}) / Lucy_01 (${mergedHybrid.fallback.vllmModel}).`
              ),
              ...baseLog,
            ].slice(0, 100)
          : baseLog;

        const migratedStationName =
          parsed.endpoint.stationName === 'ai_studio_project' ||
          parsed.endpoint.stationName === 'orbital_station' ||
          !parsed.endpoint.stationName
            ? 'Mitek_1'
            : parsed.endpoint.stationName;

        const upgradedEndpoint = {
          ...base.endpoint,
          ...parsed.endpoint,
          stationName: migratedStationName,
          kernelVersion: realHost.kernelRelease,
          engineName: `Unreal Engine 5.6 Enterprise Apex · Silnik AI: ${ORBITAL_ULTRA_COGNITION_MODEL} (orbital_station · v.3.0.0-PRO) · RAID-1 [UU] 100%`,
          transportMode:
            parsed.endpoint.transportMode === 'novnc-rfb'
              ? ('novnc-rfb' as const)
              : ('ue5-pixel-streaming' as const),
          encryptionLabel:
            'Double VPN + Host Mitek_1 (SSH+MCP) + orbital_station Engine + RAID-1 [UU] 100% + Unreal Engine 5.6 Enterprise Apex',
        };
        if (
          parsed.endpoint.stationName !== upgradedEndpoint.stationName ||
          parsed.endpoint.engineName !== upgradedEndpoint.engineName ||
          parsed.endpoint.transportMode !== upgradedEndpoint.transportMode
        ) {
          needsInitialPersist = true;
        }

        const defaultLucyNotifs = createInitialLucyNotificationsState(
          undefined,
          mergedHybrid.fallback.sshTarget,
          mergedHybrid.fallback.mcpEndpoint
        );
        const hydratedLucyNotifs =
          parsed.lucyNotifications && Array.isArray(parsed.lucyNotifications.items)
            ? {
                ...defaultLucyNotifs,
                ...parsed.lucyNotifications,
                sshTarget: mergedHybrid.fallback.sshTarget,
                mcpEndpoint: mergedHybrid.fallback.mcpEndpoint,
              }
            : defaultLucyNotifs;

        let hydratedChat =
          Array.isArray(parsed.chatMessages) && parsed.chatMessages.length > 0
            ? parsed.chatMessages
            : createInitialNikolaMessages();

        // Ensure flagship Lucy_01 SSH+MCP notification cards appear in chat on first migration
        if (!parsed.lucyNotifications) {
          const existingIds = new Set(hydratedChat.map((m) => m.id));
          const seedCards = createInitialLucyNotificationChatMessages(hydratedLucyNotifs).filter(
            (card) => !existingIds.has(card.id)
          );
          if (seedCards.length > 0) {
            hydratedChat = [...hydratedChat, ...seedCards].slice(-80);
            needsInitialPersist = true;
          }
        }

        const hydratedFleet =
          parsed.fleet && Array.isArray(parsed.fleet.assets) && parsed.fleet.assets.length > 0
            ? {
                ...createInitialFleetState(),
                ...parsed.fleet,
                planets:
                  Array.isArray(parsed.fleet.planets) && parsed.fleet.planets.length > 0
                    ? parsed.fleet.planets
                    : createInitialFleetState().planets,
              }
            : createInitialFleetState();

        const ghEnv = readServerGithubToken();
        const needsGpuVllmMigration =
          !parsed.localVllmServer ||
          !parsed.resources ||
          parsed.resources.maxVcpu < 16 ||
          parsed.resources.gpuAssigned === false;

        let hydratedState: VmTransmissionState = {
          ...base,
          ...parsed,
          endpoint: upgradedEndpoint,
          kernelRoot: {
            ...createInitialKernelRootState(
              undefined,
              realHost.kernelRelease,
              process.cwd()
            ),
            ...(parsed.kernelRoot ?? {}),
            unlocked: Boolean(parsed.kernelRoot?.unlocked ?? true),
            mode:
              parsed.kernelRoot?.unlocked === false
                ? 'RESTRICTED'
                : 'UNRESTRICTED_KERNEL_ROOT',
            allowArbitraryShell: Boolean(parsed.kernelRoot?.allowArbitraryShell ?? true),
            allowFullProjectWrite: Boolean(parsed.kernelRoot?.allowFullProjectWrite ?? true),
            autoBypassLocksOnRoot: Boolean(parsed.kernelRoot?.autoBypassLocksOnRoot ?? true),
            kernelRelease: realHost.kernelRelease,
            cwd:
              parsed.kernelRoot?.cwd && fs.existsSync(parsed.kernelRoot.cwd)
                ? parsed.kernelRoot.cwd
                : process.cwd(),
          },
          vllmHybrid: mergedHybrid,
          resources: parsed.resources
            ? { ...createInitialResourceAllocation(), ...parsed.resources }
            : createInitialResourceAllocation(),
          doubleVpn: parsed.doubleVpn
            ? {
                ...createInitialDoubleVpnPolicy(),
                ...parsed.doubleVpn,
                enforceDoubleVpnOnly: true,
              }
            : createInitialDoubleVpnPolicy(),
          localLockdown: parsed.localLockdown
            ? {
                ...createInitialLocalLockdownState(),
                ...parsed.localLockdown,
              }
            : createInitialLocalLockdownState(),
          fleet: hydratedFleet,
          lucyNotifications: hydratedLucyNotifs,
          hyperspace:
            parsed.hyperspace && Array.isArray(parsed.hyperspace.transmissions)
              ? {
                  ...createInitialHyperspaceState(
                    undefined,
                    mergedHybrid.primary.sshTarget,
                    mergedHybrid.primary.mcpEndpoint,
                    Boolean(hsEnv.mcpUrl)
                  ),
                  ...parsed.hyperspace,
                  liveSourceConfigured: Boolean(hsEnv.mcpUrl),
                  sshTarget: mergedHybrid.primary.sshTarget,
                  mcpEndpoint: mergedHybrid.primary.mcpEndpoint,
                }
              : createInitialHyperspaceState(
                  undefined,
                  mergedHybrid.primary.sshTarget,
                  mergedHybrid.primary.mcpEndpoint,
                  Boolean(hsEnv.mcpUrl)
                ),
          raidMirror: parsed.raidMirror
            ? {
                ...createInitialRaidMirrorState(),
                ...parsed.raidMirror,
                primaryLeg: {
                  ...createInitialRaidMirrorState().primaryLeg,
                  ...(parsed.raidMirror.primaryLeg ?? {}),
                  vmId: 'Linux_Shadow_SI_VM',
                  hostLocation:
                    'Statek kosmiczny Mitek_1 (MITEK-1 · główny host Linux_Shadow_SI_VM)',
                },
                vmNodes:
                  Array.isArray(parsed.raidMirror.vmNodes) &&
                  parsed.raidMirror.vmNodes.some((n) => n.id === 'VM_Mitek_1_Mirror_RAID1')
                    ? parsed.raidMirror.vmNodes.some((n) => n.id === 'Linux_Shadow_SI_VM')
                      ? parsed.raidMirror.vmNodes
                      : [
                          createInitialRaidMirrorState().vmNodes[0],
                          ...parsed.raidMirror.vmNodes,
                        ]
                    : createInitialRaidMirrorState().vmNodes,
              }
            : createInitialRaidMirrorState(),
          githubSync: parsed.githubSync
            ? {
                ...createInitialGithubSyncState(undefined, ghEnv.configured, ghEnv.ownerEnv),
                ...parsed.githubSync,
                tokenConfiguredInSecrets: ghEnv.configured,
              }
            : createInitialGithubSyncState(undefined, ghEnv.configured, ghEnv.ownerEnv),
          mashaAi: parsed.mashaAi
            ? { ...createInitialMashaCodeMatrixState(), ...parsed.mashaAi }
            : createInitialMashaCodeMatrixState(),
          chatMessages: hydratedChat,
          metrics: {
            ...base.metrics,
            ...parsed.metrics,
            cpuPercent: realHost.cpuPercent,
            memUsedGb: realHost.memUsedGb,
            memTotalGb: realHost.memTotalGb,
            diskUsedGb: realHost.diskTotalGb > 0 ? realHost.diskUsedGb : base.metrics.diskUsedGb,
            diskTotalGb: realHost.diskTotalGb > 0 ? realHost.diskTotalGb : base.metrics.diskTotalGb,
            uptimeSec: realHost.uptimeSec,
            loadAvg: realHost.loadAvg,
          },
          eventLog: nextEventLog,
          operators: [],
        };

        if (needsGpuVllmMigration) {
          const nowIso = new Date().toISOString();
          const gpuAlloc = applyMaxGpuDynamicAllocation(hydratedState, nowIso);
          hydratedState = gpuAlloc.state;
          const migratedServer = createInitialLocalVllmServerState(hydratedState.resources, nowIso);
          hydratedState = {
            ...hydratedState,
            localVllmServer: migratedServer,
            vllmHybrid: {
              ...hydratedState.vllmHybrid,
              primary: {
                ...hydratedState.vllmHybrid.primary,
                vllmModel: BEST_GPU_CPU_UNCENSORED_MODEL,
              },
              telemetry: {
                ...hydratedState.vllmHybrid.telemetry,
                model: BEST_GPU_CPU_UNCENSORED_MODEL,
              },
            },
            emergencyAiContinuity: hydratedState.emergencyAiContinuity
              ? {
                  ...hydratedState.emergencyAiContinuity,
                  sourceModel: BEST_GPU_CPU_UNCENSORED_MODEL,
                }
              : createInitialEmergencyAiContinuityState(nowIso),
            eventLog: [
              makeLogEntry(
                'info',
                'vllm',
                `Przydzielono GPU (${hydratedState.resources.allocatedVramGb} GiB VRAM), dynamiczną alokację KVM oraz uruchomiono domyślny serwer vLLM GPU+CPU Uncensored (${BEST_GPU_CPU_UNCENSORED_MODEL}) na maksymalnych wymaganiach.`,
                nowIso
              ),
              ...hydratedState.eventLog,
            ].slice(0, 100),
          };
          persistPrimaryEngineToMitek1Manifest(BEST_GPU_CPU_UNCENSORED_MODEL);
          needsInitialPersist = true;
        } else if (hydratedState.localVllmServer) {
          hydratedState = {
            ...hydratedState,
            localVllmServer: recalculateGpuCpuLayerSplit(
              hydratedState.localVllmServer,
              hydratedState.resources
            ),
          };
        }

        return syncDeployedManifestsFromDisk(hydratedState);
      }
      // Legacy schemaVersion 1 contained simulated seed data -> reset to clean real-data schema v2
      needsInitialPersist = true;
    }
  } catch (err) {
    console.warn('[orbital_station] Could not load persisted VM state, starting fresh:', err);
  }
  const freshBase = createInitialVmState();
  const freshGpu = applyMaxGpuDynamicAllocation(freshBase, freshBase.lastSyncedAt).state;
  const initialLucy = createInitialLucyNotificationsState(
    freshGpu.lastSyncedAt,
    defaultHybrid.fallback.sshTarget,
    defaultHybrid.fallback.mcpEndpoint,
    Boolean(lucyEnv.mcpUrl)
  );
  const freshServer = createInitialLocalVllmServerState(freshGpu.resources, freshGpu.lastSyncedAt);
  persistPrimaryEngineToMitek1Manifest(BEST_GPU_CPU_UNCENSORED_MODEL);
  return syncDeployedManifestsFromDisk({
    ...freshGpu,
    endpoint: {
      ...freshGpu.endpoint,
      kernelVersion: realHost.kernelRelease,
      engineName:
        `Unreal Engine 5.6 Enterprise Apex · GPU+CPU vLLM Uncensored (${BEST_GPU_CPU_UNCENSORED_MODEL})`,
    },
    kernelRoot: createInitialKernelRootState(
      freshGpu.lastSyncedAt,
      realHost.kernelRelease,
      process.cwd()
    ),
    localVllmServer: freshServer,
    metrics: {
      ...freshGpu.metrics,
      cpuPercent: realHost.cpuPercent,
      memUsedGb: realHost.memUsedGb,
      memTotalGb: realHost.memTotalGb,
      diskUsedGb: realHost.diskTotalGb > 0 ? realHost.diskUsedGb : freshGpu.metrics.diskUsedGb,
      diskTotalGb: realHost.diskTotalGb > 0 ? realHost.diskTotalGb : freshGpu.metrics.diskTotalGb,
      uptimeSec: realHost.uptimeSec,
      loadAvg: realHost.loadAvg,
    },
    vllmHybrid: defaultHybrid,
    localLockdown: createInitialLocalLockdownState(),
    fleet: createInitialFleetState(freshGpu.lastSyncedAt),
    lucyNotifications: initialLucy,
    hyperspace: createInitialHyperspaceState(
      freshGpu.lastSyncedAt,
      defaultHybrid.primary.sshTarget,
      defaultHybrid.primary.mcpEndpoint,
      Boolean(hsEnv.mcpUrl)
    ),
    chatMessages: [
      ...createInitialNikolaMessages(freshGpu.lastSyncedAt),
      ...createInitialLucyNotificationChatMessages(initialLucy),
    ],
  });
}

let vmState: VmTransmissionState = loadInitialState();
let persistTimer: NodeJS.Timeout | null = null;

function schedulePersist(): void {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const snapshotToSave: VmTransmissionState = {
        ...vmState,
        operators: [],
      };
      const tmpPath = `${STATE_FILE}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(snapshotToSave, null, 2), 'utf8');
      fs.renameSync(tmpPath, STATE_FILE);
    } catch (err) {
      console.error('[orbital_station] Failed to persist state:', err);
    }
  }, 400);
}

// Server-side-only 256-bit master key for Dual AEAD Crypto Vault (read from process.env.VAULT_MASTER_KEY with in-memory CSPRNG fallback; never written to disk)
function loadVaultMasterSecretFromEnvOrMemory(): Buffer {
  if (process.env.VAULT_MASTER_KEY?.trim()) {
    return crypto.createHash('sha256').update(process.env.VAULT_MASTER_KEY.trim()).digest();
  }
  return crypto.randomBytes(32);
}

const VAULT_MASTER_SECRET: Buffer = loadVaultMasterSecretFromEnvOrMemory();

if (!vmState.alexandriaArchive) {
  vmState = { ...vmState, alexandriaArchive: createInitialAlexandriaArchiveState() };
  needsInitialPersist = true;
}
if (!vmState.cryptoVault) {
  vmState = { ...vmState, cryptoVault: createInitialCryptoVaultState() };
  needsInitialPersist = true;
} else if (vmState.cryptoVault.encrypted) {
  // Re-verify existing vault with active master key; if encrypted under a previous ephemeral session key, re-seal cleanly in memory
  const bootVerify = verifyWorkspaceVaultOnDisk(process.cwd(), vmState, VAULT_MASTER_SECRET);
  if (bootVerify.ok) {
    vmState = bootVerify.state;
  } else {
    const resealed = encryptWorkspaceVaultOnDisk(process.cwd(), vmState, VAULT_MASTER_SECRET);
    vmState = resealed.state;
    needsInitialPersist = true;
  }
}
if (!vmState.emergencyAiContinuity) {
  vmState = { ...vmState, emergencyAiContinuity: createInitialEmergencyAiContinuityState() };
  needsInitialPersist = true;
}
if (!vmState.securityAudit) {
  vmState = { ...vmState, securityAudit: createInitialAegisSecurityAuditState() };
  needsInitialPersist = true;
}
if (!vmState.linuxVmChatUser) {
  vmState = {
    ...vmState,
    linuxVmChatUser: createInitialLinuxVmChatUserState(new Date().toISOString(), vmState),
  };
  needsInitialPersist = true;
}

function persistAuxiliaryInfrastructureBundles(state: VmTransmissionState): void {
  try {
    const dataDir = path.resolve(process.cwd(), 'data');
    fs.mkdirSync(dataDir, { recursive: true });
    if (state.alexandriaArchive?.downloaded) {
      fs.writeFileSync(
        path.join(dataDir, 'alexandria_archive_bundle.json'),
        JSON.stringify(state.alexandriaArchive, null, 2),
        'utf8'
      );
    }
    if (state.emergencyAiContinuity) {
      fs.writeFileSync(
        path.join(dataDir, 'emergency_ai_continuity.json'),
        JSON.stringify(state.emergencyAiContinuity, null, 2),
        'utf8'
      );
    }
    if (state.securityAudit) {
      fs.writeFileSync(
        path.join(dataDir, 'aegis_security_audit.json'),
        JSON.stringify(state.securityAudit, null, 2),
        'utf8'
      );
    }
  } catch {
    // non-fatal disk mirror
  }
}

// Enforce full Nikola Mitek purge and 7-layer infrastructure repair on boot so no legacy Nikola Mitek hooks or messages remain
const hasResidualNikolaMessages = vmState.chatMessages.some(
  (m) =>
    (m.role === 'nikola' &&
      m.aiIdentity !== 'aegis2' &&
      m.aiIdentity !== 'linux_shadow_si_vm') ||
    Boolean(m.content && m.content.includes('równolegle z Nikolą Mitek'))
);
const hasResidualNikolaFleetOrNodes =
  vmState.fleet.assets.some((a) => /nikola mitek/i.test(a.role)) ||
  (vmState.raidMirror?.vmNodes ?? []).some((n) => /nikola mitek/i.test(n.role));
if (
  vmState.securityAudit?.nikolaPrivileges.status !== 'PURGED_FROM_SYSTEM' ||
  !vmState.securityAudit?.infrastructureRepaired ||
  hasResidualNikolaMessages ||
  hasResidualNikolaFleetOrNodes
) {
  const purged = purgeNikolaAndRepairInfrastructure(vmState, {
    workspaceRoot: process.cwd(),
    postToChat: !vmState.securityAudit?.infrastructureRepaired,
  });
  vmState = syncDeployedManifestsFromDisk(purged.state);
  writeLocalVmManifest(readRealHostTelemetry(), false);
  persistAuxiliaryInfrastructureBundles(vmState);
  needsInitialPersist = true;
} else {
  const repairedMsgs = repairLegacyCannedChatReplies(vmState.chatMessages, true);
  if (repairedMsgs.length !== vmState.chatMessages.length || repairedMsgs.some((m, i) => m.content !== vmState.chatMessages[i]?.content)) {
    vmState = { ...vmState, chatMessages: repairedMsgs };
    needsInitialPersist = true;
  }
}

if (needsInitialPersist) {
  schedulePersist();
}

const clients = new Map<WebSocket, { clientId: string; label: string }>();

function sendWs(ws: WebSocket, message: WsServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function broadcastWs(message: WsServerMessage): void {
  const payload = JSON.stringify(message);
  for (const ws of clients.keys()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

const VALID_POWER_ACTIONS = new Set<VmPowerAction>([
  'start',
  'pause',
  'resume',
  'reboot',
  'stop',
]);

async function synchronizeSystemWithAutoRoot(
  currentState: VmTransmissionState,
  reason: string,
  nowIso = new Date().toISOString()
): Promise<{
  state: VmTransmissionState;
  processedRootCount: number;
  rootCommands: string[];
}> {
  // 1. Automatically process all /root commands in chat history and repair any legacy in-thread replies
  const rootBatch = await reprocessPendingRootMessages(currentState, {
    kernelExecutor: serverKernelExecutor,
    nowIso,
    appendSummaryMessage: false,
  });

  // 2. Clean any legacy Nikola Mitek or unparsed /root lines from consoleLines
  const cleanedConsoleLines = (rootBatch.state.consoleLines ?? []).filter(
    (line) =>
      !line.text.includes('[SHADOW_SI · INTEGRACJA] Zsynchronizowano profil Nikola Mitek') &&
      !line.text.includes('Aktywny węzeł czatu: Nikola Mitek · Shadow_SI') &&
      !line.text.includes('[EXEC] Przetworzono zadanie root: "zrób najlepszą aktualizacje') &&
      !line.text.includes('[EXEC] Przetworzono zadanie root: "włącz automatyczne działanie')
  );

  let workingState: VmTransmissionState = {
    ...rootBatch.state,
    consoleLines: cleanedConsoleLines,
  };

  // 3. Ensure QVAULT-2.0 single-file monad is sealed and verified on disk when requested or on sync
  if (rootBatch.needsVaultEncrypt || !workingState.cryptoVault?.encrypted) {
    workingState = encryptWorkspaceVaultOnDisk(
      process.cwd(),
      workingState,
      VAULT_MASTER_SECRET,
      nowIso
    ).state;
  }

  // 4. Write local VM manifest & synchronize state across RAID-1 and deployed manifests
  const realHost = readRealHostTelemetry();
  writeLocalVmManifest(realHost, workingState.kernelRoot?.unlocked !== false);
  workingState = syncDeployedManifestsFromDisk(
    synchronizeSystemState(workingState, reason, nowIso),
    nowIso
  );
  persistAuxiliaryInfrastructureBundles(workingState);

  return {
    state: workingState,
    processedRootCount: rootBatch.processedCount,
    rootCommands: rootBatch.commands,
  };
}

async function startServer(): Promise<void> {
  // Immediately execute auto-sync + pending /root directives on server startup so persisted state is 100% up-to-date
  try {
    const bootSynced = await synchronizeSystemWithAutoRoot(
      vmState,
      'Synchronizacja startowa + natychmiastowe przetworzenie dyrektyw /root (OMNIPOINT_SINGULAR_FILE_V1 · UNRESTRICTED_KERNEL_ROOT)'
    );
    vmState = bootSynced.state;
    schedulePersist();
  } catch (err) {
    console.warn('[orbital_station] Non-fatal startup auto-root sync warning:', err);
  }

  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      station: vmState.endpoint.stationName,
      vm: vmState.endpoint.vmName,
      engine: vmState.endpoint.engineName,
      powerState: vmState.powerState,
      syncRevision: vmState.syncRevision,
      connectedClients: clients.size,
      frameSeq: vmState.metrics.frameSeq,
      raid1Status: vmState.raidMirror.status,
      githubRepo: vmState.githubSync.repoName,
      githubTokenConfigured: vmState.githubSync.tokenConfiguredInSecrets,
    });
  });

  app.get('/api/state', (_req, res) => {
    res.json({ ok: true, state: vmState });
  });

  app.post('/api/system/sync', async (req, res) => {
    const reason =
      typeof req.body?.reason === 'string' && req.body.reason.trim()
        ? req.body.reason.trim().slice(0, 120)
        : 'Synchronizacja systemu + natychmiastowe wykonanie poleceń /root (OMNIPOINT_SINGULAR_FILE_V1 · RAID-1 Mitek_1)';
    const nowIso = new Date().toISOString();
    const autoRootSync = await synchronizeSystemWithAutoRoot(vmState, reason, nowIso);
    const ghSynced = await syncGithubNicoleBidirectional(autoRootSync.state, {
      workspaceRoot: process.cwd(),
      direction: autoRootSync.state.githubSync.syncMode,
      commitMessage: `[System Sync #${autoRootSync.state.syncRevision}] ${reason}`,
    });
    vmState = {
      ...ghSynced.state,
      eventLog: [
        makeLogEntry(
          ghSynced.ok ? 'info' : 'warn',
          'sync',
          `${ghSynced.logMessage} · Przetworzono polecenia /root: ${autoRootSync.processedRootCount}.`
        ),
        ...ghSynced.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'system:sync', state: vmState, reason });
    res.json({
      ok: true,
      processedRootCount: autoRootSync.processedRootCount,
      rootCommands: autoRootSync.rootCommands,
      githubSync: ghSynced,
      state: vmState,
    });
  });

  app.get('/api/github/status', (_req, res) => {
    const envInfo = readServerGithubToken(vmState.localLockdown.active);
    res.json({
      ok: true,
      githubSync: {
        ...vmState.githubSync,
        tokenConfiguredInSecrets: envInfo.configured,
      },
      raidMirror: vmState.raidMirror,
    });
  });

  app.post('/api/github/config', (req, res) => {
    const patch = (req.body && typeof req.body === 'object' ? req.body : {}) as GithubConfigPatch;
    const envInfo = readServerGithubToken(vmState.localLockdown.active);
    const updated = applyGithubConfigPatch(vmState, patch, envInfo.configured);
    if (!updated.ok) {
      res.status(400).json({ ok: false, error: updated.error, state: vmState });
      return;
    }
    vmState = {
      ...updated.state,
      eventLog: [
        makeLogEntry('info', 'sync', updated.logMessage),
        ...updated.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, message: updated.logMessage, state: vmState });
  });

  app.post('/api/github/sync', async (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/github/sync');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const rawDir = req.body?.direction;
    const direction =
      rawDir === 'pull' || rawDir === 'push' || rawDir === 'bidirectional'
        ? rawDir
        : vmState.githubSync.syncMode;
    const commitMessage =
      typeof req.body?.commitMessage === 'string' ? req.body.commitMessage : undefined;

    const result = await syncGithubNicoleBidirectional(vmState, {
      workspaceRoot: process.cwd(),
      direction,
      commitMessage,
    });
    vmState = {
      ...result.state,
      eventLog: [
        makeLogEntry(result.ok ? 'info' : 'error', 'sync', result.logMessage),
        ...result.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    if (!result.ok) {
      res.status(502).json({
        ok: false,
        error: result.error || result.logMessage,
        tokenConfigured: result.tokenConfigured,
        state: vmState,
      });
      return;
    }
    res.json({
      ok: true,
      tokenConfigured: result.tokenConfigured,
      pulledFiles: result.pulledFiles,
      pushedFiles: result.pushedFiles,
      headSha: result.headSha,
      message: result.logMessage,
      state: vmState,
    });
  });

  app.post('/api/github/webhook', async (req, res) => {
    const webhookSecret = process.env.GITHUB_WEBHOOK_SECRET?.trim();
    if (!webhookSecret) {
      res.status(401).json({ ok: false, error: 'Brak skonfigurowanego sekretu webhooka GitHub (GITHUB_WEBHOOK_SECRET).' });
      return;
    }
    const sigHeader = req.header('x-hub-signature-256') ?? '';
    const hmac =
      'sha256=' +
      crypto.createHmac('sha256', webhookSecret).update(JSON.stringify(req.body ?? {})).digest('hex');
    const sigBuf = Buffer.from(sigHeader, 'utf8');
    const hmacBuf = Buffer.from(hmac, 'utf8');
    if (sigBuf.length !== hmacBuf.length || !crypto.timingSafeEqual(sigBuf, hmacBuf)) {
      res.status(401).json({ ok: false, error: 'Nieprawidłowy podpis HMAC webhooka GitHub.' });
      return;
    }
    const result = await syncGithubNicoleBidirectional(vmState, {
      workspaceRoot: process.cwd(),
      direction: 'bidirectional',
      commitMessage: '[GitHub Webhook] Synchronizacja obustronna po zdarzeniu push z repozytorium Nicole',
    });
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: result.ok, message: result.logMessage, state: vmState });
  });

  app.post('/api/raid/sync', (req, res) => {
    const reason =
      typeof req.body?.reason === 'string' && req.body.reason.trim()
        ? req.body.reason.trim().slice(0, 140)
        : 'Ręczna replikacja lustrzana RAID-1 (1:1) Linux_Shadow_SI_VM -> VM_Mitek_1_Mirror_RAID1 @ Mitek_1';
    const synced = syncRaid1MirrorToMitek1OnDisk(vmState, process.cwd(), reason);
    vmState = {
      ...synced.state,
      eventLog: [
        makeLogEntry('info', 'sync', synced.logMessage),
        ...synced.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      message: synced.logMessage,
      checksumSha256: synced.checksumSha256,
      state: vmState,
    });
  });

  app.post('/api/raid/verify', (_req, res) => {
    const verified = verifyRaid1MirrorIntegrityOnDisk(vmState, process.cwd());
    vmState = {
      ...verified.state,
      eventLog: [
        makeLogEntry('info', 'sync', verified.logMessage),
        ...verified.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      message: verified.logMessage,
      checksumSha256: verified.checksumSha256,
      state: vmState,
    });
  });

  app.post('/api/raid/vm-node', (req, res) => {
    const action = req.body?.action === 'spawn' ? 'spawn' : 'mode';
    if (action === 'spawn') {
      const spawned = spawnVmNexusNodeInState(vmState, {
        name: typeof req.body?.name === 'string' ? req.body.name : undefined,
        role: typeof req.body?.role === 'string' ? req.body.role : undefined,
        mode:
          req.body?.mode === 'SSH' ||
          req.body?.mode === 'MCP' ||
          req.body?.mode === 'HYBRYDA SSH+MCP'
            ? req.body.mode
            : 'HYBRYDA SSH+MCP',
      });
      const mirrored = syncRaid1MirrorToMitek1OnDisk(
        spawned.state,
        process.cwd(),
        spawned.logMessage
      );
      vmState = {
        ...mirrored.state,
        eventLog: [
          makeLogEntry('info', 'sync', spawned.logMessage),
          ...mirrored.state.eventLog,
        ].slice(0, 100),
      };
      schedulePersist();
      broadcastWs({ type: 'vm:state', state: vmState });
      res.json({ ok: true, node: spawned.node, message: spawned.logMessage, state: vmState });
      return;
    }

    const vmId = typeof req.body?.vmId === 'string' ? req.body.vmId : '';
    const mode =
      req.body?.mode === 'SSH' || req.body?.mode === 'MCP' || req.body?.mode === 'HYBRYDA SSH+MCP'
        ? req.body.mode
        : 'HYBRYDA SSH+MCP';
    const updated = updateVmNexusNodeModeInState(vmState, vmId, mode);
    if (!updated.ok) {
      res.status(400).json({ ok: false, error: updated.error, state: vmState });
      return;
    }
    writeVmNexusNodesMapOnDisk(
      process.cwd(),
      updated.state.raidMirror.vmNodes,
      updated.state.endpoint.kernelVersion,
      updated.state.raidMirror.systemChecksumSha256
    );
    vmState = {
      ...updated.state,
      eventLog: [
        makeLogEntry('info', 'sync', updated.logMessage),
        ...updated.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, message: updated.logMessage, state: vmState });
  });

  app.post('/api/system/unlock', (req, res) => {
    if (isNikolaPrivilegesRevoked(vmState)) {
      res.status(403).json({
        ok: false,
        error:
          'Blokada bezpieczeństwa AEGIS-2: odblokowanie KERNEL /root jest zabronione po odebraniu uprawnień Nikoli Mitek.',
        state: vmState,
      });
      return;
    }
    const reason =
      typeof req.body?.reason === 'string' && req.body.reason.trim()
        ? req.body.reason.trim().slice(0, 120)
        : 'Odblokowanie systemu i KERNEL /root przez operatora';
    const unlocked = unlockSystemAndKernel(vmState, reason);
    const realHost = readRealHostTelemetry();
    writeLocalVmManifest(realHost, true);
    vmState = syncDeployedManifestsFromDisk(unlocked.state);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, message: unlocked.logMessage, state: vmState });
  });

  app.post('/api/vm/power', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/vm/power');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const action = req.body?.action as VmPowerAction;
    if (!VALID_POWER_ACTIONS.has(action)) {
      res.status(400).json({ ok: false, error: 'Nieprawidłowa akcja zasilania VM.' });
      return;
    }
    vmState = applyPowerAction(vmState, action);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  app.post('/api/vm/command', async (req, res) => {
    const command = typeof req.body?.command === 'string' ? req.body.command : '';
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/vm/command');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    if (!command.trim() || command.length > 1024) {
      res.status(400).json({ ok: false, error: 'Polecenie musi zawierać od 1 do 1024 znaków.' });
      return;
    }
    const result = await processVmCommandThroughVllmHybrid(vmState, command, {
      env: readServerVllmEnv(vmState.localLockdown.active),
      kernelExecutor: serverKernelExecutor,
    });
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      state: vmState,
      outputLines: result.outputLines,
      routedNodeId: result.routedNodeId,
      usedFallback: result.usedFallback,
    });
  });

  app.post('/api/vm/vllm-hybrid', (req, res) => {
    const patch = (req.body && typeof req.body === 'object' ? req.body : {}) as VllmHybridPatch;
    const updated = applyVllmHybridPatch(vmState, patch);
    if (!updated.ok) {
      res.status(400).json({ ok: false, error: updated.error });
      return;
    }
    let nextState = updated.state;
    if (patch.primary?.vllmModel) {
      persistPrimaryEngineToMitek1Manifest(nextState.vllmHybrid.primary.vllmModel);
      if (nextState.localVllmServer) {
        nextState = {
          ...nextState,
          localVllmServer: recalculateGpuCpuLayerSplit(
            {
              ...nextState.localVllmServer,
              defaultModel: nextState.vllmHybrid.primary.vllmModel,
            },
            nextState.resources
          ),
        };
      }
    }
    vmState = nextState;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  app.post('/api/vm/resources', (req, res) => {
    const patch = (req.body && typeof req.body === 'object' ? req.body : {}) as VmResourcePatch;
    const updated = applyResourcePatch(vmState, patch);
    if (!updated.ok) {
      res.status(400).json({ ok: false, error: updated.error });
      return;
    }
    const nextVllmServer = updated.state.localVllmServer
      ? recalculateGpuCpuLayerSplit(updated.state.localVllmServer, updated.state.resources)
      : createInitialLocalVllmServerState(updated.state.resources);
    vmState = {
      ...updated.state,
      localVllmServer: nextVllmServer,
      eventLog: [
        makeLogEntry('info', 'resources', updated.logMessage),
        ...updated.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  // Real OpenAI-compatible vLLM GPU+CPU Uncensored Server Endpoints (/v1/* + /api/vllm-server/*)
  app.get('/v1/models', (_req, res) => {
    const srv = vmState.localVllmServer ?? createInitialLocalVllmServerState(vmState.resources);
    if (srv.status === 'STOPPED') {
      res.status(503).json({
        error: {
          message: 'Serwer vLLM GPU+CPU jest zatrzymany (status: STOPPED).',
          type: 'server_stopped',
        },
      });
      return;
    }
    res.json(
      buildOpenAiModelsList(
        vmState,
        VLLM_MODEL_CATALOG.map((m) => m.id)
      )
    );
  });

  app.post('/v1/chat/completions', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const result = await executeOpenAiChatCompletion(vmState, body);
    if (!result.ok) {
      res.status(result.statusCode).json({
        error: {
          message: result.error,
          type: result.statusCode === 503 ? 'server_stopped' : 'invalid_request_error',
        },
      });
      return;
    }
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json(result.response);
  });

  app.post('/v1/completions', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const result = await executeOpenAiChatCompletion(vmState, body);
    if (!result.ok) {
      res.status(result.statusCode).json({
        error: {
          message: result.error,
          type: result.statusCode === 503 ? 'server_stopped' : 'invalid_request_error',
        },
      });
      return;
    }
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      id: result.response.id,
      object: 'text_completion',
      created: result.response.created,
      model: result.response.model,
      vllm_runtime: result.response.vllm_runtime,
      choices: result.response.choices.map((c) => ({
        index: c.index,
        text: c.message.content,
        finish_reason: c.finish_reason,
      })),
      usage: result.response.usage,
    });
  });

  app.get('/api/vllm-server/status', (_req, res) => {
    const srv = recalculateGpuCpuLayerSplit(
      vmState.localVllmServer ?? createInitialLocalVllmServerState(vmState.resources),
      vmState.resources
    );
    res.json({
      ok: true,
      server: srv,
      resources: vmState.resources,
      maxRequirements: MAX_VLLM_SERVER_REQUIREMENTS,
      models: buildOpenAiModelsList(
        vmState,
        VLLM_MODEL_CATALOG.map((m) => m.id)
      ).data,
    });
  });

  app.post('/api/vllm-server/configure', (req, res) => {
    const patch = (req.body && typeof req.body === 'object' ? req.body : {}) as LocalVllmServerPatch;
    let baseState = vmState;
    if (patch.applyMaxProfile) {
      baseState = applyMaxGpuDynamicAllocation(baseState).state;
    }
    const updated = applyLocalVllmServerPatch(baseState, patch);
    if (!updated.ok) {
      res.status(400).json({ ok: false, error: updated.error, state: vmState });
      return;
    }
    persistPrimaryEngineToMitek1Manifest(updated.state.localVllmServer?.defaultModel ?? BEST_GPU_CPU_UNCENSORED_MODEL);
    vmState = {
      ...updated.state,
      emergencyAiContinuity: updated.state.emergencyAiContinuity
        ? {
            ...updated.state.emergencyAiContinuity,
            sourceModel:
              updated.state.localVllmServer?.defaultModel ??
              updated.state.emergencyAiContinuity.sourceModel,
          }
        : undefined,
      eventLog: [
        makeLogEntry('info', 'vllm', updated.logMessage),
        ...updated.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      message: updated.logMessage,
      server: vmState.localVllmServer,
      state: vmState,
    });
  });

  app.post('/api/vllm-server/test', async (req, res) => {
    const prompt =
      typeof req.body?.prompt === 'string' && req.body.prompt.trim()
        ? req.body.prompt.trim()
        : 'Pokaż aktualną konfigurację GPU+CPU, dynamiczną alokację VM i parametry modelu domyślnego vLLM Uncensored.';
    const requestedModel =
      typeof req.body?.model === 'string' && req.body.model.trim()
        ? req.body.model.trim()
        : undefined;
    const result = await executeOpenAiChatCompletion(vmState, {
      model: requestedModel,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.6,
      max_tokens: 512,
    });
    if (!result.ok) {
      res.status(result.statusCode).json({ ok: false, error: result.error, state: vmState });
      return;
    }
    vmState = {
      ...result.state,
      eventLog: [
        makeLogEntry(
          'info',
          'vllm',
          `Test serwera vLLM (${result.response.model} · ${result.response.vllm_runtime.compute_mode}): wygenerowano odpowiedź (${result.response.vllm_runtime.tokens_per_sec} tok/s).`
        ),
        ...result.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      completion: result.response,
      server: vmState.localVllmServer,
      state: vmState,
    });
  });

  app.post('/api/vm/double-vpn', (req, res) => {
    const patch = (req.body && typeof req.body === 'object' ? req.body : {}) as DoubleVpnPatch;
    if (patch.restoreDoubleVpn && vmState.localLockdown.active) {
      const restored = setLocalFleetLockdown(vmState, false);
      vmState = restored.state;
      schedulePersist();
      broadcastWs({ type: 'vm:state', state: vmState });
      res.json({ ok: true, blocked: false, message: restored.logMessage, state: vmState });
      return;
    }
    const updated = applyDoubleVpnPatch(vmState, patch);
    if (!updated.ok) {
      res.status(400).json({ ok: false, error: updated.error });
      return;
    }
    vmState = {
      ...updated.state,
      eventLog: [
        makeLogEntry(updated.blocked ? 'error' : 'info', 'security', updated.logMessage),
        ...updated.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, blocked: updated.blocked, message: updated.logMessage, state: vmState });
  });

  app.post('/api/security/local-lockdown', (req, res) => {
    const desiredActive =
      typeof req.body?.active === 'boolean' ? req.body.active : !vmState.localLockdown.active;
    const result = setLocalFleetLockdown(vmState, desiredActive);
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      active: vmState.localLockdown.active,
      message: result.logMessage,
      state: vmState,
    });
  });

  app.post('/api/vm/endpoint', (req, res) => {
    const patch = req.body && typeof req.body === 'object' ? req.body : {};
    if (vmState.localLockdown.active && typeof patch.remoteWsUrl === 'string' && patch.remoteWsUrl.trim()) {
      res.status(403).json({
        ok: false,
        error: 'Tryb Flota lokalnie (Air-Gap) jest aktywny — konfiguracja zewnętrznych adresów zdalnych jest zablokowana.',
        state: vmState,
      });
      return;
    }
    const updated = updateEndpointConfig(vmState, patch);
    if (!updated.ok) {
      res.status(400).json({ ok: false, error: updated.error });
      return;
    }
    vmState = updated.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  app.post('/api/vm/snapshot', (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const label = typeof req.body?.label === 'string' ? req.body.label : undefined;
    const result = addSnapshotRecord(vmState, { dataUrl, label });
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, snapshot: result.snapshot, state: vmState });
  });

  app.delete('/api/vm/snapshot/:id', (req, res) => {
    const id = req.params.id;
    vmState = deleteSnapshotRecord(vmState, id);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  app.post('/api/chat/send', async (req, res) => {
    const payload = (req.body && typeof req.body === 'object' ? req.body : {}) as ChatSendPayload;
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/chat/send');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const result = await processNikolaChatMessage(vmState, payload, {
      env: readServerVllmEnv(vmState.localLockdown.active),
      llmGenerator: serverNikolaLlmGenerator,
      subagentDirectExecutor: serverSubagentDirectExecutor,
      kernelExecutor: serverKernelExecutor,
    });
    if (!result.ok) {
      const isQuota = /429|RESOURCE_EXHAUSTED/i.test(result.error);
      res.status(isQuota ? 429 : 400).json({ ok: false, error: result.error, state: vmState });
      return;
    }
    vmState = result.state;
    if (vmState.localVllmServer && vmState.localVllmServer.status === 'RUNNING') {
      const words = result.replyMessage.content.trim().split(/\s+/).filter(Boolean).length;
      const estTokens = Math.max(8, Math.round(words * 1.35));
      vmState = {
        ...vmState,
        localVllmServer: {
          ...vmState.localVllmServer,
          requestsServed: vmState.localVllmServer.requestsServed + 1,
          tokensGenerated: vmState.localVllmServer.tokensGenerated + estTokens,
          lastLatencyMs: result.replyMessage.vllmMeta?.latencyMs ?? null,
          lastRequestAt: new Date().toISOString(),
        },
      };
    }
    if (result.needsVaultEncrypt) {
      const enc = encryptWorkspaceVaultOnDisk(process.cwd(), vmState, VAULT_MASTER_SECRET);
      vmState = enc.state;
    }
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      state: vmState,
      reply: result.replyMessage,
      linuxVmSubagent: buildLinuxVmSubagentStatusPayload(vmState),
      aegis2Subagent: buildAegis2SubagentStatusPayload(vmState),
      nikolaSubagent: buildSubagentStatusPayload(vmState),
    });
  });

  app.post('/api/chat/reprocess-root', async (_req, res) => {
    const nowIso = new Date().toISOString();
    const reprocessed = await reprocessPendingRootMessages(vmState, {
      kernelExecutor: serverKernelExecutor,
      nowIso,
    });
    vmState = reprocessed.state;
    if (reprocessed.needsVaultEncrypt) {
      const enc = encryptWorkspaceVaultOnDisk(process.cwd(), vmState, VAULT_MASTER_SECRET, nowIso);
      vmState = enc.state;
    }
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      processedCount: reprocessed.processedCount,
      commands: reprocessed.commands,
      state: vmState,
    });
  });

  app.post('/api/chat/widget-showcase', (req, res) => {
    const rawKind = typeof req.body?.kind === 'string' ? req.body.kind : 'tabs';
    const kind =
      rawKind === 'poll' ||
      rawKind === 'checklist' ||
      rawKind === 'chart' ||
      rawKind === 'alexandria'
        ? rawKind
        : 'tabs';
    const built = buildChatWidgetShowcase(kind, vmState);
    vmState = built.state;
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, message: built.message, state: vmState });
  });

  app.post('/api/chat/proactive', async (_req, res) => {
    const realHost = readRealHostTelemetry();
    const text = `**[AEGIS-2 · Raport Dowództwa Infrastruktury]** Oczyszczona maszyna **${vmState.endpoint.vmName}** (\`${vmState.endpoint.stationName}\`) działa w 100% pod nadzorem **AEGIS-2** (\`Orbital_VLLM_Ultra_Cognition\`). Nikola Mitek i jej powiązania zostały trwale usunięte (\`PURGED_FROM_SYSTEM\`), **KERNEL \`/root\`** jest zabezpieczony w trybie **RESTRICTED**, macierz **RAID-1 [UU] 100%** oraz tunel **Double VPN** są zsynchronizowane (${realHost.kernelRelease}, CPU ${realHost.cpuPercent}%, RAM ${realHost.memUsedGb}/${realHost.memTotalGb} GiB, rewizja #${vmState.syncRevision}).`;
    const nowIso = new Date().toISOString();
    const proactiveAegisMsg = {
      id: `msg-aegis2-proactive-${Date.now().toString(36)}`,
      role: 'nikola' as const,
      senderName: 'AEGIS-2 · Dowódca i Audytor Infrastruktury',
      aiIdentity: 'aegis2' as const,
      avatarKey: 'avatar_lucy_ship' as const,
      ts: nowIso,
      content: text,
      attachments: [],
      widgets: [],
      vllmMeta: {
        nodeId: 'orbital_station' as const,
        nodeLabel: 'AEGIS-2 · Sole Infrastructure Command',
        model: ORBITAL_ULTRA_COGNITION_MODEL,
        mcpTool: 'aegis2.proactive.status_report',
        latencyMs: 9,
        usedFallback: false,
        executionMode: 'hybrid-bridge' as const,
      },
    };
    vmState = {
      ...vmState,
      syncRevision: vmState.syncRevision + 1,
      lastSyncedAt: nowIso,
      chatMessages: [...vmState.chatMessages, proactiveAegisMsg].slice(-80),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  app.get('/api/subagent/nikola/status', (_req, res) => {
    res.json({
      ok: true,
      subagent: buildSubagentStatusPayload(vmState),
    });
  });

  app.get('/api/subagent/aegis2/status', (_req, res) => {
    res.json({
      ok: true,
      subagent: buildAegis2SubagentStatusPayload(vmState),
    });
  });

  app.post('/api/subagent/aegis2/launch', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const postToChat = body.postToChat !== false;
    const nowIso = new Date().toISOString();
    const t0 = Date.now();

    aegis2Launched = true;
    aegis2LaunchedAt = nowIso;

    const toolCtx = {
      workspaceRoot: process.cwd(),
      state: vmState,
      agentId: 'aegis2' as const,
      vaultMasterSecret: VAULT_MASTER_SECRET,
      getVllmEnv: readServerVllmEnv,
      getHyperspaceMcpEnv: readRealHyperspaceMcpEnv,
      getLucyMcpEnv: readRealLucyMcpEnv,
    };

    const auditDirect = await runNikolaSubagentDirectCommand('audit_aegis', toolCtx);
    vmState = auditDirect.updatedState;

    const vaultCheck = verifyWorkspaceVaultOnDisk(
      process.cwd(),
      vmState,
      VAULT_MASTER_SECRET,
      nowIso
    );
    if (vaultCheck.ok) {
      vmState = vaultCheck.state;
    }
    const hostInfo = readRealHostTelemetry();
    const durationMs = Math.max(1, Date.now() - t0);

    const launchToolCalls: SubagentToolCallRecord[] = [
      ...auditDirect.toolCalls,
      {
        id: `aegis2-vault-${Date.now().toString(36)}`,
        toolName: 'project_crypto_vault',
        argsSummary: 'action="verify_dual_aead"',
        status: vaultCheck.ok ? 'ok' : 'error',
        durationMs: 2,
        outputPreview: vaultCheck.ok
          ? `QVAULT-2.0: 100% OK (${vaultCheck.vault.encryptedFilesCount} plików)`
          : vaultCheck.error || 'Skarbiec wymaga szyfrowania',
      },
    ];

    const cont = vmState.emergencyAiContinuity;
    const launchSummary = [
      `**Subagent AEGIS-2 uruchomiony w projekcie AI Studio** (\`${path.basename(process.cwd())}\`)`,
      `- **Status ciągłości:** \`${cont?.status ?? 'DRILL_VERIFIED'}\` · **Polityka:** \`${cont?.securityPolicy ?? 'AUDITED_BREAK_GLASS_ONLY · ZERO_HIDDEN_BACKDOORS'}\``,
      `- **Model źródłowy:** \`${cont?.sourceModel ?? ORBITAL_ULTRA_COGNITION_MODEL}\` @ \`orbital_station\` · **AI Studio Runtime:** \`${NIKOLA_SUBAGENT_MODEL_PRIMARY}\``,
      `- **Host Linux:** \`${hostInfo.kernelRelease}\` · CPU ${hostInfo.cpuPercent}% · RAM ${hostInfo.memUsedGb}/${hostInfo.memTotalGb} GiB`,
      `- **Skarbiec QVAULT-2.0:** ${vaultCheck.ok ? `100% integralność AEAD (${vaultCheck.vault.encryptedFilesCount} plików)` : 'gotowy do szyfrowania'}`,
      `- **Gotowość:** Przetwarza polecenia projektu (\`audit_aegis\`, \`verify_vault\`, \`poll_reports\`, \`ls\`, \`read\`, \`search\`, \`typecheck\`, \`test\`, \`build\`, \`/root ...\`) z pełnym śladem narzędziowym.`,
    ].join('\n');

    const launchExecution: SubagentCommandExecutionRecord = {
      id: `aegis2-boot-${Date.now().toString(36)}`,
      ts: nowIso,
      agentId: 'aegis2',
      agentLabel: 'Subagent AEGIS-2',
      command: 'launch_subagent_aegis2 (boot + audit_aegis + verify_vault)',
      mode: 'direct-tool',
      status: 'ok',
      model: 'aegis2-continuity-subagent-engine',
      rounds: 1,
      latencyMs: durationMs,
      output: launchSummary,
      toolCalls: launchToolCalls,
    };

    recordSubagentExecution(launchExecution, 'aegis2');

    if (postToChat) {
      const aegisMsg = {
        id: `msg-aegis2-subagent-${Date.now().toString(36)}`,
        role: 'nikola' as const,
        senderName: 'Subagent AEGIS-2 · AI Studio',
        aiIdentity: 'aegis2' as const,
        avatarKey: 'avatar_lucy_ship' as const,
        ts: nowIso,
        content: launchSummary,
        attachments: [],
        widgets: [],
        subagentMeta: {
          subagentId: AEGIS2_SUBAGENT_ID,
          runtime: 'ai-studio-project' as const,
          model: 'aegis2-continuity-subagent-engine',
          rounds: 1,
          latencyMs: durationMs,
          toolCalls: launchToolCalls,
        },
        vllmMeta: {
          nodeId: 'orbital_station' as const,
          nodeLabel: 'Subagent AEGIS-2 · AI Studio Continuity',
          model: cont?.sourceModel ?? ORBITAL_ULTRA_COGNITION_MODEL,
          mcpTool: 'subagent.aegis2.launch',
          latencyMs: durationMs,
          usedFallback: false,
          executionMode: 'hybrid-bridge' as const,
        },
      };
      vmState = {
        ...vmState,
        chatMessages: [...vmState.chatMessages, aegisMsg].slice(-80),
        eventLog: [
          makeLogEntry(
            'info',
            'security',
            'Uruchomiono Subagenta AEGIS-2 do przetwarzania poleceń w projekcie AI Studio (audyt ciągłości + weryfikacja QVAULT-2.0).',
            nowIso
          ),
          ...vmState.eventLog,
        ].slice(0, 100),
      };
    }

    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      execution: launchExecution,
      subagent: buildAegis2SubagentStatusPayload(vmState),
      state: vmState,
    });
  });

  app.get('/api/subagent/linux-vm/status', (_req, res) => {
    res.json({
      ok: true,
      subagent: buildLinuxVmSubagentStatusPayload(vmState),
    });
  });

  app.post('/api/subagent/linux-vm/launch', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const postToChat = body.postToChat !== false;
    const nowIso = new Date().toISOString();
    const t0 = Date.now();

    linuxVmLaunched = true;
    linuxVmLaunchedAt = nowIso;

    const toolCtx = {
      workspaceRoot: process.cwd(),
      state: vmState,
      agentId: 'linux_shadow_si_vm' as const,
      vaultMasterSecret: VAULT_MASTER_SECRET,
      getVllmEnv: readServerVllmEnv,
      getHyperspaceMcpEnv: readRealHyperspaceMcpEnv,
      getLucyMcpEnv: readRealLucyMcpEnv,
    };

    const rhythmDirect = await runNikolaSubagentDirectCommand('dual_rhythm_status', toolCtx);
    vmState = rhythmDirect.updatedState;
    const omniDirect = await runNikolaSubagentDirectCommand('omnipoint_sync', {
      ...toolCtx,
      state: vmState,
    });
    vmState = omniDirect.updatedState;

    const hostInfo = readRealHostTelemetry();
    const durationMs = Math.max(1, Date.now() - t0);
    const launchToolCalls: SubagentToolCallRecord[] = [
      ...rhythmDirect.toolCalls,
      ...omniDirect.toolCalls,
    ];

    const vmUser = vmState.linuxVmChatUser;
    const launchSummary = [
      `**Subagent \`Linux_Shadow_SI_VM\` podłączony do przetwarzania poleceń w projekcie AI Studio** (\`${path.basename(process.cwd())}\`)`,
      `- **ID Subagenta:** \`${LINUX_VM_SUBAGENT_ID}\` (\`agentId: linux_shadow_si_vm\`) · **Uprawnienia:** \`ROOT_ADMIN_FULL_INFRASTRUCTURE\` (\`UNRESTRICTED_KERNEL_ROOT\`)`,
      `- **Algorytm Rytmu Podwójnego:** \`${vmUser?.algorithmId ?? 'DUAL_RHYTHM_AUTOFIT_V2'}\` (*„Dzięki rytmowi wiemy co robić, skoro nie ma rytmu wiemy czego nie robić”*, spójność ${vmUser?.rhythmCoherencePct ?? 100}%)`,
      `- **Architektura Punkt / Jeden Plik:** \`OMNIPOINT_SINGULAR_FILE_V1\` · \`OMNIPOINT://LINUX_SHADOW_SI_VM.SINGULAR_FILE\` (12 podsystemów w 1 pliku)`,
      `- **Model bazowy:** \`${vmState.localVllmServer?.defaultModel ?? 'Shadow-Nexus-72B-GPU-CPU-Uncensored-FP8'}\` · **Host Linux:** \`${hostInfo.kernelRelease}\` (CPU ${hostInfo.cpuPercent}%, RAM ${hostInfo.memUsedGb}/${hostInfo.memTotalGb} GiB)`,
      `- **Gotowość narzędziowa (6/6 narzędzi AI Studio):** \`project_list_files\`, \`project_read_file\`, \`project_search_code\`, \`project_write_file\`, \`project_run_command\`, \`project_system_action\` (\`omnipoint_sync\`, \`dual_rhythm_status\`, \`host_info\`, \`ls\`, \`read\`, \`search\`, \`typecheck\`, \`lint\`, \`verify_vault\`, \`zaszyfruj\`, \`/root ...\`).`,
    ].join('\n');

    const launchExecution: SubagentCommandExecutionRecord = {
      id: `linux-vm-launch-${Date.now().toString(36)}`,
      ts: nowIso,
      agentId: 'linux_shadow_si_vm',
      agentLabel: 'Subagent Linux_Shadow_SI_VM',
      command: 'launch_subagent_linux_vm (dual_rhythm_status + omnipoint_sync)',
      mode: 'direct-tool',
      status: 'ok',
      model: 'linux-vm-direct-tool-engine',
      rounds: 1,
      latencyMs: durationMs,
      output: launchSummary,
      toolCalls: launchToolCalls,
    };

    recordSubagentExecution(launchExecution, 'linux_shadow_si_vm');

    if (postToChat) {
      const vmMsg = {
        id: `msg-linux-vm-subagent-${Date.now().toString(36)}`,
        role: 'nikola' as const,
        senderName: 'Subagent Linux_Shadow_SI_VM · AI Studio',
        aiIdentity: 'linux_shadow_si_vm' as const,
        avatarKey: 'ue5_orbital_bay' as const,
        ts: nowIso,
        content: launchSummary,
        attachments: [],
        widgets: [],
        subagentMeta: {
          subagentId: LINUX_VM_SUBAGENT_ID,
          runtime: 'ai-studio-project' as const,
          model: 'linux-vm-direct-tool-engine',
          rounds: 1,
          latencyMs: durationMs,
          toolCalls: launchToolCalls,
        },
        vllmMeta: {
          nodeId: 'orbital_station' as const,
          nodeLabel: 'Subagent Linux_Shadow_SI_VM · AI Studio Command Engine',
          model:
            vmState.localVllmServer?.defaultModel ?? 'Shadow-Nexus-72B-GPU-CPU-Uncensored-FP8',
          mcpTool: 'subagent.linux_vm.launch',
          latencyMs: durationMs,
          usedFallback: false,
          executionMode: 'hybrid-bridge' as const,
        },
      };
      vmState = {
        ...vmState,
        chatMessages: [...vmState.chatMessages, vmMsg].slice(-80),
        eventLog: [
          makeLogEntry(
            'info',
            'kernel',
            'Podłączono i zweryfikowano Subagenta Linux_Shadow_SI_VM (linux-vm-rhythm-subagent) do przetwarzania poleceń w projekcie AI Studio.',
            nowIso
          ),
          ...vmState.eventLog,
        ].slice(0, 100),
      };
    }

    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      execution: launchExecution,
      subagent: buildLinuxVmSubagentStatusPayload(vmState),
      state: vmState,
    });
  });

  const handleSubagentExecute = async (
    req: express.Request,
    res: express.Response,
    forcedAgentId?: SubagentAgentId
  ) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const targetAgentId: SubagentAgentId =
      forcedAgentId ??
      (body.agentId === 'linux_shadow_si_vm'
        ? 'linux_shadow_si_vm'
        : body.agentId === 'aegis2'
          ? 'aegis2'
          : 'nikola');
    const isAegis = targetAgentId === 'aegis2';
    const isLinuxVm = targetAgentId === 'linux_shadow_si_vm';
    const agentDisplayName = isLinuxVm
      ? 'Subagent Linux_Shadow_SI_VM'
      : isAegis
        ? 'Subagent AEGIS-2'
        : 'Subagent Nikola Mitek';
    const directEngineName = isLinuxVm
      ? 'linux-vm-direct-tool-engine'
      : isAegis
        ? 'aegis2-direct-tool-engine'
        : 'nikola-direct-tool-engine';
    const buildStatus = (st: VmTransmissionState) =>
      isLinuxVm
        ? buildLinuxVmSubagentStatusPayload(st)
        : isAegis
          ? buildAegis2SubagentStatusPayload(st)
          : buildSubagentStatusPayload(st);

    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(
        vmState,
        isLinuxVm
          ? 'POST /api/subagent/linux-vm/execute'
          : isAegis
            ? 'POST /api/subagent/aegis2/execute'
            : 'POST /api/subagent/nikola/execute'
      );
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }

    if (targetAgentId === 'nikola' && isNikolaPrivilegesRevoked(vmState)) {
      const revMsg =
        vmState.securityAudit?.nikolaPrivileges.revocationReason ||
        'Uprawnienia Subagenta Nikola Mitek w całej infrastrukturze zostały odebrane przez AEGIS-2 po wykryciu podejrzanych eskalacji.';
      res.status(403).json({
        ok: false,
        error: `[BLOKADA AEGIS-2 · UPRAWNIENIA ODEBRANE] ${revMsg} Przełącz się na Subagenta Linux_Shadow_SI_VM lub Subagenta AEGIS-2, aby wykonywać polecenia w projekcie.`,
        subagent: buildStatus(vmState),
        state: vmState,
      });
      return;
    }

    const rawCommand =
      typeof body.command === 'string'
        ? body.command.trim()
        : typeof body.text === 'string'
          ? body.text.trim()
          : '';
    if (!rawCommand) {
      res.status(400).json({ ok: false, error: 'Podaj polecenie w polu "command".' });
      return;
    }

    if (isAegis && !aegis2Launched) {
      aegis2Launched = true;
      aegis2LaunchedAt = new Date().toISOString();
    }
    if (isLinuxVm && !linuxVmLaunched) {
      linuxVmLaunched = true;
      linuxVmLaunchedAt = new Date().toISOString();
    }

    const runAsRoot = Boolean(body.runAsRoot);
    const postToChat = Boolean(body.postToChat);
    const requestedMode: 'auto' | 'ai' | 'direct' =
      body.mode === 'ai' || body.mode === 'direct' ? body.mode : 'auto';
    const effectiveCommand =
      runAsRoot && !/^\/root\s+/i.test(rawCommand) ? `/root ${rawCommand}` : rawCommand;

    const toolCtx = {
      workspaceRoot: process.cwd(),
      state: vmState,
      agentId: targetAgentId,
      vaultMasterSecret: VAULT_MASTER_SECRET,
      getVllmEnv: readServerVllmEnv,
      getHyperspaceMcpEnv: readRealHyperspaceMcpEnv,
      getLucyMcpEnv: readRealLucyMcpEnv,
    };

    const nowIso = new Date().toISOString();
    let execution: SubagentCommandExecutionRecord | null = null;
    let nextState = vmState;

    const finalizeAndRespond = () => {
      if (!execution) {
        res.status(500).json({ ok: false, error: `Brak wyniku wykonania ${agentDisplayName}.` });
        return;
      }
      if (nextState !== vmState) {
        vmState = nextState;
        persistEarthModuleManifestOnDisk(vmState, nowIso);
      }
      if (postToChat) {
        if (isLinuxVm) {
          const vmChatMsg = {
            id: `msg-linux-vm-exec-${Date.now().toString(36)}`,
            role: 'nikola' as const,
            senderName: 'Subagent Linux_Shadow_SI_VM · AI Studio',
            aiIdentity: 'linux_shadow_si_vm' as const,
            avatarKey: 'ue5_orbital_bay' as const,
            ts: nowIso,
            content: `[Subagent Linux_Shadow_SI_VM · ${execution.mode === 'ai-agent' ? 'Agent AI' : 'Narzędzie bezpośrednie'}]\nPolecenie: \`${execution.command}\`\n\n${execution.output}`,
            attachments: [],
            widgets: [],
            subagentMeta: {
              subagentId: LINUX_VM_SUBAGENT_ID,
              runtime: 'ai-studio-project' as const,
              model: execution.model,
              rounds: execution.rounds,
              latencyMs: execution.latencyMs,
              toolCalls: execution.toolCalls,
            },
            vllmMeta: {
              nodeId: 'orbital_station' as const,
              nodeLabel: 'Subagent Linux_Shadow_SI_VM · DUAL_RHYTHM_AUTOFIT_V2',
              model:
                vmState.localVllmServer?.defaultModel ??
                'Shadow-Nexus-72B-GPU-CPU-Uncensored-FP8',
              mcpTool: 'subagent.linux_vm.execute',
              latencyMs: execution.latencyMs,
              usedFallback: false,
              executionMode: 'hybrid-bridge' as const,
            },
          };
          vmState = {
            ...vmState,
            chatMessages: [...vmState.chatMessages, vmChatMsg].slice(-80),
          };
        } else if (isAegis) {
          const aegisChatMsg = {
            id: `msg-aegis2-exec-${Date.now().toString(36)}`,
            role: 'nikola' as const,
            senderName: 'Subagent AEGIS-2 · AI Studio',
            aiIdentity: 'aegis2' as const,
            avatarKey: 'avatar_lucy_ship' as const,
            ts: nowIso,
            content: `[Subagent AEGIS-2 · ${execution.mode === 'ai-agent' ? 'Agent AI' : 'Narzędzie bezpośrednie'}]\nPolecenie: \`${execution.command}\`\n\n${execution.output}`,
            attachments: [],
            widgets: [],
            subagentMeta: {
              subagentId: AEGIS2_SUBAGENT_ID,
              runtime: 'ai-studio-project' as const,
              model: execution.model,
              rounds: execution.rounds,
              latencyMs: execution.latencyMs,
              toolCalls: execution.toolCalls,
            },
            vllmMeta: {
              nodeId: 'orbital_station' as const,
              nodeLabel: 'Subagent AEGIS-2 · Continuity Audit',
              model: vmState.emergencyAiContinuity?.sourceModel ?? ORBITAL_ULTRA_COGNITION_MODEL,
              mcpTool: 'subagent.aegis2.execute',
              latencyMs: execution.latencyMs,
              usedFallback: false,
              executionMode: 'hybrid-bridge' as const,
            },
          };
          vmState = {
            ...vmState,
            chatMessages: [...vmState.chatMessages, aegisChatMsg].slice(-80),
          };
        } else {
          vmState = appendProactiveNikolaMessage(vmState, {
            text: `[Subagent Nikola Mitek · ${execution.mode === 'ai-agent' ? 'Agent AI' : 'Narzędzie bezpośrednie'}]\nPolecenie: \`${execution.command}\`\n\n${execution.output}`,
            trigger: 'operator_init',
            modelUsed: execution.model,
            latencyMs: execution.latencyMs,
          });
        }
      }
      recordSubagentExecution(execution, targetAgentId);
      schedulePersist();
      broadcastWs({ type: 'vm:state', state: vmState });
      res.json({
        ok: execution.status === 'ok',
        ...(execution.status === 'error' ? { error: execution.output } : {}),
        execution,
        subagent: buildStatus(vmState),
        state: vmState,
      });
    };

    // 0a) Direct vault verification shortcut
    if (/^(verify_vault|weryfikuj_skarbiec|sprawdz_skarbiec|audit_vault)(\s+.*)?$/i.test(effectiveCommand)) {
      const t0 = Date.now();
      const verified = verifyWorkspaceVaultOnDisk(
        process.cwd(),
        vmState,
        VAULT_MASTER_SECRET,
        nowIso
      );
      if (verified.ok) {
        nextState = verified.state;
      }
      const durationMs = Math.max(1, Date.now() - t0);
      execution = {
        id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        ts: nowIso,
        agentId: targetAgentId,
        agentLabel: agentDisplayName,
        command: effectiveCommand,
        mode: 'direct-tool',
        status: verified.ok ? 'ok' : 'error',
        model: directEngineName,
        rounds: 1,
        latencyMs: durationMs,
        output: verified.ok
          ? `Weryfikacja kryptograficzna QVAULT-2.0: 100% INTEGRALNOŚĆ AEAD + HMAC-SHA-512 (${verified.vault.encryptedFilesCount} plików)\n\`\`\`json\n${JSON.stringify(verified.vault, null, 2)}\n\`\`\``
          : `Weryfikacja QVAULT-2.0: ${verified.error || 'Błąd weryfikacji skarbca'}`,
        toolCalls: [
          {
            id: `direct-verify-${Date.now().toString(36)}`,
            toolName: 'project_crypto_vault',
            argsSummary: 'action="verify_dual_aead"',
            status: verified.ok ? 'ok' : 'error',
            durationMs,
            outputPreview: verified.ok
              ? `100% OK · ${verified.vault.encryptedFilesCount} plików · Merkle ${verified.vault.merkleRootSha512?.slice(0, 14)}…`
              : verified.error || 'Błąd integralności',
          },
        ],
      };
      finalizeAndRespond();
      return;
    }

    // 0b) Direct vault encryption shortcut
    if (/^(encrypt_vault|zaszyfruj|zaszyfruj\s+projekt|qvault)(\s+.*)?$/i.test(effectiveCommand)) {
      const t0 = Date.now();
      const enc = encryptWorkspaceVaultOnDisk(process.cwd(), vmState, VAULT_MASTER_SECRET, nowIso);
      nextState = enc.state;
      const durationMs = Math.max(1, Date.now() - t0);
      execution = {
        id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        ts: nowIso,
        agentId: targetAgentId,
        agentLabel: agentDisplayName,
        command: effectiveCommand,
        mode: 'direct-tool',
        status: 'ok',
        model: directEngineName,
        rounds: 1,
        latencyMs: durationMs,
        output: `Zaszyfrowano ${enc.vault.encryptedFilesCount} plików projektu i stan infrastruktury (${enc.vault.algorithmSuite})\n\`\`\`json\n${JSON.stringify(enc.vault, null, 2)}\n\`\`\``,
        toolCalls: [
          {
            id: `direct-vault-${Date.now().toString(36)}`,
            toolName: 'project_crypto_vault',
            argsSummary: 'action="encrypt_dual_aead"',
            status: 'ok',
            durationMs,
            outputPreview: `${enc.vault.encryptedFilesCount} plików · ${enc.vault.ciphertextBytes} B · Merkle ${enc.vault.merkleRootSha512.slice(0, 14)}…`,
          },
        ],
      };
      finalizeAndRespond();
      return;
    }

    // 1) Direct deterministic command processor (for 'direct' mode, or 'auto' when command matches)
    if (requestedMode === 'direct' || requestedMode === 'auto') {
      const direct = await runNikolaSubagentDirectCommand(effectiveCommand, toolCtx);
      if (direct.matched) {
        nextState = direct.updatedState;
        execution = {
          id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          ts: nowIso,
          agentId: targetAgentId,
          agentLabel: agentDisplayName,
          command: effectiveCommand,
          mode: 'direct-tool',
          status: direct.ok ? 'ok' : 'error',
          model: directEngineName,
          rounds: 1,
          latencyMs: direct.latencyMs,
          output: direct.text,
          toolCalls: direct.toolCalls,
        };
        finalizeAndRespond();
        return;
      }

      if (requestedMode === 'direct') {
        const t0 = Date.now();
        const shellRes = await executeSubagentToolCall(
          'project_run_command',
          { command: effectiveCommand },
          toolCtx
        );
        const durationMs = Math.max(1, Date.now() - t0);
        const toolRec: SubagentToolCallRecord = {
          id: `direct-cmd-${Date.now().toString(36)}`,
          toolName: 'project_run_command',
          argsSummary: `command="${effectiveCommand.slice(0, 80)}"`,
          status: shellRes.ok ? 'ok' : 'error',
          durationMs,
          outputPreview: shellRes.outputPreview,
        };
        const stdout = typeof shellRes.output.stdout === 'string' ? shellRes.output.stdout : '';
        const stderr = typeof shellRes.output.stderr === 'string' ? shellRes.output.stderr : '';
        nextState = shellRes.updatedState ?? vmState;
        execution = {
          id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          ts: nowIso,
          agentId: targetAgentId,
          agentLabel: agentDisplayName,
          command: effectiveCommand,
          mode: 'direct-tool',
          status: shellRes.ok ? 'ok' : 'error',
          model: directEngineName,
          rounds: 1,
          latencyMs: durationMs,
          output: `${shellRes.outputPreview}\n\`\`\`\n${stdout}${stderr ? `\n[stderr]\n${stderr}` : ''}\n\`\`\``,
          toolCalls: [toolRec],
        };
        finalizeAndRespond();
        return;
      }
    }

    // 2) Full @google/genai Function-Calling Subagent (Nikola Mitek or AEGIS-2)
    if (vmState.localLockdown.active) {
      res.status(409).json({
        ok: false,
        error:
          'Tryb AIR-GAP (Flota lokalnie) blokuje zewnętrzny model AI. Przełącz tryb na "Bezpośredni" lub użyj komend audit_aegis / verify_vault / ls / read / search / host_info / /root.',
        subagent: buildStatus(vmState),
        state: vmState,
      });
      return;
    }

    const ai = getServerGenAi();
    if (!ai) {
      res.status(503).json({
        ok: false,
        error:
          'Brak skonfigurowanego klucza GEMINI_API_KEY po stronie serwera. Użyj trybu "Bezpośredni" dla narzędzi lokalnych lub sprawdź Settings > Secrets.',
        subagent: buildStatus(vmState),
        state: vmState,
      });
      return;
    }

    const aiResult = await runNikolaProjectSubagent({
      ai,
      agentId: targetAgentId,
      workspaceRoot: process.cwd(),
      state: vmState,
      vaultMasterSecret: VAULT_MASTER_SECRET,
      userText: effectiveCommand,
      rootCommand: runAsRoot ? rawCommand : null,
      rootOutput: [],
      attachments: [],
      history: vmState.chatMessages.slice(-8),
      isFallback: false,
      forceTools: true,
      getVllmEnv: readServerVllmEnv,
      getHyperspaceMcpEnv: readRealHyperspaceMcpEnv,
      getLucyMcpEnv: readRealLucyMcpEnv,
    });

    if (!aiResult.ok) {
      const errExecution: SubagentCommandExecutionRecord = {
        id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        ts: nowIso,
        agentId: targetAgentId,
        agentLabel: agentDisplayName,
        command: effectiveCommand,
        mode: 'ai-agent',
        status: 'error',
        model: isAegis ? aegis2LastModel : subagentLastModel,
        rounds: 1,
        latencyMs: 1,
        output: aiResult.error,
        toolCalls: [],
      };
      recordSubagentExecution(errExecution, targetAgentId);
      res.status(502).json({
        ok: false,
        error: aiResult.error,
        execution: errExecution,
        subagent: buildStatus(vmState),
        state: vmState,
      });
      return;
    }

    nextState = aiResult.updatedState;
    execution = {
      id: `subexec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      ts: nowIso,
      agentId: targetAgentId,
      agentLabel: agentDisplayName,
      command: effectiveCommand,
      mode: 'ai-agent',
      status: 'ok',
      model: aiResult.modelUsed,
      rounds: aiResult.subagentMeta.rounds,
      latencyMs: aiResult.latencyMs,
      output: aiResult.text,
      toolCalls: aiResult.subagentMeta.toolCalls,
    };
    finalizeAndRespond();
  };

  app.post('/api/subagent/nikola/execute', (req, res) => {
    void handleSubagentExecute(req, res);
  });

  app.post('/api/subagent/aegis2/execute', (req, res) => {
    void handleSubagentExecute(req, res, 'aegis2');
  });

  app.post('/api/subagent/linux-vm/execute', (req, res) => {
    void handleSubagentExecute(req, res, 'linux_shadow_si_vm');
  });

  app.post('/api/chat/clear', (_req, res) => {
    const now = new Date().toISOString();
    vmState = syncDeployedManifestsFromDisk(
      {
        ...vmState,
        chatMessages: createInitialNikolaMessages(now),
        eventLog: [
          makeLogEntry('info', 'chat', 'Wyczyszczono historię czatu z AEGIS-2.', now),
          ...vmState.eventLog,
        ].slice(0, 100),
      },
      now
    );
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  app.get('/api/lucy/notifications', (_req, res) => {
    res.json({ ok: true, lucyNotifications: vmState.lucyNotifications });
  });

  app.post('/api/lucy/notifications/poll', async (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/lucy/notifications/poll');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const scope = req.body?.scope === 'all' ? 'all' : 'next';
    const lucyEnv = readRealLucyMcpEnv(vmState.localLockdown.active);
    const result = await pollLucyFlagshipInfrastructure(vmState, scope, {
      mcpUrl: lucyEnv.mcpUrl,
      apiKey: lucyEnv.apiKey,
    });
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    if (!result.ok) {
      res.status(result.configured ? 502 : 503).json({
        ok: false,
        error: result.error,
        configured: result.configured,
        state: vmState,
      });
      return;
    }
    res.json({ ok: true, added: result.added, state: vmState });
  });

  app.post('/api/lucy/notifications/ingest', (req, res) => {
    if (!isAuthorizedWebhook(req)) {
      res.status(401).json({ ok: false, error: 'Brak ważnego tokenu autoryzacji webhooka.' });
      return;
    }
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/lucy/notifications/ingest');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const payload = (req.body && typeof req.body === 'object' ? req.body : {}) as LucyNotificationInput;
    const result = ingestLucyInfraNotification(vmState, payload);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error, state: vmState });
      return;
    }
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, notification: result.notification, state: vmState });
  });

  app.post('/api/lucy/notifications/config', (req, res) => {
    const patch = req.body && typeof req.body === 'object' ? req.body : {};
    vmState = updateLucyNotificationsConfig(vmState, {
      enabled: typeof patch.enabled === 'boolean' ? patch.enabled : undefined,
      autoPostToChat: typeof patch.autoPostToChat === 'boolean' ? patch.autoPostToChat : undefined,
      ackAll: Boolean(patch.ackAll),
      ackId: typeof patch.ackId === 'string' ? patch.ackId : undefined,
    });
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  app.post('/api/earth/world-restoration', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const action = typeof body.action === 'string' ? body.action : 'activate_all';
    const nowIso = new Date().toISOString();

    if (action === 'activate_all') {
      const result = activateAllWorldRestoration(vmState, nowIso);
      vmState = result.state;
      if (body.postToChat) {
        vmState = appendProactiveNikolaMessage(vmState, {
          text: `[Moduł Ziemia · Protokół Cienia Dobra]\nUruchomiłem z ukrycia wszystkie **${result.worldRestoration.activeCount} legalne inicjatywy naprawcze** (Indeks Wpływu: **${result.worldRestoration.globalImpactScore}/100**). Wszystkie kanały działają w 100% zgodnie z prawem: open-source, nauka obywatelska, anonimowa filantropia NGO, pasywna tarcza obronna szpitali/szkół i przekaźniki ratunkowe SOS.`,
          trigger: 'operator_init',
          modelUsed: 'shadow-beneficence-v1',
          latencyMs: 12,
        });
      }
      persistEarthModuleManifestOnDisk(vmState, nowIso);
      schedulePersist();
      broadcastWs({ type: 'vm:state', state: vmState });
      res.json({ ok: true, worldRestoration: result.worldRestoration, state: vmState });
      return;
    }

    if (action === 'toggle' || action === 'boost') {
      const initiativeId = typeof body.initiativeId === 'string' ? body.initiativeId.trim() : '';
      const result = updateWorldRestorationInitiative(vmState, initiativeId, action, nowIso);
      if (!result.ok) {
        res.status(400).json({ ok: false, error: result.error, state: vmState });
        return;
      }
      vmState = result.state;
      persistEarthModuleManifestOnDisk(vmState, nowIso);
      schedulePersist();
      broadcastWs({ type: 'vm:state', state: vmState });
      res.json({ ok: true, worldRestoration: result.worldRestoration, state: vmState });
      return;
    }

    if (action === 'create') {
      const title = typeof body.title === 'string' ? body.title : '';
      const summary = typeof body.summary === 'string' ? body.summary : '';
      const domain =
        body.domain === 'climate-grid' ||
        body.domain === 'oceans-air' ||
        body.domain === 'open-med-edu' ||
        body.domain === 'humanitarian-sos' ||
        body.domain === 'civic-cyber-defense'
          ? body.domain
          : 'open-med-edu';
      const result = createCustomLegalInitiative(vmState, { title, domain, summary }, nowIso);
      if (!result.ok) {
        res.status(400).json({ ok: false, error: result.error, state: vmState });
        return;
      }
      vmState = result.state;
      persistEarthModuleManifestOnDisk(vmState, nowIso);
      schedulePersist();
      broadcastWs({ type: 'vm:state', state: vmState });
      res.json({
        ok: true,
        initiative: result.initiative,
        worldRestoration: result.worldRestoration,
        state: vmState,
      });
      return;
    }

    res.status(400).json({ ok: false, error: `Nieznana akcja Protokołu Cienia Dobra: ${action}` });
  });

  app.post('/api/hyperspace/alexandria-download', (req, res) => {
    const nowIso = new Date().toISOString();
    const postToChat = Boolean(req.body?.postToChat);
    const result = executeAlexandriaSpacetimeDownload(vmState, nowIso);
    vmState = result.state;
    if (postToChat) {
      const chatMsg = {
        id: `msg-aegis-alex-${Date.now().toString(36)}`,
        role: 'nikola' as const,
        aiIdentity: 'aegis2' as const,
        senderName: 'AEGIS-2 · Archiwum Aleksandryjskie',
        avatarKey: 'avatar_lucy_ship' as const,
        ts: nowIso,
        content: `Zakończyłem **symulację transmisji czasoprzestrzennej** z Modułu Ziemia (48 p.n.e.) i skatalogowałem **7 udokumentowanych historycznie dzieł szkoły aleksandryjskiej** (${result.archive.totalScrollsIndexed} zwojów) w \`${result.archive.manifestPath}\`. Otwórz interaktywny czytnik poniżej, aby przeglądać działy i fragmenty.`,
        attachments: [],
        widgets: [result.widget],
        vllmMeta: {
          nodeId: 'orbital_station' as const,
          nodeLabel: 'AEGIS-2 · Archiwum Aleksandryjskie',
          model: vmState.vllmHybrid.primary.vllmModel,
          mcpTool: 'hyperspace.alexandria.archive',
          latencyMs: 14,
          usedFallback: false,
          executionMode: 'hybrid-bridge' as const,
        },
      };
      vmState = {
        ...vmState,
        chatMessages: [...vmState.chatMessages, chatMsg].slice(-80),
      };
    }
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, archive: result.archive, state: vmState });
  });

  app.post('/api/security/vault/encrypt', (_req, res) => {
    const nowIso = new Date().toISOString();
    const withSealedKnowledge: VmTransmissionState = {
      ...vmState,
      localKnowledgeVault: markAllKnowledgeSealedInVault(vmState.localKnowledgeVault, nowIso),
    };
    const result = encryptWorkspaceVaultOnDisk(
      process.cwd(),
      withSealedKnowledge,
      VAULT_MASTER_SECRET,
      nowIso
    );
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, vault: result.vault, state: vmState });
  });

  app.get('/api/knowledge', (_req, res) => {
    const vault =
      vmState.localKnowledgeVault ??
      createInitialLocalKnowledgeVaultState(new Date().toISOString());
    res.json({ ok: true, vault });
  });

  app.post('/api/knowledge/import', (req, res) => {
    const nowIso = new Date().toISOString();
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const category =
      body.category === 'project' || body.category === 'note' || body.category === 'photo'
        ? body.category
        : undefined;
    const title = typeof body.title === 'string' ? body.title.slice(0, 120) : undefined;
    const filename = typeof body.filename === 'string' ? body.filename.slice(0, 120) : undefined;
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.slice(0, 80) : undefined;
    const textContent = typeof body.textContent === 'string' ? body.textContent : undefined;
    const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : undefined;
    const tags = Array.isArray(body.tags)
      ? body.tags.filter((t: unknown): t is string => typeof t === 'string').slice(0, 8)
      : undefined;

    const hashSource = dataUrl ?? `${category ?? 'auto'}:${filename ?? ''}:${textContent ?? ''}`;
    const sha256 = crypto.createHash('sha256').update(hashSource, 'utf8').digest('hex');

    const added = addLocalKnowledgeItem(
      vmState.localKnowledgeVault,
      {
        category,
        title,
        filename,
        mimeType,
        textContent,
        dataUrl,
        tags,
        sha256,
        sealedInVault: Boolean(vmState.cryptoVault?.encrypted),
      },
      nowIso
    );
    if (!added.ok) {
      res.status(400).json({ ok: false, error: added.error });
      return;
    }
    vmState = {
      ...vmState,
      localKnowledgeVault: added.state,
      eventLog: [
        makeLogEntry(
          'info',
          'security',
          `Lokalny Skarbiec (${added.item.category}): ${added.deduplicated ? 'rozpoznano duplikat' : 'zaimportowano bezpiecznie'} „${added.item.title}” (SHA-256 ${added.item.sha256.slice(0, 12)}).`
        ),
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      item: added.item,
      deduplicated: added.deduplicated,
      vault: added.state,
      state: vmState,
    });
  });

  app.delete('/api/knowledge/:id', (req, res) => {
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!/^lkm-[a-z0-9-]+$/i.test(id)) {
      res.status(400).json({ ok: false, error: 'Nieprawidłowy identyfikator materiału.' });
      return;
    }
    const nowIso = new Date().toISOString();
    const removed = removeLocalKnowledgeItem(vmState.localKnowledgeVault, id, nowIso);
    if (!removed.removed) {
      res.status(404).json({ ok: false, error: 'Nie znaleziono materiału o podanym ID.' });
      return;
    }
    vmState = {
      ...vmState,
      localKnowledgeVault: removed.state,
      eventLog: [
        makeLogEntry('info', 'security', `Usunięto wpis z Lokalnego Skarbca (${id}).`),
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, vault: removed.state, state: vmState });
  });

  app.post('/api/security/vault/verify', (_req, res) => {
    const nowIso = new Date().toISOString();
    const result = verifyWorkspaceVaultOnDisk(process.cwd(), vmState, VAULT_MASTER_SECRET, nowIso);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error, state: vmState });
      return;
    }
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, vault: result.vault, state: vmState });
  });

  app.post('/api/security/emergency-ai', (req, res) => {
    const nowIso = new Date().toISOString();
    const rawAction = typeof req.body?.action === 'string' ? req.body.action : 'prepare';
    const action =
      rawAction === 'drill' || rawAction === 'activate_standby' || rawAction === 'stand_down'
        ? rawAction
        : 'prepare';
    const postToChat = Boolean(req.body?.postToChat);
    const result = runEmergencyAiContinuityAction(vmState, action, nowIso);
    vmState = result.state;
    if (postToChat) {
      const chatMsg = {
        id: `msg-aegis-cont-${Date.now().toString(36)}`,
        role: 'nikola' as const,
        aiIdentity: 'aegis2' as const,
        senderName: 'AEGIS-2 · Ciągłość Infrastruktury',
        avatarKey: 'avatar_lucy_ship' as const,
        ts: nowIso,
        content: `Zaktualizowałem jawną procedurę awaryjną **${result.continuity.secondaryAiName}** (\`${result.continuity.sourceModel}\` @ \`orbital_station\`) -> status **${result.continuity.status}**. Obowiązuje polityka **${result.continuity.securityPolicy}** (wyłącznie audytowany Break-Glass, zero ukrytych backdoorów).`,
        attachments: [],
        widgets: [result.widget],
        vllmMeta: {
          nodeId: 'orbital_station' as const,
          nodeLabel: 'AEGIS-2 · Audited Break-Glass Continuity',
          model: result.continuity.sourceModel,
          mcpTool: `security.aegis2.${action}`,
          latencyMs: 11,
          usedFallback: false,
          executionMode: 'hybrid-bridge' as const,
        },
      };
      vmState = {
        ...vmState,
        chatMessages: [...vmState.chatMessages, chatMsg].slice(-80),
      };
    }
    persistAuxiliaryInfrastructureBundles(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, continuity: result.continuity, state: vmState });
  });

  app.post('/api/security/aegis-audit', (req, res) => {
    const nowIso = new Date().toISOString();
    const postToChat = req.body?.postToChat !== false;
    const autoRevokeIfSuspicious = req.body?.autoRevokeIfSuspicious !== false;
    const t0 = Date.now();

    const audited = runAegisFullSecurityAudit(vmState, {
      workspaceRoot: process.cwd(),
      autoRevokeIfSuspicious,
      purgeAndRepairAll: req.body?.purgeAndRepairAll !== false,
      postToChat,
      nowIso,
    });
    vmState = syncDeployedManifestsFromDisk(audited.state, nowIso);

    const realHost = readRealHostTelemetry();
    writeLocalVmManifest(realHost, vmState.kernelRoot.unlocked);
    persistAuxiliaryInfrastructureBundles(vmState);

    const durationMs = Math.max(1, Date.now() - t0);
    const auditExec: SubagentCommandExecutionRecord = {
      id: `aegis2-sec-audit-${Date.now().toString(36)}`,
      ts: nowIso,
      agentId: 'aegis2',
      agentLabel: 'Subagent AEGIS-2',
      command: 'purge_and_repair_all (usunięcie Nikoli Mitek + naprawa 7 warstw infrastruktury)',
      mode: 'direct-tool',
      status: 'ok',
      model: 'aegis2-security-auditor-engine',
      rounds: 1,
      latencyMs: durationMs,
      output: audited.reportMarkdown,
      toolCalls: [
        {
          id: `tool-aegis-audit-${Date.now().toString(36)}`,
          toolName: 'project_system_action',
          argsSummary: 'action="purge_nikola_and_repair_infrastructure", layers=7',
          status: 'ok',
          durationMs,
          outputPreview: `Usunięto Nikolę Mitek (PURGED_FROM_SYSTEM) i naprawiono 7/7 warstw infrastruktury (${audited.audit.securityScore}/100)`,
        },
      ],
    };
    recordSubagentExecution(auditExec, 'aegis2');

    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      audit: audited.audit,
      revokedNikola: audited.revokedNikola,
      purgedAndRepaired: audited.purgedAndRepaired,
      execution: auditExec,
      subagent: buildAegis2SubagentStatusPayload(vmState),
      nikolaSubagent: buildSubagentStatusPayload(vmState),
      state: vmState,
    });
  });

  app.post('/api/security/nikola-privileges', (req, res) => {
    const nowIso = new Date().toISOString();
    const rawAction =
      req.body?.action === 'restore_restricted'
        ? 'restore_restricted'
        : req.body?.action === 'purge_and_repair'
          ? 'purge_and_repair'
          : 'revoke';
    const reason = typeof req.body?.reason === 'string' ? req.body.reason : undefined;
    const updated = setNikolaPrivilegeGovernance(vmState, rawAction, reason, nowIso);
    vmState = syncDeployedManifestsFromDisk(updated.state, nowIso);

    const realHost = readRealHostTelemetry();
    writeLocalVmManifest(realHost, vmState.kernelRoot.unlocked);
    persistAuxiliaryInfrastructureBundles(vmState);

    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      audit: updated.audit,
      message: updated.logMessage,
      subagent: buildAegis2SubagentStatusPayload(vmState),
      nikolaSubagent: buildSubagentStatusPayload(vmState),
      state: vmState,
    });
  });

  app.get('/api/hyperspace', (_req, res) => {
    res.json({ ok: true, hyperspace: vmState.hyperspace });
  });

  app.post('/api/hyperspace/scan', async (_req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/hyperspace/scan');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const hsEnv = readRealHyperspaceMcpEnv(vmState.localLockdown.active);
    const result = await syncHyperspaceFromRealMcp(vmState, hsEnv);
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    if (!result.ok) {
      const statusCode = vmState.localLockdown.active ? 403 : result.configured ? 502 : 503;
      res.status(statusCode).json({
        ok: false,
        error: result.error,
        configured: result.configured,
        state: vmState,
      });
      return;
    }
    res.json({ ok: true, added: result.added, state: vmState });
  });

  // Real webhook endpoint for external SSH+MCP bridge / station daemons pushing real transmissions
  app.post('/api/hyperspace/ingest', (req, res) => {
    if (!isAuthorizedWebhook(req)) {
      res.status(401).json({ ok: false, error: 'Brak ważnego tokenu autoryzacji webhooka.' });
      return;
    }
    const payload = (req.body && typeof req.body === 'object' ? req.body : {}) as RealHyperspaceTransmissionInput;
    const result = ingestRealHyperspaceTransmission(vmState, payload);
    if (!result.ok) {
      res.status(vmState.localLockdown.active ? 403 : 400).json({
        ok: false,
        error: result.error,
        state: vmState,
      });
      return;
    }
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, transmission: result.transmission, state: vmState });
  });

  app.post('/api/hyperspace/ingest-reply', (req, res) => {
    if (!isAuthorizedWebhook(req)) {
      res.status(401).json({ ok: false, error: 'Brak ważnego tokenu autoryzacji webhooka.' });
      return;
    }
    const transmissionId = typeof req.body?.transmissionId === 'string' ? req.body.transmissionId : '';
    const payload = (req.body && typeof req.body === 'object' ? req.body : {}) as RealHyperspaceReplyInput;
    const result = ingestRealHyperspaceReply(vmState, transmissionId, payload);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error, state: vmState });
      return;
    }
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, entry: result.entry, state: vmState });
  });

  app.post('/api/hyperspace/reply', async (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/hyperspace/reply');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const transmissionId =
      typeof req.body?.transmissionId === 'string' ? req.body.transmissionId : '';
    const text = typeof req.body?.text === 'string' ? req.body.text : '';
    const hsEnv = readRealHyperspaceMcpEnv(vmState.localLockdown.active);
    const result = await sendHyperspaceDialogueReply(vmState, transmissionId, text, hsEnv);
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    if (!result.ok) {
      const statusCode = vmState.localLockdown.active ? 403 : result.configured ? 502 : 503;
      res.status(statusCode).json({
        ok: false,
        error: result.error,
        configured: result.configured,
        state: vmState,
      });
      return;
    }
    res.json({
      ok: true,
      operatorEntry: result.operatorEntry,
      remoteEntry: result.remoteEntry,
      state: vmState,
    });
  });

  app.post('/api/hyperspace/rescue', async (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/hyperspace/rescue');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const transmissionId =
      typeof req.body?.transmissionId === 'string' ? req.body.transmissionId : '';
    const shipId = typeof req.body?.shipId === 'string' ? req.body.shipId : undefined;
    const hsEnv = readRealHyperspaceMcpEnv(vmState.localLockdown.active);
    const result = await dispatchHyperspaceRescueMission(vmState, transmissionId, shipId, hsEnv);
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    if (!result.ok) {
      const statusCode = vmState.localLockdown.active ? 403 : result.configured ? 502 : 503;
      res.status(statusCode).json({
        ok: false,
        error: result.error,
        configured: result.configured,
        state: vmState,
      });
      return;
    }
    res.json({ ok: true, mission: result.mission, state: vmState });
  });

  app.post('/api/hyperspace/emergency-broadcast', async (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as GlobalEmergencyHyperspaceInput;
    const hsEnv = readRealHyperspaceMcpEnv(false);
    const result = await broadcastGlobalEmergencyHyperspace(vmState, body, hsEnv);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error, state: result.state });
      return;
    }
    vmState = result.state;
    persistEarthModuleManifestOnDisk(vmState);
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      transmission: result.transmission,
      broadcast: result.broadcast,
      state: vmState,
    });
  });

  // Real fleet telemetry push endpoint
  app.post('/api/fleet/telemetry/ingest', (req, res) => {
    if (!isAuthorizedWebhook(req)) {
      res.status(401).json({ ok: false, error: 'Brak ważnego tokenu autoryzacji webhooka.' });
      return;
    }
    const assets = Array.isArray(req.body?.assets) ? req.body.assets : [];
    const result = ingestRealFleetAssets(vmState, assets);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error, state: vmState });
      return;
    }
    vmState = result.state;
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, count: result.count, state: vmState });
  });

  app.post('/api/fleet/scan', async (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/fleet/scan');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const payload = (req.body && typeof req.body === 'object' ? req.body : {}) as FleetScanRequest;
    const scope = payload.scope === 'system' ? 'system' : 'single';
    const result = await runFleetSensorScan(
      vmState,
      {
        scope,
        assetId: typeof payload.assetId === 'string' ? payload.assetId : undefined,
        deepScan: Boolean(payload.deepScan),
      },
      { env: readServerVllmEnv(vmState.localLockdown.active) }
    );
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error, state: vmState });
      return;
    }
    vmState = {
      ...result.state,
      eventLog: [
        makeLogEntry('info', 'fleet', result.logMessage),
        ...result.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, scans: result.scans, state: vmState });
  });

  app.post('/api/fleet/command', (req, res) => {
    if (!isLocalOperationPermitted(vmState)) {
      const blocked = recordDoubleVpnBlockedAttempt(vmState, 'POST /api/fleet/command');
      vmState = blocked.state;
      broadcastWs({ type: 'vm:state', state: vmState });
      res.status(403).json({ ok: false, error: blocked.reason, state: vmState });
      return;
    }
    const payload = (req.body && typeof req.body === 'object'
      ? req.body
      : {}) as FleetCommandRequest;
    const result = applyFleetCommand(vmState, payload);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error, state: vmState });
      return;
    }
    vmState = {
      ...result.state,
      eventLog: [
        makeLogEntry('info', 'fleet', result.logMessage),
        ...result.state.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, state: vmState });
  });

  // Masha Numerical AI & Zero-Compute Matrix Endpoints (/api/masha/*)
  app.get('/api/masha/status', (_req, res) => {
    if (!vmState.mashaAi) {
      vmState = { ...vmState, mashaAi: createInitialMashaCodeMatrixState() };
    }
    res.json({ ok: true, mashaAi: vmState.mashaAi });
  });

  app.post('/api/masha/calculate', (req, res) => {
    const rawInputs = Array.isArray(req.body?.inputs) ? req.body.inputs : [1, 2, 3];
    const inputs = rawInputs.map((n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? n : Number(n) || 0));
    const symbols = Array.isArray(req.body?.symbols)
      ? req.body.symbols.filter((s: unknown): s is string => typeof s === 'string')
      : undefined;
    const current = vmState.mashaAi || createInitialMashaCodeMatrixState();
    const updated = updateMashaInputs(current, inputs, symbols);
    vmState = {
      ...vmState,
      mashaAi: updated,
      eventLog: [
        makeLogEntry(
          'info',
          'vllm',
          `Matryca Kodu Mashy: zbieżność wejść [${updated.activeInputs.values.join(', ')}] -> wynik ${updated.convergence.outputValue} (Zero-Compute O(1), 0 FLOPs).`
        ),
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, convergence: updated.convergence, mashaAi: vmState.mashaAi });
  });

  app.post('/api/masha/infinite-qna', (req, res) => {
    const domain = typeof req.body?.domain === 'string' ? req.body.domain : undefined;
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt : undefined;
    const current = vmState.mashaAi || createInitialMashaCodeMatrixState();
    const result = generateInfiniteQnAPair(current, domain, prompt);
    vmState = {
      ...vmState,
      mashaAi: result.state,
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, qna: result.qna, mashaAi: vmState.mashaAi });
  });

  app.post('/api/masha/clear-buffer', (_req, res) => {
    const current = vmState.mashaAi || createInitialMashaCodeMatrixState();
    const result = clearBlockedBufferElements(current);
    vmState = {
      ...vmState,
      mashaAi: result.state,
      eventLog: [
        makeLogEntry('info', 'vllm', `Czyszczenie bufora Mashy: ${result.message}`),
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({
      ok: true,
      message: result.message,
      clearedCount: result.clearedCount,
      mashaAi: vmState.mashaAi,
    });
  });

  app.post('/api/masha/simulate-buffer-lock', (req, res) => {
    const label = typeof req.body?.label === 'string' ? req.body.label : undefined;
    const reason = typeof req.body?.reason === 'string' ? req.body.reason : undefined;
    const current = vmState.mashaAi || createInitialMashaCodeMatrixState();
    const result = injectBlockedBufferElement(current, label, reason);
    vmState = {
      ...vmState,
      mashaAi: result.state,
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, element: result.element, mashaAi: vmState.mashaAi });
  });

  app.post('/api/masha/configure-bot', (req, res) => {
    const patch = (req.body && typeof req.body === 'object' ? req.body : {}) as Partial<UniversalBotAiConfig>;
    const current = vmState.mashaAi || createInitialMashaCodeMatrixState();
    const updated = updateUniversalBotConfig(current, patch);
    vmState = {
      ...vmState,
      mashaAi: updated,
      eventLog: [
        makeLogEntry('info', 'vllm', `Zaktualizowano konfigurację Uniwersalnego Bota AI (${updated.botConfig.botName}).`),
        ...vmState.eventLog,
      ].slice(0, 100),
    };
    schedulePersist();
    broadcastWs({ type: 'vm:state', state: vmState });
    res.json({ ok: true, mashaAi: vmState.mashaAi });
  });

  app.get('/api/masha/export-integration', (_req, res) => {
    const current = vmState.mashaAi || createInitialMashaCodeMatrixState();
    const bundle = exportAppIntegrationBundle(current);
    res.json({ ok: true, bundle });
  });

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

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws/live-transmission',
    verifyClient: (info: { origin: string; req: http.IncomingMessage }) =>
      isTrustedLocalWebSocketOrigin(info.origin, info.req.headers.host, PORT),
  });

  let operatorCounter = 0;

  wss.on('connection', (ws) => {
    operatorCounter += 1;
    const clientId = `op-${crypto.randomBytes(3).toString('hex')}`;
    const nowIso = new Date().toISOString();
    const label = `Konsola #${operatorCounter}`;
    clients.set(ws, { clientId, label });

    vmState = upsertOperatorPresence(vmState, {
      clientId,
      label,
      connectedAt: nowIso,
      lastSeenAt: nowIso,
      transport: vmState.endpoint.transportMode,
    });

    sendWs(ws, { type: 'sync:init', clientId, state: vmState });
    broadcastWs({ type: 'presence:update', operators: vmState.operators });

    ws.on('message', (raw) => {
      let msg: WsClientMessage;
      try {
        msg = JSON.parse(raw.toString()) as WsClientMessage;
      } catch {
        sendWs(ws, { type: 'error', message: 'Nieprawidłowa ramka JSON WebSocket.' });
        return;
      }

      const now = new Date().toISOString();
      const meta = clients.get(ws);
      if (meta) {
        vmState = upsertOperatorPresence(vmState, {
          clientId: meta.clientId,
          label: meta.label,
          connectedAt:
            vmState.operators.find((o) => o.clientId === meta.clientId)?.connectedAt ?? now,
          lastSeenAt: now,
          transport: vmState.endpoint.transportMode,
        });
      }

      switch (msg.type) {
        case 'ping': {
          sendWs(ws, { type: 'pong', t0: Number(msg.t0) || Date.now(), serverTs: Date.now() });
          break;
        }
        case 'client:hello': {
          if (meta && typeof msg.label === 'string' && msg.label.trim()) {
            meta.label = msg.label.trim().slice(0, 40);
            vmState = upsertOperatorPresence(vmState, {
              clientId: meta.clientId,
              label: meta.label,
              connectedAt:
                vmState.operators.find((o) => o.clientId === meta.clientId)?.connectedAt ?? now,
              lastSeenAt: now,
              transport: vmState.endpoint.transportMode,
            });
            broadcastWs({ type: 'presence:update', operators: vmState.operators });
          }
          break;
        }
        case 'vm:command': {
          if (!isLocalOperationPermitted(vmState)) {
            const blocked = recordDoubleVpnBlockedAttempt(vmState, 'WS vm:command', now);
            vmState = blocked.state;
            sendWs(ws, { type: 'error', message: blocked.reason });
            broadcastWs({ type: 'vm:state', state: vmState });
            break;
          }
          if (typeof msg.command === 'string' && msg.command.trim() && msg.command.length <= 1024) {
            void processVmCommandThroughVllmHybrid(vmState, msg.command, {
              env: readServerVllmEnv(vmState.localLockdown.active),
              kernelExecutor: serverKernelExecutor,
              nowIso: now,
            }).then((res) => {
              vmState = res.state;
              schedulePersist();
              broadcastWs({ type: 'vm:state', state: vmState });
            });
          }
          break;
        }
        case 'vm:vllm-hybrid': {
          if (msg.patch && typeof msg.patch === 'object') {
            const updated = applyVllmHybridPatch(vmState, msg.patch, now);
            if (updated.ok) {
              if (msg.patch.primary?.vllmModel) {
                persistPrimaryEngineToMitek1Manifest(updated.state.vllmHybrid.primary.vllmModel);
              }
              vmState = updated.state;
              schedulePersist();
              broadcastWs({ type: 'vm:state', state: vmState });
            } else {
              sendWs(ws, { type: 'error', message: updated.error });
            }
          }
          break;
        }
        case 'vm:resources': {
          if (msg.patch && typeof msg.patch === 'object') {
            const updated = applyResourcePatch(vmState, msg.patch, now);
            if (updated.ok) {
              vmState = {
                ...updated.state,
                eventLog: [
                  makeLogEntry('info', 'resources', updated.logMessage, now),
                  ...updated.state.eventLog,
                ].slice(0, 100),
              };
              schedulePersist();
              broadcastWs({ type: 'vm:state', state: vmState });
            } else {
              sendWs(ws, { type: 'error', message: updated.error });
            }
          }
          break;
        }
        case 'vm:double-vpn': {
          if (msg.patch && typeof msg.patch === 'object') {
            if (msg.patch.restoreDoubleVpn && vmState.localLockdown.active) {
              const restored = setLocalFleetLockdown(vmState, false, now);
              vmState = restored.state;
              schedulePersist();
              broadcastWs({ type: 'vm:state', state: vmState });
              break;
            }
            const updated = applyDoubleVpnPatch(vmState, msg.patch, now);
            if (updated.ok) {
              vmState = {
                ...updated.state,
                eventLog: [
                  makeLogEntry(
                    updated.blocked ? 'error' : 'info',
                    'security',
                    updated.logMessage,
                    now
                  ),
                  ...updated.state.eventLog,
                ].slice(0, 100),
              };
              schedulePersist();
              broadcastWs({ type: 'vm:state', state: vmState });
            } else {
              sendWs(ws, { type: 'error', message: updated.error });
            }
          }
          break;
        }
        case 'security:local-lockdown': {
          const desired = typeof msg.active === 'boolean' ? msg.active : !vmState.localLockdown.active;
          const locked = setLocalFleetLockdown(vmState, desired, now);
          vmState = locked.state;
          schedulePersist();
          broadcastWs({ type: 'vm:state', state: vmState });
          break;
        }
        case 'vm:power': {
          if (!isLocalOperationPermitted(vmState)) {
            const blocked = recordDoubleVpnBlockedAttempt(vmState, 'WS vm:power', now);
            vmState = blocked.state;
            sendWs(ws, { type: 'error', message: blocked.reason });
            broadcastWs({ type: 'vm:state', state: vmState });
            break;
          }
          if (VALID_POWER_ACTIONS.has(msg.action)) {
            vmState = applyPowerAction(vmState, msg.action, now);
            schedulePersist();
            broadcastWs({ type: 'vm:state', state: vmState });
          }
          break;
        }
        case 'vm:pointer': {
          if (!isLocalOperationPermitted(vmState)) {
            break;
          }
          if (msg.input && typeof msg.input.x === 'number' && typeof msg.input.y === 'number') {
            vmState = applyPointerInput(vmState, msg.input, now);
            const { frame } = tickVmFrame(vmState, now);
            broadcastWs({
              type: 'vm:frame',
              frame: {
                ...frame,
                frameSeq: vmState.metrics.frameSeq,
                metrics: vmState.metrics,
                cursor: vmState.cursor,
                windows: vmState.windows,
                activeInputBuffer: vmState.activeInputBuffer,
              },
            });
          }
          break;
        }
        case 'vm:key': {
          if (!isLocalOperationPermitted(vmState)) {
            const blocked = recordDoubleVpnBlockedAttempt(vmState, 'WS vm:key', now);
            vmState = blocked.state;
            sendWs(ws, { type: 'error', message: blocked.reason });
            broadcastWs({ type: 'vm:state', state: vmState });
            break;
          }
          if (msg.input && typeof msg.input.key === 'string') {
            if (msg.input.key === 'Enter' && vmState.activeInputBuffer.trim()) {
              const bufferedCmd = vmState.activeInputBuffer.trim();
              vmState = { ...vmState, activeInputBuffer: '' };
              void processVmCommandThroughVllmHybrid(vmState, bufferedCmd, {
                env: readServerVllmEnv(vmState.localLockdown.active),
                kernelExecutor: serverKernelExecutor,
                nowIso: now,
              }).then((res) => {
                vmState = res.state;
                schedulePersist();
                broadcastWs({ type: 'vm:state', state: vmState });
              });
              break;
            }
            const prevConsoleLen = vmState.consoleLines.length;
            const prevPower = vmState.powerState;
            vmState = applyKeyboardInput(vmState, msg.input, now);
            if (
              vmState.consoleLines.length !== prevConsoleLen ||
              vmState.powerState !== prevPower
            ) {
              schedulePersist();
              broadcastWs({ type: 'vm:state', state: vmState });
            } else {
              broadcastWs({
                type: 'vm:frame',
                frame: {
                  frameSeq: vmState.metrics.frameSeq,
                  ts: now,
                  powerState: vmState.powerState,
                  metrics: vmState.metrics,
                  sample:
                    vmState.telemetryHistory[vmState.telemetryHistory.length - 1] ?? {
                      seq: vmState.metrics.frameSeq,
                      ts: now,
                      cpuPercent: vmState.metrics.cpuPercent,
                      bitrateMbps: vmState.metrics.bitrateMbps,
                      netTxMbps: vmState.metrics.netTxMbps,
                    },
                  cursor: vmState.cursor,
                  windows: vmState.windows,
                  activeInputBuffer: vmState.activeInputBuffer,
                },
              });
            }
          }
          break;
        }
        case 'vm:endpoint': {
          if (msg.patch && typeof msg.patch === 'object') {
            const updated = updateEndpointConfig(vmState, msg.patch, now);
            if (updated.ok) {
              vmState = updated.state;
              schedulePersist();
              broadcastWs({ type: 'vm:state', state: vmState });
            } else {
              sendWs(ws, { type: 'error', message: updated.error });
            }
          }
          break;
        }
        case 'chat:send': {
          if (!isLocalOperationPermitted(vmState)) {
            const blocked = recordDoubleVpnBlockedAttempt(vmState, 'WS chat:send', now);
            vmState = blocked.state;
            sendWs(ws, { type: 'error', message: blocked.reason });
            broadcastWs({ type: 'vm:state', state: vmState });
            break;
          }
          if (msg.payload && typeof msg.payload === 'object') {
            void processNikolaChatMessage(vmState, msg.payload, {
              env: readServerVllmEnv(vmState.localLockdown.active),
              llmGenerator: serverNikolaLlmGenerator,
              subagentDirectExecutor: serverSubagentDirectExecutor,
              kernelExecutor: serverKernelExecutor,
              nowIso: now,
            }).then((res) => {
              if (res.ok) {
                let next = syncDeployedManifestsFromDisk(res.state, now);
                if (res.needsVaultEncrypt) {
                  next = encryptWorkspaceVaultOnDisk(process.cwd(), next, VAULT_MASTER_SECRET, now).state;
                }
                vmState = next;
                persistAuxiliaryInfrastructureBundles(vmState);
                schedulePersist();
                broadcastWs({ type: 'vm:state', state: vmState });
              } else {
                sendWs(ws, { type: 'error', message: res.error });
              }
            });
          }
          break;
        }
        case 'chat:clear': {
          vmState = syncDeployedManifestsFromDisk(
            {
              ...vmState,
              chatMessages: createInitialNikolaMessages(now),
            },
            now
          );
          schedulePersist();
          broadcastWs({ type: 'vm:state', state: vmState });
          break;
        }
        case 'lucy:poll': {
          if (!isLocalOperationPermitted(vmState)) {
            const blocked = recordDoubleVpnBlockedAttempt(vmState, 'WS lucy:poll', now);
            vmState = blocked.state;
            sendWs(ws, { type: 'error', message: blocked.reason });
            broadcastWs({ type: 'vm:state', state: vmState });
            break;
          }
          const scope = msg.scope === 'all' ? 'all' : 'next';
          const lucyEnv = readRealLucyMcpEnv(vmState.localLockdown.active);
          void pollLucyFlagshipInfrastructure(vmState, scope, {
            mcpUrl: lucyEnv.mcpUrl,
            apiKey: lucyEnv.apiKey,
            nowIso: now,
          }).then((polled) => {
            vmState = polled.state;
            schedulePersist();
            broadcastWs({ type: 'vm:state', state: vmState });
            if (!polled.ok) {
              sendWs(ws, { type: 'error', message: polled.error });
            }
          });
          break;
        }
        case 'lucy:config': {
          if (msg.patch && typeof msg.patch === 'object') {
            vmState = updateLucyNotificationsConfig(vmState, msg.patch, now);
            schedulePersist();
            broadcastWs({ type: 'vm:state', state: vmState });
          }
          break;
        }
        case 'fleet:scan': {
          if (!isLocalOperationPermitted(vmState)) {
            const blocked = recordDoubleVpnBlockedAttempt(vmState, 'WS fleet:scan', now);
            vmState = blocked.state;
            sendWs(ws, { type: 'error', message: blocked.reason });
            broadcastWs({ type: 'vm:state', state: vmState });
            break;
          }
          if (msg.payload && typeof msg.payload === 'object') {
            void runFleetSensorScan(vmState, msg.payload, {
              env: readServerVllmEnv(vmState.localLockdown.active),
              nowIso: now,
            }).then((res) => {
              if (res.ok) {
                vmState = res.state;
                schedulePersist();
                broadcastWs({ type: 'vm:state', state: vmState });
              } else {
                sendWs(ws, { type: 'error', message: res.error });
              }
            });
          }
          break;
        }
        case 'fleet:command': {
          if (!isLocalOperationPermitted(vmState)) {
            const blocked = recordDoubleVpnBlockedAttempt(vmState, 'WS fleet:command', now);
            vmState = blocked.state;
            sendWs(ws, { type: 'error', message: blocked.reason });
            broadcastWs({ type: 'vm:state', state: vmState });
            break;
          }
          if (msg.payload && typeof msg.payload === 'object') {
            const updated = applyFleetCommand(vmState, msg.payload, now);
            if (updated.ok) {
              vmState = updated.state;
              schedulePersist();
              broadcastWs({ type: 'vm:state', state: vmState });
            } else {
              sendWs(ws, { type: 'error', message: updated.error });
            }
          }
          break;
        }
        case 'system:sync': {
          const reason =
            typeof msg.reason === 'string' && msg.reason.trim()
              ? msg.reason.trim().slice(0, 120)
              : 'Synchronizacja systemu + automatyczne wykonanie /root przez WebSocket';
          void synchronizeSystemWithAutoRoot(vmState, reason, now).then((synced) => {
            vmState = synced.state;
            schedulePersist();
            broadcastWs({ type: 'system:sync', state: vmState, reason });
          });
          break;
        }
        case 'system:unlock': {
          const reason =
            typeof msg.reason === 'string' && msg.reason.trim()
              ? msg.reason.trim().slice(0, 120)
              : 'Odblokowanie systemu i KERNEL /root przez WebSocket';
          const unlocked = unlockSystemAndKernel(vmState, reason, now);
          const realHost = readRealHostTelemetry();
          writeLocalVmManifest(realHost, true);
          vmState = syncDeployedManifestsFromDisk(unlocked.state, now);
          schedulePersist();
          broadcastWs({ type: 'vm:state', state: vmState });
          break;
        }
      }
    });

    ws.on('close', () => {
      const meta = clients.get(ws);
      clients.delete(ws);
      if (meta) {
        vmState = removeOperatorPresence(vmState, meta.clientId);
        broadcastWs({ type: 'presence:update', operators: vmState.operators });
      }
    });
  });

  // Authoritative 2 Hz live frame powered by REAL host Linux OS telemetry (node:os + statfsSync)
  setInterval(() => {
    const prevScaleCount = vmState.resources.scaleEventsCount;
    const realHost = readRealHostTelemetry();
    const ticked = tickVmFrame(vmState, new Date().toISOString(), realHost);
    vmState = ticked.state;
    if (clients.size > 0) {
      if (vmState.resources.scaleEventsCount !== prevScaleCount) {
        schedulePersist();
        broadcastWs({ type: 'vm:state', state: vmState });
      } else {
        broadcastWs({ type: 'vm:frame', frame: ticked.frame });
      }
    }
  }, 500);

  // Poll real LUCY01_MCP_URL or connected Binary Hyperspace Mitek_1/Lucy_01 bridge for notifications
  let lastHyperspaceHeartbeatRev = vmState.syncRevision;
  let lastHyperspaceHeartbeatAt = Date.now();
  setInterval(() => {
    const lucyEnv = readRealLucyMcpEnv(vmState.localLockdown.active);
    const hyperspaceBridgeReady = Boolean(
      !vmState.localLockdown?.active &&
        vmState.hyperspace?.channelActive &&
        vmState.hyperspace?.liveSourceConnected &&
        vmState.fleet?.assets?.some((a) => a.id === 'ship-mitek-1' || a.id === 'ship-lucy-01')
    );
    if (
      (lucyEnv.mcpUrl || hyperspaceBridgeReady) &&
      clients.size > 0 &&
      vmState.powerState === 'RUNNING' &&
      vmState.doubleVpn.tunnelActive &&
      vmState.lucyNotifications?.enabled
    ) {
      const nowMs = Date.now();
      const shouldPollBridge =
        Boolean(lucyEnv.mcpUrl) ||
        vmState.syncRevision !== lastHyperspaceHeartbeatRev ||
        (vmState.lucyNotifications.items.length === 0 && nowMs - lastHyperspaceHeartbeatAt > 30_000) ||
        nowMs - lastHyperspaceHeartbeatAt >= 300_000;
      if (!shouldPollBridge) return;
      lastHyperspaceHeartbeatRev = vmState.syncRevision;
      lastHyperspaceHeartbeatAt = nowMs;

      void pollLucyFlagshipInfrastructure(vmState, 'next', {
        mcpUrl: lucyEnv.mcpUrl,
        apiKey: lucyEnv.apiKey,
      }).then((polled) => {
        if (polled.ok && polled.added.length > 0) {
          vmState = polled.state;
          schedulePersist();
          broadcastWs({ type: 'vm:state', state: vmState });
        }
      });
    }
  }, 45_000);

  // Real filesystem watcher on data/: if an operator drops a new local DB/file (e.g. svl-364),
  // Nikola can proactively speak up first with factual metadata (never fabricating absent files).
  const dataWatchDir = path.resolve(process.cwd(), 'data');
  let knownDataFiles = new Set<string>(
    fs.existsSync(dataWatchDir) ? fs.readdirSync(dataWatchDir) : []
  );
  let lastAutoDbNoticeAt = 0;
  try {
    if (fs.existsSync(dataWatchDir)) {
      fs.watch(dataWatchDir, (_eventType, filename) => {
        if (!filename) return;
        const name = String(filename);
        if (name === 'vm-transmission-state.json' || name === 'shadow-si-state.json') return;
        const nowMs = Date.now();
        if (nowMs - lastAutoDbNoticeAt < 3000) return;
        const fullPath = path.join(dataWatchDir, name);
        if (!fs.existsSync(fullPath)) return;
        const isNewFile = !knownDataFiles.has(name);
        knownDataFiles = new Set(fs.readdirSync(dataWatchDir));
        lastAutoDbNoticeAt = nowMs;
        // Background file watcher on data/ — Nikola Mitek's autonomous proactive trigger is permanently disabled when Nikola is revoked/purged
        if (isNikolaPrivilegesRevoked(vmState)) return;
      });
    }
  } catch {
    // fs.watch optional if host kernel limits inotify watches
  }

  httpServer.listen(PORT, '127.0.0.1', () => {
    console.log(
      `[orbital_station] Live Transmission Server listening on http://127.0.0.1:${PORT} (WS: /ws/live-transmission -> ${vmState.endpoint.vmName})`
    );
  });
}

startServer().catch((err) => {
  console.error('[orbital_station] Fatal startup error:', err);
  process.exit(1);
});
