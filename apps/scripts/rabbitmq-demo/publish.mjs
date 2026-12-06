import { randomUUID } from "node:crypto";
import amqp from "amqplib";

const rabbitmqUrl =
  process.env.RABBITMQ_URL ??
  "amqp://shopdemo:shopdemo_local@localhost:5672";
const exchangeName = process.env.RABBITMQ_EXCHANGE ?? "lesson.direct";
const routingKey = process.env.RABBITMQ_ROUTING_KEY ?? "lesson.key";
const text = process.argv.slice(2).join(" ") || "Tin nhan tu producer Node.js";

let connection;
let channel;

try {
  connection = await amqp.connect(rabbitmqUrl);
  channel = await connection.createConfirmChannel();
  await channel.assertExchange(exchangeName, "direct", { durable: true });

  const message = {
    eventId: randomUUID(),
    type: "LessonMessage",
    text,
    createdAt: new Date().toISOString(),
  };

  channel.publish(exchangeName, routingKey, Buffer.from(JSON.stringify(message)), {
    contentType: "application/json",
    persistent: true,
  });
  await channel.waitForConfirms();

  console.log(`Đã gửi message vào exchange: ${exchangeName}`);
  console.log(`Routing key: ${routingKey}`);
  console.log(`Nội dung: ${JSON.stringify(message)}`);
} catch (error) {
  console.error("Không gửi được message:", error.message);
  process.exitCode = 1;
} finally {
  await channel?.close().catch(() => {});
  await connection?.close().catch(() => {});
}
