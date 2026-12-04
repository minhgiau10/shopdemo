# Lộ trình đọc code ShopDemo

Tài liệu này hướng dẫn đọc project theo luồng chạy, từ giao diện frontend qua API Gateway đến các service và database.

## 1. Nắm sơ đồ chạy của project

Bắt đầu từ [apps/package.json](../apps/package.json): xem script `dev` khởi chạy những ứng dụng nào. Tiếp theo đọc [main.ts của API Gateway](../apps/api-gateway/src/main.ts) để xem API Gateway nhận request và chuyển tiếp đến service nào.

Cấu trúc chính:

- [frontend/user-interface](../frontend/user-interface/): giao diện Next.js.
- [apps/api-gateway](../apps/api-gateway/): nhận request từ frontend và chuyển tiếp đến service.
- [apps/auth-service](../apps/auth-service/): đăng nhập và tài khoản.
- [apps/product-service](../apps/product-service/): sản phẩm.
- [apps/cart-service](../apps/cart-service/): giỏ hàng.
- [apps/inventory-service](../apps/inventory-service/): tồn kho.
- [apps/order-service](../apps/order-service/): đơn hàng.
- [apps/payment-service](../apps/payment-service/): thanh toán.
- [schema Prisma tổng hợp](../apps/prisma/schema.prisma): dùng để generate Prisma Client.

## 2. Luồng xem sản phẩm

Đọc theo thứ tự:

1. [Trang danh sách sản phẩm](../frontend/user-interface/src/app/%28shop%29/page.tsx).
2. [ProductCard.tsx](../frontend/user-interface/src/components/ProductCard.tsx) — thẻ sản phẩm và thao tác thêm vào giỏ.
3. [product.service.ts phía frontend](../frontend/user-interface/src/services/product.service.ts) — frontend gọi API sản phẩm.
4. [main.ts của API Gateway](../apps/api-gateway/src/main.ts) — tìm đoạn xử lý `/products`.
5. [products.controller.ts](../apps/product-service/src/products/products.controller.ts) — nhận request ở Product Service.
6. [products.service.ts](../apps/product-service/src/products/products.service.ts) — xử lý nghiệp vụ sản phẩm.
7. Tìm model `Product` trong [schema Prisma chung](../apps/prisma/schema.prisma).

Mẫu đọc backend: **Controller nhận request → Service xử lý nghiệp vụ → Prisma truy cập database.** DTO mô tả dữ liệu đầu vào hoặc đầu ra của API.

## 3. Luồng đăng nhập và giỏ hàng

Đọc theo thứ tự:

1. [Trang đăng nhập](../frontend/user-interface/src/app/%28auth%29/login/page.tsx) — form đăng nhập.
2. [session-storage.ts](../frontend/user-interface/src/services/session-storage.ts) — lưu và đọc thông tin phiên.
3. [CartContext.tsx](../frontend/user-interface/src/context/CartContext.tsx) — trạng thái và thao tác giỏ hàng trên frontend.
4. [Thư mục auth-service/src/auth](../apps/auth-service/src/auth/) — lần lượt đọc controller, service và DTO.
5. [Thư mục cart-service/src/cart](../apps/cart-service/src/cart/) — lần lượt đọc controller, service và DTO.
6. Tìm model `User` và `Cart` trong [schema Prisma chung](../apps/prisma/schema.prisma).

Theo luồng này để hiểu token được lưu và gửi thế nào, rồi frontend tải và cập nhật giỏ hàng ra sao.

## 4. Luồng đặt hàng, tồn kho và thanh toán

Đọc theo thứ tự:

1. [Trang checkout](../frontend/user-interface/src/app/%28shop%29/checkout/page.tsx) — giao diện checkout.
2. [order.service.ts phía frontend](../frontend/user-interface/src/services/order.service.ts) — frontend gọi API đơn hàng.
3. [Thư mục order-service/src/orders](../apps/order-service/src/orders/) — đọc controller, service và DTO.
4. [Thư mục inventory-service/src/inventory](../apps/inventory-service/src/inventory/) — xem cách kiểm tra và cập nhật tồn kho.
5. [Thư mục payment-service/src/payments](../apps/payment-service/src/payments/) — xem cách xử lý thanh toán.
6. Đọc lại [main.ts của API Gateway](../apps/api-gateway/src/main.ts) để nối các request giữa frontend và service.

Sau khi nắm luồng customer, xem [trang quản lý sản phẩm](../frontend/user-interface/src/app/%28admin%29/admin/products/page.tsx) và [trang quản lý đơn hàng](../frontend/user-interface/src/app/%28admin%29/admin/orders/page.tsx) để hiểu các trang quản trị.

## 5. Dữ liệu và kiểm thử

Đọc [schema Prisma chung](../apps/prisma/schema.prisma) để hiểu các model. Mỗi service vẫn dùng `DATABASE_URL` riêng. Schema chung tập trung định nghĩa model và generate Prisma Client; không chạy `db push` trên toàn schema vì các model thuộc những database riêng.

Sau đó xem một số file kiểm thử:

- [products.service.spec.ts](../apps/product-service/src/products/products.service.spec.ts)
- [cart.service.spec.ts](../apps/cart-service/src/cart/cart.service.spec.ts)
- [orders.service.spec.ts](../apps/order-service/src/orders/orders.service.spec.ts)

Các file này cho ví dụ về đầu vào và kết quả mong đợi của service.

## Thứ tự học gợi ý

**Xem sản phẩm → đăng nhập → giỏ hàng → checkout → đơn hàng và tồn kho → thanh toán → trang admin.**
