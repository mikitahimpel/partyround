import { Schema } from "effect";

export type TimerCommand<Input> =
  | { readonly _tag: "Schedule"; readonly id: string; readonly at: number; readonly input: Input }
  | { readonly _tag: "Cancel"; readonly id: string };

export const schedule = <Input>(id: string, at: number, input: Input): TimerCommand<Input> => ({
  _tag: "Schedule",
  id,
  at,
  input,
});

export const cancel = <Input>(id: string): TimerCommand<Input> => ({ _tag: "Cancel", id });

export const mapTimerInput = <A, B>(
  command: TimerCommand<A>,
  wrap: (input: A) => B,
): TimerCommand<B> =>
  command._tag === "Cancel"
    ? cancel(command.id)
    : schedule(command.id, command.at, wrap(command.input));

export const makePendingTimer = <S extends Schema.Top>(input: S) =>
  Schema.Struct({ id: Schema.String, at: Schema.Number, input });

export type PendingTimer<Input> = {
  readonly id: string;
  readonly at: number;
  readonly input: Input;
};

export const applyTimerCommands = <Input>(
  pending: ReadonlyArray<PendingTimer<Input>>,
  commands: ReadonlyArray<TimerCommand<Input>>,
): ReadonlyArray<PendingTimer<Input>> => commands.reduce(applyTimerCommand, pending);

const applyTimerCommand = <Input>(
  pending: ReadonlyArray<PendingTimer<Input>>,
  command: TimerCommand<Input>,
): ReadonlyArray<PendingTimer<Input>> => {
  const others = pending.filter((timer) => timer.id !== command.id);
  if (command._tag === "Cancel") return others;
  return [...others, { id: command.id, at: command.at, input: command.input }];
};

export const dueTimers = <Input>(pending: ReadonlyArray<PendingTimer<Input>>, now: number) =>
  pending.filter((timer) => timer.at <= now);

export const nextTimerAt = <Input>(pending: ReadonlyArray<PendingTimer<Input>>) =>
  pending.length === 0 ? undefined : Math.min(...pending.map((timer) => timer.at));
