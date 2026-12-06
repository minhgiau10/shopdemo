import { randomUUID } from "node:crypto";
import amqp from "amqplib";

const rabbitmqUrl =
  process.env.RABBITMQ_URL ?? "amqp://shopdemo:shopdemo_local@localhost:5672";
const exchangeName = "lesson.saga";
const queueName = "lesson.order";
const orderId = process.argv[2] ?? `lesson-${Date.now()}`;

let connection;
let channel;

try {
  connection = await amqp.connect(rabbitmqUrl);
  channel = await connection.createConfirmChannel();

  await channel.assertExchange(exchangeName, "direct", { durable: true });
  await channel.assertQueue(queueName, { durable: true });
  await channel.bindQueue(queueName, exchangeName, "inventory.reserved");
  await channel.prefetch(1);

  await channel.consume(
    queueName,
    (message) => {
      if (!message) return;

      try {
        const inventoryEvent = JSON.parse(message.content.toString());
        console.log(
          `[Order] Nhận ${inventoryEvent.type} cho ${inventoryEvent.orderId}`,
        );
        console.log(`[Order] Trạng thái tồn kho: ${inventoryEvent.status}`);

        // ACK xác nhận Order Service đã xử lý xong InventoryReserved.
        channel.ack(message);
        console.log(
          `[Order] ACK InventoryReserved cho ${inventoryEvent.orderId}\n`,
        );
      } catch (error) {
        console.error("[Order] Không đọc được sự kiện tồn kho:", error.message);
        // Không ACK để message không bị xóa khi dữ liệu không đọc được.
      }
    },
    { noAck: false },
  );

  const orderCreatedEvent = {
    eventId: randomUUID(),
    type: "OrderCreated",
    orderId,
    createdAt: new Date().toISOString(),
  };

  channel.publish(
    exchangeName,
    "order.created",
    Buffer.from(JSON.stringify(orderCreatedEvent)),
    { contentType: "application/json", persistent: true },
  );
  await channel.waitForConfirms();

  console.log(`[Order] Phát OrderCreated cho ${orderId}`);
  console.log("[Order] Đang chờ InventoryReserved... Nhấn Ctrl+C để dừng.\n");

  connection.on("error", (error) => {
    console.error("[Order] Lỗi kết nối RabbitMQ:", error.message);
  });
} catch (error) {
  console.error("[Order] Không kết nối được RabbitMQ:", error.message);
  process.exitCode = 1;
} finally {
  process.once("SIGINT", async () => {
    try {
      await channel?.close();
      await connection?.close();
    } finally {
      process.exit(0);
    }
  });
}
