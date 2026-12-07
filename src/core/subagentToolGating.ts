import type { SubagentAgentId } from '../types/transmission';

export function shouldEnableSubagentTools(
  userText: string,
  rootCommand: string | null,
  forceTools = false,
  agentId?: SubagentAgentId
): boolean {
  if (forceTools) return true;
  if (rootCommand && rootCommand.trim().length > 0) {
    return true;
  }
  const lower = userText.trim().toLowerCase();
  if (!lower) return false;

  const toolTriggerPatterns = [
    /^\/root\b/,
    /^sudo\b/,
    /\b(package\.json|server\.ts|tsconfig|readme\.md|vm-manifest\.json|shadow-si-state\.json|earth_module_manifest\.json|mitek_1_manifest\.json)\b/,
    /\b(src\/|data\/|docs\/|linux_shadow_si_vm\/)/,
    /\b(project_list_files|project_read_file|project_search_code|project_write_file|project_run_command|project_system_action)\b/,
    /\b(odczytaj plik|przeczytaj plik|zapisz plik|utwórz plik|edytuj plik|lista plików|wyszukaj w kodzie|przeszukaj kod|pokaż pliki|struktura projektu|sprawdź projekt|strukturę)\b/,
    /\b(uruchom test|uruchom build|typecheck|tsc|lint|git status|git log|uname -a|ps aux|df -h|free -h|ls -la|cat \/proc|host_info|list_endpoints)\b/,
    /\b(skanuj flot|skanuj hiperprzestrze|odblokuj system|blokada air-gap|moduł ziemia|alarm globalny|nadaj alarm|synchronizuj system|subagent)\b/,
  ];

  if (toolTriggerPatterns.some((re) => re.test(lower))) {
    return true;
  }

  if (agentId === 'aegis2' || agentId === 'linux_shadow_si_vm') {
    const rejectsOps =
      /\bbez\s+(?:raport|wykres|audyt|zakład|zaklad|widget)/i.test(lower) ||
      /\bnie\s+(?:wysyłaj|wysylaj|rób|rob|pokazuj)\s+(?:raport|wykres|audyt)/i.test(lower);
    if (rejectsOps) {
      return false;
    }
    const aegisToolPatterns = [
      /\b(audyt|skarbiec|qvault|vault|zaszyfruj|zweryfikuj|raport|failover|break-glass|omnipoint_sync|dual_rhythm_status)\b/,
      /\b(sprawdź|sprawdz|przeanalizuj|pokaż|pokaz|uruchom|wykonaj|napraw|przetwórz|przetworz)\s+(status|stan|system|plik|kod|host|endpoint|cpu|ram|dysk|mitek|lucy|flot|hiperprzestrze|polecenie|komend)/,
      /\b(stan|status)\s+(systemu|hosta|infrastruktury|floty|mitek_1|lucy_01|skarbca|bezpieczeństwa)\b/,
    ];
    return aegisToolPatterns.some((re) => re.test(lower));
  }

  return false;
}
