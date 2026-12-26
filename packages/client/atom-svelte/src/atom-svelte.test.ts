import { fireEvent, render, screen } from "@testing-library/svelte";
import { Deferred, Effect } from "effect";
import { Atom, AtomRegistry } from "effect/reactivity";
import { describe, expect, it } from "vitest";
import ActionComponent from "./testing/action.test-component.svelte";
import CounterComponent from "./testing/counter.test-component.svelte";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("fromAtom", () => {
  it("renders the atom and follows its updates", async () => {
    const registry = AtomRegistry.make();
    const count = Atom.make(1);
    render(CounterComponent, { atom: count, registry });
    expect(screen.getByRole("status")).toHaveTextContent("1");
    registry.set(count, 2);
    await flush();
    expect(screen.getByRole("status")).toHaveTextContent("2");
  });
});

describe("useAtomAction", () => {
  it("reads in-flight state from the action atom and resolves with its exit", async () => {
    const registry = AtomRegistry.make();
    const gate = Effect.runSync(Deferred.make<void>());
    const action = Atom.fn((value: number) =>
      Deferred.await(gate).pipe(Effect.as(value * 2)),
    );
    const outcomes: Array<string> = [];
    render(ActionComponent, { action, registry, onSettled: (tag) => outcomes.push(tag) });
    await fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toHaveTextContent("running");
    expect(screen.getByRole("button")).toBeDisabled();
    Effect.runSync(Deferred.succeed(gate, undefined));
    await flush();
    expect(screen.getByRole("button")).toHaveTextContent("idle");
    expect(outcomes).toEqual(["Success"]);
  });
});
