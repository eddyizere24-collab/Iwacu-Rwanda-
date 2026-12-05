/**
 * src/leaders/repo/postgres.ts
 *
 * The real repositories, backed by Neon Postgres through db.ts's sql().
 * Note (section 11): bigint/numeric columns come back as STRINGS; jsonb
 * may come back as a string or an object — normalizeJsonb() below
 * handles both. This file has no access to a live database in this
 * build environment (section 1: "You have no access to the live site,
 * its databases or any secret") — it is written and type-checked
 * against migration.sql, not executed here. MemoryRepo carries all
 * automated tests (section 11, section 14).
 */
import { randomUUID } from "node:crypto";
import { sql } from "../db";
import { isSelfOrDescendant } from "../scope";
import type { OfficeLevel } from "../scope";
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

function normalizeJsonb(value: unknown): Record<string, string> {
  if (value === null || value === undefined) return {};
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as Record<string, string>;
    } catch {
      return {};
    }
  }
  return value as Record<string, string>;
}

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return new Date(value).toISOString();
  return new Date().toISOString();
}

// ---------------------------------------------------------------------------

interface LeaderRow {
  id: string;
  level: Leader["level"];
  place_scope_code: string;
  position_code: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  email: string | null;
  social: unknown;
  goals: string | null;
  office_location: string | null;
  working_hours: string | null;
  start_date: string | null;
  photo_key: string | null;
  status: Leader["status"];
  created_at: unknown;
  updated_at: unknown;
}

