import { z } from "zod";
import {
  AttributeKeySchema,
  HunterRoleSchema,
  QuestCategorySchema,
  QuestDifficultySchema,
  QuestRecurrenceSchema,
  TaskPrioritySchema,
} from "./schemas";

export const BootstrapProfileInputSchema = z.object({
  hunterName: z.string().trim().min(2).max(32),
  role: HunterRoleSchema,
  timezone: z.string().min(1),
  weekStart: z.number().int().min(0).max(6).default(1),
  restDays: z.array(z.number().int().min(0).max(6)).default([0]),
  penaltiesEnabled: z.boolean().default(true),
  dailyQuestLoad: z.number().int().min(2).max(8).default(4),
});
export type BootstrapProfileInput = z.infer<typeof BootstrapProfileInputSchema>;

export const UpdateProfileInputSchema = BootstrapProfileInputSchema.partial();
export type UpdateProfileInput = z.infer<typeof UpdateProfileInputSchema>;

export const CreateQuestInputSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(400).default(""),
  category: QuestCategorySchema,
  difficulty: QuestDifficultySchema,
  recurrence: QuestRecurrenceSchema,
  estimatedMinutes: z.number().int().min(5).max(360).default(25),
  targetAttribute: AttributeKeySchema.optional(),
});
export type CreateQuestInput = z.infer<typeof CreateQuestInputSchema>;

export const CreateTaskInputSchema = z.object({
  title: z.string().trim().min(1).max(140),
  notes: z.string().trim().max(500).default(""),
  priority: TaskPrioritySchema.default("medium"),
  category: QuestCategorySchema.default("personal"),
  estimatedMinutes: z.number().int().min(5).max(360).default(20),
  dueDate: z.string().nullable().default(null),
});
export type CreateTaskInput = z.infer<typeof CreateTaskInputSchema>;

export const StartFocusInputSchema = z.object({
  label: z.string().trim().max(120).default("Deep Work"),
  targetMinutes: z.number().int().min(5).max(180).default(25),
  breakMinutes: z.number().int().min(0).max(60).default(5),
  linkedTaskId: z.string().uuid().nullable().default(null),
  linkedQuestId: z.string().uuid().nullable().default(null),
});
export type StartFocusInput = z.infer<typeof StartFocusInputSchema>;
