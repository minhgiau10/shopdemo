# Lộ trình đọc code ShopDemo

Tài liệu này hướng dẫn đọc project theo luồng chạy, từ giao diện frontend qua API Gateway đến các service và database.

## 1. Nắm sơ đồ chạy của project

Bắt đầu từ [apps/package.json](../apps/package.json): xem script `dev` khởi chạy những ứng dụng nào. Tiếp theo đọc [main.ts của API Gateway](../apps/api-gateway/src/main.ts) để xem API Gateway nhận request và chuyển tiếp đến service nào.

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

## Thứ tự học gợi ý

**Xem sản phẩm → đăng nhập → giỏ hàng → checkout → đơn hàng và tồn kho → thanh toán → trang admin.**
