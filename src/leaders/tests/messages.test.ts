import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { sendMessageTo, listConversations, getThread, markThreadRead, broadcastToChildren, unreadCount } from "../service/messages";
import { freshWorld, makeCtx, RW, D11, D12, S1101, S1102, S1201, C110101 } from "./helpers";

describe("messaging permission matrix (section 5 'May message')", () => {
  test("a district may message national", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "akarere", D11);
    const result = await sendMessageTo(ctx, { level: "igihugu", placeScopeCode: RW }, "Muraho");
    assert.equal(result.ok, true);
  });

  test("a district may message its own sector and its own cell", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "akarere", D11);
    const toSector = await sendMessageTo(ctx, { level: "umurenge", placeScopeCode: S1101 }, "Muraho sector");
    const toCell = await sendMessageTo(ctx, { level: "akagari", placeScopeCode: C110101 }, "Muraho cell");
    assert.equal(toSector.ok, true);
    assert.equal(toCell.ok, true);
  });

  test("a district may NOT message another district or its offices", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "akarere", D11);
    const toOtherDistrict = await sendMessageTo(ctx, { level: "akarere", placeScopeCode: D12 }, "hi");
    const toOtherSector = await sendMessageTo(ctx, { level: "umurenge", placeScopeCode: S1201 }, "hi");
    assert.equal(toOtherDistrict.ok, false);
    assert.equal(toOtherSector.ok, false);
  });

  test("a sector may message its district and its own cells, not a sibling sector", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "umurenge", S1101);
    const toDistrict = await sendMessageTo(ctx, { level: "akarere", placeScopeCode: D11 }, "hi");
    const toOwnCell = await sendMessageTo(ctx, { level: "akagari", placeScopeCode: C110101 }, "hi");
    const toSibling = await sendMessageTo(ctx, { level: "umurenge", placeScopeCode: S1102 }, "hi");
    assert.equal(toDistrict.ok, true);
    assert.equal(toOwnCell.ok, true);
    assert.equal(toSibling.ok, false);
  });

  test("a cell may message only its sector", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "akagari", C110101);
    const toSector = await sendMessageTo(ctx, { level: "umurenge", placeScopeCode: S1101 }, "hi");
    const toDistrict = await sendMessageTo(ctx, { level: "akarere", placeScopeCode: D11 }, "hi");
    assert.equal(toSector.ok, true);
    assert.equal(toDistrict.ok, false);
  });

  test("a message over 2000 characters is rejected", async () => {
    const world = freshWorld();
    const ctx = makeCtx(world, "akagari", C110101);
    const tooLong = "a".repeat(2001);
    const result = await sendMessageTo(ctx, { level: "umurenge", placeScopeCode: S1101 }, tooLong);
    assert.equal(result.ok, false);
  });
});

describe("read marks and unread counts (section 7)", () => {
  test("a received message is unread until markThreadRead is called", async () => {
    const world = freshWorld();
    const districtCtx = makeCtx(world, "akarere", D11);
    const sectorCtx = makeCtx(world, "umurenge", S1101);

    await sendMessageTo(districtCtx, { level: "umurenge", placeScopeCode: S1101 }, "Muraho");

    const before = await unreadCount(sectorCtx);
    assert.equal(before.ok, true);
    if (before.ok) assert.equal(before.data, 1);

    const conversations = await listConversations(sectorCtx);
    assert.equal(conversations.ok, true);
    if (!conversations.ok) return;
    const conv = conversations.data[0]!;

    await markThreadRead(sectorCtx, conv.id);

    const after = await unreadCount(sectorCtx);
    assert.equal(after.ok, true);
    if (after.ok) assert.equal(after.data, 0);

    const thread = await getThread(sectorCtx, conv.id);
    assert.equal(thread.ok, true);
    if (thread.ok) {
      assert.equal(thread.data.length, 1);
      assert.ok(thread.data[0]!.readAt !== null);
    }
  });

  test("the sender's own messages never count as unread for the sender", async () => {
    const world = freshWorld();
    const districtCtx = makeCtx(world, "akarere", D11);
    await sendMessageTo(districtCtx, { level: "umurenge", placeScopeCode: S1101 }, "Muraho");
    const senderUnread = await unreadCount(districtCtx);
    assert.equal(senderUnread.ok, true);
    if (senderUnread.ok) assert.equal(senderUnread.data, 0);
  });

  test("an office that is not part of the conversation cannot read its thread", async () => {
    const world = freshWorld();
    const districtCtx = makeCtx(world, "akarere", D11);
    const sectorCtx = makeCtx(world, "umurenge", S1101);
    const outsiderCtx = makeCtx(world, "akarere", D12);

    await sendMessageTo(districtCtx, { level: "umurenge", placeScopeCode: S1101 }, "Muraho");
    const conversations = await listConversations(sectorCtx);
    assert.equal(conversations.ok, true);
    if (!conversations.ok) return;
    const conv = conversations.data[0]!;

    const outsiderThread = await getThread(outsiderCtx, conv.id);
    assert.equal(outsiderThread.ok, false);
  });
});

describe("broadcast (section 7: direct children only, one message each)", () => {
  test("a district's broadcast reaches all of its sectors, not its cells", async () => {
    const world = freshWorld();
    const districtCtx = makeCtx(world, "akarere", D11);
    const result = await broadcastToChildren(districtCtx, "Itangazo rusange");
    assert.equal(result.ok, true);
    if (result.ok) {
      // The fixture tree gives D11 exactly 3 sectors.
      assert.equal(result.data.length, 3);
      for (const message of result.data) {
        assert.equal(message.isBroadcast, true);
      }
    }

    const sectorCtx = makeCtx(world, "umurenge", S1101);
    const sectorUnread = await unreadCount(sectorCtx);
    assert.equal(sectorUnread.ok, true);
    if (sectorUnread.ok) assert.equal(sectorUnread.data, 1);
  });

  test("recipients see the broadcast as a normal conversation with the sender", async () => {
    const world = freshWorld();
    const districtCtx = makeCtx(world, "akarere", D11);
    await broadcastToChildren(districtCtx, "Itangazo");

    const sectorCtx = makeCtx(world, "umurenge", S1101);
    const conversations = await listConversations(sectorCtx);
    assert.equal(conversations.ok, true);
    if (conversations.ok) assert.equal(conversations.data.length, 1);
  });

  test("a cell cannot broadcast (it has no offices below it)", async () => {
    const world = freshWorld();
    const cellCtx = makeCtx(world, "akagari", "RW-P1-D11-S1101-C110101");
    const result = await broadcastToChildren(cellCtx, "hi");
    assert.equal(result.ok, false);
  });
});
