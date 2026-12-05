/**
 * src/leaders/service/assistant.ts
 *
 * Orchestrates one assistant turn (section 8): persist the user's
 * message, ask the provider what to do, execute at most one tool call
 * (reads run immediately; writes become a pending proposal), and
 * persist the assistant's reply. Also handles confirming or cancelling
 * a pending write proposal.
 */
import { rw } from "../i18n/rw";
import { en } from "../i18n/en";
import { toolSpecs, runTool, commitTool } from "../assistant/tools";
import { ok, err, sessionOffice, type ServiceContext, type ServiceResult } from "./context";
import type { AssistantProvider, AssistantMessage } from "../assistant/provider";
import type { AssistantTurn } from "../repo/types";
import type { Lang } from "../i18n/index";

const HISTORY_LIMIT = 50;

function pick(lang: Lang, rwText: string, enText: string): string {
  return lang === "en" ? enText : rwText;
}

export async function getHistory(ctx: ServiceContext): Promise<ServiceResult<AssistantTurn[]>> {
  const history = await ctx.repos.assistant.listHistory(sessionOffice(ctx), HISTORY_LIMIT);
  return ok(history);
}

export async function handleUserMessage(
  ctx: ServiceContext,
  provider: AssistantProvider,
  lang: Lang,
  userText: string,
): Promise<ServiceResult<AssistantTurn>> {
  const office = sessionOffice(ctx);
  const trimmed = userText.trim();
  if (!trimmed) {
    return err("validation_failed", rw.assistant.errorGeneric, en.assistant.errorGeneric);
  }

  await ctx.repos.assistant.appendTurn({ office, role: "user", text: trimmed, pendingProposalId: null });
  const history = await ctx.repos.assistant.listHistory(office, HISTORY_LIMIT);
  const messages: AssistantMessage[] = history.map((h) => ({ role: h.role, text: h.text }));

  const round1 = await provider.respond({ messages, tools: toolSpecs(), context: { office, lang } });

  const firstCall = round1.toolCalls?.[0];
  if (!firstCall) {
    const replyText = round1.text ?? pick(lang, rw.assistant.errorGeneric, en.assistant.errorGeneric);
    const turn = await ctx.repos.assistant.appendTurn({ office, role: "assistant", text: replyText, pendingProposalId: null });
    return ok(turn);
  }

  const toolResult = await runTool(firstCall.name, firstCall.args, ctx);

  if (toolResult.kind === "error") {
    const replyText = pick(lang, toolResult.messageRw, toolResult.messageEn);
    const turn = await ctx.repos.assistant.appendTurn({ office, role: "assistant", text: replyText, pendingProposalId: null });
    return ok(turn);
  }

  if (toolResult.kind === "proposal") {
    const proposal = await ctx.repos.assistant.createProposal({
      office,
      toolName: toolResult.toolName,
      args: toolResult.args,
      summaryRw: toolResult.summaryRw,
      summaryEn: toolResult.summaryEn,
    });
    const summaryText = pick(lang, toolResult.summaryRw, toolResult.summaryEn);
    const turn = await ctx.repos.assistant.appendTurn({
      office,
      role: "assistant",
      text: summaryText,
      pendingProposalId: proposal.id,
    });
    return ok(turn);
  }

  // kind === "data": a read tool ran immediately. Round 2 lets the
  // provider compose the final natural-language reply from the result.
  const toolResultMessage: AssistantMessage = {
    role: "tool",
    text: JSON.stringify({ tool: firstCall.name, data: toolResult.data }),
  };
  const round2 = await provider.respond({
    messages: [...messages, toolResultMessage],
    tools: toolSpecs(),
    context: { office, lang },
  });
  const finalText = round2.text ?? pick(lang, rw.assistant.errorGeneric, en.assistant.errorGeneric);
  const turn = await ctx.repos.assistant.appendTurn({ office, role: "assistant", text: finalText, pendingProposalId: null });
  return ok(turn);
}

async function resolveOwnProposal(ctx: ServiceContext, proposalId: string) {
  const proposal = await ctx.repos.assistant.getProposal(proposalId);
  const office = sessionOffice(ctx);
  if (!proposal || proposal.office.level !== office.level || proposal.office.placeScopeCode !== office.placeScopeCode) {
    return null;
  }
  return proposal;
}

export async function confirmProposal(
  ctx: ServiceContext,
  proposalId: string,
  lang: Lang,
): Promise<ServiceResult<AssistantTurn>> {
  const office = sessionOffice(ctx);
  const proposal = await resolveOwnProposal(ctx, proposalId);
  if (!proposal) return err("not_found", "Nta cyifuzo kiboneka.", "Proposal not found.");
  if (proposal.status !== "pending") {
    return err("already_resolved", "Iki cyifuzo cyarangiye.", "This proposal was already resolved.");
  }

  const result = await commitTool(proposal.toolName, proposal.args, ctx);
  await ctx.repos.assistant.resolveProposal(proposalId, "confirmed");

  const replyText =
    result.kind === "error" ? pick(lang, result.messageRw, result.messageEn) : pick(lang, rw.assistant.doneToast, en.assistant.doneToast);
  const turn = await ctx.repos.assistant.appendTurn({ office, role: "assistant", text: replyText, pendingProposalId: null });
  return ok(turn);
}

export async function cancelProposal(
  ctx: ServiceContext,
  proposalId: string,
  lang: Lang,
): Promise<ServiceResult<AssistantTurn>> {
  const office = sessionOffice(ctx);
  const proposal = await resolveOwnProposal(ctx, proposalId);
  if (!proposal) return err("not_found", "Nta cyifuzo kiboneka.", "Proposal not found.");
  if (proposal.status !== "pending") {
    return err("already_resolved", "Iki cyifuzo cyarangiye.", "This proposal was already resolved.");
  }

  await ctx.repos.assistant.resolveProposal(proposalId, "cancelled");
  const turn = await ctx.repos.assistant.appendTurn({
    office,
    role: "assistant",
    text: pick(lang, rw.assistant.cancelledToast, en.assistant.cancelledToast),
    pendingProposalId: null,
  });
  return ok(turn);
}
