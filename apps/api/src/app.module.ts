import { Module, type DynamicModule } from '@nestjs/common';
import { AccountController } from './auth/account.controller.js';
import { createAuth } from './auth/auth.js';
import { Database } from './database.js';
import type { Env } from './env.js';
import { CatalogueController } from './modules/catalogue/catalogue.controller.js';
import { CatalogueService } from './modules/catalogue/catalogue.service.js';
import { OffersController } from './modules/offers/offers.controller.js';
import { OffersService } from './modules/offers/offers.service.js';
import { PharmaciesController } from './modules/pharmacies/pharmacies.controller.js';
import { PharmaciesService } from './modules/pharmacies/pharmacies.service.js';
import { AUTH, ENV } from './tokens.js';

@Module({})
export class AppModule {
  static register(env: Env): DynamicModule {
    return {
      module: AppModule,
      controllers: [AccountController, CatalogueController, OffersController, PharmaciesController],
      providers: [
        { provide: ENV, useValue: env },
        { provide: Database, useFactory: () => new Database(env.databaseUrl) },
        { provide: AUTH, inject: [Database], useFactory: (database: Database) => createAuth(env, database) },
        CatalogueService,
        OffersService,
        PharmaciesService,
      ],
    };
  }
}
