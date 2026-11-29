import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';

const API_URL = process.env.API_URL || 'http://localhost:8080';
const api = request(API_URL);

describe('Service Communication Testing - HTTP REST & Error Handling', () => {
  const uniqueSuffix = Date.now();
  const testUser = {
    email: `sc_user_${uniqueSuffix}@shopdemo.test`,
    password: 'Password123!',
    fullName: 'Service Comm Test User',
  };

  let accessToken = '';
  let targetProductId = '';
  let targetProductName = '';
  let targetProductPrice = 0;
  let availableStock = 0;

  beforeAll(async () => {
    const prodRes = await api.get('/products');
    expect(prodRes.status).toBe(200);
    const firstProduct = prodRes.body[0];
    targetProductId = firstProduct.id || firstProduct._id;
    targetProductName = firstProduct.name;
    targetProductPrice = firstProduct.price;

    await api.post('/auth/register').send(testUser);
    const loginRes = await api.post('/auth/login').send({
      email: testUser.email,
      password: testUser.password,
    });
    accessToken = loginRes.body.accessToken || loginRes.body.access_token;

    const invRes = await api.get(`/inventory/${targetProductId}`);
    availableStock =
      invRes.body.availableQuantity ?? invRes.body.quantity ?? invRes.body.stock ?? 0;
  });

  it('SC-01: Dinh tuyen HTTP REST tu API Gateway den Product Service', async () => {
    const res = await api.get(`/products/${targetProductId}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/json');
    expect(res.body.id || res.body._id).toBe(targetProductId);
    expect(res.body.name).toBe(targetProductName);
  });

  it('SC-02: Chuyen tiep JWT header qua API Gateway den Cart Service', async () => {
    const res = await api
      .get('/cart')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('items');
  });

  it('SC-03: Giao tiep dong bo Order Service -> Inventory Service (Tao va xac nhan don)', async () => {
    const orderRes = await api
      .post('/orders')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        items: [
          {
            productId: targetProductId,
            productName: targetProductName,
            price: targetProductPrice,
            quantity: 1,
          },
        ],
        shippingAddress: '180 Cao Lo, Quan 8, TP.HCM',
        paymentMethod: 'COD',
      });

    expect([200, 201]).toContain(orderRes.status);
    const orderId = orderRes.body.id || orderRes.body._id;
    expect(orderId).toBeTruthy();

    const confirmRes = await api
      .post(`/orders/${orderId}/confirm`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect([200, 201]).toContain(confirmRes.status);
    expect(confirmRes.body.status).toBe('CONFIRMED');
  });

  it('SC-04: Xu ly loi tu dich vu duoc goi (Inventory tu choi do vuot ton kho -> Order bao loi)', async () => {
    const res = await api
      .post('/orders')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        items: [
          {
            productId: targetProductId,
            productName: targetProductName,
            price: targetProductPrice,
            quantity: availableStock + 500,
          },
        ],
        shippingAddress: '180 Cao Lo, Quan 8, TP.HCM',
        paymentMethod: 'COD',
      });

    expect([400, 409, 422]).toContain(res.status);
    expect(res.body).toHaveProperty('message');
  });

  it('SC-05: Chuyen tiep chinh xac ma loi 404 tu dich vu dich qua API Gateway', async () => {
    const fakeObjectId = '000000000000000000000000';
    const res = await api.get(`/products/${fakeObjectId}`);

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('message');
  });
});