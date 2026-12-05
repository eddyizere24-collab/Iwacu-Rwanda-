/**
 * src/leaders/repo/types.ts
 *
 * Domain types that mirror the tables in migration.sql, plus the five
 * repository interfaces named in section 11 (LeadersRepo, KeysRepo,
 * VillagesRepo, MessagesRepo, AssistantRepo). UI and API handlers never
 * write SQL — they only ever call through these interfaces. Each has
 * two implementations: PostgresRepo (repo/postgres.ts) and MemoryRepo
 * (repo/memory.ts, used by tests and local development).
 */
import type { OfficeLevel } from "../scope";

// ---------------------------------------------------------------------------
// Leaders (section 6, DB table `leaders`)
// ---------------------------------------------------------------------------

/** Places that can hold a recorded leader. Villages can (section 6's position list); igihugu never does. */
export type LeaderLevel = Exclude<OfficeLevel, "igihugu"> | "umudugudu";

export type LeaderStatus = "active" | "ended";

export interface Leader {
  id: string;
  level: LeaderLevel;
  placeScopeCode: string;
  positionCode: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string | null;
  social: Record<string, string>;
  goals: string | null;
  officeLocation: string | null;
  workingHours: string | null;
  startDate: string | null; // ISO date, e.g. "2026-01-15"
  photoKey: string | null; // reserved for later photo upload; never set in Part 1
  status: LeaderStatus;
  createdAt: string; // ISO datetime
  updatedAt: string;
}

export interface NewLeaderRecord {
  level: LeaderLevel;
  placeScopeCode: string;
  positionCode: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  email?: string | null;
  social?: Record<string, string>;
  goals?: string | null;
  officeLocation?: string | null;
  workingHours?: string | null;
  startDate?: string | null;
}

export type LeaderPatch = Partial<Omit<NewLeaderRecord, "level" | "placeScopeCode" | "positionCode">>;

export interface LeaderListFilter {
  /** P or descendant of P — the repo applies the code-prefix match, never the caller. */
  scopeCode: string;
  query?: string;
  levelFilter?: LeaderLevel;
  onlyActive?: boolean;
}

export interface LeadersRepo {
  listByScope(filter: LeaderListFilter): Promise<Leader[]>;
  getById(id: string): Promise<Leader | null>;
  /** For the one-active-holder-per-position rule (section 6). */
  getActiveByPlaceAndPosition(placeScopeCode: string, positionCode: string): Promise<Leader | null>;
  create(input: NewLeaderRecord): Promise<Leader>;
  update(id: string, patch: LeaderPatch): Promise<Leader>;
  endTerm(id: string): Promise<Leader>;
  /** Places (by scope code, exact — not prefix) within `scopeCode` and at `childLevel` that have no active leader. Powers Ahabanza's to-do list and the assistant's list_missing_leaders. */
  listPlacesWithoutActiveLeader(scopeCode: string, childLevel: LeaderLevel, allPlaceCodesAtLevel: string[]): Promise<string[]>;
}

// ---------------------------------------------------------------------------
// Keys (section 4, DB table `entry_keys`)
// ---------------------------------------------------------------------------

export interface EntryKey {
  level: OfficeLevel;
  placeScopeCode: string; // "" for the single national (igihugu) row
  keyValue: string; // plain text for now — see keys.ts
  issuedByLevel: OfficeLevel | null;
  createdAt: string;
  updatedAt: string;
}

export interface KeysRepo {
  get(level: OfficeLevel, placeScopeCode: string): Promise<EntryKey | null>;
  /** Creates the row if missing, otherwise overwrites keyValue (used by both first-issue and Hindura/reset). */
  upsert(level: OfficeLevel, placeScopeCode: string, keyValue: string, issuedByLevel: OfficeLevel | null): Promise<EntryKey>;
}

// ---------------------------------------------------------------------------
// Villages (section 6 "Aho nyobora", DB table `villages`)
// ---------------------------------------------------------------------------

export interface VillageRecord {
  id: string;
  cellScopeCode: string;
  villageScopeCode: string | null;
  nameKiny: string;
  createdAt: string;
}

