/**
 * src/leaders/service/context.ts
 * Every service function takes an explicit ServiceContext instead of
 * reaching for module-level singletons, so tests can pass a MemoryRepo
 * set and a FixturePlaceProvider without touching adapters.ts at all.
 */
import type { SessionScope } from "../scope";
import type { PlaceProvider } from "../adapters";
import type {
  LeadersRepo,
  KeysRepo,
  VillagesRepo,
  MessagesRepo,
  AssistantRepo,
  LeaderEventsRepo,
  OfficeRef,
} from "../repo/types";

export interface Repos {
  leaders: LeadersRepo;
  keys: KeysRepo;
  villages: VillagesRepo;
  messages: MessagesRepo;
  assistant: AssistantRepo;
  leaderEvents: LeaderEventsRepo;
}

export interface ServiceContext {
  session: SessionScope;
  repos: Repos;
  placeProvider: PlaceProvider;
}

/** Result shape every service function returns — mirrors the API envelope (section 13) one level up. */
export type ServiceResult<T> = { ok: true; data: T } | { ok: false; error: ServiceError };

export interface ServiceError {
  code: string;
  messageRw: string;
  messageEn: string;
  /** Set only for code "position_conflict" — the id of the leader currently holding the position. */
  existingLeaderId?: string;
}

export function ok<T>(data: T): ServiceResult<T> {
  return { ok: true, data };
}

export function err(code: string, messageRw: string, messageEn: string): ServiceResult<never> {
  return { ok: false, error: { code, messageRw, messageEn } };
}

/** The caller's own office, as an OfficeRef — the shape repos key messages/assistant data on. */
export function sessionOffice(ctx: ServiceContext): OfficeRef {
  return { level: ctx.session.level, placeScopeCode: ctx.session.placeCode };
}
