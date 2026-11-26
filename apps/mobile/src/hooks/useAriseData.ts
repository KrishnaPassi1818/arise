import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import type {
  BootstrapProfileInput,
  CreateQuestInput,
  CreateTaskInput,
  NotificationPreferences,
  StartFocusInput,
  UpdateProfileInput,
} from "@arise/contracts";
import { getLocalDateString } from "@arise/domain";
import { ariseRepository } from "../db/sqliteRepository";
import { triggerSystemHaptic } from "../lib/haptics";
import { useUiStore } from "../state/uiStore";

export const queryKeys = {
  profile: ["profile"] as const,
  stats: ["stats"] as const,
  quests: (dateIso: string) => ["quests", dateIso] as const,
  questHistory: ["questHistory"] as const,
  tasks: ["tasks"] as const,
  focusActive: ["focusActive"] as const,
  focusHistory: ["focusHistory"] as const,
  bosses: ["bosses"] as const,
  storeCatalog: ["storeCatalog"] as const,
  inventory: ["inventory"] as const,
  prefs: ["prefs"] as const,
  analytics: ["analytics"] as const,
  outbox: ["outbox"] as const,
};

export function useProfile() {
  return useQuery({
    queryKey: queryKeys.profile,
    queryFn: () => ariseRepository.getProfile(),
  });
}

export function useHunterStats() {
  return useQuery({
    queryKey: queryKeys.stats,
    queryFn: () => ariseRepository.getHunterStats(),
  });
}

export function useNotificationPrefs() {
  return useQuery({
    queryKey: queryKeys.prefs,
    queryFn: () => ariseRepository.getNotificationPreferences(),
  });
}

export function useTodayDateIso(): string {
  const { data: profile } = useProfile();
  const tz = profile?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC";
  return getLocalDateString(new Date(), tz);
}

export function useDailyQuests() {
  const dateIso = useTodayDateIso();
  const { data: profile } = useProfile();
  return useQuery({
    queryKey: queryKeys.quests(dateIso),
    queryFn: () => ariseRepository.getDailyQuests(dateIso),
    enabled: Boolean(profile),
  });
}

export function useTasks() {
  return useQuery({
    queryKey: queryKeys.tasks,
    queryFn: () => ariseRepository.getTasks(),
  });
}

export function useActiveFocusSession() {
  return useQuery({
    queryKey: queryKeys.focusActive,
    queryFn: () => ariseRepository.getActiveFocusSession(),
  });
}

export function useFocusHistory() {
  return useQuery({
    queryKey: queryKeys.focusHistory,
    queryFn: () => ariseRepository.getFocusHistory(),
  });
}

export function useBosses() {
  return useQuery({
    queryKey: queryKeys.bosses,
    queryFn: () => ariseRepository.getBosses(),
  });
}

export function useStoreAndInventory() {
  const catalog = useQuery({
    queryKey: queryKeys.storeCatalog,
    queryFn: () => ariseRepository.getStoreCatalog(),
  });
  const inventory = useQuery({
    queryKey: queryKeys.inventory,
    queryFn: () => ariseRepository.getUserInventory(),
  });
  return { catalog, inventory };
}

export function useAnalytics() {
  return useQuery({
    queryKey: queryKeys.analytics,
    queryFn: () => ariseRepository.getAnalyticsSummary(),
  });
}

export function useSyncOutbox() {
  return useQuery({
    queryKey: queryKeys.outbox,
    queryFn: () => ariseRepository.getSyncOutbox(),
  });
}