export interface VillagesRepo {
  listByCell(cellScopeCode: string): Promise<VillageRecord[]>;
  create(cellScopeCode: string, nameKiny: string, villageScopeCode: string | null): Promise<VillageRecord>;
}

// ---------------------------------------------------------------------------
// Messages (section 7, new tables: conversations/messages — see migration.sql)
// ---------------------------------------------------------------------------

export type MessageSendState = "sending" | "sent" | "failed";

/** A conversation is always between exactly two offices, identified by (level, placeScopeCode) pairs. */
export interface OfficeRef {
  level: OfficeLevel;
  placeScopeCode: string;
}

export interface Conversation {
  id: string;
  officeA: OfficeRef;
  officeB: OfficeRef;
  lastMessageAt: string | null;
  lastMessageBody: string | null;
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderOffice: OfficeRef;
  body: string; // max 2000 chars, enforced by the service layer
  /** Section 7: a broadcast message appears in the normal conversation with the two offices, just carrying a sender-only label ("Ubutumwa rusange" / Broadcast) — it is not a separate conversation type. */
  isBroadcast: boolean;
  createdAt: string;
  readAt: string | null;
}

export interface MessagesRepo {
  /** Finds or creates the one conversation between two offices (always exactly two offices, section 7). */
  getOrCreateConversation(a: OfficeRef, b: OfficeRef): Promise<Conversation>;
  /** Conversations visible to `office`, newest activity first. */
  listConversations(office: OfficeRef): Promise<Conversation[]>;
  getConversation(id: string): Promise<Conversation | null>;
  listMessages(conversationId: string, opts?: { before?: string; limit?: number }): Promise<Message[]>;
  sendMessage(conversationId: string, sender: OfficeRef, body: string, opts?: { isBroadcast?: boolean }): Promise<Message>;
  markRead(conversationId: string, readerOffice: OfficeRef): Promise<void>;
  /** One broadcast: for each recipient, finds/creates their normal conversation with `sender` and sends one message flagged isBroadcast. */
  broadcast(sender: OfficeRef, recipients: OfficeRef[], body: string): Promise<Message[]>;
  countUnread(office: OfficeRef): Promise<number>;
  /** Unread count per conversation, for the conversation-list unread dot (section 7). Keyed by conversation id. */
  countUnreadByConversation(office: OfficeRef): Promise<Record<string, number>>;
}

// ---------------------------------------------------------------------------
// Assistant (section 8, new tables: assistant threads/turns — see migration.sql)
// ---------------------------------------------------------------------------

export type AssistantRole = "user" | "assistant";

export interface AssistantTurn {
  id: string;
  office: OfficeRef;
  role: AssistantRole;
  text: string;
  /** Present on an assistant turn that proposed a write; null once resolved or for turns that never proposed one. */
  pendingProposalId: string | null;
  createdAt: string;
}

export interface AssistantProposalRecord {
  id: string;
  office: OfficeRef;
  toolName: string;
  args: Record<string, unknown>;
  summaryRw: string;
  summaryEn: string;
  status: "pending" | "confirmed" | "cancelled";
  createdAt: string;
}

export interface AssistantRepo {
  /** Last `limit` turns for this office, oldest first (section 8: "history of the last 50 turns per office"). */
  listHistory(office: OfficeRef, limit?: number): Promise<AssistantTurn[]>;
  appendTurn(turn: Omit<AssistantTurn, "id" | "createdAt">): Promise<AssistantTurn>;
  createProposal(proposal: Omit<AssistantProposalRecord, "id" | "createdAt" | "status">): Promise<AssistantProposalRecord>;
  getProposal(id: string): Promise<AssistantProposalRecord | null>;
  resolveProposal(id: string, status: "confirmed" | "cancelled"): Promise<AssistantProposalRecord>;
}

// ---------------------------------------------------------------------------
// leader_events (section 11: "who changed what and when; one line per change")
// ---------------------------------------------------------------------------

export interface LeaderEvent {
  id: string;
  leaderId: string;
  office: OfficeRef;
  action: "created" | "updated" | "ended";
  createdAt: string;
}

export interface LeaderEventsRepo {
  record(event: Omit<LeaderEvent, "id" | "createdAt">): Promise<void>;
  listForLeader(leaderId: string): Promise<LeaderEvent[]>;
}
