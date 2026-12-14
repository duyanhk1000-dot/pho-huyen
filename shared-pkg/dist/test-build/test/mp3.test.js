"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// MP3 harness — cross-player friends + gifts + real-player DM (plan §4.5).
//
// What is tested HEADLESSLY here (shared package, no server): the pure
// social core (shared/src/friends.ts) — the FriendBook request/accept/
// decline/expire machine, the player→player gift flow (item moves, both
// rel scores rise by the locked +10/+14, 2/day cap), the real-player DM
// route, and the block matrix (DM / trade / friendReq refused) — plus the
// Sim halves (giftPlayerGive/Receive) and the save round-trip for
// S.social.pendingReqs. Two/three fresh Sims + fake presence peers stand
// in for the room; the live 3-client smoke (packages/server/smoke-mp3.mjs)
// covers the room wiring (dispatcher, 'friendReq' messages, welcome
// pendingReqs, store-save persistence for offline players, the friendsList
// query, the client panel).
//
// Locked numbers asserted here (plan §8 — must NOT change): gift hoa +10
// / gau +14, max 2 gifts/day per recipient, rel titles ≥70/30/8. The bot
// friendReq (85% auto-accept) and bot gift are NOT re-tested here — the
// existing P5 suite proves them unchanged, and this phase must not touch
// them (the Sim methods are separate entry points).
//
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const T0 = 1700000000000;
let fakeNow = T0;
function freshSim(name = 'Test') {
    const sim = new index_js_1.Sim({ now: () => fakeNow });
    sim.newState(name);
    return sim;
}
function reconcileOk(sim) {
    return Object.values(sim.reconcile()).every((r) => r.ok);
}
function makeBook() {
    const simA = freshSim('An');
    const simB = freshSim('Binh');
    const simC = freshSim('Cuong');
    const sims = new Map([
        ['sessA', simA],
        ['sessB', simB],
        ['sessC', simC],
    ]);
    const peers = new Map([
        ['sessA', { x: 8.5, y: 31.5, zone: 'Z20', name: 'An', accountId: 'acc_a', connected: true }],
        ['sessB', { x: 9.5, y: 31.5, zone: 'Z20', name: 'Binh', accountId: 'acc_b', connected: true }],
        ['sessC', { x: 10.5, y: 31.5, zone: 'Z20', name: 'Cuong', accountId: 'acc_c', connected: true }],
    ]);
    const sessionsByAccount = new Map([
        ['acc_a', 'sessA'],
        ['acc_b', 'sessB'],
        ['acc_c', 'sessC'],
    ]);
    const notes = [];
    const book = new index_js_1.FriendBook();
    const ctx = () => ({
        sims,
        peers,
        sessionsByAccount,
        notify: {
            sendFriendReq: (to, req) => notes.push({ type: 'friendReq', to, req }),
            sendNote: (to, msg, kind) => notes.push({ type: 'note', to, msg, kind }),
            sendDm: (to, msg) => notes.push({ type: 'dm', to, who: msg.who, txt: msg.txt }),
            onPendingChanged: (to) => notes.push({ type: 'pendingChanged', to }),
            onOfflineFriendAdd: (to, friendId) => notes.push({ type: 'offlineFriendAdd', to, friendId }),
        },
        now: fakeNow,
    });
    return { book, sims, peers, sessionsByAccount, notes, ctx };
}
/** A→B request, B accepts. Returns the request id. */
function befriend(h, fromSess = 'sessA', toSess = 'sessB') {
    const fromAcc = h.peers.get(fromSess).accountId;
    const toAcc = h.peers.get(toSess).accountId;
    const r = h.book.request(h.ctx(), fromSess, toAcc);
    strict_1.default.ok(r.ok, 'request ok: ' + r.msg);
    const reqId = r.reqId;
    strict_1.default.ok(reqId, 'request returns a reqId');
    const a = h.book.accept(h.ctx(), toSess, reqId);
    strict_1.default.ok(a.ok, 'accept ok: ' + a.msg);
    void fromAcc;
    return reqId;
}
function friendsOf(sim) {
    return sim.getState()?.social.friends ?? [];
}
function ledgerTypes(sim, type) {
    const st = sim.getState();
    if (!st)
        return 0;
    return st.ledger.filter((e) => e.type === type).length;
}
// ── Friends ─────────────────────────────────────────────────────────────────
(0, node_test_1.test)('mp3: friend request → accept → both friends[] contain the other account id', () => {
    const h = makeBook();
    const r = h.book.request(h.ctx(), 'sessA', 'acc_b');
    strict_1.default.ok(r.ok, r.msg);
    const reqId = r.reqId;
    // Recipient got the live request + a note; the request is pending.
    strict_1.default.equal(h.notes.filter((n) => n.type === 'friendReq' && n.to === 'sessB').length, 1);
    strict_1.default.ok(h.notes.some((n) => n.type === 'note' && n.to === 'sessB' && /muốn kết bạn/.test(n.msg ?? '')));
    strict_1.default.equal(h.book.pendingFor('acc_b').length, 1);
    strict_1.default.equal(h.book.pendingFor('acc_b')[0].from, 'acc_a');
    strict_1.default.equal(h.book.pendingFor('acc_b')[0].fromName, 'An');
    // Neither side is friends yet (async accept — no 85% auto-accept).
    strict_1.default.deepEqual(friendsOf(h.sims.get('sessA')), []);
    strict_1.default.deepEqual(friendsOf(h.sims.get('sessB')), []);
    const a = h.book.accept(h.ctx(), 'sessB', reqId);
    strict_1.default.ok(a.ok, a.msg);
    strict_1.default.deepEqual(friendsOf(h.sims.get('sessA')), ['acc_b']);
    strict_1.default.deepEqual(friendsOf(h.sims.get('sessB')), ['acc_a']);
    strict_1.default.equal(h.book.pendingFor('acc_b').length, 0);
    strict_1.default.ok(h.notes.some((n) => n.type === 'note' && n.to === 'sessA' && /đã chấp nhận/.test(n.msg ?? '')));
    // Persistence hook fired on both the create and the accept.
    strict_1.default.ok(h.notes.some((n) => n.type === 'pendingChanged' && n.to === 'acc_b'));
});
(0, node_test_1.test)('mp3: duplicate request / self-request / already-friends refused', () => {
    const h = makeBook();
    strict_1.default.ok(h.book.request(h.ctx(), 'sessA', 'acc_b').ok);
    const dup = h.book.request(h.ctx(), 'sessA', 'acc_b');
    strict_1.default.equal(dup.ok, false);
    strict_1.default.match(dup.msg, /Đang chờ|đã gửi/i);
    strict_1.default.equal(h.book.request(h.ctx(), 'sessA', 'acc_a').ok, false);
    strict_1.default.match(h.book.request(h.ctx(), 'sessA', 'acc_a').msg, /chính mình/);
    befriend(h, 'sessA', 'sessC');
    const again = h.book.request(h.ctx(), 'sessA', 'acc_c');
    strict_1.default.equal(again.ok, false);
    strict_1.default.match(again.msg, /Đã là bạn bè/);
});
(0, node_test_1.test)('mp3: decline removes the request and notifies the requester', () => {
    const h = makeBook();
    const r = h.book.request(h.ctx(), 'sessA', 'acc_b');
    const reqId = r.reqId;
    const d = h.book.decline(h.ctx(), 'sessB', reqId);
    strict_1.default.ok(d.ok, d.msg);
    strict_1.default.equal(h.book.pendingFor('acc_b').length, 0);
    strict_1.default.deepEqual(friendsOf(h.sims.get('sessA')), []);
    strict_1.default.deepEqual(friendsOf(h.sims.get('sessB')), []);
    strict_1.default.ok(h.notes.some((n) => n.type === 'note' && n.to === 'sessA' && /từ chối/.test(n.msg ?? '')));
    // A second decline of the same id is refused (no double-notify).
    strict_1.default.equal(h.book.decline(h.ctx(), 'sessB', reqId).ok, false);
});
(0, node_test_1.test)('mp3: accept by a non-recipient / unknown reqId refused', () => {
    const h = makeBook();
    const r = h.book.request(h.ctx(), 'sessA', 'acc_b');
    const reqId = r.reqId;
    // C tries to accept a request addressed to B.
    strict_1.default.equal(h.book.accept(h.ctx(), 'sessC', reqId).ok, false);
    // A tries to accept their own outgoing request.
    strict_1.default.equal(h.book.accept(h.ctx(), 'sessA', reqId).ok, false);
    strict_1.default.equal(h.book.accept(h.ctx(), 'sessB', 'fr_nonexistent').ok, false);
    strict_1.default.equal(h.book.pendingFor('acc_b').length, 1);
});
(0, node_test_1.test)('mp3: pending request expires after the 24 h wall-clock cap', () => {
    const h = makeBook();
    h.book.request(h.ctx(), 'sessA', 'acc_b');
    strict_1.default.equal(h.book.pendingFor('acc_b').length, 1);
    // 23 h later: still pending.
    fakeNow = T0 + 23 * 3600 * 1000;
    strict_1.default.deepEqual(h.book.expire(h.ctx()), []);
    strict_1.default.equal(h.book.pendingFor('acc_b').length, 1);
    // 24 h + 1 s later: expired, persistence hook fired.
    fakeNow = T0 + index_js_1.FRIEND_REQ_TTL_MS + 1000;
    strict_1.default.deepEqual(h.book.expire(h.ctx()), ['acc_b']);
    strict_1.default.equal(h.book.pendingFor('acc_b').length, 0);
    strict_1.default.ok(h.notes.some((n) => n.type === 'pendingChanged' && n.to === 'acc_b'));
    fakeNow = T0;
});
// ── Offline recipient + save round-trip ─────────────────────────────────────
(0, node_test_1.test)('mp3: offline recipient — request stored, delivered on rejoin, survives save/load', () => {
    const h = makeBook();
    // C goes offline: no live session for acc_c.
    h.sessionsByAccount.delete('acc_c');
    h.peers.delete('sessC');
    const r = h.book.request(h.ctx(), 'sessA', 'acc_c');
    strict_1.default.ok(r.ok, 'offline request is stored, not refused: ' + r.msg);
    strict_1.default.equal(h.book.pendingFor('acc_c').length, 1);
    strict_1.default.equal(h.notes.filter((n) => n.type === 'friendReq').length, 0);
    // The room syncs the pending list into the recipient's save (emulated
    // here — the room does this through onPendingChanged).
    strict_1.default.ok(h.notes.some((n) => n.type === 'pendingChanged' && n.to === 'acc_c'));
    const simC = h.sims.get('sessC');
    simC.getState().social.pendingReqs = h.book.pendingFor('acc_c').map((q) => ({ from: q.from, at: q.createdAt }));
    // Save/load round-trip keeps pendingReqs.
    const json = simC.serialize();
    strict_1.default.ok(json.includes('pendingReqs'), 'save JSON carries pendingReqs');
    const simC2 = new index_js_1.Sim({ now: () => fakeNow });
    const loaded = simC2.importSaveText(json);
    strict_1.default.ok(loaded.ok, 'import ok: ' + loaded.msg);
    strict_1.default.deepEqual(simC2.getState().social.pendingReqs, [{ from: 'acc_a', at: T0 }]);
    // Rejoin: the room rehydrates the book from the save (fresh book, as
    // after a server restart) and the request is delivered with the name.
    const book2 = new index_js_1.FriendBook();
    const names = new Map([['acc_a', 'An']]);
    const pending = book2.loadFromSave('acc_c', simC2.getState().social.pendingReqs ?? [], (id) => names.get(id) ?? id, fakeNow);
    strict_1.default.equal(pending.length, 1);
    strict_1.default.equal(pending[0].from, 'acc_a');
    strict_1.default.equal(pending[0].fromName, 'An');
    // Accepting the rehydrated request friends both sides. C is back
    // online now (re-added to the presence maps, as the room does on
    // join), so the accept can run through the book.
    h.peers.set('sessC', { x: 10.5, y: 31.5, zone: 'Z20', name: 'Cuong', accountId: 'acc_c', connected: true });
    h.sessionsByAccount.set('acc_c', 'sessC');
    const acc = book2.accept(h.ctx(), 'sessC', pending[0].id);
    strict_1.default.ok(acc.ok, acc.msg);
    strict_1.default.deepEqual(friendsOf(h.sims.get('sessA')), ['acc_c']);
    strict_1.default.deepEqual(friendsOf(simC), ['acc_a']);
});
(0, node_test_1.test)('mp3: pendingReqs is absent by default (HTML parity) — absent means empty', () => {
    // The field is optional and ABSENT unless a request actually exists:
    // defaulting it to [] in newState/migrate would put an FS-only key
    // into every fresh state and every migrated save, and the identity
    // harnesses prove the HTML has no such key (".social.pendingReqs
    // FS=[] HTML=undefined"). Readers use ?? [] instead (the room's
    // onJoin read and FriendBook.loadFromSave both do).
    const sim = freshSim('New');
    strict_1.default.equal('pendingReqs' in sim.getState().social, false);
    const json = sim.serialize();
    strict_1.default.ok(!json.includes('pendingReqs'), 'fresh save carries no pendingReqs key');
    const sim2 = new index_js_1.Sim({ now: () => fakeNow });
    strict_1.default.ok(sim2.importSaveText(json).ok);
    strict_1.default.equal('pendingReqs' in sim2.getState().social, false);
    // A save that DOES carry pending requests round-trips them intact.
    const sim3 = freshSim('Has');
    sim3.getState().social.pendingReqs = [{ from: 'acc_a', at: T0 }];
    const sim4 = new index_js_1.Sim({ now: () => fakeNow });
    strict_1.default.ok(sim4.importSaveText(sim3.serialize()).ok);
    strict_1.default.deepEqual(sim4.getState().social.pendingReqs, [{ from: 'acc_a', at: T0 }]);
});
// ── Gifts ───────────────────────────────────────────────────────────────────
(0, node_test_1.test)('mp3: gift happy path — item moves, both rel +10 (hoa), ledger gift_out/gift_in', () => {
    const h = makeBook();
    befriend(h);
    const simA = h.sims.get('sessA');
    const simB = h.sims.get('sessB');
    simA.addItem('hoa', 3);
    const moodBefore = simA.getState().stats.mood;
    const g = h.book.gift(h.ctx(), 'sessA', 'acc_b', 'hoa');
    strict_1.default.ok(g.ok, g.msg);
    strict_1.default.equal(g.gain, 10);
    // The item MOVED (not duplicated, not destroyed).
    strict_1.default.equal(simA.getState().inv.hoa ?? 0, 2);
    strict_1.default.equal(simB.getState().inv.hoa ?? 0, 1);
    // BOTH sides' rel scores rise by the locked +10.
    strict_1.default.equal(simA.rel('acc_b').score, 10);
    strict_1.default.equal(simB.rel('acc_a').score, 10);
    // Giver mood +3 (locked bot-gift rule).
    strict_1.default.equal(simA.getState().stats.mood, moodBefore + 3);
    // relTitle thresholds (locked ≥70/30/8): 10 → 'Quen biết'.
    strict_1.default.equal(simA.relTitle('acc_b'), 'Quen biết');
    strict_1.default.equal(simB.relTitle('acc_a'), 'Quen biết');
    // Ledger audit entries on both sides (sys→sys, no money moved).
    strict_1.default.equal(ledgerTypes(simA, 'gift_out'), 1);
    strict_1.default.equal(ledgerTypes(simB, 'gift_in'), 1);
    strict_1.default.ok(reconcileOk(simA) && reconcileOk(simB), 'ledgers reconcile');
    // Both sides got a note.
    strict_1.default.ok(h.notes.some((n) => n.type === 'note' && n.to === 'sessA' && /đã tặng/ && /\+10/.test(n.msg ?? '')));
    strict_1.default.ok(h.notes.some((n) => n.type === 'note' && n.to === 'sessB' && /đã tặng bạn/.test(n.msg ?? '')));
});
(0, node_test_1.test)('mp3: gift gau +14 both sides', () => {
    const h = makeBook();
    befriend(h);
    const simA = h.sims.get('sessA');
    const simB = h.sims.get('sessB');
    simA.addItem('gau', 1);
    const g = h.book.gift(h.ctx(), 'sessA', 'acc_b', 'gau');
    strict_1.default.ok(g.ok, g.msg);
    strict_1.default.equal(g.gain, 14);
    strict_1.default.equal(simA.getState().inv.gau ?? 0, 0);
    strict_1.default.equal(simB.getState().inv.gau ?? 0, 1);
    strict_1.default.equal(simA.rel('acc_b').score, 14);
    strict_1.default.equal(simB.rel('acc_a').score, 14);
});
(0, node_test_1.test)('mp3: 2/day cap enforced — 3rd gift refused, no item moves, rel unchanged', () => {
    const h = makeBook();
    befriend(h);
    const simA = h.sims.get('sessA');
    const simB = h.sims.get('sessB');
    simA.addItem('hoa', 5);
    strict_1.default.ok(h.book.gift(h.ctx(), 'sessA', 'acc_b', 'hoa').ok);
    strict_1.default.ok(h.book.gift(h.ctx(), 'sessA', 'acc_b', 'hoa').ok);
    strict_1.default.equal(simA.rel('acc_b').score, 20);
    const third = h.book.gift(h.ctx(), 'sessA', 'acc_b', 'hoa');
    strict_1.default.equal(third.ok, false);
    strict_1.default.match(third.msg, /Hôm nay bạn tặng quà nhiều rồi/);
    strict_1.default.equal(simA.getState().inv.hoa ?? 0, 3);
    strict_1.default.equal(simB.getState().inv.hoa ?? 0, 2);
    strict_1.default.equal(simA.rel('acc_b').score, 20);
    strict_1.default.equal(simB.rel('acc_a').score, 20);
    // The cap is per RECIPIENT: gifting C still works (fresh counters).
    befriend(h, 'sessA', 'sessC');
    strict_1.default.ok(h.book.gift(h.ctx(), 'sessA', 'acc_c', 'hoa').ok);
});
(0, node_test_1.test)('mp3: gift to non-friend refused; gift of a non-hoa/gau item refused; gift without the item refused', () => {
    const h = makeBook();
    const simA = h.sims.get('sessA');
    simA.addItem('hoa', 1);
    simA.addItem('rau', 1);
    const notFriend = h.book.gift(h.ctx(), 'sessA', 'acc_b', 'hoa');
    strict_1.default.equal(notFriend.ok, false);
    strict_1.default.match(notFriend.msg, /Chỉ tặng quà cho bạn bè/);
    befriend(h);
    const wrongItem = h.book.gift(h.ctx(), 'sessA', 'acc_b', 'rau');
    strict_1.default.equal(wrongItem.ok, false);
    strict_1.default.match(wrongItem.msg, /không hợp để làm quà/);
    strict_1.default.equal(simA.getState().inv.rau ?? 0, 1);
    const noItem = h.book.gift(h.ctx(), 'sessB', 'acc_a', 'hoa');
    strict_1.default.equal(noItem.ok, false);
    strict_1.default.match(noItem.msg, /không có món này/);
});
(0, node_test_1.test)('mp3: gift to an offline recipient refused (no offline gift inbox)', () => {
    const h = makeBook();
    befriend(h, 'sessA', 'sessC');
    const simA = h.sims.get('sessA');
    simA.addItem('hoa', 1);
    h.sessionsByAccount.delete('acc_c');
    h.peers.delete('sessC');
    const g = h.book.gift(h.ctx(), 'sessA', 'acc_c', 'hoa');
    strict_1.default.equal(g.ok, false);
    strict_1.default.match(g.msg, /đang ngoại tuyến/);
    strict_1.default.equal(simA.getState().inv.hoa ?? 0, 1);
});
// ── Real-player DM ──────────────────────────────────────────────────────────
(0, node_test_1.test)('mp3: DM delivered to the recipient only (+ a copy to the sender)', () => {
    const h = makeBook();
    befriend(h);
    const d = h.book.sendDm(h.ctx(), 'sessA', 'acc_b', 'Chào Binh!');
    strict_1.default.ok(d.ok, d.msg);
    const toB = h.notes.filter((n) => n.type === 'dm' && n.to === 'sessB');
    strict_1.default.equal(toB.length, 1);
    strict_1.default.equal(toB[0].who, 'An');
    strict_1.default.equal(toB[0].txt, 'Chào Binh!');
    // Sender sees their own line too (like a global line).
    strict_1.default.equal(h.notes.filter((n) => n.type === 'dm' && n.to === 'sessA').length, 1);
    // C gets nothing.
    strict_1.default.equal(h.notes.filter((n) => n.type === 'dm' && n.to === 'sessC').length, 0);
});
(0, node_test_1.test)('mp3: DM spam cooldown (1200 ms) + 120-char cap', () => {
    const h = makeBook();
    befriend(h);
    strict_1.default.ok(h.book.sendDm(h.ctx(), 'sessA', 'acc_b', 'một').ok);
    const spam = h.book.sendDm(h.ctx(), 'sessA', 'acc_b', 'hai');
    strict_1.default.equal(spam.ok, false);
    strict_1.default.match(spam.msg, /spam/);
    fakeNow += index_js_1.DM_SPAM_MS;
    strict_1.default.ok(h.book.sendDm(h.ctx(), 'sessA', 'acc_b', 'hai').ok);
    fakeNow += index_js_1.DM_SPAM_MS;
    strict_1.default.equal(h.book.sendDm(h.ctx(), 'sessA', 'acc_b', 'x'.repeat(121)).ok, false);
    strict_1.default.equal(h.book.sendDm(h.ctx(), 'sessA', 'acc_b', '   ').ok, false);
    fakeNow = T0;
});
(0, node_test_1.test)('mp3: DM to an offline player refused', () => {
    const h = makeBook();
    befriend(h, 'sessA', 'sessC');
    h.sessionsByAccount.delete('acc_c');
    h.peers.delete('sessC');
    const d = h.book.sendDm(h.ctx(), 'sessA', 'acc_c', 'alo');
    strict_1.default.equal(d.ok, false);
    strict_1.default.match(d.msg, /đang ngoại tuyến/);
});
// ── Block matrix ────────────────────────────────────────────────────────────
(0, node_test_1.test)('mp3: block unfriends + blocks DM / trade request / friend request', () => {
    const h = makeBook();
    befriend(h);
    const simA = h.sims.get('sessA');
    const simB = h.sims.get('sessB');
    // A blocks B: A unfriends (same rule as bots); B's list is untouched
    // (block is one-sided — B still lists A until B blocks back).
    strict_1.default.ok(simA.block('acc_b').ok);
    strict_1.default.deepEqual(friendsOf(simA), []);
    strict_1.default.deepEqual(friendsOf(simB), ['acc_a']);
    // DM both ways refused.
    fakeNow += index_js_1.DM_SPAM_MS;
    strict_1.default.match(h.book.sendDm(h.ctx(), 'sessB', 'acc_a', 'alo').msg, /đã chặn bạn/);
    strict_1.default.match(h.book.sendDm(h.ctx(), 'sessA', 'acc_b', 'alo').msg, /Bạn đã chặn/);
    // Friend requests both ways refused. (C is not friends with A, so
    // the refusal surfaces the block rather than the already-friends
    // branch: B still lists A as a friend one-sidedly after A's block.)
    const simC = h.sims.get('sessC');
    strict_1.default.ok(simA.block('acc_c').ok);
    strict_1.default.match(h.book.request(h.ctx(), 'sessC', 'acc_a').msg, /đã chặn bạn/);
    strict_1.default.match(h.book.request(h.ctx(), 'sessA', 'acc_c').msg, /Bạn đã chặn/);
    void simC;
    // Gift refused (recipient blocked the giver).
    simB.addItem('hoa', 1);
    strict_1.default.match(h.book.gift(h.ctx(), 'sessB', 'acc_a', 'hoa').msg, /đã chặn bạn/);
    // Trade requests both ways refused (TradeBook block check).
    const tradeCtx = () => ({
        sims: h.sims,
        peers: h.peers,
        notify: {
            sendTrade: () => undefined,
            sendNote: () => undefined,
        },
        now: fakeNow,
    });
    const book = new index_js_1.TradeBook();
    strict_1.default.match(book.request(tradeCtx(), 'sessB', 'sessA').msg, /đã chặn bạn/);
    strict_1.default.match(book.request(tradeCtx(), 'sessA', 'sessB').msg, /Bạn đã chặn/);
    // Unblock restores all three channels.
    strict_1.default.ok(simA.unblock('acc_b').ok);
    fakeNow += index_js_1.DM_SPAM_MS;
    strict_1.default.ok(h.book.sendDm(h.ctx(), 'sessB', 'acc_a', 'alo').ok);
    strict_1.default.ok(book.request(tradeCtx(), 'sessB', 'sessA').ok);
});
(0, node_test_1.test)('mp3: blocking drops pending friend requests in both directions', () => {
    const h = makeBook();
    h.book.request(h.ctx(), 'sessC', 'acc_a');
    h.book.request(h.ctx(), 'sessA', 'acc_c');
    strict_1.default.equal(h.book.pendingFor('acc_a').length, 1);
    strict_1.default.equal(h.book.pendingFor('acc_c').length, 1);
    // A blocks C: both pending requests are cancelled.
    h.book.cancelBetween('acc_a', 'acc_c', h.ctx());
    strict_1.default.equal(h.book.pendingFor('acc_a').length, 0);
    strict_1.default.equal(h.book.pendingFor('acc_c').length, 0);
});
(0, node_test_1.test)('mp3: accept while the requester is offline tells the room to persist the friendship', () => {
    const h = makeBook();
    // A requests, then goes offline before B accepts.
    const r = h.book.request(h.ctx(), 'sessA', 'acc_b');
    const reqId = r.reqId;
    h.sessionsByAccount.delete('acc_a');
    h.peers.delete('sessA');
    const a = h.book.accept(h.ctx(), 'sessB', reqId);
    strict_1.default.ok(a.ok, a.msg);
    strict_1.default.deepEqual(friendsOf(h.sims.get('sessB')), ['acc_a']);
    // The requester's sim was not touched (offline) — the room is told to
    // append to their store save instead.
    strict_1.default.deepEqual(friendsOf(h.sims.get('sessA')), []);
    strict_1.default.ok(h.notes.some((n) => n.type === 'offlineFriendAdd' && n.to === 'acc_a' && n.friendId === 'acc_b'), 'offlineFriendAdd fired');
});
