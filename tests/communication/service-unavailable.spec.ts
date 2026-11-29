import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';

const API_URL = process.env.API_URL || 'http://localhost:8080';
const api = request(API_URL);

describe('Service Communication Testing - Service Unavailable & Fault Isolation', () => {
  const uniqueSuffix = Date.now();
  const testUser = {
    email: `sc_down_${uniqueSuffix}@shopdemo.test`,
    password: 'Password123!',
    fullName: 'Fault Isolation User',
  };

  let accessToken = '';
  let targetProductId = '';
  let targetProductName = '';
  let targetProductPrice = 0;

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
  });

  it('SC-06: API Gateway xu ly an toan khi Inventory Service (3004) ngung hoat dong', async () => {
    const res = await api.get(`/inventory/${targetProductId}`);

    expect([500, 502, 503, 504]).toContain(res.status);
  });

  it('SC-07: Order Service xu ly loi ket noi khi goi Inventory Service dang tat', async () => {
    const res = await api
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

    expect([400, 500, 502, 503, 504]).toContain(res.status);
    expect(res.body).toHaveProperty('message');
  });

  it('SC-08: Co lap loi (Fault Isolation) - Product va Auth Service van hoat dong binh thuong', async () => {
    const prodRes = await api.get('/products');
    expect(prodRes.status).toBe(200);
    expect(Array.isArray(prodRes.body)).toBe(true);

    const cartRes = await api
      .get('/cart')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(cartRes.status).toBe(200);
  });
});