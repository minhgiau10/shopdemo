"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PackageSearch, RefreshCw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { orderApi } from "@/services/order.service";
import type { Order } from "@/types/order";

const statusLabels: Record<string, string> = {
  RESERVING_STOCK: "Đang giữ hàng",
  PENDING: "Chờ xử lý",
  CONFIRMED: "Đã xác nhận",
  SHIPPING: "Đang giao",
  COMPLETED: "Hoàn tất",
  CANCELLED: "Đã hủy",
};

const statusStyles: Record<string, string> = {
  RESERVING_STOCK: "bg-indigo-50 text-indigo-700",
  PENDING: "bg-amber-50 text-amber-700",
  CONFIRMED: "bg-blue-50 text-blue-700",
  SHIPPING: "bg-violet-50 text-violet-700",
  COMPLETED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-red-50 text-red-700",
};

function money(amount: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amount);
}

export default function OrdersPage() {
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setOrders(await orderApi.getMyOrders());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải đơn hàng");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadOrders();
    }, 0);
    const payment = searchParams.get("payment");
    if (payment === "success") toast.success("Thanh toán thành công");
    if (payment === "failed") toast.error("Thanh toán chưa thành công");
    return () => window.clearTimeout(timer);
  }, [loadOrders, searchParams]);

  const cancelOrder = async (orderId: string) => {
    if (!confirm("Bạn có chắc muốn hủy đơn hàng này?")) return;
    setCancellingId(orderId);
    try {
      await orderApi.cancelOrder(orderId);
      toast.success("Đã hủy đơn hàng");
      await loadOrders();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể hủy đơn hàng");
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Đơn hàng của tôi</h1>
          <p className="mt-1 text-sm text-slate-500">Theo dõi trạng thái và thông tin các đơn đã đặt.</p>
        </div>
        <button
          type="button"
          onClick={() => void loadOrders()}
          className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" /> Làm mới
        </button>
      </div>

      {loading ? <p className="py-12 text-center text-sm text-slate-500">Đang tải đơn hàng...</p> : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          <p>{error}. Hãy đăng nhập lại nếu phiên đăng nhập đã hết hạn.</p>
          <Link
            className="mt-3 inline-block font-semibold underline"
            href="/login?redirect=%2Forders"
          >
            Đăng nhập
          </Link>
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
          <PackageSearch className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-4 font-semibold text-slate-800">Bạn chưa có đơn hàng nào</h2>
          <Link
            href="/products"
            className="mt-5 inline-flex rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Khám phá sản phẩm
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article key={order.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <p className="font-mono text-sm font-semibold text-slate-800">
                    Đơn #{order.id.slice(-8).toUpperCase()}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {new Date(order.createdAt).toLocaleString("vi-VN")}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    statusStyles[order.status] ?? "bg-slate-100 text-slate-700"
                  }`}
                >
                  {statusLabels[order.status] ?? order.status}
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {order.items?.map((item) => (
                  <div key={item.id} className="flex justify-between gap-4 py-3 text-sm">
                    <span className="text-slate-700">
                      {item.productName}{" "}
                      <span className="text-slate-400">× {item.quantity}</span>
                    </span>
                    <span className="shrink-0 font-medium text-slate-800">{money(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-end justify-between gap-4 border-t border-slate-100 pt-4">
                <div className="text-xs text-slate-500">
                  <p>Giao đến: {order.shippingAddress}</p>
                  <p className="mt-1">Thanh toán: {order.paymentMethod}</p>
                </div>
                <div className="flex items-center gap-4">
                  <p className="text-sm font-bold text-blue-700">
                    Tổng: {money(order.totalAmount)}
                  </p>
                  {order.status === "PENDING" && (
                    <button
                      type="button"
                      disabled={cancellingId === order.id}
                      onClick={() => void cancelOrder(order.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" />
                      {cancellingId === order.id ? "Đang hủy..." : "Hủy đơn"}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
