"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Package, UserRound } from "lucide-react";
import { clearSession, getSessionItem } from "@/services/session-storage";

interface UserInfo {
  id?: string;
  email: string;
  fullName?: string;
  role?: string;
}

export default function ProfilePage() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = getSessionItem("user");
        if (stored) setUser(JSON.parse(stored) as UserInfo);
      } catch {
        clearSession();
      } finally {
        setReady(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (!ready) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-slate-500">
        Đang tải hồ sơ...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Hồ sơ cá nhân</h1>
        <p className="mt-2 text-sm text-slate-500">Đăng nhập để xem thông tin tài khoản.</p>
        <Link
          href="/login?redirect=%2Fprofile"
          className="mt-5 inline-flex rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900">Hồ sơ cá nhân</h1>
      <p className="mt-1 text-sm text-slate-500">Thông tin tài khoản hiện đang đăng nhập.</p>
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <UserRound className="h-6 w-6" />
          </span>
          <div>
            <h2 className="font-semibold text-slate-900">
              {user.fullName || "Chưa cập nhật họ tên"}
            </h2>
            <p className="text-sm text-slate-500">{user.role || "Tài khoản khách hàng"}</p>
          </div>
        </div>
        <dl className="grid gap-4 pt-5 sm:grid-cols-2">
          <div><dt className="text-xs font-medium text-slate-500">Họ và tên</dt><dd className="mt-1 text-sm text-slate-900">{user.fullName || "Chưa cập nhật"}</dd></div>
          <div><dt className="text-xs font-medium text-slate-500">Email</dt><dd className="mt-1 text-sm text-slate-900">{user.email}</dd></div>
        </dl>
      </section>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Link
          href="/orders"
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm font-medium text-slate-700 hover:border-blue-300"
        >
          <Package className="h-5 w-5 text-blue-600" /> Đơn hàng của tôi
        </Link>
      </div>
      <p className="mt-4 text-xs text-slate-400">Thông tin tài khoản được đọc từ phiên đăng nhập hiện tại.</p>
    </div>
  );
}
