import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { OfferSearch, type Offer } from '@pharmal/contracts';
import type { z } from 'zod';
import { OffersService } from './offers.service.js';

@Controller('offers')
export class OffersController {
  constructor(private readonly service: OffersService) {}

  @Post('search')
  @HttpCode(200)
  search(@Body({ schema: OfferSearch }) search: z.output<typeof OfferSearch>): Promise<Offer[]> {
    return this.service.search(search);
  }
}
