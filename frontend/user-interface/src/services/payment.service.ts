import { CreatePaymentPayload, Payment } from "@/types/payment";
import { apiRequest } from "@/services/api-client";

export const paymentApi = {
  async createPayment(payload: CreatePaymentPayload): Promise<Payment> {
    return apiRequest<Payment>("/payments", {
      method: "POST",
      body: JSON.stringify(payload),
      authenticated: true,
    });
  },

  async getAllPayments(): Promise<Payment[]> {
    return apiRequest<Payment[]>("/payments", { authenticated: true });
  },

  async getPaymentByOrder(orderId: string): Promise<Payment | null> {
    try {
      return await apiRequest<Payment>(`/payments/order/${orderId}`, { authenticated: true });
    } catch {
      return null;
    }
  },
};
