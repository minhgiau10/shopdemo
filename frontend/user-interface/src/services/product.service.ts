import type { Product } from "@/types/product";
import { apiRequest } from "@/services/api-client";

export type CreateProductPayload = Omit<Product, "id" | "isActive" | "createdAt" | "updatedAt">;

export const productApi = {
  getAll: () => apiRequest<Product[]>("/products"),

  create: (payload: CreateProductPayload) =>
    apiRequest<Product>("/products", {
      method: "POST",
      body: JSON.stringify(payload),
      authenticated: true,
    }),

  update: (productId: string, payload: Partial<CreateProductPayload>) =>
    apiRequest<Product>(`/products/${productId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
      authenticated: true,
    }),

  remove: (productId: string) =>
    apiRequest<Product>(`/products/${productId}`, {
      method: "DELETE",
      authenticated: true,
    }),
};
