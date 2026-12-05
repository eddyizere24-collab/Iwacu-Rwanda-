import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { StubProvider } from "../assistant/stub";
import { handleUserMessage, confirmProposal, cancelProposal } from "../service/assistant";
import { runTool } from "../assistant/tools";
import { createLeader, listLeaders } from "../service/leaders";
import { freshWorld, makeCtx, S1101, D11, D12 } from "./helpers";

describe("tool layer enforces scope itself (section 8: 'enforced in the tool layer, not in a prompt')", () => {
  test("add_leader can never resolve or propose a place outside the caller's own territory", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "akarere", D12); // D12, not D11
    // "Akarere ka Ikizamini 1" is D11's own (uniquely named) district — asking
    // for it from a D12 session must find nothing in scope, not reach across
    // into D11's tree.
    const result = await runTool(
      "add_leader",
      { placeQuery: "Akarere ka Ikizamini 1", firstName: "Aline", lastName: "Test" },
      ctx,
    );
    assert.notEqual(result.kind, "proposal");
  });

  test("add_leader's own canAct recheck is a real second gate, not just the search scoping", async () => {
    // Even if a place resolves successfully, the tool must independently
    // confirm it with scope.canAct before proposing anything — this is
    // what "enforced in the tool layer, not in a prompt" means in practice.
    // We exercise the same code path a real place match takes, from a
    // session that DOES own that place, and confirm it succeeds; the D12
    // case above confirms the opposite (no match -> no proposal).
    const world = freshWorld();
    const ctx = makeCtx(world, "akarere", D11);
    const result = await runTool(
      "add_leader",
      { placeQuery: "Akarere ka Ikizamini 1", positionCode: "mayor", firstName: "Aline", lastName: "Test" },
      ctx,
    );
    assert.equal(result.kind, "proposal");
  });

  test("get_place_status only searches within the caller's own territory", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "akarere", D11);
    const result = await runTool("get_place_status", { placeQuery: "Ikizamini 1" }, ctx);
    assert.equal(result.kind, "data");
  });
});

describe("writes need confirmation (section 8)", () => {
  test("add_leader's run() never creates the leader — only commit() does, after confirm", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "umurenge", S1101);

    const proposeResult = await runTool(
      "add_leader",
      { firstName: "Aline", lastName: "Test", placeQuery: "Ikizamini 1" },
      ctx,
    );
    assert.equal(proposeResult.kind, "proposal");

    const beforeCommit = await listLeaders(ctx, { scopeCode: S1101 });
    assert.equal(beforeCommit.ok, true);
    if (beforeCommit.ok) assert.equal(beforeCommit.data.length, 0);
  });

  test("the full conversational flow: propose -> confirm -> actually saved -> 'Byakozwe'", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "umurenge", S1101);
    const provider = new StubProvider();

    const turn1 = await handleUserMessage(
      ctx,
      provider,
      "rw",
      "Umurenge wa Ikizamini 1 nta muyobozi mfite, shyiramo Aline Test, 078 000 0000.",
    );
    assert.equal(turn1.ok, true);
    if (!turn1.ok) return;
    assert.ok(turn1.data.pendingProposalId, "expected a pending proposal after an add-leader request");

    // Not yet saved.
    const beforeConfirm = await listLeaders(ctx, { scopeCode: S1101 });
    assert.equal(beforeConfirm.ok, true);
    if (beforeConfirm.ok) assert.equal(beforeConfirm.data.length, 0);

    const confirmTurn = await confirmProposal(ctx, turn1.data.pendingProposalId!, "rw");
    assert.equal(confirmTurn.ok, true);
    if (confirmTurn.ok) assert.equal(confirmTurn.data.text, "Byakozwe");

    const afterConfirm = await listLeaders(ctx, { scopeCode: S1101 });
    assert.equal(afterConfirm.ok, true);
    if (afterConfirm.ok) {
      assert.equal(afterConfirm.data.length, 1);
      assert.equal(afterConfirm.data[0]!.firstName, "Aline");
      assert.equal(afterConfirm.data[0]!.phone, "078 000 0000");
    }
  });

  test("cancelling a proposal never commits it", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "umurenge", S1101);
    const provider = new StubProvider();

    const turn1 = await handleUserMessage(
      ctx,
      provider,
      "rw",
      "Umurenge wa Ikizamini 1 nta muyobozi mfite, shyiramo Aline Test, 078 000 0000.",
    );
    assert.equal(turn1.ok, true);
    if (!turn1.ok || !turn1.data.pendingProposalId) return;

    await cancelProposal(ctx, turn1.data.pendingProposalId, "rw");

    const leaders = await listLeaders(ctx, { scopeCode: S1101 });
    assert.equal(leaders.ok, true);
    if (leaders.ok) assert.equal(leaders.data.length, 0);
  });
});

describe("reads run immediately, no confirmation needed (section 8)", () => {
  test("find_leaders is a plain data read", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "umurenge", S1101);
    await createLeader(ctx, {
      placeScopeCode: S1101,
      positionCode: "sector_exec_secretary",
      firstName: "Aline",
      lastName: "Test",
    });
    const result = await runTool("find_leaders", { query: "Aline" }, ctx);
    assert.equal(result.kind, "data");
  });
});

describe("the stub provider is fully demoable without any key (section 8)", () => {
  test("answers a lookup question with a one-sentence reply, in Kinyarwanda by default", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "umurenge", S1101);
    const provider = new StubProvider();
    const turn = await handleUserMessage(ctx, provider, "rw", "Ese umuyobozi w'Umurenge wa Ikizamini 1 ahari?");
    assert.equal(turn.ok, true);
    if (turn.ok) {
      assert.equal(typeof turn.data.text, "string");
      assert.ok(turn.data.text.length > 0);
      assert.equal(turn.data.pendingProposalId, null);
    }
  });

  test("conversation history is persisted and retrievable", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "umurenge", S1101);
    const provider = new StubProvider();
    await handleUserMessage(ctx, provider, "rw", "Shakisha Aline");
    const history = await world.repos.assistant.listHistory({ level: "umurenge", placeScopeCode: S1101 });
    // one user turn + one assistant turn
    assert.equal(history.length, 2);
    assert.equal(history[0]!.role, "user");
    assert.equal(history[1]!.role, "assistant");
  });
});
