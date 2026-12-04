import { CreateOrderPayload, Order } from "@/types/order";
import { apiRequest } from "@/services/api-client";

export const orderApi = {
  async createOrder(payload: CreateOrderPayload): Promise<Order> {
    return apiRequest<Order>("/orders", {
      method: "POST",
      body: JSON.stringify(payload),
      authenticated: true,
    });
  },

  async getMyOrders(): Promise<Order[]> {
    return apiRequest<Order[]>("/orders/my-orders", { authenticated: true });
  },

  async getAllOrders(): Promise<Order[]> {
    return apiRequest<Order[]>("/orders", { authenticated: true });
  },

  async confirmOrder(orderId: string): Promise<Order> {
    return apiRequest<Order>(`/orders/${orderId}/confirm`, {
      method: "POST",
      authenticated: true,
    });
  },

  async cancelOrder(orderId: string): Promise<Order> {
    return apiRequest<Order>(`/orders/${orderId}/cancel`, {
      method: "POST",
      authenticated: true,
    });
  },
};
