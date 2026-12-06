import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { OrderController } from './order.controller.js';
import { OrderService } from './order.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrderSagaEventsService } from './order-saga-events.service.js';
import { SagaModeService } from './saga-mode.service.js';
import { RolesGuard } from '../auth/roles.guard.js';

@Module({
  imports: [HttpModule],
  controllers: [OrderController],
  providers: [
    OrderService,
    OrderSagaEventsService,
    SagaModeService,
    RolesGuard,
    PrismaService,
  ],
})
export class OrderModule {}
