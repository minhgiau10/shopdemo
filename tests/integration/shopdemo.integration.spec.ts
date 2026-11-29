import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';

const API_URL = process.env.API_URL || 'http://localhost:8080';
const api = request(API_URL);

describe('Integration Testing - ShopDemo Microservices', () => {
  const uniqueSuffix = Date.now();
  const testUser = {
    email: `it_user_${uniqueSuffix}@shopdemo.test`,
    password: 'Password123!',
    fullName: 'Integration Test User',
  };

  let accessToken = '';
  let targetProductId = '';
  let targetProductName = '';
  let targetProductPrice = 0;
  let initialAvailableStock = 0;
  let createdOrderId = '';

  beforeAll(async () => {
    const res = await api.get('/products');
    expect(res.status).toBe(200);
  });

  it('IT-01: Ket noi MongoDB va truy xuat danh sach san pham (Product Service)', async () => {
    const res = await api.get('/products');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);

    const firstProduct = res.body[0];
    targetProductId = firstProduct.id || firstProduct._id;
    targetProductName = firstProduct.name;
    targetProductPrice = firstProduct.price;

    expect(targetProductId).toBeTruthy();
  });

  it('IT-02: Dang ky va dang nhap luu tru tren auth_db (Auth Service)', async () => {
    const registerRes = await api.post('/auth/register').send(testUser);
    expect([200, 201]).toContain(registerRes.status);

    const loginRes = await api.post('/auth/login').send({
      email: testUser.email,
      password: testUser.password,
    });

    expect([200, 201]).toContain(loginRes.status);
    accessToken = loginRes.body.accessToken || loginRes.body.access_token;
    expect(accessToken).toBeTruthy();
  });

  it('IT-03: Chan truy cap gio hang khi thieu JWT (Gateway + Cart Service)', async () => {
    const res = await api.get('/cart');
    expect(res.status).toBe(401);
  });

  it('IT-04: Luu, cap nhat va truy xuat du lieu gio hang tren cart_db (Cart Service)', async () => {
    const addRes = await api
      .post('/cart/items')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        productId: targetProductId,
        productName: targetProductName,
        price: targetProductPrice,
        quantity: 1,
      });

    expect([200, 201]).toContain(addRes.status);

    const patchRes = await api
      .patch(`/cart/items/${targetProductId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ quantity: 2 });

    expect(patchRes.status).toBe(200);

    const getRes = await api
      .get('/cart')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(getRes.status).toBe(200);
    const matchedItem = getRes.body.items?.find(
      (item: { productId: string }) => item.productId === targetProductId,
    );
    expect(matchedItem).toBeDefined();
    expect(matchedItem.quantity).toBe(2);
  });

  it('IT-05: Truy xuat ton kho thuc te tu inventory_db (Inventory Service)', async () => {
    const res = await api.get(`/inventory/${targetProductId}`);

    expect(res.status).toBe(200);
    initialAvailableStock =
      res.body.availableQuantity ?? res.body.quantity ?? res.body.stock ?? 0;
    expect(initialAvailableStock).toBeGreaterThanOrEqual(2);
  });

  it('IT-06: Tao don hang thanh cong va tru/giu ton kho (Order + Inventory + Cart)', async () => {
    const orderRes = await api
      .post('/orders')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        items: [
          {
            productId: targetProductId,
            productName: targetProductName,
            price: targetProductPrice,
            quantity: 2,
          },
        ],
        shippingAddress: '180 Cao Lo, Phuong 4, Quan 8, TP.HCM',
        paymentMethod: 'COD',
      });

    expect([200, 201]).toContain(orderRes.status);
    createdOrderId = orderRes.body.id || orderRes.body._id;
    expect(createdOrderId).toBeTruthy();

    const invAfterRes = await api.get(`/inventory/${targetProductId}`);
    expect(invAfterRes.status).toBe(200);
    const afterStock =
      invAfterRes.body.availableQuantity ?? invAfterRes.body.quantity ?? invAfterRes.body.stock;
    expect(afterStock).toBe(initialAvailableStock - 2);
  });

  it('IT-07: Tu choi tao don hang khi dat vuot qua ton kho (Order + Inventory)', async () => {
    const invalidOrderRes = await api
      .post('/orders')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        items: [
          {
            productId: targetProductId,
            productName: targetProductName,
            price: targetProductPrice,
            quantity: initialAvailableStock + 999,
          },
        ],
        shippingAddress: '180 Cao Lo, Phuong 4, Quan 8, TP.HCM',
        paymentMethod: 'COD',
      });

    expect([400, 409, 422]).toContain(invalidOrderRes.status);

    const invCheckRes = await api.get(`/inventory/${targetProductId}`);
    const currentStock =
      invCheckRes.body.availableQuantity ?? invCheckRes.body.quantity ?? invCheckRes.body.stock;
    expect(currentStock).toBe(initialAvailableStock - 2);
  });

it('IT-08: Huy don hang va hoan tra ton kho (Compensating Transaction)', async () => {
    const cancelRes = await api
      .post(`/orders/${createdOrderId}/cancel`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect([200, 201]).toContain(cancelRes.status);

    const invRestoredRes = await api.get(`/inventory/${targetProductId}`);
    const restoredStock =
      invRestoredRes.body.availableQuantity ??
      invRestoredRes.body.quantity ??
      invRestoredRes.body.stock;
    expect(restoredStock).toBe(initialAvailableStock);
  });
});