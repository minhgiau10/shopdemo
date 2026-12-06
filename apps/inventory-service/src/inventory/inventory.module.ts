import { Module } from '@nestjs/common';
import { InventoryController } from './inventory.controller.js';
import { InventoryService } from './inventory.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { InventorySagaEventsService } from './inventory-saga-events.service.js';

@Module({
  controllers: [InventoryController],
  providers: [InventoryService, InventorySagaEventsService, PrismaService],
})
export class InventoryModule {}
