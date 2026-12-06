import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import amqp, {
  type ChannelModel,
  type ConfirmChannel,
  type ConsumeMessage,
} from 'amqplib';
import { randomUUID } from 'node:crypto';
import { ReserveInventoryDto } from './dto/reserve-inventory.dto.js';
import { InventoryService } from './inventory.service.js';

const EXCHANGE = 'shopdemo.saga.events';
const INVENTORY_QUEUE = 'shopdemo.inventory.order-created';
const ORDER_QUEUE = 'shopdemo.order.inventory-result';

type OrderCreatedEvent = {
  eventId: string;
  type: 'OrderCreated';
  orderId: string;
  items: ReserveInventoryDto['items'];
  createdAt: string;
};

type InventoryResultEvent = {
  eventId: string;
  type: 'InventoryReserved' | 'InventoryReservationFailed';
  orderId: string;
  reason?: string;
  createdAt: string;
};

@Injectable()
export class InventorySagaEventsService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(InventorySagaEventsService.name);
  private connection?: ChannelModel;
  private channel?: ConfirmChannel;

  constructor(
    private readonly configService: ConfigService,
    private readonly inventoryService: InventoryService,
  ) {}

  async onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;

    const rabbitmqUrl =
      this.configService.get<string>('RABBITMQ_URL') ??
      'amqp://shopdemo:shopdemo_local@localhost:5672';

    const connection = await amqp.connect(rabbitmqUrl);
    const channel = await connection.createConfirmChannel();
    this.connection = connection;
    this.channel = channel;

    await channel.assertExchange(EXCHANGE, 'direct', { durable: true });
    await channel.assertQueue(INVENTORY_QUEUE, { durable: true });
    await channel.bindQueue(INVENTORY_QUEUE, EXCHANGE, 'order.created');
    await channel.assertQueue(ORDER_QUEUE, { durable: true });
    await channel.bindQueue(ORDER_QUEUE, EXCHANGE, 'inventory.reserved');
    await channel.bindQueue(
      ORDER_QUEUE,
      EXCHANGE,
      'inventory.reserve-failed',
    );
    await channel.prefetch(1);
    await channel.consume(
      INVENTORY_QUEUE,
      (message) => {
        if (message) void this.handleOrderCreated(message);
      },
      { noAck: false },
    );

    connection.on('error', (error) =>
      this.logger.error(`RabbitMQ connection error: ${error.message}`),
    );
    channel.on('error', (error) =>
      this.logger.error(`RabbitMQ channel error: ${error.message}`),
    );
    this.logger.log('Choreography listener is waiting for order events');
  }

  async onModuleDestroy() {
    await this.closeRabbitMQ();
  }

  private async handleOrderCreated(message: ConsumeMessage) {
    let event: OrderCreatedEvent;

    const channel = this.channel;
    if (!channel) {
      this.logger.error('RabbitMQ channel is unavailable; leaving event unacknowledged');
      return;
    }

    try {
      event = JSON.parse(message.content.toString()) as OrderCreatedEvent;
      if (!event.orderId || !Array.isArray(event.items)) {
        throw new Error('OrderCreated is missing orderId or items');
      }
    } catch (error) {
      this.logger.error('Discarding an invalid OrderCreated event', error);
      channel.nack(message, false, false);
      return;
    }

    let resultEvent: InventoryResultEvent;

    try {
      await this.inventoryService.reserveStock({
        orderId: event.orderId,
        items: event.items,
      });
      resultEvent = {
        eventId: randomUUID(),
        type: 'InventoryReserved',
        orderId: event.orderId,
        createdAt: new Date().toISOString(),
      };
    } catch (error) {
      resultEvent = {
        eventId: randomUUID(),
        type: 'InventoryReservationFailed',
        orderId: event.orderId,
        reason: error instanceof Error ? error.message : 'Không giữ được tồn kho',
        createdAt: new Date().toISOString(),
      };
    }

    try {
      const routingKey =
        resultEvent.type === 'InventoryReserved'
          ? 'inventory.reserved'
          : 'inventory.reserve-failed';

      channel.publish(
        EXCHANGE,
        routingKey,
        Buffer.from(JSON.stringify(resultEvent)),
        {
          contentType: 'application/json',
          persistent: true,
          messageId: resultEvent.eventId,
        },
      );
      await channel.waitForConfirms();
      channel.ack(message);
      this.logger.log(
        `${resultEvent.type} published for order ${event.orderId}; OrderCreated acknowledged`,
      );
    } catch (error) {
      // Do not ACK until RabbitMQ confirms the result event.
      this.logger.error(
        `Could not publish inventory result for order ${event.orderId}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  private async closeRabbitMQ() {
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
    this.channel = undefined;
    this.connection = undefined;
  }
}
