import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { BranchUpdate, ListingUpdate, NewBranch, NewListing, type Branch, type Listing } from '@pharmal/contracts';
import { z } from 'zod';
import { PharmacyMemberGuard, SignedInGuard } from '../../auth/guards.js';
import { PharmaciesService } from './pharmacies.service.js';

const Id = { schema: z.uuid() };

@Controller('pharmacies/:pharmacyId')
@UseGuards(SignedInGuard, PharmacyMemberGuard)
export class PharmaciesController {
  constructor(private readonly service: PharmaciesService) {}

  @Get('branches')
  branches(@Param('pharmacyId') pharmacyId: string): Promise<Branch[]> {
    return this.service.branches(pharmacyId);
  }

  @Post('branches')
  addBranch(@Param('pharmacyId') pharmacyId: string, @Body({ schema: NewBranch }) body: NewBranch): Promise<Branch> {
    return this.service.addBranch(pharmacyId, body);
  }

  @Patch('branches/:branchId')
  updateBranch(
    @Param('pharmacyId') pharmacyId: string,
    @Param('branchId', Id) branchId: string,
    @Body({ schema: BranchUpdate }) body: BranchUpdate,
  ): Promise<Branch> {
    return this.service.updateBranch(pharmacyId, branchId, body);
  }

  @Get('branches/:branchId/listings')
  listings(@Param('pharmacyId') pharmacyId: string, @Param('branchId', Id) branchId: string): Promise<Listing[]> {
    return this.service.listings(pharmacyId, branchId);
  }

  @Post('branches/:branchId/listings')
  addListing(
    @Param('pharmacyId') pharmacyId: string,
    @Param('branchId', Id) branchId: string,
    @Body({ schema: NewListing }) body: NewListing,
  ): Promise<Listing> {
    return this.service.addListing(pharmacyId, branchId, body);
  }

  @Patch('listings/:listingId')
  updateListing(
    @Param('pharmacyId') pharmacyId: string,
    @Param('listingId', Id) listingId: string,
    @Body({ schema: ListingUpdate }) body: ListingUpdate,
  ): Promise<Listing> {
    return this.service.updateListing(pharmacyId, listingId, body);
  }

  @Delete('listings/:listingId')
  removeListing(@Param('pharmacyId') pharmacyId: string, @Param('listingId', Id) listingId: string): Promise<void> {
    return this.service.removeListing(pharmacyId, listingId);
  }
}
