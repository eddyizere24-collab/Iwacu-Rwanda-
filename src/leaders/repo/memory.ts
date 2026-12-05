/**
 * src/leaders/repo/memory.ts
 * In-memory repositories: used by tests (section 14) and local
 * development (section 11: "two implementations: PostgresRepo ... and
 * MemoryRepo"). No SQL, no network — plain JS data structures.
 */
import { randomUUID } from "node:crypto";
import { isSelfOrDescendant } from "../scope";
import type {
  Leader,
  LeaderListFilter,
  LeaderPatch,
  LeadersRepo,
  NewLeaderRecord,
  EntryKey,
  KeysRepo,
  VillageRecord,
  VillagesRepo,
  Conversation,
  Message,
  MessagesRepo,
  OfficeRef,
  AssistantTurn,
  AssistantProposalRecord,
  AssistantRepo,
  LeaderEvent,
  LeaderEventsRepo,
} from "./types";
import type { OfficeLevel } from "../scope";

function now(): string {
  return new Date().toISOString();
}

function officeKey(o: OfficeRef): string {
  return `${o.level}:${o.placeScopeCode}`;
}

// ---------------------------------------------------------------------------

export class MemoryLeadersRepo implements LeadersRepo {
  private rows = new Map<string, Leader>();

  async listByScope(filter: LeaderListFilter): Promise<Leader[]> {
    const q = filter.query?.trim().toLowerCase();
    const results: Leader[] = [];
    for (const leader of this.rows.values()) {
      if (!isSelfOrDescendant(filter.scopeCode, leader.placeScopeCode)) continue;
      if (filter.levelFilter && leader.level !== filter.levelFilter) continue;
      const wantsActiveOnly = filter.onlyActive !== false;
      if (wantsActiveOnly && leader.status !== "active") continue;
      if (q) {
        const full = `${leader.firstName} ${leader.lastName}`.toLowerCase();
        if (!full.includes(q)) continue;
      }
      results.push(leader);
    }
    results.sort((a, b) => a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName));
    return results;
  }

  async getById(id: string): Promise<Leader | null> {
    return this.rows.get(id) ?? null;
  }

  async getActiveByPlaceAndPosition(placeScopeCode: string, positionCode: string): Promise<Leader | null> {
    for (const leader of this.rows.values()) {
      if (leader.status === "active" && leader.placeScopeCode === placeScopeCode && leader.positionCode === positionCode) {
        return leader;
      }
    }
    return null;
  }

  async create(input: NewLeaderRecord): Promise<Leader> {
    const id = randomUUID();
    const timestamp = now();
    const leader: Leader = {
      id,
      level: input.level,
      placeScopeCode: input.placeScopeCode,
      positionCode: input.positionCode,
      firstName: input.firstName,
      lastName: input.lastName,
      phone: input.phone ?? null,
      email: input.email ?? null,
      social: input.social ?? {},
      goals: input.goals ?? null,
      officeLocation: input.officeLocation ?? null,
      workingHours: input.workingHours ?? null,
      startDate: input.startDate ?? null,
      photoKey: null,
      status: "active",
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    this.rows.set(id, leader);
    return leader;
  }

  async update(id: string, patch: LeaderPatch): Promise<Leader> {
    const existing = this.rows.get(id);
    if (!existing) throw new Error(`Leader not found: ${id}`);
    const updated: Leader = { ...existing, ...patch, updatedAt: now() };
    this.rows.set(id, updated);
    return updated;
  }

  async endTerm(id: string): Promise<Leader> {
    const existing = this.rows.get(id);
    if (!existing) throw new Error(`Leader not found: ${id}`);
    const updated: Leader = { ...existing, status: "ended", updatedAt: now() };
    this.rows.set(id, updated);
    return updated;
  }

  async listPlacesWithoutActiveLeader(
    scopeCode: string,
    childLevel: Leader["level"],
    allPlaceCodesAtLevel: string[],
  ): Promise<string[]> {
    const withLeader = new Set<string>();
    for (const leader of this.rows.values()) {
      if (leader.status !== "active") continue;
      if (leader.level !== childLevel) continue;
      if (!isSelfOrDescendant(scopeCode, leader.placeScopeCode)) continue;
      withLeader.add(leader.placeScopeCode);
    }
    return allPlaceCodesAtLevel.filter((code) => !withLeader.has(code));
  }

  /** Test-only convenience, not part of LeadersRepo. */
  _dump(): Leader[] {
    return [...this.rows.values()];
  }
}

