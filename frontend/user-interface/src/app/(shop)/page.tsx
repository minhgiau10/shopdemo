"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Loader2, PackageOpen } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { productApi } from "@/services/product.service";
import type { Product } from "@/types/product";

const MAX_FEATURED_PRODUCTS = 4;

type ProductLoadStatus = "loading" | "error" | "success";

function ProductList({
  status,
  products,
}: {
  status: ProductLoadStatus;
  products: Product[];
}) {
  if (status === "loading") {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <p className="mt-3 text-sm">Đang tải sản phẩm...</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center text-sm text-red-700">
        Không tải được danh sách sản phẩm. Vui lòng thử lại sau.
      </div>
    );
  }

  if (products.length === 0) {
    return (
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
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [status, setStatus] = useState<ProductLoadStatus>("loading");

  useEffect(() => {
    let isPageOpen = true;

    async function loadFeaturedProducts() {
      try {
        const allProducts = await productApi.getAll();
        const featuredProducts = allProducts
          .filter((product) => product.isActive !== false)
          .slice(0, MAX_FEATURED_PRODUCTS);

        if (!isPageOpen) return;

        setProducts(featuredProducts);
        setStatus("success");
      } catch (error) {
        console.error("Không thể tải sản phẩm nổi bật:", error);

        if (isPageOpen) {
          setStatus("error");
        }
      }
    }

    void loadFeaturedProducts();

    // Đánh dấu trang đã đóng để không cập nhật state sau khi rời trang.
    return () => {
      isPageOpen = false;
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

        <ProductList status={status} products={products} />
      </section>
    </div>
  );
}
