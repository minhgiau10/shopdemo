# RabbitMQ producer, consumer, and choreography demos

Bài demo này chỉ lắng nghe queue `lesson.queue`; nó không được nối vào luồng đặt hàng.

## Cài dependency và chạy consumer

```powershell
npm install
npm run consume
```

Chạy các lệnh trên từ thư mục `apps/scripts/rabbitmq-demo`.

Consumer sẽ giữ terminal mở và chờ message.

## Gửi message bằng producer trong code

Mở terminal thứ hai tại thư mục `apps/scripts/rabbitmq-demo`, sau đó chạy:

```powershell
npm run publish -- "Tin nhan thu nghiem"
```

Producer gửi JSON vào exchange `lesson.direct` bằng routing key `lesson.key`.
Consumer ở terminal thứ nhất sẽ in JSON đó rồi gửi ACK.

Mặc định, cả producer lẫn consumer kết nối tới RabbitMQ local trong
`docker-compose.yml` với tài khoản `shopdemo` và mật khẩu `shopdemo_local`.
Nếu đã đổi credentials, đặt biến `RABBITMQ_URL` trước khi chạy từng lệnh, ví dụ:

```powershell
$env:RABBITMQ_URL = "amqp://<user>:<password>@localhost:5672"
npm run consume
```

Nhấn `Ctrl+C` để dừng consumer.

## Mô phỏng Choreography Saga

Mô phỏng này dùng exchange và queue riêng, chỉ giả lập nghiệp vụ. Nó không ghi
tồn kho vào database và không chạy trong luồng đặt hàng thật.

Mở terminal thứ nhất tại thư mục này và khởi động Inventory Service:

```powershell
npm run choreo:inventory
```

Mở terminal thứ hai tại cùng thư mục và khởi động Order Service:

```powershell
npm run choreo:order -- ORDER-001
```

Order Service phát `OrderCreated`. Inventory Service nhận sự kiện, mô phỏng
giữ hàng, rồi phát `InventoryReserved`. Order Service nhận sự kiện sau và ACK.
Không có bộ điều phối trung tâm: các service phản ứng với sự kiện và tự phát
sự kiện kế tiếp.

Topology của bài demo:

- Exchange `lesson.saga` (direct)
- Routing key `order.created` → queue `lesson.inventory`
- Routing key `inventory.reserved` → queue `lesson.order`

Nhấn `Ctrl+C` trong từng terminal để dừng service demo.