// ---------------------------------------------------------------------------

export class MemoryKeysRepo implements KeysRepo {
  private rows = new Map<string, EntryKey>();

  private key(level: OfficeLevel, placeScopeCode: string): string {
    return `${level}:${placeScopeCode}`;
  }

  async get(level: OfficeLevel, placeScopeCode: string): Promise<EntryKey | null> {
    return this.rows.get(this.key(level, placeScopeCode)) ?? null;
  }

  async upsert(
    level: OfficeLevel,
    placeScopeCode: string,
    keyValue: string,
    issuedByLevel: OfficeLevel | null,
  ): Promise<EntryKey> {
    const k = this.key(level, placeScopeCode);
    const existing = this.rows.get(k);
    const timestamp = now();
    const row: EntryKey = {
      level,
      placeScopeCode,
      keyValue,
      issuedByLevel,
      createdAt: existing?.createdAt ?? timestamp,
      updatedAt: timestamp,
    };
    this.rows.set(k, row);
    return row;
  }
}

// ---------------------------------------------------------------------------

export class MemoryVillagesRepo implements VillagesRepo {
  private rows: VillageRecord[] = [];

  async listByCell(cellScopeCode: string): Promise<VillageRecord[]> {
    return this.rows
      .filter((v) => v.cellScopeCode === cellScopeCode)
      .sort((a, b) => a.nameKiny.localeCompare(b.nameKiny));
  }

  async create(cellScopeCode: string, nameKiny: string, villageScopeCode: string | null): Promise<VillageRecord> {
    const duplicate = this.rows.find((v) => v.cellScopeCode === cellScopeCode && v.nameKiny === nameKiny);
    if (duplicate) {
      throw new Error(`Village "${nameKiny}" already exists in ${cellScopeCode}`);
    }
    const record: VillageRecord = {
      id: randomUUID(),
      cellScopeCode,
      villageScopeCode,
      nameKiny,
      createdAt: now(),
    };
    this.rows.push(record);
    return record;
  }
}

// ---------------------------------------------------------------------------

export class MemoryMessagesRepo implements MessagesRepo {
  private conversations = new Map<string, Conversation>();
  private messages: Message[] = [];

  private pairKey(a: OfficeRef, b: OfficeRef): string {
    const [x, y] = [officeKey(a), officeKey(b)].sort();
    return `${x}|${y}`;
  }

  async getOrCreateConversation(a: OfficeRef, b: OfficeRef): Promise<Conversation> {
    const pk = this.pairKey(a, b);
    for (const conv of this.conversations.values()) {
      if (this.pairKey(conv.officeA, conv.officeB) === pk) return conv;
    }
    const conv: Conversation = {
      id: randomUUID(),
      officeA: a,
      officeB: b,
      lastMessageAt: null,
      lastMessageBody: null,
      createdAt: now(),
    };
    this.conversations.set(conv.id, conv);
    return conv;
  }

  async listConversations(office: OfficeRef): Promise<Conversation[]> {
    const k = officeKey(office);
    return [...this.conversations.values()]
      .filter((c) => officeKey(c.officeA) === k || officeKey(c.officeB) === k)
      .sort((a, b) => (b.lastMessageAt ?? b.createdAt).localeCompare(a.lastMessageAt ?? a.createdAt));
  }

  async getConversation(id: string): Promise<Conversation | null> {
    return this.conversations.get(id) ?? null;
  }

