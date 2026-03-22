import type { Game, Player, Role } from "@who-am-i/core";

function findUserById(id: string, users: { id: string; name?: string }[]) {
  const user = users.find((user) => user.id === id);

  if (!user) throw new Error(`User with id ${id} not found`);

  return user;
}

function findRoleByCreatedTo(id: string, roles: Role[]) {
  const role = roles.find((role) => role.createdTo === id);

  if (!role) throw new Error(`Role with id ${id} not found`);

  return role;
}

export function computePlayersWithUserData(
  players: Player[],
  users: { id: string; name?: string }[],
  roles: Role[],
) {
  if (roles.length === 0) {
    return players.map((player) => ({
      ...player,
      name: findUserById(player.userId, users).name,
      role: null,
    }));
  }

  return players.map((player) => ({
    ...player,
    name: findUserById(player.userId, users).name,
    role: findRoleByCreatedTo(player.userId, roles).name,
  }));
}

export function findCurrentPlayer(players: Player[], userId: string) {
  const player = players.find((player) => player.userId === userId);

  if (!player) throw new Error(`Player with id ${userId} not found`);

  return player;
}

export function findCurrentPlayerStatus(player: Player) {
  if (!player) return "not ready";

  if (player.status === "disconnected") return "not ready";

  return player.status;
}

export function findActiveRole(roles: Role[], game: Game) {
  const activeRole = roles.find(
    (role) => role.position === game.activeRolePosition,
  );

  if (!activeRole) throw new Error(`Active role not found`);

  return activeRole;
}

export function findActiveRoleUser(
  activeRole: Role,
  users: Array<{ id: string; name?: string }>,
) {
  const user = users.find((user) => user.id === activeRole.createdTo);

  if (!user) throw new Error(`User with id ${activeRole.createdTo} not found`);

  return user;
}

export function isAllPlayersReady(players: Player[]) {
  return players.every((player) => player.status === "ready");
}

export function isMoreThanOnePlayer(players: Player[]) {
  return players.length > 1;
}

export function isStartGameAvailable(players: Player[], isPending: boolean) {
  return (
    !isPending && isAllPlayersReady(players) && isMoreThanOnePlayer(players)
  );
}

export function isMyTurnToGuess(
  activeRole: Role | null,
  userId: string | undefined,
) {
  return activeRole?.createdTo === userId;
}

export function computeGameViewState(
  game: Game,
  roles: Role[],
  currentUserId: string,
  showGuessSuccess?: boolean,
  showGuessFailure?: boolean,
) {
  if (game.status === "waiting") {
    return "waiting";
  }

  if (game.status === "finished") {
    return "finished";
  }

  if (game.status === "round-ended") {
    return "round-ended";
  }

  if (game.status === "planning") {
    const myRole = roles.find((role) => role.createdBy === currentUserId);

    if (!myRole) {
      throw new Error("My role not found");
    }

    if (!myRole.name) {
      return "create-role";
    }
  }

  if (game.status === "playing") {
    if (showGuessSuccess) {
      return "guess-success";
    }

    if (showGuessFailure) {
      return "guess-failure";
    }

    const activeRole = roles.find(
      (role) => role.position === game?.activeRolePosition,
    );

    if (!activeRole) {
      throw new Error("Active role not found");
    }

    if (activeRole.createdTo === currentUserId) {
      return "guess-role";
    }
  }

  return "playing";
}

export function findMyRole(roles: Role[], currentUserId: string) {
  const myRole = roles.find((role) => role.createdTo === currentUserId);
  
  if (!myRole) {
    throw new Error("My role not found");
  }
  
  return myRole;
}
