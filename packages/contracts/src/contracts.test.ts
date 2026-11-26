import { describe, expect, test } from "bun:test";
import {
  BootstrapProfileInputSchema,
  CompletionResultSchema,
  CreateQuestInputSchema,
  CreateTaskInputSchema,
} from "./index";

describe("Contracts Zod validation", () => {
  test("BootstrapProfileInputSchema validates valid input and rejects short names", () => {
    const ok = BootstrapProfileInputSchema.safeParse({
      hunterName: "Jinwoo",
      role: "student",
      timezone: "Asia/Kolkata",
    });
    expect(ok.success).toBe(true);

    const bad = BootstrapProfileInputSchema.safeParse({
      hunterName: "A",
      role: "student",
      timezone: "Asia/Kolkata",
    });
    expect(bad.success).toBe(false);
  });

  test("CreateQuestInputSchema and CreateTaskInputSchema apply defaults", () => {
    const quest = CreateQuestInputSchema.parse({
      title: "Solve 3 algorithms",
      category: "study",
      difficulty: "medium",
      recurrence: "daily",
    });
    expect(quest.estimatedMinutes).toBe(25);

    const task = CreateTaskInputSchema.parse({ title: "Submit lab report" });
    expect(task.priority).toBe("medium");
  });

  test("CompletionResultSchema validates server-like payload", () => {
    const res = CompletionResultSchema.safeParse({
      eventId: "evt-1",
      status: "accepted",
      xpAwarded: 20,
      goldAwarded: 8,
      attributeChanges: { intelligence: 2 },
      levelUp: false,
      newLevel: 1,
      newRank: "E",
      ledgerEntryId: "led-1",
    });
    expect(res.success).toBe(true);
  });
});
