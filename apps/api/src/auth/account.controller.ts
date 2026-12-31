import { Controller, Get, Inject, Req, UseGuards } from '@nestjs/common';
import type { Me, SignInOptions } from '@pharmal/contracts';
import { appUser, member, organization } from '@pharmal/db';
import { eq } from 'drizzle-orm';
import { Database } from '../database.js';
import type { Env } from '../env.js';
import { ENV } from '../tokens.js';
import { SignedInGuard, type SignedInRequest } from './guards.js';

@Controller()
export class AccountController {
  constructor(
    private readonly database: Database,
    @Inject(ENV) private readonly env: Env,
  ) {}

  @Get('sign-in-options')
  async signInOptions(): Promise<SignInOptions> {
    if (!this.env.isLocal) return { sampleAccounts: [] };
    const sampleAccounts = await this.database.login
      .select({ email: appUser.email, name: appUser.name, pharmacy: organization.name })
      .from(appUser)
      .innerJoin(member, eq(member.userId, appUser.id))
      .innerJoin(organization, eq(organization.id, member.organizationId))
      .orderBy(organization.createdAt, organization.id);
    return { sampleAccounts };
  }

  @Get('me')
  @UseGuards(SignedInGuard)
  async me(@Req() { user }: SignedInRequest): Promise<Me> {
    const pharmacies = await this.database.login
      .select({ id: organization.id, name: organization.name, status: organization.status, role: member.role })
      .from(member)
      .innerJoin(organization, eq(organization.id, member.organizationId))
      .where(eq(member.userId, user.id))
      .orderBy(organization.name);
    return { name: user.name, email: user.email, pharmacies };
  }
}
