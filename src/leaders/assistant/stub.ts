/**
 * src/leaders/assistant/stub.ts
 *
 * Section 8: "The default StubProvider understands a handful of
 * Kinyarwanda/English patterns (find a leader, who leads X, list
 * places without a leader) so the UI is fully demoable without any
 * key." This is deliberately simple pattern matching, not real NLU —
 * the integrator replaces it with the real language model behind the
 * exact same AssistantProvider interface.
 */
import { rw } from "../i18n/rw";
import { en } from "../i18n/en";
import type {
  AssistantProvider,
  AssistantRespondInput,
  AssistantRespondOutput,
  AssistantMessage,
} from "./provider";

function lastUserText(messages: AssistantMessage[]): string | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i]!.role === "user") return messages[i]!.text;
  }
  return null;
}

function extractPlaceQuery(text: string): string | null {
  const m = text.match(/\b(?:wa|ka)\s+([^\n,?.]+?)(?:\s+nta\b|[,?.]|$)/iu);
  if (m && m[1]) return m[1].trim();
  const mEn = text.match(/\b(?:in|for|at)\s+([^\n,?.]+?)(?:[,?.]|$)/iu);
  if (mEn && mEn[1]) return mEn[1].trim();
  return null;
}

function extractPersonAndPhone(text: string): { firstName: string; lastName: string; phone: string | null } | null {
  const rwMatch = text.match(/shyiramo\s+([\p{L}'-]+)\s+([\p{L}'-]+)(?:,?\s*(\d[\d\s]{6,}))?/iu);
  if (rwMatch) {
    return { firstName: rwMatch[1]!, lastName: rwMatch[2]!, phone: rwMatch[3]?.trim() ?? null };
  }
  const enMatch = text.match(/add\s+([\p{L}'-]+)\s+([\p{L}'-]+)(?:,?\s*(\d[\d\s]{6,}))?/iu);
  if (enMatch) {
    return { firstName: enMatch[1]!, lastName: enMatch[2]!, phone: enMatch[3]?.trim() ?? null };
  }
  return null;
}

interface ToolResultPayload {
  tool: string;
  data: unknown;
}

function parseToolResultMessage(text: string): ToolResultPayload | null {
  try {
    const parsed = JSON.parse(text) as unknown;
    if (parsed && typeof parsed === "object" && "tool" in parsed && "data" in parsed) {
      return parsed as ToolResultPayload;
    }
  } catch {
    // not a tool-result message
  }
  return null;
}

export class StubProvider implements AssistantProvider {
  async respond(input: AssistantRespondInput): Promise<AssistantRespondOutput> {
    const lastMessage = input.messages[input.messages.length - 1];
    const lang = input.context.lang;
    const isRw = lang !== "en";

    // Round 2: the orchestrator appended a "tool" message carrying the executed tool's result as JSON.
    if (lastMessage?.role === "tool") {
      const payload = parseToolResultMessage(lastMessage.text);
      if (payload) return { text: this.formatToolResult(payload, isRw) };
      return { text: isRw ? rw.assistant.errorGeneric : en.assistant.errorGeneric };
    }

    const text = lastUserText(input.messages) ?? "";
    const lower = text.toLowerCase();

    // "list places without a leader"
    if (/bataraboneka|nta\s+muyobozi.*(hose|byose)|missing leader|without a leader/u.test(lower)) {
      return { toolCalls: [{ name: "list_missing_leaders", args: {} }] };
    }

    // "is there a leader for X?" / "who leads X?"
    if (/\bahari\b|who leads|is there a leader|nde uyobora/u.test(lower)) {
      const placeQuery = extractPlaceQuery(text);
      if (placeQuery) return { toolCalls: [{ name: "get_place_status", args: { placeQuery } }] };
    }

    // "add <First> <Last>[, phone] in/for <place>" / "<place> ... shyiramo <First> <Last>[, phone]"
    if (/shyiramo|^add\b/u.test(lower)) {
      const person = extractPersonAndPhone(text);
      const placeQuery = extractPlaceQuery(text);
      if (person && placeQuery) {
        return {
          toolCalls: [
            {
              name: "add_leader",
              args: { placeQuery, firstName: person.firstName, lastName: person.lastName, phone: person.phone ?? undefined },
            },
          ],
        };
      }
    }

    // "what do I manage?" / explain scope
    if (/ibyo ngenzura|urwego rwanjye|what do i manage|my scope/u.test(lower)) {
      return { toolCalls: [{ name: "explain_my_scope", args: {} }] };
    }

    // "find/search <name>" / "shakisha <name>"
    const searchMatch = text.match(/(?:shakisha|find|search)\s+(.+)/iu);
    if (searchMatch && searchMatch[1]) {
      return { toolCalls: [{ name: "find_leaders", args: { query: searchMatch[1].trim() } }] };
    }

    return { text: isRw ? rw.assistant.tryAnotherWay : en.assistant.tryAnotherWay };
  }

  private formatToolResult(payload: ToolResultPayload, isRw: boolean): string {
    switch (payload.tool) {
      case "get_place_status": {
        const d = payload.data as { place: { nameRw: string; nameEn?: string }; leaders: Array<{ firstName: string; lastName: string; phone: string | null }> };
        const placeName = isRw ? d.place.nameRw : d.place.nameEn ?? d.place.nameRw;
        if (d.leaders.length === 0) {
          return isRw ? `${placeName}: nta muyobozi uraboneka.` : `${placeName}: no leader recorded yet.`;
        }
        const names = d.leaders.map((l) => `${l.firstName} ${l.lastName}${l.phone ? ` (${l.phone})` : ""}`).join(", ");
        return isRw ? `${placeName}: ${names}.` : `${placeName}: ${names}.`;
      }
      case "list_missing_leaders": {
        const codes = payload.data as string[];
        if (codes.length === 0) return isRw ? rw.home.allDone : en.home.allDone;
        return isRw
          ? `Hari ${codes.length} hatagira umuyobozi: ${codes.join(", ")}.`
          : `${codes.length} place(s) have no leader yet: ${codes.join(", ")}.`;
      }
      case "find_leaders": {
        const leaders = payload.data as Array<{ firstName: string; lastName: string; phone: string | null }>;
        if (leaders.length === 0) return isRw ? rw.assistant.nothingFound : en.assistant.nothingFound;
        const names = leaders.map((l) => `${l.firstName} ${l.lastName}`).join(", ");
        return isRw ? `Nabonye: ${names}.` : `Found: ${names}.`;
      }
      case "explain_my_scope": {
        const d = payload.data as { office: { name: string }; managesLevel: string };
        return isRw
          ? `Ugenzura ${d.office.name} n'ibiri munsi yayo (urwego rwa ${d.managesLevel}).`
          : `You manage ${d.office.name} and everything below it (down to ${d.managesLevel} level).`;
      }
      default:
        return isRw ? rw.assistant.errorGeneric : en.assistant.errorGeneric;
    }
  }
}
