import { ImportStockPayload, InventoryStock } from "@/types/inventory";
import { apiRequest } from "@/services/api-client";

export const inventoryApi = {
  async getAllStocks(): Promise<InventoryStock[]> {
    return apiRequest<InventoryStock[]>("/inventory", { authenticated: true });
  },

  async getStockByProduct(productId: string): Promise<InventoryStock | null> {
    try {
      return await apiRequest<InventoryStock>(`/inventory/${productId}`);
    } catch {
      return null;
    }
  },

  async importStock(payload: ImportStockPayload): Promise<InventoryStock> {
    return apiRequest<InventoryStock>("/inventory/import", {
      method: "POST",
      body: JSON.stringify(payload),
      authenticated: true,
    });
  },
};
