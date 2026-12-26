import type { Transition } from "@partyround/game-core";
import type { SignalAction } from "../schema/action";
import type { SignalEvent } from "../schema/event";
import type { SignalState } from "../schema/state";

export type SignalTransition = Transition<SignalState, SignalEvent, SignalAction>;