function rowToLeader(row: LeaderRow): Leader {
  return {
    id: row.id,
    level: row.level,
    placeScopeCode: row.place_scope_code,
    positionCode: row.position_code,
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    email: row.email,
    social: normalizeJsonb(row.social),
    goals: row.goals,
    officeLocation: row.office_location,
    workingHours: row.working_hours,
    startDate: row.start_date,
    photoKey: row.photo_key,
    status: row.status,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

export class PostgresLeadersRepo implements LeadersRepo {
  async listByScope(filter: LeaderListFilter): Promise<Leader[]> {
    const conditions: string[] = ["(place_scope_code = $1 OR place_scope_code LIKE $2)"];
    const params: unknown[] = [filter.scopeCode, `${filter.scopeCode}-%`];
    if (filter.levelFilter) {
      params.push(filter.levelFilter);
      conditions.push(`level = $${params.length}`);
    }
    if (filter.onlyActive !== false) {
      conditions.push(`status = 'active'`);
    }
    if (filter.query) {
      params.push(`%${filter.query.toLowerCase()}%`);
      conditions.push(`(lower(first_name || ' ' || last_name) LIKE $${params.length})`);
    }
    const { rows } = await sql<LeaderRow>(
      `SELECT * FROM leaders WHERE ${conditions.join(" AND ")} ORDER BY last_name, first_name`,
      params,
    );
    return rows.map(rowToLeader);
  }

  async getById(id: string): Promise<Leader | null> {
    const { rows } = await sql<LeaderRow>(`SELECT * FROM leaders WHERE id = $1`, [id]);
    return rows[0] ? rowToLeader(rows[0]) : null;
  }

  async getActiveByPlaceAndPosition(placeScopeCode: string, positionCode: string): Promise<Leader | null> {
    const { rows } = await sql<LeaderRow>(
      `SELECT * FROM leaders WHERE place_scope_code = $1 AND position_code = $2 AND status = 'active' LIMIT 1`,
      [placeScopeCode, positionCode],
    );
    return rows[0] ? rowToLeader(rows[0]) : null;
  }

  async create(input: NewLeaderRecord): Promise<Leader> {
    const { rows } = await sql<LeaderRow>(
      `INSERT INTO leaders
         (level, place_scope_code, position_code, first_name, last_name, phone, email, social, goals, office_location, working_hours, start_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING *`,
      [
        input.level,
        input.placeScopeCode,
        input.positionCode,
        input.firstName,
        input.lastName,
        input.phone ?? null,
        input.email ?? null,
        JSON.stringify(input.social ?? {}),
        input.goals ?? null,
        input.officeLocation ?? null,
        input.workingHours ?? null,
        input.startDate ?? null,
      ],
    );
    return rowToLeader(rows[0]!);
  }

  async update(id: string, patch: LeaderPatch): Promise<Leader> {
    const fields: string[] = [];
    const params: unknown[] = [];
    const columnFor: Record<string, string> = {
      firstName: "first_name",
      lastName: "last_name",
      phone: "phone",
      email: "email",
      social: "social",
      goals: "goals",
      officeLocation: "office_location",
      workingHours: "working_hours",
      startDate: "start_date",
    };
    for (const [key, column] of Object.entries(columnFor)) {
      if (key in patch) {
        params.push(key === "social" ? JSON.stringify((patch as Record<string, unknown>)[key] ?? {}) : (patch as Record<string, unknown>)[key]);
        fields.push(`${column} = $${params.length}`);
      }
    }
    fields.push(`updated_at = now()`);
    params.push(id);
    const { rows } = await sql<LeaderRow>(
      `UPDATE leaders SET ${fields.join(", ")} WHERE id = $${params.length} RETURNING *`,
      params,
    );
    if (!rows[0]) throw new Error(`Leader not found: ${id}`);
    return rowToLeader(rows[0]);
  }

  async endTerm(id: string): Promise<Leader> {
    const { rows } = await sql<LeaderRow>(
      `UPDATE leaders SET status = 'ended', updated_at = now() WHERE id = $1 RETURNING *`,
      [id],
    );
    if (!rows[0]) throw new Error(`Leader not found: ${id}`);
    return rowToLeader(rows[0]);
  }

  async listPlacesWithoutActiveLeader(
    scopeCode: string,
    childLevel: Leader["level"],
    allPlaceCodesAtLevel: string[],
  ): Promise<string[]> {
    if (allPlaceCodesAtLevel.length === 0) return [];
    const { rows } = await sql<{ place_scope_code: string }>(
      `SELECT DISTINCT place_scope_code FROM leaders
       WHERE status = 'active' AND level = $1 AND (place_scope_code = $2 OR place_scope_code LIKE $3)
         AND place_scope_code = ANY($4)`,
      [childLevel, scopeCode, `${scopeCode}-%`, allPlaceCodesAtLevel],
    );
    const withLeader = new Set(rows.map((r) => r.place_scope_code));
    return allPlaceCodesAtLevel.filter((code) => !withLeader.has(code));
  }
}

// ---------------------------------------------------------------------------

interface EntryKeyRow {
  level: OfficeLevel;
  place_scope_code: string;
  key_value: string;
  issued_by_level: OfficeLevel | null;
  created_at: unknown;
  updated_at: unknown;
}

function rowToEntryKey(row: EntryKeyRow): EntryKey {
  return {
    level: row.level,
    placeScopeCode: row.place_scope_code,
    keyValue: row.key_value,
    issuedByLevel: row.issued_by_level,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

export class PostgresKeysRepo implements KeysRepo {
  async get(level: OfficeLevel, placeScopeCode: string): Promise<EntryKey | null> {
    const { rows } = await sql<EntryKeyRow>(
      `SELECT * FROM entry_keys WHERE level = $1 AND place_scope_code = $2`,
      [level, placeScopeCode],
    );
    return rows[0] ? rowToEntryKey(rows[0]) : null;
  }

  async upsert(
    level: OfficeLevel,
    placeScopeCode: string,
    keyValue: string,
    issuedByLevel: OfficeLevel | null,
  ): Promise<EntryKey> {
    const { rows } = await sql<EntryKeyRow>(
      `INSERT INTO entry_keys (level, place_scope_code, key_value, issued_by_level)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (level, place_scope_code)
       DO UPDATE SET key_value = EXCLUDED.key_value, issued_by_level = EXCLUDED.issued_by_level, updated_at = now()
       RETURNING *`,
      [level, placeScopeCode, keyValue, issuedByLevel],
    );
    return rowToEntryKey(rows[0]!);
  }
}

// ---------------------------------------------------------------------------

interface VillageRow {
  id: string; // bigint comes back as a string
  cell_scope_code: string;
  village_scope_code: string | null;
  name_kiny: string;
  created_at: unknown;
}

function rowToVillage(row: VillageRow): VillageRecord {
  return {
    id: row.id,
    cellScopeCode: row.cell_scope_code,
    villageScopeCode: row.village_scope_code,
    nameKiny: row.name_kiny,
    createdAt: toIso(row.created_at),
  };
}

export class PostgresVillagesRepo implements VillagesRepo {
  async listByCell(cellScopeCode: string): Promise<VillageRecord[]> {
    const { rows } = await sql<VillageRow>(
      `SELECT * FROM villages WHERE cell_scope_code = $1 ORDER BY name_kiny`,
      [cellScopeCode],
    );
    return rows.map(rowToVillage);
  }

  async create(cellScopeCode: string, nameKiny: string, villageScopeCode: string | null): Promise<VillageRecord> {
    try {
      const { rows } = await sql<VillageRow>(
        `INSERT INTO villages (cell_scope_code, name_kiny, village_scope_code) VALUES ($1,$2,$3) RETURNING *`,
        [cellScopeCode, nameKiny, villageScopeCode],
      );
      return rowToVillage(rows[0]!);
    } catch (e) {
      throw new Error(`Village "${nameKiny}" already exists in ${cellScopeCode}`, { cause: e });
    }
  }
}

// ---------------------------------------------------------------------------

interface ConversationRow {
  id: string;
  office_a_level: OfficeLevel;
  office_a_place_code: string;
  office_b_level: OfficeLevel;
  office_b_place_code: string;
  last_message_at: unknown;
  last_message_body: string | null;
  created_at: unknown;
}

function rowToConversation(row: ConversationRow): Conversation {
  return {
    id: row.id,
    officeA: { level: row.office_a_level, placeScopeCode: row.office_a_place_code },
    officeB: { level: row.office_b_level, placeScopeCode: row.office_b_place_code },
    lastMessageAt: row.last_message_at ? toIso(row.last_message_at) : null,
    lastMessageBody: row.last_message_body,
    createdAt: toIso(row.created_at),
  };
}

interface MessageRow {
  id: string;
  conversation_id: string;
  sender_level: OfficeLevel;
  sender_place_code: string;
  body: string;
  is_broadcast: boolean;
  created_at: unknown;
  read_at: unknown;
}

function rowToMessage(row: MessageRow): Message {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderOffice: { level: row.sender_level, placeScopeCode: row.sender_place_code },
    body: row.body,
    isBroadcast: row.is_broadcast,
    createdAt: toIso(row.created_at),
    readAt: row.read_at ? toIso(row.read_at) : null,
  };
}

/** Deterministic ordering so (a,b) and (b,a) always hit the same UNIQUE row. */
function orderedPair(a: OfficeRef, b: OfficeRef): [OfficeRef, OfficeRef] {
  const ka = `${a.level}:${a.placeScopeCode}`;
  const kb = `${b.level}:${b.placeScopeCode}`;
  return ka <= kb ? [a, b] : [b, a];
}

export class PostgresMessagesRepo implements MessagesRepo {
  async getOrCreateConversation(a: OfficeRef, b: OfficeRef): Promise<Conversation> {
    const [first, second] = orderedPair(a, b);
    const { rows } = await sql<ConversationRow>(
      `INSERT INTO conversations (office_a_level, office_a_place_code, office_b_level, office_b_place_code)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (office_a_level, office_a_place_code, office_b_level, office_b_place_code) DO UPDATE SET office_a_level = EXCLUDED.office_a_level
       RETURNING *`,
      [first.level, first.placeScopeCode, second.level, second.placeScopeCode],
    );
    return rowToConversation(rows[0]!);
  }

  async listConversations(office: OfficeRef): Promise<Conversation[]> {
    const { rows } = await sql<ConversationRow>(
      `SELECT * FROM conversations
       WHERE (office_a_level = $1 AND office_a_place_code = $2) OR (office_b_level = $1 AND office_b_place_code = $2)
       ORDER BY COALESCE(last_message_at, created_at) DESC`,
      [office.level, office.placeScopeCode],
    );
    return rows.map(rowToConversation);
  }

  async getConversation(id: string): Promise<Conversation | null> {
    const { rows } = await sql<ConversationRow>(`SELECT * FROM conversations WHERE id = $1`, [id]);
    return rows[0] ? rowToConversation(rows[0]) : null;
  }

  async listMessages(conversationId: string, opts?: { before?: string; limit?: number }): Promise<Message[]> {
    const limit = opts?.limit ?? 50;
    const params: unknown[] = [conversationId];
    let where = `conversation_id = $1`;
    if (opts?.before) {
      params.push(opts.before);
      where += ` AND created_at < $${params.length}`;
    }
    params.push(limit);
    const { rows } = await sql<MessageRow>(
      `SELECT * FROM (SELECT * FROM messages WHERE ${where} ORDER BY created_at DESC LIMIT $${params.length}) page
       ORDER BY created_at ASC`,
      params,
    );
    return rows.map(rowToMessage);
  }

  async sendMessage(
    conversationId: string,
    sender: OfficeRef,
    body: string,
    opts?: { isBroadcast?: boolean },
  ): Promise<Message> {
    const { rows } = await sql<MessageRow>(
      `INSERT INTO messages (conversation_id, sender_level, sender_place_code, body, is_broadcast)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [conversationId, sender.level, sender.placeScopeCode, body, opts?.isBroadcast ?? false],
    );
    await sql(`UPDATE conversations SET last_message_at = now(), last_message_body = $2 WHERE id = $1`, [
      conversationId,
      body,
    ]);
    return rowToMessage(rows[0]!);
  }

  async markRead(conversationId: string, readerOffice: OfficeRef): Promise<void> {
    await sql(
      `UPDATE messages SET read_at = now()
       WHERE conversation_id = $1 AND read_at IS NULL
         AND NOT (sender_level = $2 AND sender_place_code = $3)`,
      [conversationId, readerOffice.level, readerOffice.placeScopeCode],
    );
  }

  async broadcast(sender: OfficeRef, recipients: OfficeRef[], body: string): Promise<Message[]> {
    const sent: Message[] = [];
    for (const recipient of recipients) {
      const conv = await this.getOrCreateConversation(sender, recipient);
      sent.push(await this.sendMessage(conv.id, sender, body, { isBroadcast: true }));
    }
    return sent;
  }

  async countUnread(office: OfficeRef): Promise<number> {
    const { rows } = await sql<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM messages m
       JOIN conversations c ON c.id = m.conversation_id
       WHERE m.read_at IS NULL
         AND NOT (m.sender_level = $1 AND m.sender_place_code = $2)
         AND ((c.office_a_level = $1 AND c.office_a_place_code = $2) OR (c.office_b_level = $1 AND c.office_b_place_code = $2))`,
      [office.level, office.placeScopeCode],
    );
    return Number(rows[0]?.count ?? "0");
  }

  async countUnreadByConversation(office: OfficeRef): Promise<Record<string, number>> {
    const { rows } = await sql<{ conversation_id: string; count: string }>(
      `SELECT m.conversation_id, COUNT(*)::text AS count FROM messages m
       JOIN conversations c ON c.id = m.conversation_id
       WHERE m.read_at IS NULL
         AND NOT (m.sender_level = $1 AND m.sender_place_code = $2)
         AND ((c.office_a_level = $1 AND c.office_a_place_code = $2) OR (c.office_b_level = $1 AND c.office_b_place_code = $2))
       GROUP BY m.conversation_id`,
      [office.level, office.placeScopeCode],
    );
    const out: Record<string, number> = {};
    for (const row of rows) out[row.conversation_id] = Number(row.count);
    return out;
  }
}

// ---------------------------------------------------------------------------

interface AssistantTurnRow {
  id: string;
  office_level: OfficeLevel;
  office_place_code: string;
  role: AssistantTurn["role"];
  text: string;
  pending_proposal_id: string | null;
  created_at: unknown;
}

function rowToTurn(row: AssistantTurnRow): AssistantTurn {
  return {
    id: row.id,
    office: { level: row.office_level, placeScopeCode: row.office_place_code },
    role: row.role,
    text: row.text,
    pendingProposalId: row.pending_proposal_id,
    createdAt: toIso(row.created_at),
  };
}

interface ProposalRow {
  id: string;
  office_level: OfficeLevel;
  office_place_code: string;
  tool_name: string;
  args: unknown;
  summary_rw: string;
  summary_en: string;
  status: AssistantProposalRecord["status"];
  created_at: unknown;
}

function rowToProposal(row: ProposalRow): AssistantProposalRecord {
  return {
    id: row.id,
    office: { level: row.office_level, placeScopeCode: row.office_place_code },
    toolName: row.tool_name,
    args: normalizeJsonb(row.args),
    summaryRw: row.summary_rw,
    summaryEn: row.summary_en,
    status: row.status,
    createdAt: toIso(row.created_at),
  };
}

export class PostgresAssistantRepo implements AssistantRepo {
  async listHistory(office: OfficeRef, limit = 50): Promise<AssistantTurn[]> {
    const { rows } = await sql<AssistantTurnRow>(
      `SELECT * FROM (
         SELECT * FROM assistant_turns WHERE office_level = $1 AND office_place_code = $2
         ORDER BY created_at DESC LIMIT $3
       ) recent ORDER BY created_at ASC`,
      [office.level, office.placeScopeCode, limit],
    );
    return rows.map(rowToTurn);
  }

  async appendTurn(turn: Omit<AssistantTurn, "id" | "createdAt">): Promise<AssistantTurn> {
    const { rows } = await sql<AssistantTurnRow>(
      `INSERT INTO assistant_turns (office_level, office_place_code, role, text, pending_proposal_id)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [turn.office.level, turn.office.placeScopeCode, turn.role, turn.text, turn.pendingProposalId],
    );
    return rowToTurn(rows[0]!);
  }

  async createProposal(
    proposal: Omit<AssistantProposalRecord, "id" | "createdAt" | "status">,
  ): Promise<AssistantProposalRecord> {
    const { rows } = await sql<ProposalRow>(
      `INSERT INTO assistant_proposals (office_level, office_place_code, tool_name, args, summary_rw, summary_en)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [
        proposal.office.level,
        proposal.office.placeScopeCode,
        proposal.toolName,
        JSON.stringify(proposal.args),
        proposal.summaryRw,
        proposal.summaryEn,
      ],
    );
    return rowToProposal(rows[0]!);
  }

  async getProposal(id: string): Promise<AssistantProposalRecord | null> {
    const { rows } = await sql<ProposalRow>(`SELECT * FROM assistant_proposals WHERE id = $1`, [id]);
    return rows[0] ? rowToProposal(rows[0]) : null;
  }

  async resolveProposal(id: string, status: "confirmed" | "cancelled"): Promise<AssistantProposalRecord> {
    const { rows } = await sql<ProposalRow>(
      `UPDATE assistant_proposals SET status = $1 WHERE id = $2 RETURNING *`,
      [status, id],
    );
    if (!rows[0]) throw new Error(`Proposal not found: ${id}`);
    return rowToProposal(rows[0]);
  }
}

// ---------------------------------------------------------------------------

export class PostgresLeaderEventsRepo implements LeaderEventsRepo {
  async record(event: Omit<LeaderEvent, "id" | "createdAt">): Promise<void> {
    await sql(
      `INSERT INTO leader_events (leader_id, office_level, office_place_code, action) VALUES ($1,$2,$3,$4)`,
      [event.leaderId, event.office.level, event.office.placeScopeCode, event.action],
    );
  }

  async listForLeader(leaderId: string): Promise<LeaderEvent[]> {
    const { rows } = await sql<{
      id: string;
      leader_id: string;
      office_level: OfficeLevel;
      office_place_code: string;
      action: LeaderEvent["action"];
      created_at: unknown;
    }>(`SELECT * FROM leader_events WHERE leader_id = $1 ORDER BY created_at ASC`, [leaderId]);
    return rows.map((row) => ({
      id: row.id,
      leaderId: row.leader_id,
      office: { level: row.office_level, placeScopeCode: row.office_place_code },
      action: row.action,
      createdAt: toIso(row.created_at),
    }));
  }
}

// ---------------------------------------------------------------------------

export function createPostgresRepos() {
  return {
    leaders: new PostgresLeadersRepo(),
    keys: new PostgresKeysRepo(),
    villages: new PostgresVillagesRepo(),
    messages: new PostgresMessagesRepo(),
    assistant: new PostgresAssistantRepo(),
    leaderEvents: new PostgresLeaderEventsRepo(),
  };
}

// randomUUID kept available for callers that need a client-generated id
// before an insert round-trip (not currently needed — ids come from
// gen_random_uuid() in Postgres — but kept here to avoid an unused-import
// surprise if a future caller needs optimistic ids).
export { randomUUID };
