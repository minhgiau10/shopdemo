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
import { PrismaService } from '../prisma/prisma.service.js';

const EXCHANGE = 'shopdemo.saga.events';
const INVENTORY_QUEUE = 'shopdemo.inventory.order-created';
const ORDER_QUEUE = 'shopdemo.order.inventory-result';

type OrderCreatedEvent = {
  eventId: string;
  type: 'OrderCreated';
  orderId: string;
  items: Array<{ productId: string; quantity: number }>;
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
export class OrderSagaEventsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrderSagaEventsService.name);
  private connection?: ChannelModel;
  private channel?: ConfirmChannel;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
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
      ORDER_QUEUE,
      (message) => {
        if (message) void this.handleInventoryResult(message);
      },
      { noAck: false },
    );

    connection.on('error', (error) =>
      this.logger.error(`RabbitMQ connection error: ${error.message}`),
    );
    channel.on('error', (error) =>
      this.logger.error(`RabbitMQ channel error: ${error.message}`),
    );
    this.logger.log('Choreography listener is waiting for inventory events');
  }

  async onModuleDestroy() {
    await this.closeRabbitMQ();
  }

  async publishOrderCreated(
    orderId: string,
    items: Array<{ productId: string; quantity: number }>,
  ) {
    const channel = this.channel;
    if (!channel) {
      throw new Error('RabbitMQ is not connected for choreography mode');
    }

    const event: OrderCreatedEvent = {
      eventId: randomUUID(),
      type: 'OrderCreated',
      orderId,
      items,
      createdAt: new Date().toISOString(),
    };

    channel.publish(EXCHANGE, 'order.created', Buffer.from(JSON.stringify(event)), {
      contentType: 'application/json',
      persistent: true,
      messageId: event.eventId,
    });
    await channel.waitForConfirms();
  }

  private async handleInventoryResult(message: ConsumeMessage) {
    let event: InventoryResultEvent;

    try {
      event = JSON.parse(message.content.toString()) as InventoryResultEvent;
    } catch (error) {
      this.logger.error('Discarding an invalid inventory event', error);
      this.channel?.nack(message, false, false);
      return;
    }

    try {
      const order = await this.prisma.order.findUnique({
        where: { id: event.orderId },
        select: { status: true },
      });

      // Ignore duplicate or late events; update only orders awaiting stock.
      if (order?.status === 'RESERVING_STOCK') {
        await this.prisma.order.update({
          where: { id: event.orderId },
          data: {
            status:
              event.type === 'InventoryReserved' ? 'PENDING' : 'CANCELLED',
          },
        });
      }

      this.channel?.ack(message);
      this.logger.log(`${event.type} handled for order ${event.orderId}`);
    } catch (error) {
      // Leave it unacknowledged so RabbitMQ can redeliver after reconnect.
      this.logger.error(
        `Could not update order ${event.orderId} from inventory event`,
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
