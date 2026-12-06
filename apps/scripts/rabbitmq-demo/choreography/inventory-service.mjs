import { randomUUID } from "node:crypto";
import amqp from "amqplib";

const rabbitmqUrl =
  process.env.RABBITMQ_URL ??
  "amqp://shopdemo:shopdemo_local@localhost:5672";
const exchangeName = "lesson.saga";
const queueName = "lesson.inventory";

let connection;
let channel;

try {
  connection = await amqp.connect(rabbitmqUrl);
  channel = await connection.createConfirmChannel();

  await channel.assertExchange(exchangeName, "direct", { durable: true });
  await channel.assertQueue(queueName, { durable: true });
  await channel.bindQueue(queueName, exchangeName, "order.created");
  await channel.prefetch(1);

  console.log("[Inventory] Đang chờ sự kiện OrderCreated...");

  await channel.consume(
    queueName,
    (message) => {
      if (!message) return;
      void handleOrderCreated(message);
    },
    { noAck: false },
  );

  async function handleOrderCreated(message) {
    try {
      const orderEvent = JSON.parse(message.content.toString());
      console.log(`[Inventory] Nhận OrderCreated cho ${orderEvent.orderId}`);

      // Bài học này chỉ mô phỏng giữ hàng, không sửa tồn kho trong database.
      const inventoryEvent = {
        eventId: randomUUID(),
        type: "InventoryReserved",
        orderId: orderEvent.orderId,
        status: "RESERVED",
        createdAt: new Date().toISOString(),
      };

      channel.publish(
        exchangeName,
        "inventory.reserved",
        Buffer.from(JSON.stringify(inventoryEvent)),
        { contentType: "application/json", persistent: true },
      );
      await channel.waitForConfirms();

      // Chỉ ACK sự kiện đầu vào sau khi RabbitMQ xác nhận sự kiện tiếp theo.
      channel.ack(message);
      console.log(`[Inventory] Phát InventoryReserved cho ${orderEvent.orderId}; ACK OrderCreated\n`);
    } catch (error) {
      console.error("[Inventory] Không xử lý được OrderCreated:", error.message);
      // Không ACK: nếu consumer dừng, RabbitMQ có thể giao lại message.
    }
  }

  connection.on("error", (error) => {
    console.error("[Inventory] Lỗi kết nối RabbitMQ:", error.message);
  });
} catch (error) {
  console.error("[Inventory] Không kết nối được RabbitMQ:", error.message);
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