export function useAriseMutations() {
  const qc = useQueryClient();
  const showBanner = useUiStore((s) => s.showSystemBanner);
  const { data: prefs } = useNotificationPrefs();
  const hapticsOn = prefs?.hapticsEnabled ?? true;

  const invalidateAll = async () => {
    await qc.invalidateQueries();
  };

  const bootstrapProfile = useMutation({
    mutationFn: (input: BootstrapProfileInput) =>
      ariseRepository.bootstrapProfile(input),
    onSuccess: async () => {
      await triggerSystemHaptic("success", hapticsOn);
      await invalidateAll();
    },
  });

  const updateProfile = useMutation({
    mutationFn: (input: UpdateProfileInput) => ariseRepository.updateProfile(input),
    onSuccess: invalidateAll,
  });

  const createQuest = useMutation({
    mutationFn: ({ input, dateIso }: { input: CreateQuestInput; dateIso: string }) =>
      ariseRepository.createCustomQuest(input, dateIso),
    onSuccess: invalidateAll,
  });

  const completeQuest = useMutation({
    mutationFn: (instanceId: string) =>
      ariseRepository.completeQuest(instanceId, Crypto.randomUUID()),
    onSuccess: async (res) => {
      await triggerSystemHaptic("success", hapticsOn);
      if (res.levelUp) {
        showBanner(`SYSTEM: LEVEL UP! You reached Level ${res.newLevel}.`);
      } else if (res.xpAwarded > 0) {
        showBanner(`+${res.xpAwarded} XP · +${res.goldAwarded} Gold`);
      }
      await invalidateAll();
    },
  });

  const skipQuest = useMutation({
    mutationFn: (instanceId: string) => ariseRepository.skipQuest(instanceId),
    onSuccess: invalidateAll,
  });

  const createTask = useMutation({
    mutationFn: (input: CreateTaskInput) => ariseRepository.createTask(input),
    onSuccess: invalidateAll,
  });

  const completeTask = useMutation({
    mutationFn: (taskId: string) =>
      ariseRepository.completeTask(taskId, Crypto.randomUUID()),
    onSuccess: async (res) => {
      await triggerSystemHaptic("success", hapticsOn);
      if (res.xpAwarded > 0) {
        showBanner(`Task Complete: +${res.xpAwarded} XP · +${res.goldAwarded} Gold`);
      }
      await invalidateAll();
    },
  });

  const reopenTask = useMutation({
    mutationFn: (taskId: string) => ariseRepository.reopenTask(taskId),
    onSuccess: invalidateAll,
  });

  const archiveTask = useMutation({
    mutationFn: (taskId: string) => ariseRepository.archiveTask(taskId),
    onSuccess: invalidateAll,
  });

  const startFocus = useMutation({
    mutationFn: (input: StartFocusInput) => ariseRepository.startFocusSession(input),
    onSuccess: invalidateAll,
  });

  const pauseFocus = useMutation({
    mutationFn: (id: string) => ariseRepository.pauseFocusSession(id),
    onSuccess: invalidateAll,
  });

  const resumeFocus = useMutation({
    mutationFn: (id: string) => ariseRepository.resumeFocusSession(id),
    onSuccess: invalidateAll,
  });

  const finishFocus = useMutation({
    mutationFn: (id: string) =>
      ariseRepository.finishFocusSession(id, Crypto.randomUUID()),
    onSuccess: async (res) => {
      await triggerSystemHaptic("success", hapticsOn);
      if (res.xpAwarded > 0) {
        showBanner(`Focus Complete: +${res.xpAwarded} XP · +${res.goldAwarded} Gold`);
      } else {
        showBanner("Session saved (< 15m minimum for XP reward).");
      }
      await invalidateAll();
    },
  });

  const cancelFocus = useMutation({
    mutationFn: (id: string) => ariseRepository.cancelFocusSession(id),
    onSuccess: invalidateAll,
  });

  const toggleBossChallenge = useMutation({
    mutationFn: ({
      bossId,
      challengeId,
      completed,
    }: {
      bossId: string;
      challengeId: string;
      completed: boolean;
    }) => ariseRepository.toggleBossChallenge(bossId, challengeId, completed),
    onSuccess: invalidateAll,
  });

  const defeatBoss = useMutation({
    mutationFn: (bossId: string) =>
      ariseRepository.defeatBoss(bossId, Crypto.randomUUID()),
    onSuccess: async (res) => {
      await triggerSystemHaptic("success", hapticsOn);
      showBanner(`BOSS DEFEATED! Promoted to ${res.newRank}-Rank (+${res.xpAwarded} XP)`);
      await invalidateAll();
    },
  });

  const purchaseItem = useMutation({
    mutationFn: (itemId: string) =>
      ariseRepository.purchaseItem(itemId, Crypto.randomUUID()),
    onSuccess: async () => {
      await triggerSystemHaptic("success", hapticsOn);
      showBanner("Equipment acquired.");
      await invalidateAll();
    },
  });

  const toggleEquipItem = useMutation({
    mutationFn: (itemId: string) => ariseRepository.toggleEquipItem(itemId),
    onSuccess: invalidateAll,
  });

  const updatePrefs = useMutation({
    mutationFn: (p: Partial<NotificationPreferences>) =>
      ariseRepository.updateNotificationPreferences(p),
    onSuccess: invalidateAll,
  });

  return {
    bootstrapProfile,
    updateProfile,
    createQuest,
    completeQuest,
    skipQuest,
    createTask,
    completeTask,
    reopenTask,
    archiveTask,
    startFocus,
    pauseFocus,
    resumeFocus,
    finishFocus,
    cancelFocus,
    toggleBossChallenge,
    defeatBoss,
    purchaseItem,
    toggleEquipItem,
    updatePrefs,
  };
}
