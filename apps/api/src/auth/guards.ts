import {
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { member } from '@pharmal/db';
import { fromNodeHeaders } from 'better-auth/node';
import { and, eq } from 'drizzle-orm';
import type { Request } from 'express';
import { z } from 'zod';
import { Database } from '../database.js';
import { AUTH } from '../tokens.js';
import type { Auth } from './auth.js';

export type SignedInRequest = Request & { user: { id: string; name: string; email: string } };

@Injectable()
export class SignedInGuard implements CanActivate {
  constructor(@Inject(AUTH) private readonly auth: Auth) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<SignedInRequest>();
    const found = await this.auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
    if (!found) throw new UnauthorizedException('Sign in to continue');
    request.user = found.user;
    return true;
  }
}

/** For routes under /pharmacies/:pharmacyId. Use after SignedInGuard. */
@Injectable()
export class PharmacyMemberGuard implements CanActivate {
  constructor(private readonly database: Database) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { user, params } = context.switchToHttp().getRequest<SignedInRequest>();
    const pharmacyId = z.uuid().safeParse(params.pharmacyId);
    if (pharmacyId.success) {
      const [found] = await this.database.login
        .select({ role: member.role })
        .from(member)
        .where(and(eq(member.organizationId, pharmacyId.data), eq(member.userId, user.id)));
      if (found) return true;
    }
    // The same answer whether the pharmacy exists or not.
    throw new NotFoundException('No such pharmacy in your account');
  }
}
