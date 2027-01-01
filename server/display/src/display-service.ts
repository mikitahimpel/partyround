import { Clock, Context, Effect, Layer, Option } from "effect";
import type {
  TvNotHostReason,
  DisplayPairing,
  DisplayRegistration,
  LinkCode,
  LinkedDisplay,
  LinkedOwner,
  PairedDisplay,
} from "@partyround/protocol-display";
import {
  DisplayNotFoundError,
  DisplayNotHostError,
  PairingCodeNotFoundError,
  PairingRejected,
} from "./display-errors";
import {
  DisplayRepository,
  OpenRoomRepository,
  type StoredDisplay,
  type StoredPairing,
} from "./display-repository";
import { LinkedHosts } from "./linked-hosts";
import { PairingInput, rejection, transitionPairing } from "./pairing-machine";
import { PairingSecrets } from "./pairing-secrets";

// Long enough to walk from the TV to a phone and type six characters.
export const PAIRING_CODE_TTL_MS = 10 * 60 * 1000;
// Codes are random; more than a few collisions in a row means something is wrong.
const MAX_CODE_ATTEMPTS = 5;
// As long as a pairing code: time to reach a phone and sign in there.
export const LINK_CODE_TTL_MS = PAIRING_CODE_TTL_MS;

const REVOKED: StoredPairing = { _tag: "Revoked" };

const raced = new PairingRejected({
  reason: "AlreadyPaired",
  message: "The display changed while it was being updated",
});

const toPairedDisplay = (display: StoredDisplay): PairedDisplay => ({
  displayId: display.id,
  pairedAt: display.pairedAt ?? 0,
});

const belongsTo = (display: StoredDisplay, roomCode: string) => display.roomCode === roomCode;

const isPairedTo = (pairing: DisplayPairing, roomCode: string) =>
  pairing._tag === "Paired" && pairing.roomCode === roomCode;

// Revoked and expired displays are over: the TV registers again as a new one.
const isOver = (display: StoredDisplay) =>
  display.pairing._tag === "Revoked" || display.pairing._tag === "Expired";

const toLinkedDisplay = (display: StoredDisplay): LinkedDisplay => ({
  displayId: display.id,
  linkedAt: display.linkedAt ?? 0,
  roomCode: display.pairing._tag === "Paired" ? display.pairing.roomCode : null,
});

