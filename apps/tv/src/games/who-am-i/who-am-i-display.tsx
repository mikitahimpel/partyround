import { WhoAmIView } from "@partyround/game-who-am-i";
import type { Role } from "@partyround/schema";
import { StyleSheet, View } from "react-native";

import type { Seat } from "../../display/display-model.ts";
import { playerColor, tvColors, tvRadius, tvSpace } from "../../theme/index.ts";
import { TvText } from "../../ui/tv-text.tsx";

type Seats = ReadonlyArray<Seat>;
type Guessing = Extract<WhoAmIView, { readonly _tag: "Guessing" }>;

const DISC_SIZE = 40;

function seatName(seats: Seats, playerId: string): string {
  return seats.find((seat) => seat.playerId === playerId)?.name ?? "A player";
}

function RoleCard({ role, seats }: { readonly role: Role; readonly seats: Seats }) {
  const color = playerColor(seats, role.createdTo);
  return (
    <View style={[styles.card, role.isGuessed && styles.guessedCard]}>
      <View style={styles.holder}>
        <View style={[styles.disc, { backgroundColor: color }]} />
        <TvText role="title-3" tone="muted" numberOfLines={1}>
          {seatName(seats, role.createdTo)}
        </TvText>
      </View>
      <TvText role="title-1" tone={role.name === null ? "subtle" : "default"} numberOfLines={2}>
        {role.name ?? "Still hidden"}
      </TvText>
    </View>
  );
}

function RoleCards({
  roles,
  seats,
}: {
  readonly roles: ReadonlyArray<Role>;
  readonly seats: Seats;
}) {
  return (
    <View style={styles.cards}>
      {roles.map((role) => (
        <RoleCard key={role.createdTo} role={role} seats={seats} />
      ))}
    </View>
  );
}

function guesserName(view: Guessing, seats: Seats): string {
  const card = view.roles.find((role) => role.position === view.turn);
  return card === undefined ? "Someone" : seatName(seats, card.createdTo);
}

function Layout(props: {
  readonly title: string;
  readonly roles: ReadonlyArray<Role>;
  readonly seats: Seats;
}) {
  return (
    <View style={styles.root}>
      <TvText role="display">{props.title}</TvText>
      <RoleCards roles={props.roles} seats={props.seats} />
    </View>
  );
}

export function WhoAmIDisplay({
  view,
  seats,
}: {
  readonly view: WhoAmIView;
  readonly seats: Seats;
}) {
  return WhoAmIView.match(view, {
    Writing: ({ round }) => (
      <Layout title={`Round ${round}: everyone writes a role`} roles={[]} seats={seats} />
    ),
    Guessing: (guessing) => (
      <Layout
        title={`${guesserName(guessing, seats)} is guessing`}
        roles={guessing.roles}
        seats={seats}
      />
    ),
    RoundOver: ({ round, roles }) => (
      <Layout title={`Round ${round}: every role revealed`} roles={roles} seats={seats} />
    ),
  });
}

const CARD_WIDTH = 330;

const styles = StyleSheet.create({
  root: { flex: 1, gap: tvSpace(10), justifyContent: "center" },
  cards: { flexDirection: "row", flexWrap: "wrap", gap: tvSpace(4) },
  card: {
    width: CARD_WIDTH,
    gap: tvSpace(3),
    padding: tvSpace(5),
    borderRadius: tvRadius("2xl"),
    backgroundColor: tvColors.surface,
  },
  guessedCard: { backgroundColor: tvColors["success-soft"] },
  holder: { flexDirection: "row", alignItems: "center", gap: tvSpace(2) },
  disc: { width: DISC_SIZE, height: DISC_SIZE, borderRadius: DISC_SIZE / 2 },
});
