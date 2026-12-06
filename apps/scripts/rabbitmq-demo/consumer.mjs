import amqp from "amqplib";

const rabbitmqUrl =
  process.env.RABBITMQ_URL ?? "amqp://shopdemo:shopdemo_local@localhost:5672";
const queueName = process.env.RABBITMQ_QUEUE ?? "lesson.queue";

let connection;
let channel;

try {
  connection = await amqp.connect(rabbitmqUrl);
  channel = await connection.createChannel();

  // Đọc từng message một để dễ quan sát lúc học.
  await channel.prefetch(1);
  await channel.assertQueue(queueName, { durable: true });

  console.log(`Đang lắng nghe queue: ${queueName}`);
  console.log("Nhấn Ctrl+C để dừng consumer.\n");

  await channel.consume(
    queueName,
    (message) => {
      if (!message) return;

      console.log("Nhận được message:");
      console.log(`  Nội dung: ${message.content.toString()}`);
      console.log(`  Exchange: ${message.fields.exchange || "(default)"}`);
      console.log(`  Routing key: ${message.fields.routingKey}`);

      // ACK báo RabbitMQ rằng consumer đã xử lý xong message này.
      channel.ack(message);
      console.log("Đã gửi ACK; RabbitMQ có thể bỏ message khỏi queue.\n");
    },
    { noAck: false },
  );

  connection.on("error", (error) => {
    console.error("Lỗi kết nối RabbitMQ:", error.message);
  });
} catch (error) {
  console.error("Không kết nối được RabbitMQ:", error.message);
  console.error("Kiểm tra Docker Desktop và RabbitMQ trước khi chạy lại.");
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
