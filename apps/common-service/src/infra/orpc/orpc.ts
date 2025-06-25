import { ORPCError, os } from "@orpc/server";
import { buildDatabase } from "../db";
import { buildAuthClient } from "../auth-service";
import { Logger } from "../logger";

type Bindings = {
  DB: D1Database;
};

export const createContext = async ({
  request,
  env,
  logger,
}: {
  request: Request;
  env: Bindings;
  logger: Logger;
}) => {
  const db = buildDatabase({ db: env.DB });
  const authClient = buildAuthClient({ db });
  const session = await authClient.api.getSession({
    headers: request.headers,
  });
  return {
    logger,
    db,
    authClient,
    session,
    request,
  };
};

type Context = Awaited<ReturnType<typeof createContext>>;

export const o = os.$context<Context>();

export const publicProcedure = o;

const requireAuth = o.middleware(async ({ context, next }) => {
  if (!context.session?.user) {
    throw new ORPCError("UNAUTHORIZED");
  }
  return next({
    context: {
      session: context.session,
    },
  });
});

export const protectedProcedure = publicProcedure.use(requireAuth);
