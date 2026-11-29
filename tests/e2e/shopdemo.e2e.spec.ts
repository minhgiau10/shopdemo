import { describe, it, expect } from 'vitest';
import request from 'supertest';

const API_URL = process.env.API_URL || 'http://localhost:8080';
const api = request(API_URL);

describe('End-to-End Testing - ShopDemo Full Purchase Flow', () => {
  const uniqueSuffix = Date.now();
  const customer = {
    email: `e2e_customer_${uniqueSuffix}@shopdemo.test`,
    password: 'Password123!',
    fullName: 'E2E Test Customer',
  };

  let accessToken = '';
  let productId = '';
  let productName = '';
  let productPrice = 0;
  let initialStock = 0;
  let orderId = '';

  it('E2E-01: Dang ky tai khoan moi va dang nhap nhan JWT', async () => {
    const regRes = await api.post('/auth/register').send(customer);
    expect([200, 201]).toContain(regRes.status);

    const loginRes = await api.post('/auth/login').send({
      email: customer.email,
      password: customer.password,
    });

    expect([200, 201]).toContain(loginRes.status);
    accessToken = loginRes.body.accessToken || loginRes.body.access_token;
    expect(accessToken).toBeTruthy();
  });

  it('E2E-02: Xem danh sach san pham va chi tiet san pham', async () => {
    const listRes = await api.get('/products');
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body)).toBe(true);
    expect(listRes.body.length).toBeGreaterThan(0);

    const firstProduct = listRes.body[0];
    productId = firstProduct.id || firstProduct._id;
    productName = firstProduct.name;
    productPrice = firstProduct.price;

    const detailRes = await api.get(`/products/${productId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.id || detailRes.body._id).toBe(productId);
    expect(detailRes.body.name).toBe(productName);
  });

  it('E2E-03: Quan ly gio hang (Them san pham, cap nhat so luong, xem gio hang)', async () => {
    const addRes = await api
      .post('/cart/items')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        productId,
        productName,
        price: productPrice,
        quantity: 1,
      });
    expect([200, 201]).toContain(addRes.status);

    const updateRes = await api
      .patch(`/cart/items/${productId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ quantity: 2 });
    expect(updateRes.status).toBe(200);

    const cartRes = await api
      .get('/cart')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(cartRes.status).toBe(200);

    const item = cartRes.body.items?.find(
      (i: { productId: string }) => i.productId === productId,
    );
    expect(item).toBeDefined();
    expect(item.quantity).toBe(2);
  });

  it('E2E-04: Dat hang COD tu gio hang va tao don hang trang thai PENDING', async () => {
    const invBeforeRes = await api.get(`/inventory/${productId}`);
    expect(invBeforeRes.status).toBe(200);
    initialStock =
      invBeforeRes.body.availableQuantity ??
      invBeforeRes.body.quantity ??
      invBeforeRes.body.stock ??
      0;
    expect(initialStock).toBeGreaterThanOrEqual(2);

    const orderRes = await api
      .post('/orders')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        items: [
          {
            productId,
            productName,
            price: productPrice,
            quantity: 2,
          },
        ],
        shippingAddress: '180 Cao Lo, Phuong 4, Quan 8, TP.HCM',
        paymentMethod: 'COD',
      });

    expect([200, 201]).toContain(orderRes.status);
    orderId = orderRes.body.id || orderRes.body._id;
    expect(orderId).toBeTruthy();
    expect(orderRes.body.status).toBe('PENDING');
  });

  it('E2E-05: Kiem tra cap nhat ton kho sau khi dat hang', async () => {
    const invAfterRes = await api.get(`/inventory/${productId}`);
    expect(invAfterRes.status).toBe(200);

    const currentStock =
      invAfterRes.body.availableQuantity ??
      invAfterRes.body.quantity ??
      invAfterRes.body.stock;
    expect(currentStock).toBe(initialStock - 2);
  });

  it('E2E-06: Theo doi don hang cua toi va xac nhan trang thai don hang', async () => {
    const myOrdersRes = await api
      .get('/orders/my-orders')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(myOrdersRes.status).toBe(200);
    expect(Array.isArray(myOrdersRes.body)).toBe(true);

    const foundOrder = myOrdersRes.body.find(
      (o: { id?: string; _id?: string }) => (o.id || o._id) === orderId,
    );
    expect(foundOrder).toBeDefined();
    expect(foundOrder.status).toBe('PENDING');

    const confirmRes = await api
      .post(`/orders/${orderId}/confirm`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect([200, 201]).toContain(confirmRes.status);
    expect(confirmRes.body.status).toBe('CONFIRMED');

    const detailAfterRes = await api.get(`/orders/${orderId}`);
    expect(detailAfterRes.status).toBe(200);
    expect(detailAfterRes.body.status).toBe('CONFIRMED');
  });
});