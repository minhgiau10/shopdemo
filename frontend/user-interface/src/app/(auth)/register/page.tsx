"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { setRememberSession, setSessionItem } from "@/services/session-storage";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type RegisterResponse = {
  accessToken?: string;
  user?: {
    fullName?: string;
    email: string;
    role: string;
  };
  message?: string | string[];
};

type InputFieldProps = {
  label: string;
  icon: React.ReactNode;
  type?: string;
  value: string;
  placeholder: string;
  disabled: boolean;
  onChange: (value: string) => void;
  minLength?: number;
  required?: boolean;
  rightElement?: React.ReactNode;
};

function InputField({
  label,
  icon,
  type = "text",
  value,
  placeholder,
  disabled,
  onChange,
  minLength,
  required = true,
  rightElement,
}: InputFieldProps) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
        {label}
      </label>

      <div className="relative">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
          {icon}
        </span>

        <input
          type={type}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          minLength={minLength}
          onChange={(event) => onChange(event.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
        />

        {rightElement}
      </div>
    </div>
  );
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect") || "/";

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");

    const fullName = form.fullName.trim();
    const email = form.email.trim();

    if (!fullName || !email || !form.password) {
      setErrorMessage("Vui lòng điền đầy đủ thông tin.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setErrorMessage("Mật khẩu xác nhận không khớp.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          password: form.password,
        }),
      });

      const data: RegisterResponse = await response.json();

      if (!response.ok) {
        const message = Array.isArray(data.message)
          ? data.message[0]
          : data.message || "Đăng ký thất bại. Vui lòng thử lại.";

        setErrorMessage(message);
        return;
      }

      if (data.accessToken && data.user) {
        setSessionItem("accessToken", data.accessToken);
        setSessionItem("user", JSON.stringify(data.user));
        setSessionItem("userRole", data.user.role);
        setRememberSession(false);

        toast.success(
          `Đăng ký thành công! Chào mừng ${data.user.fullName || data.user.email}`,
        );

        router.push(redirectUrl);
      } else {
        toast.success("Đăng ký tài khoản thành công! Vui lòng đăng nhập.");

        const loginUrl =
          redirectUrl === "/"
            ? "/login"
            : `/login?redirect=${encodeURIComponent(redirectUrl)}`;

        router.push(loginUrl);
      }

      router.refresh();
    } catch (error) {
      console.error("Register error:", error);
      setErrorMessage(
        "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại API Gateway.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const passwordVisibilityButton = (
    <button
      type="button"
      onClick={() => setShowPassword((visible) => !visible)}
      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
    >
      {showPassword ? (
        <EyeOff className="h-4 w-4" />
      ) : (
        <Eye className="h-4 w-4" />
      )}
    </button>
  );

  return (
    <div>
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Tạo tài khoản mới
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Đăng ký thành viên để nhận ưu đãi và mua hàng
        </p>
      </div>

      {errorMessage && (
        <div className="mb-4 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <InputField
          label="Họ và tên"
          icon={<User className="h-4 w-4" />}
          value={form.fullName}
          placeholder="Nguyễn Văn A"
          disabled={isLoading}
          onChange={(value) => updateField("fullName", value)}
        />

        <InputField
          label="Email"
          icon={<Mail className="h-4 w-4" />}
          type="email"
          value={form.email}
          placeholder="name@example.com"
          disabled={isLoading}
          onChange={(value) => {
            updateField("email", value);
          }}
        />

        <InputField
          label="Mật khẩu"
          icon={<Lock className="h-4 w-4" />}
          type={showPassword ? "text" : "password"}
          value={form.password}
          placeholder="Tối thiểu 8 ký tự"
          minLength={8}
          disabled={isLoading}
          onChange={(value) => updateField("password", value)}
          rightElement={passwordVisibilityButton}
        />

        <InputField
          label="Xác nhận mật khẩu"
          icon={<Lock className="h-4 w-4" />}
          type={showPassword ? "text" : "password"}
          value={form.confirmPassword}
          placeholder="Nhập lại mật khẩu"
          disabled={isLoading}
          onChange={(value) => updateField("confirmPassword", value)}
        />

        <button
          type="submit"
          disabled={isLoading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang tạo tài khoản...
            </>
          ) : (
            <>
              Đăng ký tài khoản
              <ArrowRight className="h-4 w-4 " />
            </>
          )}
        </button>
      </form>

      <div className="mt-6 text-center text-xs text-slate-500">
        Đã có tài khoản?{" "}
        <Link
          href={
            redirectUrl === "/"
              ? "/login"
              : `/login?redirect=${encodeURIComponent(redirectUrl)}`
          }
          className="font-semibold text-blue-600 hover:underline"
        >
          Đăng nhập
        </Link>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-slate-400">
          Đang tải form...
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
