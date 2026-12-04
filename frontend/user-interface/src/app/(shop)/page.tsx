"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Loader2, PackageOpen } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { productApi } from "@/services/product.service";
import type { Product } from "@/types/product";

// Hiển thị banner giới thiệu cửa hàng.
// Gọi API lấy danh sách sản phẩm.
// Lọc sản phẩm đang hoạt động.
// Lấy tối đa 4 sản phẩm để hiển thị nổi bật.
// Xử lý các trạng thái: đang tải, lỗi API, không có sản phẩm và tải thành công.

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    productApi
      .getAll()
      .then((data) => {
        if (active)
          setProducts(
            data.filter((product) => product.isActive !== false).slice(0, 4),
          );
      })
      .catch((requestError) => {
        console.error("Không thể tải sản phẩm nổi bật:", requestError);
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <section className="mb-12 rounded-2xl bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 p-8 text-white shadow-lg md:p-12">
        <div className="max-w-xl">
          <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur-md">
            Thiết bị công nghệ chính hãng
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl">
            Nâng tầm không gian làm việc của bạn.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-200 sm:text-base">
            Cung cấp linh kiện, gaming gear và thiết bị công nghệ chính hãng với
            chế độ bảo hành uy tín.
          </p>
          <Link
            href="/products"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-100"
          >
            <span>Khám phá sản phẩm</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section>
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Sản phẩm nổi bật
            </h2>
            <p className="text-sm text-slate-500">
              Các sản phẩm đang sẵn hàng tại kho
            </p>
          </div>
          <Link
            href="/products"
            className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            <span>Tất cả</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <p className="mt-3 text-sm">Đang tải sản phẩm...</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center text-sm text-red-700">
            Không tải được danh sách sản phẩm. Vui lòng kiểm tra API Gateway.
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center">
            <PackageOpen className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">
              Chưa có sản phẩm nào được đăng bán.
            </p>
            <Link
              href="/products"
              className="mt-4 inline-flex text-sm font-semibold text-blue-600"
            >
              Xem danh sách sản phẩm
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