export class DisplayService extends Context.Service<DisplayService>()("DisplayService", {
  make: Effect.gen(function* () {
    const repository = yield* DisplayRepository;
    const openRooms = yield* OpenRoomRepository;
    const hosts = yield* LinkedHosts;
    const secrets = yield* PairingSecrets;

    const freeCode = Effect.fn("DisplayService.freeCode")(function* () {
      for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
        const code = yield* secrets.code;
        const taken = yield* repository.findOpenByCode(code);
        if (Option.isNone(taken)) return code;
      }
      return yield* Effect.die(new Error("No free pairing code"));
    });

    const advance = Effect.fn("DisplayService.advance")(function* (
      display: StoredDisplay,
      input: PairingInput,
    ) {
      const next = yield* Effect.fromResult(transitionPairing(display.pairing, input));
      if (next === display.pairing) return next;
      const now = yield* Clock.currentTimeMillis;
      const replaced = yield* repository.replace(display, next, now);
      if (!replaced) return yield* raced;
      return next;
    });

    const authenticated = Effect.fn("DisplayService.authenticated")(function* (
      displayId: string,
      token: string,
    ) {
      const found = yield* repository.findById(displayId);
      const tokenHash = yield* secrets.hash(token);
      const matches = Option.filter(found, (display) => display.tokenHash === tokenHash);
      if (Option.isNone(matches)) return yield* new DisplayNotFoundError({ displayId });
      return matches.value;
    });

    const ownedBy = Effect.fn("DisplayService.ownedBy")(function* (
      roomCode: string,
      displayId: string,
    ) {
      const found = yield* repository.findById(displayId);
      const owned = Option.filter(found, (display) => belongsTo(display, roomCode));
      if (Option.isNone(owned)) return yield* new DisplayNotFoundError({ displayId });
      return owned.value;
    });

    const register = Effect.fn("DisplayService.register")(function* () {
      const now = yield* Clock.currentTimeMillis;
      yield* repository.expireOpen(now);
      const id = yield* secrets.displayId;
      const token = yield* secrets.token;
      const tokenHash = yield* secrets.hash(token);
      const code = yield* freeCode();
      const expiresAt = now + PAIRING_CODE_TTL_MS;
      yield* repository.insert({ id, tokenHash, code, expiresAt, createdAt: now });
      const pairing = { _tag: "Unpaired", code, expiresAt } as const;
      return { displayId: id, token, pairing } satisfies DisplayRegistration;
    });

    const freeLinkCode = Effect.fn("DisplayService.freeLinkCode")(function* () {
      for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
        const code = yield* secrets.code;
        const taken = yield* repository.findByLinkCode(code);
        if (Option.isNone(taken)) return code;
      }
      return yield* Effect.die(new Error("No free link code"));
    });

    const roomOwnedBy = Effect.fn("DisplayService.roomOwnedBy")(function* (
      ownerUserId: string,
      roomCode: string,
    ) {
      const rooms = yield* hosts.rooms(ownerUserId);
      return rooms.some((room) => room.code === roomCode);
    });

    // The room a linked TV shows: the one its host opened last, if they still have it.
    const openRoomOf = Effect.fn("DisplayService.openRoomOf")(function* (ownerUserId: string) {
      const open = yield* openRooms.find(ownerUserId);
      if (Option.isNone(open)) return open;
      const owned = yield* roomOwnedBy(ownerUserId, open.value);
      return owned ? open : Option.none<string>();
    });

    const showRoom = Effect.fn("DisplayService.showRoom")(function* (
      display: StoredDisplay,
      roomCode: string,
    ) {
      if (isPairedTo(display.pairing, roomCode)) return;
      const now = yield* Clock.currentTimeMillis;
      const followed = yield* repository.follow(display.id, roomCode, now);
      if (!followed) return yield* raced;
    });

    const linkedPairing = Effect.fn("DisplayService.linkedPairing")(function* (
      display: StoredDisplay,
      ownerUserId: string,
    ) {
      if (isOver(display)) return display.pairing;
      const owner: LinkedOwner = { name: yield* hosts.name(ownerUserId) };
      const open = yield* openRoomOf(ownerUserId);
      if (Option.isSome(open)) {
        yield* showRoom(display, open.value);
        return { _tag: "Paired", roomCode: open.value, owner } satisfies DisplayPairing;
      }
      const rooms = yield* hosts.rooms(ownerUserId);
      return { _tag: "Linked", owner, rooms } satisfies DisplayPairing;
    });

    const pairing = Effect.fn("DisplayService.pairing")(function* (
      displayId: string,
      token: string,
    ) {
      const display = yield* authenticated(displayId, token);
      if (display.ownerUserId !== null) return yield* linkedPairing(display, display.ownerUserId);
      const now = yield* Clock.currentTimeMillis;
      const next: DisplayPairing = yield* advance(display, PairingInput.Tick({ now }));
      return next;
    });

    const isPairingCode = Effect.fn("DisplayService.isPairingCode")(function* (code: string) {
      const found = yield* repository.findOpenByCode(code);
      return Option.isSome(found);
    });

    const pair = Effect.fn("DisplayService.pair")(function* (roomCode: string, code: string) {
      const found = yield* repository.findOpenByCode(code);
      if (Option.isNone(found)) return yield* new PairingCodeNotFoundError({ code });
      const now = yield* Clock.currentTimeMillis;
      yield* advance(found.value, PairingInput.Claim({ roomCode, now }));
      return { displayId: found.value.id, pairedAt: now } satisfies PairedDisplay;
    });

    const list = Effect.fn("DisplayService.list")(function* (roomCode: string) {
      const displays = yield* repository.listPaired(roomCode);
      return displays.map(toPairedDisplay);
    });

    const revoke = Effect.fn("DisplayService.revoke")(function* (
      roomCode: string,
      displayId: string,
    ) {
      const display = yield* ownedBy(roomCode, displayId);
      yield* advance(display, PairingInput.Revoke());
    });

    const authorize = Effect.fn("DisplayService.authorize")(function* (
      roomCode: string,
      displayId: string,
      token: string,
    ) {
      const display = yield* authenticated(displayId, token);
      if (isPairedTo(display.pairing, roomCode)) return;
      return yield* new PairingRejected({ reason: "NotPaired", message: "Display not paired" });
    });

    const notHost = (reason: TvNotHostReason, message: string) =>
      new DisplayNotHostError({ reason, message });

    /**
     * The account a TV steers a room for: only a TV linked to the room owner, showing that room.
     * A guest TV (paired with a code), a TV of another account, or one that moved on is refused.
     */
    const hostOf = Effect.fn("DisplayService.hostOf")(function* (
      displayId: string,
      token: string,
      roomCode: string,
    ) {
      const display = yield* authenticated(displayId, token).pipe(
        Effect.mapError(() => notHost("UnknownDisplay", "Unknown display")),
      );
      const ownerUserId = display.ownerUserId;
      if (ownerUserId === null || isOver(display)) {
        return yield* notHost("NotLinked", "The TV is not signed in to the host's account");
      }
      if (!isPairedTo(display.pairing, roomCode)) {
        return yield* notHost("OtherRoom", "The TV is showing another room");
      }
      const owned = yield* roomOwnedBy(ownerUserId, roomCode);
      if (!owned) return yield* notHost("NotOwner", "The room belongs to someone else");
      return ownerUserId;
    });

    const startLink = Effect.fn("DisplayService.startLink")(function* (
      displayId: string,
      token: string,
    ) {
      const display = yield* authenticated(displayId, token);
      if (isOver(display)) return yield* rejection("Revoked");
      const now = yield* Clock.currentTimeMillis;
      const code = yield* freeLinkCode();
      const expiresAt = now + LINK_CODE_TTL_MS;
      yield* repository.setLinkCode(display.id, code, expiresAt);
      return { code, expiresAt } satisfies LinkCode;
    });

    const confirmLink = Effect.fn("DisplayService.confirmLink")(function* (
      ownerUserId: string,
      code: string,
    ) {
      const found = yield* repository.findByLinkCode(code);
      const now = yield* Clock.currentTimeMillis;
      const live = Option.filter(
        found,
        (display) => !isOver(display) && (display.linkExpiresAt ?? 0) > now,
      );
      if (Option.isNone(live)) return yield* new PairingCodeNotFoundError({ code });
      yield* repository.link(live.value.id, ownerUserId, now);
      return toLinkedDisplay({ ...live.value, ownerUserId, linkedAt: now });
    });

    const chooseRoom = Effect.fn("DisplayService.chooseRoom")(function* (
      displayId: string,
      token: string,
      roomCode: string,
    ) {
      const display = yield* authenticated(displayId, token);
      const ownerUserId = display.ownerUserId;
      if (ownerUserId === null || isOver(display)) return yield* rejection("NotLinked");
      const owned = yield* roomOwnedBy(ownerUserId, roomCode);
      if (!owned) return yield* rejection("NotYourRoom");
      const now = yield* Clock.currentTimeMillis;
      // Choosing on the TV counts as opening the room, so the TV stays on it.
      yield* openRooms.record(ownerUserId, roomCode, now);
      return yield* linkedPairing(display, ownerUserId);
    });

    /** The TV leaves the room it shows for its host's list, until a room is opened again. */
    const leaveRoom = Effect.fn("DisplayService.leaveRoom")(function* (
      displayId: string,
      token: string,
    ) {
      const display = yield* authenticated(displayId, token);
      const ownerUserId = display.ownerUserId;
      if (ownerUserId === null || isOver(display)) return yield* rejection("NotLinked");
      yield* openRooms.clear(ownerUserId);
      return yield* linkedPairing(display, ownerUserId);
    });

    const endLink = Effect.fn("DisplayService.endLink")(function* (display: StoredDisplay) {
      if (isOver(display)) return;
      const now = yield* Clock.currentTimeMillis;
      const replaced = yield* repository.replace(display, REVOKED, now);
      if (!replaced) return yield* raced;
    });

    const signOut = Effect.fn("DisplayService.signOut")(function* (
      displayId: string,
      token: string,
    ) {
      const display = yield* authenticated(displayId, token);
      yield* endLink(display);
    });

    const linked = Effect.fn("DisplayService.linked")(function* (ownerUserId: string) {
      const displays = yield* repository.listLinked(ownerUserId);
      return displays.map(toLinkedDisplay);
    });

    /** Ends a TV's link from the web; returns the room it showed, to close its socket there. */
    const unlink = Effect.fn("DisplayService.unlink")(function* (
      ownerUserId: string,
      displayId: string,
    ) {
      const found = yield* repository.findById(displayId);
      const owned = Option.filter(found, (display) => display.ownerUserId === ownerUserId);
      if (Option.isNone(owned)) return yield* new DisplayNotFoundError({ displayId });
      yield* endLink(owned.value);
      return Option.fromNullishOr(owned.value.roomCode);
    });

    /** A host opened one of their rooms: the TVs linked to them move to it. */
    const hostOpened = Effect.fn("DisplayService.hostOpened")(function* (
      userId: string,
      roomCode: string,
    ) {
      const now = yield* Clock.currentTimeMillis;
      yield* openRooms.record(userId, roomCode, now);
    });

    return {
      register,
      pairing,
      isPairingCode,
      pair,
      list,
      revoke,
      authorize,
      hostOf,
      startLink,
      confirmLink,
      chooseRoom,
      leaveRoom,
      signOut,
      linked,
      unlink,
      hostOpened,
    };
  }),
}) {
  static readonly layer = Layer.effect(DisplayService, DisplayService.make);
}
