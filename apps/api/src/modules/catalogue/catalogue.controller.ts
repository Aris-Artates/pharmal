import { Controller, Get, Header } from '@nestjs/common';
import type { Catalogue, City, Product } from '@pharmal/contracts';
import { CatalogueService } from './catalogue.service.js';

@Controller()
export class CatalogueController {
  constructor(private readonly service: CatalogueService) {}

  // CloudFront may keep this for a day. Browsers check each time, which costs a few bytes when nothing changed.
  @Get('catalogue')
  @Header('Cache-Control', 'public, max-age=0, s-maxage=86400, must-revalidate')
  catalogue(): Promise<Catalogue> {
    return this.service.catalogue();
  }

  @Get('products')
  products(): Promise<Product[]> {
    return this.service.products();
  }

  @Get('cities')
  cities(): Promise<City[]> {
    return this.service.cities();
  }
}
