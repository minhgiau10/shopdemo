# Thử Choreography Saga trong ShopDemo

## Phạm vi

Chế độ này là luồng thử riêng cho bước **tạo đơn và giữ kho**. Chế độ mặc định
`orchestration` vẫn gọi Inventory Service qua HTTP như trước. Chế độ
`choreography` dùng RabbitMQ events. Duyệt/xuất kho và hủy đơn vẫn dùng HTTP để
giữ bài thử gọn.

Luồng Choreography:

1. Order Service tạo đơn ở trạng thái `RESERVING_STOCK` và phát `OrderCreated`.
2. Inventory Service nhận sự kiện, gọi logic giữ kho hiện có.
3. Inventory phát `InventoryReserved` hoặc `InventoryReservationFailed`.
4. Order Service nhận kết quả, chuyển đơn sang `PENDING` hoặc `CANCELLED`, rồi
   ACK sự kiện.

RabbitMQ dùng exchange direct `shopdemo.saga.events`:

| Routing key | Queue nhận | Sự kiện |
| --- | --- | --- |
| `order.created` | `shopdemo.inventory.order-created` | `OrderCreated` |
| `inventory.reserved` | `shopdemo.order.inventory-result` | Giữ kho thành công |
| `inventory.reserve-failed` | `shopdemo.order.inventory-result` | Giữ kho thất bại |

Không có bộ điều phối Saga trung tâm. Mỗi service tiêu thụ sự kiện của mình rồi
phát sự kiện kết quả. Inventory dùng `orderId` làm khóa idempotency thông qua
logic `reserveStock` hiện có.

## Chạy thử từ source

`docker-compose.yml` hiện chạy các image đã build sẵn. Để thử code source mới,
chạy RabbitMQ bằng Docker rồi chạy các service bằng npm:

```powershell
cd C:\Users\asus\Desktop\DACN\shopdemo
docker compose up -d rabbitmq
cd apps
$env:RABBITMQ_URL = "amqp://shopdemo:shopdemo_local@localhost:5672"
npm run dev
```

Giá trị ban đầu mặc định là `orchestration`. Trên trang **Quản lý đơn hàng**,
admin có thể bật/tắt công tắc **Choreography Saga** ngay khi hệ thống đang chạy.
Đổi chế độ chỉ ảnh hưởng đến đơn mới; các đơn đã tạo tiếp tục theo trạng thái
của chúng. Khi bật, đơn mới ban đầu hiện **Đang giữ hàng**. Làm mới trang đơn
hàng để xem kết quả: `PENDING` khi giữ kho thành công hoặc `CANCELLED` nếu không
giữ được hàng. Admin chỉ duyệt đơn sau khi trạng thái thành `PENDING`.

Hai service kết nối RabbitMQ khi khởi động để sẵn sàng cho việc bật chế độ.
Vì vậy RabbitMQ phải chạy trước `npm run dev`, kể cả khi công tắc đang tắt.
Trạng thái công tắc lưu trong bộ nhớ của Order Service và trở về giá trị ban
đầu sau khi service khởi động lại. Có thể đặt giá trị ban đầu bằng biến môi
trường:

```powershell
$env:SAGA_MODE = "orchestration"
```

Đặt `SAGA_MODE=choreography` để service khởi động ở chế độ bật. Không đặt biến
này thì mặc định là Orchestration.

## Giới hạn của bài thử

- Chỉ bước tạo đơn/giữ kho chuyển sang sự kiện; xác nhận, xuất kho và hủy vẫn
  gọi Inventory Service đồng bộ qua HTTP.
- Checkout không gọi Payment Service cho đơn Choreography ở bước thử này. Vì
  phương thức hiện dùng là COD nên không có giao dịch cần thu ngay; bản thử
  cũng chưa tạo payment record sau khi giữ kho thành công.
- Đây là luồng học tập cơ bản, chưa có Transactional Outbox, Dead Letter Queue,
  retry policy hoặc tự kết nối lại broker. Không dùng chế độ thử này cho đơn
  hàng thật khi chưa bổ sung các cơ chế đó.
- Nếu service dừng giữa lúc xử lý một message, message chưa ACK có thể được
  RabbitMQ giao lại; xử lý lặp cần tiếp tục giữ tính idempotent.
