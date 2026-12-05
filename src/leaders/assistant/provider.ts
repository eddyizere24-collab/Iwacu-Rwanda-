/**
 * src/leaders/assistant/provider.ts
 * Section 8: "AssistantProvider.respond({messages, tools, context}) →
 * {text?, toolCalls?}". The integrator replaces StubProvider with the
 * real language model behind this exact interface — nothing else in
 * the module changes.
 */
import type { OfficeRef } from "../repo/types";
import type { Lang } from "../i18n/index";

export interface AssistantToolSpec {
  name: string;
  description: string;
}

/** `"tool"` is used only for the ephemeral tool-result round-trip within one respond() call — never persisted. */
export interface AssistantMessage {
  role: "user" | "assistant" | "tool";
  text: string;
}

export interface AssistantContext {
  office: OfficeRef;
  lang: Lang;
}

export interface AssistantToolCallRequest {
  name: string;
  args: Record<string, unknown>;
}

export interface AssistantRespondInput {
  messages: AssistantMessage[];
  tools: AssistantToolSpec[];
  context: AssistantContext;
}

export interface AssistantRespondOutput {
  text?: string;
  toolCalls?: AssistantToolCallRequest[];
}

export interface AssistantProvider {
  respond(input: AssistantRespondInput): Promise<AssistantRespondOutput>;
}
