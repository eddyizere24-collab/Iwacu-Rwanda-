/**
 * src/leaders/service/messages.ts
 * Section 7 "Messaging (chat between offices)". Allowed pairs follow
 * scope.canMessage; broadcast follows scope.canBroadcastTo (direct
 * children only).
 */
import { canMessage, canBroadcastTo, nextOfficeLevel } from "../scope";
import { officeLevelToPlaceLevel } from "../levels";
import { ok, err, sessionOffice, type ServiceContext, type ServiceResult } from "./context";
import type { Conversation, Message, OfficeRef } from "../repo/types";

const MAX_MESSAGE_LENGTH = 2000;

function sameOffice(a: OfficeRef, b: OfficeRef): boolean {
  return a.level === b.level && a.placeScopeCode === b.placeScopeCode;
}

async function sessionParentPlaceCode(ctx: ServiceContext): Promise<string | null> {
  const place = await ctx.placeProvider.getPlace(ctx.session.placeCode);
  return place?.parentCode ?? null;
}

export interface ConversationSummary extends Conversation {
  unreadCount: number;
}

export async function listConversations(ctx: ServiceContext): Promise<ServiceResult<ConversationSummary[]>> {
  const office = sessionOffice(ctx);
  const [conversations, unreadByConversation] = await Promise.all([
    ctx.repos.messages.listConversations(office),
    ctx.repos.messages.countUnreadByConversation(office),
  ]);
  const summaries = conversations.map((c) => ({ ...c, unreadCount: unreadByConversation[c.id] ?? 0 }));
  return ok(summaries);
}

async function requireParticipant(ctx: ServiceContext, conversationId: string): Promise<Conversation | null> {
  const conv = await ctx.repos.messages.getConversation(conversationId);
  if (!conv) return null;
  const me = sessionOffice(ctx);
  if (!sameOffice(conv.officeA, me) && !sameOffice(conv.officeB, me)) return null;
  return conv;
}

export async function getThread(
  ctx: ServiceContext,
  conversationId: string,
  opts?: { before?: string; limit?: number },
): Promise<ServiceResult<Message[]>> {
  const conv = await requireParticipant(ctx, conversationId);
  if (!conv) {
    return err("not_found", "Nta butumwa buboneka.", "Conversation not found.");
  }
  const messages = await ctx.repos.messages.listMessages(conversationId, opts);
  return ok(messages);
}

export async function sendMessageTo(
  ctx: ServiceContext,
  target: OfficeRef,
  body: string,
): Promise<ServiceResult<Message>> {
  const trimmed = body.trim();
  if (!trimmed || trimmed.length > MAX_MESSAGE_LENGTH) {
    return err("validation_failed", "Andika ubutumwa (bitarenze inyuguti 2000).", "Write a message (max 2000 characters).");
  }
  const parent = await sessionParentPlaceCode(ctx);
  const allowed = canMessage({ level: ctx.session.level, placeCode: ctx.session.placeCode }, parent, {
    placeCode: target.placeScopeCode,
  });
  if (!allowed) {
    return err("forbidden", "Ntabwo wemerewe kohereza ubutumwa kuri uyu muyobozi.", "You're not allowed to message this office.");
  }
  const sender = sessionOffice(ctx);
  const conv = await ctx.repos.messages.getOrCreateConversation(sender, target);
  const message = await ctx.repos.messages.sendMessage(conv.id, sender, trimmed);
  return ok(message);
}

export async function markThreadRead(ctx: ServiceContext, conversationId: string): Promise<ServiceResult<null>> {
  const conv = await requireParticipant(ctx, conversationId);
  if (!conv) {
    return err("not_found", "Nta butumwa buboneka.", "Conversation not found.");
  }
  await ctx.repos.messages.markRead(conversationId, sessionOffice(ctx));
  return ok(null);
}

/** Section 7: "Ohereza ku bose" — all offices directly below, one level down only. */
export async function broadcastToChildren(ctx: ServiceContext, body: string): Promise<ServiceResult<Message[]>> {
  const trimmed = body.trim();
  if (!trimmed || trimmed.length > MAX_MESSAGE_LENGTH) {
    return err("validation_failed", "Andika ubutumwa (bitarenze inyuguti 2000).", "Write a message (max 2000 characters).");
  }
  const childOfficeLevel = nextOfficeLevel(ctx.session.level);
  if (!childOfficeLevel) {
    return err("forbidden", "Nta nzego ziri munsi yawe.", "There are no offices below you.");
  }
  const childPlaceLevel = officeLevelToPlaceLevel(childOfficeLevel);
  const children = await ctx.placeProvider.listChildren(ctx.session.placeCode);
  const recipients: OfficeRef[] = children
    .filter((place) => place.level === childPlaceLevel)
    .filter((place) => canBroadcastTo(ctx.session, { parentPlaceCode: place.parentCode }))
    .map((place) => ({ level: childOfficeLevel, placeScopeCode: place.code }));

  if (recipients.length === 0) {
    return err("forbidden", "Nta nzego ziri munsi yawe.", "There are no offices below you.");
  }
  const sent = await ctx.repos.messages.broadcast(sessionOffice(ctx), recipients, trimmed);
  return ok(sent);
}

export async function unreadCount(ctx: ServiceContext): Promise<ServiceResult<number>> {
  const count = await ctx.repos.messages.countUnread(sessionOffice(ctx));
  return ok(count);
}
