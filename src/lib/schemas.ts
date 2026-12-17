import { z } from "zod";
import { isValidMonthKey } from "./months";

export const MonthKeySchema = z
  .string()
  .refine(isValidMonthKey, "reviewMonth must be formatted as YYYY-MM-01");

export const LoginRequestSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("demo-manager"),
  }),
  z.object({
    mode: z.literal("demo-employee"),
    employeeCode: z.string().trim().min(1).optional(),
  }),
  z.object({
    mode: z.literal("credentials"),
    role: z.enum(["manager", "employee"]),
    employeeCode: z.string().trim().optional(),
    password: z.string().min(1, "Password is required"),
  }),
]);

export const UpsertReviewSchema = z.object({
  employeeId: z.string().uuid("Valid employeeId is required"),
  reviewMonth: MonthKeySchema,
  outputQuality: z.number().int().min(1).max(5),
  attendance: z.number().int().min(1).max(5),
  teamwork: z.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .min(1, "Written review comment is required")
    .max(2000, "Comment must be 2000 characters or fewer"),
});

export const MonthlySummaryRequestSchema = z.object({
  reviewMonth: MonthKeySchema,
  forceRefresh: z.boolean().optional().default(false),
});

export const AiNeedsAttentionSchema = z.object({
  employeeCode: z.string().min(1),
  name: z.string().min(1),
  department: z.string().min(1),
  previousAvg: z.number(),
  currentAvg: z.number(),
  weakestDimension: z.enum(["Output Quality", "Attendance", "Teamwork"]),
  reason: z.string().min(1),
  oneOnOneQuestions: z.array(z.string().min(1)).min(1).max(3),
});

export const AiHiddenPatternSchema = z.object({
  title: z.string().min(1),
  category: z.enum(["process_issue", "individual_effort", "positive_trend"]),
  affectedDepartment: z.string().min(1),
  mentionedByCount: z.number().int().min(1),
  evidenceSummary: z.string().min(1),
  suggestedAction: z.string().min(1),
});

export const AiBrightSpotSchema = z.object({
  employeeCode: z.string().min(1),
  name: z.string().min(1),
  department: z.string().min(1),
  currentAvg: z.number(),
  highlight: z.string().min(1),
});

export const AiMonthlySummarySchema = z.object({
  teamPulse: z.string().min(1),
  needsAttention: z.array(AiNeedsAttentionSchema),
  hiddenPatterns: z.array(AiHiddenPatternSchema),
  brightSpots: z.array(AiBrightSpotSchema),
});

/**
 * JSON Schema passed directly to Gemini's `responseJsonSchema` config.
 */
export const AI_MONTHLY_SUMMARY_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["teamPulse", "needsAttention", "hiddenPatterns", "brightSpots"],
  properties: {
    teamPulse: {
      type: "string",
      description: "2-3 crisp sentences summarizing overall month performance and completion.",
    },
    needsAttention: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "employeeCode",
          "name",
          "department",
          "previousAvg",
          "currentAvg",
          "weakestDimension",
          "reason",
          "oneOnOneQuestions",
        ],
        properties: {
          employeeCode: { type: "string" },
          name: { type: "string" },
          department: { type: "string" },
          previousAvg: { type: "number" },
          currentAvg: { type: "number" },
          weakestDimension: {
            type: "string",
            enum: ["Output Quality", "Attendance", "Teamwork"],
          },
          reason: { type: "string" },
          oneOnOneQuestions: {
            type: "array",
            minItems: 2,
            maxItems: 2,
            items: { type: "string" },
          },
        },
      },
    },
    hiddenPatterns: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "title",
          "category",
          "affectedDepartment",
          "mentionedByCount",
          "evidenceSummary",
          "suggestedAction",
        ],
        properties: {
          title: { type: "string" },
          category: {
            type: "string",
            enum: ["process_issue", "individual_effort", "positive_trend"],
          },
          affectedDepartment: { type: "string" },
          mentionedByCount: { type: "integer" },
          evidenceSummary: { type: "string" },
          suggestedAction: { type: "string" },
        },
      },
    },
    brightSpots: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["employeeCode", "name", "department", "currentAvg", "highlight"],
        properties: {
          employeeCode: { type: "string" },
          name: { type: "string" },
          department: { type: "string" },
          currentAvg: { type: "number" },
          highlight: { type: "string" },
        },
      },
    },
  },
} as const;