  async listMessages(conversationId: string, opts?: { before?: string; limit?: number }): Promise<Message[]> {
    const limit = opts?.limit ?? 50;
    let all = this.messages.filter((m) => m.conversationId === conversationId);
    if (opts?.before) {
      const before = opts.before;
      all = all.filter((m) => m.createdAt < before);
    }
    all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)); // newest first for pagination
    const page = all.slice(0, limit);
    page.reverse(); // oldest first for display
    return page;
  }

  async sendMessage(
    conversationId: string,
    sender: OfficeRef,
    body: string,
    opts?: { isBroadcast?: boolean },
  ): Promise<Message> {
    const conv = this.conversations.get(conversationId);
    if (!conv) throw new Error(`Conversation not found: ${conversationId}`);
    const message: Message = {
      id: randomUUID(),
      conversationId,
      senderOffice: sender,
      body,
      isBroadcast: opts?.isBroadcast ?? false,
      createdAt: now(),
      readAt: null,
    };
    this.messages.push(message);
    conv.lastMessageAt = message.createdAt;
    conv.lastMessageBody = message.body;
    return message;
  }

  async markRead(conversationId: string, readerOffice: OfficeRef): Promise<void> {
    const readerKey = officeKey(readerOffice);
    const timestamp = now();
    for (const m of this.messages) {
      if (m.conversationId !== conversationId) continue;
      if (officeKey(m.senderOffice) === readerKey) continue;
      if (m.readAt === null) m.readAt = timestamp;
    }
  }

  async broadcast(sender: OfficeRef, recipients: OfficeRef[], body: string): Promise<Message[]> {
    const sent: Message[] = [];
    for (const recipient of recipients) {
      const conv = await this.getOrCreateConversation(sender, recipient);
      const message = await this.sendMessage(conv.id, sender, body, { isBroadcast: true });
      sent.push(message);
    }
    return sent;
  }

  async countUnread(office: OfficeRef): Promise<number> {
    const k = officeKey(office);
    let count = 0;
    for (const m of this.messages) {
      if (officeKey(m.senderOffice) === k) continue;
      if (m.readAt !== null) continue;
      const conv = this.conversations.get(m.conversationId);
      if (!conv) continue;
      if (officeKey(conv.officeA) === k || officeKey(conv.officeB) === k) count++;
    }
    return count;
  }

  async countUnreadByConversation(office: OfficeRef): Promise<Record<string, number>> {
    const k = officeKey(office);
    const out: Record<string, number> = {};
    for (const m of this.messages) {
      if (officeKey(m.senderOffice) === k) continue;
      if (m.readAt !== null) continue;
      const conv = this.conversations.get(m.conversationId);
      if (!conv) continue;
      if (officeKey(conv.officeA) === k || officeKey(conv.officeB) === k) {
        out[m.conversationId] = (out[m.conversationId] ?? 0) + 1;
      }
    }
    return out;
  }
}

// ---------------------------------------------------------------------------

export class MemoryAssistantRepo implements AssistantRepo {
  private turns: AssistantTurn[] = [];
  private proposals = new Map<string, AssistantProposalRecord>();

  async listHistory(office: OfficeRef, limit = 50): Promise<AssistantTurn[]> {
    const k = officeKey(office);
    const forOffice = this.turns.filter((t) => officeKey(t.office) === k);
    return forOffice.slice(Math.max(0, forOffice.length - limit));
  }

  async appendTurn(turn: Omit<AssistantTurn, "id" | "createdAt">): Promise<AssistantTurn> {
    const full: AssistantTurn = { ...turn, id: randomUUID(), createdAt: now() };
    this.turns.push(full);
    return full;
  }

  async createProposal(
    proposal: Omit<AssistantProposalRecord, "id" | "createdAt" | "status">,
  ): Promise<AssistantProposalRecord> {
    const full: AssistantProposalRecord = {
      ...proposal,
      id: randomUUID(),
      status: "pending",
      createdAt: now(),
    };
    this.proposals.set(full.id, full);
    return full;
  }

  async getProposal(id: string): Promise<AssistantProposalRecord | null> {
    return this.proposals.get(id) ?? null;
  }

  async resolveProposal(id: string, status: "confirmed" | "cancelled"): Promise<AssistantProposalRecord> {
    const existing = this.proposals.get(id);
    if (!existing) throw new Error(`Proposal not found: ${id}`);
    const updated: AssistantProposalRecord = { ...existing, status };
    this.proposals.set(id, updated);
    return updated;
  }
}

// ---------------------------------------------------------------------------

export class MemoryLeaderEventsRepo implements LeaderEventsRepo {
  private rows: LeaderEvent[] = [];

  async record(event: Omit<LeaderEvent, "id" | "createdAt">): Promise<void> {
    this.rows.push({ ...event, id: randomUUID(), createdAt: now() });
  }

  async listForLeader(leaderId: string): Promise<LeaderEvent[]> {
    return this.rows.filter((e) => e.leaderId === leaderId);
  }
}

// ---------------------------------------------------------------------------

export function createMemoryRepos() {
  return {
    leaders: new MemoryLeadersRepo(),
    keys: new MemoryKeysRepo(),
    villages: new MemoryVillagesRepo(),
    messages: new MemoryMessagesRepo(),
    assistant: new MemoryAssistantRepo(),
    leaderEvents: new MemoryLeaderEventsRepo(),
  };
}

export type MemoryRepos = ReturnType<typeof createMemoryRepos>;
