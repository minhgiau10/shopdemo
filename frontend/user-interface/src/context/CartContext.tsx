"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/services/api-client";
import { getSessionItem } from "@/services/session-storage";

export interface CartItem {
  productId: string;
  productName: string;
  price: number;
  imageUrl?: string | null;
  quantity: number;
}

export interface CartData {
  items: CartItem[];
  totalItems: number;
  totalAmount: number;
}

interface CartContextType {
  cart: CartData;
  loading: boolean;
  refreshCart: () => Promise<void>;
  addToCart: (item: {
    productId: string;
    productName: string;
    price: number;
    imageUrl?: string;
    quantity?: number;
  }) => Promise<boolean>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartData>({
    items: [],
    totalItems: 0,
    totalAmount: 0,
  });
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const getToken = () => getSessionItem("accessToken");

  const updateCart = (data: CartData) => {
    setCart({
      items: data.items || [],
      totalItems: data.totalItems || 0,
      totalAmount: data.totalAmount || 0,
    });
  };

  const refreshCart = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setCart({ items: [], totalItems: 0, totalAmount: 0 });
      return;
    }

    try {
      setLoading(true);
      const data = await apiRequest<CartData>("/cart", { authenticated: true });
      updateCart(data);
    } catch (error) {
      console.error("Lỗi tải giỏ hàng:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshCart();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshCart]);

  const addToCart = async (item: {
    productId: string;
    productName: string;
    price: number;
    imageUrl?: string;
    quantity?: number;
  }) => {
    const token = getToken();
    if (!token) {
      alert("Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng!");
      router.push("/login");
      return false;
    }

    try {
      const data = await apiRequest<CartData>("/cart/items", {
        method: "POST",
        body: JSON.stringify({
          productId: item.productId,
          productName: item.productName,
          price: item.price,
          imageUrl: item.imageUrl || undefined,
          quantity: item.quantity || 1,
        }),
        authenticated: true,
      });
      updateCart(data);
      return true;
    } catch (error) {
      console.error("Lỗi thêm vào giỏ hàng:", error);
      if (error instanceof Error && error.message.includes("401")) {
        alert("Phiên đăng nhập hết hạn, vui lòng đăng nhập lại!");
        router.push("/login");
      }
      return false;
    }
  };

  const updateQuantity = async (productId: string, quantity: number) => {
    const token = getToken();
    if (!token || quantity < 1) return;

    const data = await apiRequest<CartData>(`/cart/items/${productId}`, {
      method: "PATCH",
      body: JSON.stringify({ quantity }),
      authenticated: true,
    });
    updateCart(data);
  };

  const removeItem = async (productId: string) => {
    const token = getToken();
    if (!token) return;

    const data = await apiRequest<CartData>(`/cart/items/${productId}`, {
      method: "DELETE",
      authenticated: true,
    });
    updateCart(data);
  };

  const clearCart = async () => {
    const token = getToken();
    if (!token) return;

    await apiRequest<CartData>("/cart", {
      method: "DELETE",
      authenticated: true,
    });
    setCart({ items: [], totalItems: 0, totalAmount: 0 });
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        refreshCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart phải được dùng bên trong CartProvider");
  return ctx;
}
