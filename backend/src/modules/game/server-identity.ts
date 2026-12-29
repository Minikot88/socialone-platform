import { z } from 'zod';
import type { Prisma } from '../../generated/prisma/client.js';

const serverIdentity = z.string().trim().min(1).max(80);
export const invalidGameServerMessage = 'Select an active game server and include its region if the server code is shared';

export function parseServerIdentity(value: unknown): string | undefined {
  const parsed = serverIdentity.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

export async function isActiveGameServer(
  database: Pick<Prisma.TransactionClient, 'gameGameServers'>, gameId: string, serverCode: unknown, regionCode?: unknown,
) {
  const server = parseServerIdentity(serverCode);
  const region = regionCode === undefined ? undefined : parseServerIdentity(regionCode);
  if (!server || (regionCode !== undefined && !region)) return false;
  const matches = await database.gameGameServers.findMany({
    where: { game_id: gameId, server_code: server, active: true, ...(region ? { region_code: region } : {}) },
    take: 2,
    select: { id: true },
  });
  return matches.length === 1;
}
