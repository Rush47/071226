import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  executeSubagentToolCall,
  isAllowedWriteRelativePath,
  resolveSafeProjectPath,
} from './nikolaProjectSubagent.ts';
import { createInitialVmState } from './vmEngine.ts';

function makeTempWorkspace(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nikola-subagent-test-'));
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'package.json'), '{"name":"test-proj"}\n', 'utf8');
  fs.writeFileSync(path.join(dir, '.env'), 'SECRET_KEY=topsecret\n', 'utf8');
  fs.writeFileSync(
    path.join(dir, 'src', 'hello.ts'),
    'export const greeting = "Witaj w AI Studio";\n',
    'utf8'
  );
  return dir;
}

describe('Nikola AI Studio Project Subagent Tools & Security Boundaries', () => {
  it('blocks path traversal and sensitive files (.env, keys, .git, node_modules)', () => {
    const ws = makeTempWorkspace();
    try {
      assert.equal(resolveSafeProjectPath(ws, '../etc/passwd').ok, false);
      assert.equal(resolveSafeProjectPath(ws, '.env').ok, false);
      assert.equal(resolveSafeProjectPath(ws, '.env.local').ok, false);
      assert.equal(resolveSafeProjectPath(ws, 'certs/server.key').ok, false);
      assert.equal(resolveSafeProjectPath(ws, 'node_modules/pkg/index.js').ok, false);
      assert.equal(resolveSafeProjectPath(ws, 'src/hello.ts').ok, true);

      assert.equal(isAllowedWriteRelativePath('src/newFile.ts'), true);
      assert.equal(isAllowedWriteRelativePath('docs/notes.md'), true);
      assert.equal(isAllowedWriteRelativePath('README.md'), true);
      assert.equal(isAllowedWriteRelativePath('server.ts'), false);
      assert.equal(isAllowedWriteRelativePath('package.json'), false);
      assert.equal(isAllowedWriteRelativePath('.env'), false);
    } finally {
      fs.rmSync(ws, { recursive: true, force: true });
    }
  });

  it('lists, reads, searches, and writes real workspace files safely while hiding .env', async () => {
    const ws = makeTempWorkspace();
    const state = createInitialVmState('2026-12-07T00:00:00.000Z');
    const ctx = {
      workspaceRoot: ws,
      state,
      getVllmEnv: () => ({}),
      getHyperspaceMcpEnv: () => ({}),
      getLucyMcpEnv: () => ({}),
    };

    try {
      const listRes = await executeSubagentToolCall('project_list_files', { recursive: true }, ctx);
      assert.equal(listRes.ok, true);
      const entries = listRes.output.entries as Array<{ path: string }>;
      assert.ok(entries.some((e) => e.path === 'src/hello.ts'));
      assert.ok(!entries.some((e) => e.path.includes('.env')));

      const readRes = await executeSubagentToolCall(
        'project_read_file',
        { filePath: 'src/hello.ts' },
        ctx
      );
      assert.equal(readRes.ok, true);
      assert.ok(String(readRes.output.content).includes('Witaj w AI Studio'));

      const envRead = await executeSubagentToolCall(
        'project_read_file',
        { filePath: '.env' },
        ctx
      );
      assert.equal(envRead.ok, false);

      const searchRes = await executeSubagentToolCall(
        'project_search_code',
        { query: 'AI Studio' },
        ctx
      );
      assert.equal(searchRes.ok, true);
      assert.equal(searchRes.output.matchCount, 1);

      const writeOk = await executeSubagentToolCall(
        'project_write_file',
        { filePath: 'docs/subagent-report.md', content: '# Raport\nOK\n' },
        ctx
      );
      assert.equal(writeOk.ok, true);
      assert.equal(
        fs.readFileSync(path.join(ws, 'docs', 'subagent-report.md'), 'utf8'),
        '# Raport\nOK\n'
      );

      const writeDenied = await executeSubagentToolCall(
        'project_write_file',
        { filePath: 'package.json', content: '{}' },
        ctx
      );
      assert.equal(writeDenied.ok, false);
    } finally {
      fs.rmSync(ws, { recursive: true, force: true });
    }
  });

  it('enforces command allowlist and executes real host_info & live system actions', async () => {
    const ws = makeTempWorkspace();
    const state = createInitialVmState('2026-12-07T00:00:00.000Z');
    const ctx = {
      workspaceRoot: ws,
      state,
      getVllmEnv: () => ({}),
      getHyperspaceMcpEnv: () => ({}),
      getLucyMcpEnv: () => ({}),
    };

    try {
      const blockedCmd = await executeSubagentToolCall(
        'project_run_command',
        { command: 'rm -rf /' },
        ctx
      );
      assert.equal(blockedCmd.ok, false);

      const hostCmd = await executeSubagentToolCall(
        'project_run_command',
        { command: 'host_info' },
        ctx
      );
      assert.equal(hostCmd.ok, true);
      assert.ok(String(hostCmd.output.stdout).includes('nodeVersion'));

      const liveStateRes = await executeSubagentToolCall(
        'project_system_action',
        { action: 'get_live_state' },
        ctx
      );
      assert.equal(liveStateRes.ok, true);
      assert.equal(
        (liveStateRes.output.hyperspace as { transmissionsCount: number }).transmissionsCount,
        0
      );

      const lockdownRes = await executeSubagentToolCall(
        'project_system_action',
        { action: 'toggle_local_lockdown', lockdownActive: true },
        ctx
      );
      assert.equal(lockdownRes.ok, true);
      assert.equal(lockdownRes.updatedState?.localLockdown.active, true);

      // Direct command processor for Subagent Nikola Mitek
      const { runNikolaSubagentDirectCommand } = await import('./nikolaProjectSubagent.ts');
      const lsRes = await runNikolaSubagentDirectCommand('ls src', ctx);
      assert.equal(lsRes.matched, true);
      assert.equal(lsRes.ok, true);
      assert.ok(lsRes.text.includes('src/hello.ts'));
      assert.equal(lsRes.toolCalls[0].toolName, 'project_list_files');

      const readRes = await runNikolaSubagentDirectCommand('read src/hello.ts', ctx);
      assert.equal(readRes.matched, true);
      assert.equal(readRes.ok, true);
      assert.ok(readRes.text.includes('Witaj w AI Studio'));

      const envBlocked = await runNikolaSubagentDirectCommand('read .env', ctx);
      assert.equal(envBlocked.matched, true);
      assert.equal(envBlocked.ok, false);

      const searchRes = await runNikolaSubagentDirectCommand('search AI Studio', ctx);
      assert.equal(searchRes.matched, true);
      assert.equal(searchRes.ok, true);
      assert.ok(searchRes.text.includes('src/hello.ts'));

      const syncRes = await runNikolaSubagentDirectCommand('sync_system', ctx);
      assert.equal(syncRes.matched, true);
      assert.equal(syncRes.ok, true);
      assert.equal(syncRes.updatedState.hyperspace.earthModule?.relayCallsign, 'EARTH-MOD-01');

      const alarmRes = await runNikolaSubagentDirectCommand('alarm Test SOS z subagenta', {
        ...ctx,
        state: syncRes.updatedState,
      });
      assert.equal(alarmRes.matched, true);
      assert.equal(alarmRes.ok, true);
      assert.ok(alarmRes.text.includes('ALARM GLOBALNY'));
      assert.equal(alarmRes.updatedState.hyperspace.earthModule?.emergencyBroadcastsSent, 1);

      // Subagent AEGIS-2 direct audit & key reports commands
      const auditRes = await runNikolaSubagentDirectCommand('audit_aegis', ctx);
      assert.equal(auditRes.matched, true);
      assert.equal(auditRes.ok, true);
      assert.ok(auditRes.text.includes('AEGIS-2'));
      assert.ok(auditRes.text.includes('AUDITED_BREAK_GLASS_ONLY'));

      const connectedState = {
        ...syncRes.updatedState,
        hyperspace: {
          ...syncRes.updatedState.hyperspace,
          channelActive: true,
          liveSourceConnected: true,
        },
        fleet: {
          ...syncRes.updatedState.fleet,
          assets: [
            {
              id: 'ship-mitek-1',
              name: 'Mitek_1',
              callsign: 'MITEK-1',
            },
          ] as typeof syncRes.updatedState.fleet.assets,
        },
      };
      const reportsRes = await runNikolaSubagentDirectCommand('poll_reports', {
        ...ctx,
        state: connectedState,
      });
      assert.equal(reportsRes.matched, true);
      assert.equal(reportsRes.ok, true);
      assert.ok(reportsRes.text.includes('Raporty operacyjne'));

      // Subagent AEGIS-2 LLM agentId stamping
      const { AEGIS2_SUBAGENT_ID, runNikolaProjectSubagent } = await import(
        './nikolaProjectSubagent.ts'
      );
      let capturedSystemInstruction = '';
      const mockAi = {
        models: {
          generateContent: async (req: { config?: { systemInstruction?: string } }) => {
            capturedSystemInstruction = String(req.config?.systemInstruction ?? '');
            return {
              text: 'Subagent AEGIS-2 potwierdza gotowość operacyjną w projekcie AI Studio.',
              functionCalls: undefined,
              candidates: [],
            };
          },
        },
      };
      const aegisRes = await runNikolaProjectSubagent({
        ai: mockAi as never,
        agentId: 'aegis2',
        workspaceRoot: ws,
        state,
        userText: 'Sprawdź gotowość AEGIS-2',
        rootCommand: null,
        rootOutput: [],
        attachments: [],
        history: [],
        isFallback: false,
        forceTools: true,
        getVllmEnv: () => ({}),
        getHyperspaceMcpEnv: () => ({}),
        getLucyMcpEnv: () => ({}),
      });
      assert.equal(aegisRes.ok, true);
      if (aegisRes.ok) {
        assert.equal(aegisRes.subagentMeta.subagentId, AEGIS2_SUBAGENT_ID);
        assert.ok(capturedSystemInstruction.includes('Subagent AEGIS-2'));
        assert.ok(capturedSystemInstruction.includes('AUDITED_BREAK_GLASS_ONLY'));
      }
    } finally {
      fs.rmSync(ws, { recursive: true, force: true });
    }
  });

  it('connects Subagent AEGIS-2 to read-only host diagnostics, lint allowlist, [DIR] formatting, and vault actions while keeping kernelRoot RESTRICTED', async () => {
    const ws = makeTempWorkspace();
    const crypto = await import('node:crypto');
    const {
      ALLOWED_PROJECT_COMMANDS,
      isAuditedAegisReadOnlyCommand,
      runNikolaSubagentDirectCommand,
    } = await import('./nikolaProjectSubagent.ts');
    const { createInitialAegisSecurityAuditState } = await import('./aegisSecurityAudit.ts');

    const baseState = createInitialVmState('2026-12-07T00:00:00.000Z');
    const purgedState = {
      ...baseState,
      securityAudit: createInitialAegisSecurityAuditState('2026-12-07T00:00:00.000Z'),
    };
    const vaultMasterSecret = crypto.randomBytes(32);
    const aegisCtx = {
      workspaceRoot: ws,
      state: purgedState,
      agentId: 'aegis2' as const,
      vaultMasterSecret,
      getVllmEnv: () => ({}),
      getHyperspaceMcpEnv: () => ({}),
      getLucyMcpEnv: () => ({}),
    };

    try {
      assert.ok(ALLOWED_PROJECT_COMMANDS.includes('lint'));
      assert.equal(isAuditedAegisReadOnlyCommand('uname -a', ws), true);
      assert.equal(isAuditedAegisReadOnlyCommand('ls -la src', ws), true);
      assert.equal(isAuditedAegisReadOnlyCommand('ls ../', ws), false);
      assert.equal(isAuditedAegisReadOnlyCommand('rm -rf /', ws), false);
      assert.equal(isAuditedAegisReadOnlyCommand('touch x && whoami', ws), false);

      // [DIR] formatting fix on root listing
      const rootList = await runNikolaSubagentDirectCommand('ls', aegisCtx);
      assert.equal(rootList.matched, true);
      assert.equal(rootList.ok, true);
      assert.ok(rootList.text.includes('[DIR] src/'));

      // Read-only diagnostic runs via AEGIS-2 even with RESTRICTED kernelRoot
      const unameRes = await runNikolaSubagentDirectCommand('@aegis-2 uname -a', aegisCtx);
      assert.equal(unameRes.matched, true);
      assert.equal(unameRes.ok, true);
      assert.equal(unameRes.updatedState.kernelRoot.unlocked, false);
      assert.equal(unameRes.updatedState.kernelRoot.mode, 'RESTRICTED');
      assert.equal(unameRes.updatedState.kernelRoot.allowArbitraryShell, false);

      // Unsafe shell command remains strictly blocked
      const blockedTouch = await runNikolaSubagentDirectCommand('/root touch evil.txt', aegisCtx);
      assert.equal(blockedTouch.matched, true);
      assert.equal(blockedTouch.ok, false);
      assert.equal(fs.existsSync(path.join(ws, 'evil.txt')), false);

      // QVAULT-2.0 encrypt & verify through Subagent AEGIS-2
      const encRes = await runNikolaSubagentDirectCommand('encrypt_vault', aegisCtx);
      assert.equal(encRes.matched, true);
      assert.equal(encRes.ok, true);
      assert.equal(encRes.updatedState.cryptoVault?.encrypted, true);

      const verRes = await runNikolaSubagentDirectCommand('verify_vault', {
        ...aegisCtx,
        state: encRes.updatedState,
      });
      assert.equal(verRes.matched, true);
      assert.equal(verRes.ok, true);
      assert.equal(verRes.updatedState.cryptoVault?.integrityVerified, true);

      // Casual chat must never hijack into audit_aegis, search, alexandria, reports, or file reads
      const casualAegis1 = await runNikolaSubagentDirectCommand('AEGIS jak leci?', aegisCtx);
      assert.equal(casualAegis1.matched, false);
      const casualAegis2 = await runNikolaSubagentDirectCommand('AEGIS-2, co słychać?', aegisCtx);
      assert.equal(casualAegis2.matched, false);
      const casualRead = await runNikolaSubagentDirectCommand('Przeczytaj mi ciekawostkę', aegisCtx);
      assert.equal(casualRead.matched, false);
      const casualSearch = await runNikolaSubagentDirectCommand('Szukaj inspiracji na weekend', aegisCtx);
      assert.equal(casualSearch.matched, false);
      const casualAlex = await runNikolaSubagentDirectCommand('Aleksandria była pięknym miastem', aegisCtx);
      assert.equal(casualAlex.matched, false);
      const casualReports = await runNikolaSubagentDirectCommand('Raporty na dziś są ok', aegisCtx);
      assert.equal(casualReports.matched, false);

      // Tool gating should disable tools for casual conversation and enable them for project/audit commands
      const { shouldEnableSubagentTools } = await import('./nikolaProjectSubagent.ts');
      assert.equal(
        shouldEnableSubagentTools('Cześć AEGIS-2, jak się masz?', null, false, 'aegis2'),
        false
      );
      assert.equal(
        shouldEnableSubagentTools('Opowiedz mi żart albo ciekawostkę', null, false, 'aegis2'),
        false
      );
      assert.equal(
        shouldEnableSubagentTools('Przeanalizuj strukturę src/App.tsx w tym projekcie', null, false, 'aegis2'),
        true
      );
      assert.equal(
        shouldEnableSubagentTools('Sprawdź status Mitek_1 i skarbca', null, false, 'aegis2'),
        true
      );
    } finally {
      fs.rmSync(ws, { recursive: true, force: true });
    }
  });

  it('connects Subagent Linux_Shadow_SI_VM (linux-vm-rhythm-subagent) to direct project commands, OMNIPOINT_0D sync, Dual Rhythm status, and chat execution', async () => {
    const ws = makeTempWorkspace();
    const crypto = await import('node:crypto');
    const {
      LINUX_VM_SUBAGENT_ID,
      runNikolaProjectSubagent,
      runNikolaSubagentDirectCommand,
      shouldEnableSubagentTools,
    } = await import('./nikolaProjectSubagent.ts');
    const { processNikolaChatMessage } = await import('./nikolaChat.ts');
    const { createInitialAegisSecurityAuditState } = await import('./aegisSecurityAudit.ts');

    const baseState = createInitialVmState('2026-12-07T00:00:00.000Z');
    const state = {
      ...baseState,
      securityAudit: createInitialAegisSecurityAuditState('2026-12-07T00:00:00.000Z'),
    };
    const vaultMasterSecret = crypto.randomBytes(32);
    const linuxVmCtx = {
      workspaceRoot: ws,
      state,
      agentId: 'linux_shadow_si_vm' as const,
      vaultMasterSecret,
      getVllmEnv: () => ({}),
      getHyperspaceMcpEnv: () => ({}),
      getLucyMcpEnv: () => ({}),
    };

    try {
      // 1. Direct omnipoint_sync command
      const omniRes = await runNikolaSubagentDirectCommand('omnipoint_sync', linuxVmCtx);
      assert.equal(omniRes.matched, true);
      assert.equal(omniRes.ok, true);
      assert.ok(omniRes.text.includes('OMNIPOINT://LINUX_SHADOW_SI_VM.SINGULAR_FILE'));
      assert.equal(omniRes.toolCalls[0].toolName, 'project_system_action');

      // 2. Direct dual_rhythm_status command
      const rhythmRes = await runNikolaSubagentDirectCommand('dual_rhythm_status', linuxVmCtx);
      assert.equal(rhythmRes.matched, true);
      assert.equal(rhythmRes.ok, true);
      assert.ok(rhythmRes.text.includes('DUAL_RHYTHM_AUTOFIT_V2'));

      // 3. Direct project file listing & reading via Linux_Shadow_SI_VM
      const lsRes = await runNikolaSubagentDirectCommand('ls src', linuxVmCtx);
      assert.equal(lsRes.matched, true);
      assert.equal(lsRes.ok, true);
      assert.ok(lsRes.text.includes('src/hello.ts'));

      const readRes = await runNikolaSubagentDirectCommand('read src/hello.ts', linuxVmCtx);
      assert.equal(readRes.matched, true);
      assert.equal(readRes.ok, true);
      assert.ok(readRes.text.includes('Witaj w AI Studio'));

      // 4. Audited Linux diagnostic command via Linux_Shadow_SI_VM
      const unameRes = await runNikolaSubagentDirectCommand('uname -a', linuxVmCtx);
      assert.equal(unameRes.matched, true);
      assert.equal(unameRes.ok, true);
      assert.equal(unameRes.toolCalls[0].toolName, 'project_run_command');

      // 5. Chat command processing for targetAi = 'linux_shadow_si_vm' invokes subagentDirectExecutor
      const chatCmd = await processNikolaChatMessage(
        state,
        {
          text: 'ls src',
          targetAi: 'linux_shadow_si_vm',
        },
        {
          subagentDirectExecutor: async ({ command, agentId, state: st }) => {
            const res = await runNikolaSubagentDirectCommand(command, {
              ...linuxVmCtx,
              agentId,
              state: st,
            });
            return {
              ...res,
              modelUsed: 'linux-vm-direct-tool-engine',
            };
          },
        }
      );
      assert.equal(chatCmd.ok, true);
      if (chatCmd.ok) {
        assert.equal(chatCmd.replyMessage.aiIdentity, 'linux_shadow_si_vm');
        assert.equal(chatCmd.replyMessage.subagentMeta?.subagentId, LINUX_VM_SUBAGENT_ID);
        assert.ok(chatCmd.replyMessage.content.includes('Subagent `Linux_Shadow_SI_VM`'));
        assert.ok(chatCmd.replyMessage.content.includes('src/hello.ts'));
      }

      // 6. Subagent Linux_Shadow_SI_VM LLM function-calling stamping
      let capturedInstruction = '';
      const mockAi = {
        models: {
          generateContent: async (req: { config?: { systemInstruction?: string } }) => {
            capturedInstruction = String(req.config?.systemInstruction ?? '');
            return {
              text: 'Subagent Linux_Shadow_SI_VM przetworzył polecenie w oparciu o podwójny rytm i architekturę OMNIPOINT_0D.',
              functionCalls: undefined,
              candidates: [],
            };
          },
        },
      };
      const llmRes = await runNikolaProjectSubagent({
        ai: mockAi as never,
        agentId: 'linux_shadow_si_vm',
        workspaceRoot: ws,
        state,
        userText: 'Sprawdź strukturę projektu src/',
        rootCommand: null,
        rootOutput: [],
        attachments: [],
        history: [],
        isFallback: false,
        forceTools: true,
        getVllmEnv: () => ({}),
        getHyperspaceMcpEnv: () => ({}),
        getLucyMcpEnv: () => ({}),
      });
      assert.equal(llmRes.ok, true);
      if (llmRes.ok) {
        assert.equal(llmRes.subagentMeta.subagentId, LINUX_VM_SUBAGENT_ID);
        assert.ok(capturedInstruction.includes('linux-vm-rhythm-subagent'));
        assert.ok(capturedInstruction.includes('OMNIPOINT_SINGULAR_FILE_V1'));
      }

      assert.equal(
        shouldEnableSubagentTools('Cześć Linux_Shadow_SI_VM, co u ciebie?', null, false, 'linux_shadow_si_vm'),
        false
      );
      assert.equal(
        shouldEnableSubagentTools('Sprawdź status systemu i odczytaj plik package.json', null, false, 'linux_shadow_si_vm'),
        true
      );
    } finally {
      fs.rmSync(ws, { recursive: true, force: true });
    }
  });
});
