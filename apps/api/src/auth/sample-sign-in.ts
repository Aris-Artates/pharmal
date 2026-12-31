import type { BetterAuthPlugin } from 'better-auth';
import { APIError, createAuthEndpoint } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import { z } from 'zod';

/**
 * Signs in as one of the sample pharmacy owners without a password, creating the same session that a
 * Google sign-in would. createAuth adds this only while the database runs on this computer.
 */
export const sampleSignIn = () =>
  ({
    id: 'sample-sign-in',
    endpoints: {
      signInAsSample: createAuthEndpoint(
        '/sample/sign-in',
        { method: 'POST', body: z.object({ email: z.email() }) },
        async (ctx) => {
          const found = await ctx.context.internalAdapter.findUserByEmail(ctx.body.email);
          if (!found) throw new APIError('NOT_FOUND', { message: 'No sample account has that email' });
          const session = await ctx.context.internalAdapter.createSession(found.user.id);
          await setSessionCookie(ctx, { session, user: found.user });
          return ctx.json({ signedIn: true });
        },
      ),
    },
  }) satisfies BetterAuthPlugin;
