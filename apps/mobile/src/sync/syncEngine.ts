import { getDatabase } from "../db/schema";
import { getSupabaseClient } from "../lib/supabase";

const MAX_ATTEMPTS = 5;

export interface SyncRunSummary {
  processed: number;
  synced: number;
  failed: number;
  skippedReason?: string;
}

export function computeBackoffMs(attempts: number): number {
  const base = 2000 * Math.pow(2, Math.min(attempts, 6));
  const jitter = Math.floor(Math.random() * 500);
  return base + jitter;
}

export async function runSyncOutbox(isOfflineSimulated = false): Promise<SyncRunSummary> {
  if (isOfflineSimulated) {
    return { processed: 0, synced: 0, failed: 0, skippedReason: "offline_simulated" };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { processed: 0, synced: 0, failed: 0, skippedReason: "local_only_mode" };
  }

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    return { processed: 0, synced: 0, failed: 0, skippedReason: "not_authenticated" };
  }

  const db = await getDatabase();
  const now = new Date().toISOString();
  const pending = await db.getAllAsync<{
    id: string;
    user_id: string;
    operation_type: string;
    payload_json: string;
    idempotency_key: string;
    attempts: number;
  }>(
    `SELECT * FROM sync_operations
     WHERE status IN ('pending', 'failed')
       AND (next_retry_at IS NULL OR next_retry_at <= ?)
     ORDER BY created_at ASC LIMIT 25`,
    [now],
  );

  let synced = 0;
  let failed = 0;

  for (const op of pending) {
    await db.runAsync(
      "UPDATE sync_operations SET status = 'processing', updated_at = ? WHERE id = ?",
      [now, op.id],
    );

    try {
      const payload = JSON.parse(op.payload_json) as Record<string, unknown>;
      if (op.operation_type === "quest.complete") {
        const { error } = await supabase.rpc("complete_quest_rpc", {
          p_profile_id: op.user_id,
          p_instance_id: payload.instanceId,
          p_idempotency_key: op.idempotency_key,
        });
        if (error) throw error;
      } else if (op.operation_type === "store.purchase") {
        const { error } = await supabase.rpc("purchase_item_rpc", {
          p_profile_id: op.user_id,
          p_item_id: payload.itemId,
          p_idempotency_key: op.idempotency_key,
        });
        if (error) throw error;
      }

      await db.runAsync(
        "UPDATE sync_operations SET status = 'synced', updated_at = ? WHERE id = ?",
        [new Date().toISOString(), op.id],
      );
      synced += 1;
    } catch (err) {
      const nextAttempts = op.attempts + 1;
      const nextStatus = nextAttempts >= MAX_ATTEMPTS ? "needs_attention" : "failed";
      const nextRetry = new Date(Date.now() + computeBackoffMs(nextAttempts)).toISOString();
      await db.runAsync(
        `UPDATE sync_operations
         SET status = ?, attempts = ?, next_retry_at = ?, last_error = ?, updated_at = ?
         WHERE id = ?`,
        [
          nextStatus,
          nextAttempts,
          nextRetry,
          err instanceof Error ? err.message : String(err),
          new Date().toISOString(),
          op.id,
        ],
      );
      failed += 1;
    }
  }

  return { processed: pending.length, synced, failed };
}
