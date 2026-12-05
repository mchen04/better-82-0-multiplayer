import fs from "node:fs";
import path from "node:path";
import { salary } from "./rules";
import type { GamePack, PlayerSeason, TeamEra } from "./types";

let cachedPack: GamePack | null = null;
let cachedPlayers: Map<string, PlayerSeason> | null = null;
let cachedMeta: { version: string; generatedFrom: string; playerCount: number; teamEraCount: number } | null = null;

export function loadGamePackMeta() {
  if (cachedMeta) return cachedMeta;
  const file = path.join(process.cwd(), "data", "game-pack.json");
  const fd = fs.openSync(file, "r");
  try {
    const stat = fs.fstatSync(fd);
    const headBuf = Buffer.alloc(Math.min(2048, stat.size));
    fs.readSync(fd, headBuf, 0, headBuf.length, 0);
    const tailLen = Math.min(256, stat.size);
    const tailBuf = Buffer.alloc(tailLen);
    fs.readSync(fd, tailBuf, 0, tailLen, Math.max(0, stat.size - tailLen));
    const head = headBuf.toString("utf8");
    const tail = tailBuf.toString("utf8");
    const generatedFrom = /"generatedFrom":"([^"]+)"/.exec(head)?.[1];
    const playerCount = Number(/"players":(\d+)/.exec(head)?.[1]);
    const teamEraCount = Number(/"teamEraOptions":(\d+)/.exec(head)?.[1]);
    const version = /"version":"([^"]+)"/.exec(tail)?.[1];
    if (generatedFrom && version && Number.isInteger(playerCount) && Number.isInteger(teamEraCount)) {
      cachedMeta = { version, generatedFrom, playerCount, teamEraCount };
      return cachedMeta;
    }
  } finally {
    fs.closeSync(fd);
  }
  const pack = loadGamePack();
  cachedMeta = {
    version: pack.version,
    generatedFrom: pack.generatedFrom,
    playerCount: pack.players.length,
    teamEraCount: pack.teamEras.length,
  };
  return cachedMeta;
}

export function loadGamePack(): GamePack {
  if (!cachedPack) {
    const file = path.join(process.cwd(), "data", "game-pack.json");
    cachedPack = JSON.parse(fs.readFileSync(file, "utf8")) as GamePack;
  }
  return cachedPack;
}

export function loadPlayersById() {
  if (!cachedPlayers) {
    cachedPlayers = new Map(loadGamePack().players.map((player) => [player.id, player]));
  }
  return cachedPlayers;
}

export function getLocalPlayer(playerId: string) {
  return loadPlayersById().get(playerId) ?? null;
}

export function teamEras(): TeamEra[] {
  return loadGamePack().teamEras;
}

export function playerCostRows() {
  return loadGamePack().players.map((player) => ({
    ...player,
    cost: salary(player),
  }));
}
