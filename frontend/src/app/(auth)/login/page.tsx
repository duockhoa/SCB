'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import Cookies from 'js-cookie';
import { toast } from 'sonner';
import { API_URL } from '@/constants/endpoints';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const HRM_WEB_URL = 'https://hrm.dkpharma.io.vn';

function getCookieOptions(): Cookies.CookieAttributes {
  const domain = process.env.NEXT_PUBLIC_DOMAIN;
  const isLocal =
    !domain ||
    domain === 'localhost' ||
    (typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'));

  return {
    ...(isLocal ? {} : { domain }),
    secure: typeof window !== 'undefined' && window.location.protocol === 'https:',
    sameSite: 'lax',
    path: '/',
    expires: 7,
  };
}

function getSafeRedirectTarget(): string {
  if (typeof window === 'undefined') return '/';
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('redirect') || '/';
  try {
    const dest = new URL(raw, window.location.origin);
    if (dest.origin !== window.location.origin || dest.pathname.startsWith('/login')) {
      return '/';
    }
    return dest.pathname + dest.search + dest.hash;
  } catch {
    return '/';
  }
}

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const submitting = useRef(false);

  useEffect(() => {
    const token = Cookies.get('accessToken');
    if (!token) return;

    fetch(`${API_URL}/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (res.ok) {
          window.location.href = getSafeRedirectTarget();
        }
      })
      .catch(() => {});
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting.current) return;
    setErrorMessage('');

    if (!username.trim() || !password.trim()) {
      setErrorMessage('Vui lòng nhập đầy đủ Tài khoản và Mật khẩu.');
      return;
    }

    try {
      submitting.current = true;
      setIsLoading(true);

      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(body?.message || 'Sai tên đăng nhập hoặc mật khẩu.');
      }

      const payload = body?.data || body;
      const accessToken = payload?.accessToken;

      if (!accessToken) {
        throw new Error('Không nhận được mã xác thực từ máy chủ.');
      }

      const opts = getCookieOptions();
      Cookies.set('accessToken', accessToken, opts);
      Cookies.remove('refreshToken', { path: '/' });

      toast.success('Đăng nhập thành công!');
      window.location.href = getSafeRedirectTarget();
    } catch (error: any) {
      setErrorMessage(error?.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.');
    } finally {
      submitting.current = false;
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-slate-50 p-4 overflow-y-auto">
      <Card className="w-full max-w-[400px] shadow-xl border-slate-200/90 overflow-hidden">
        <CardHeader className="items-center text-center pt-7 pb-4 space-y-2">
          <img
            src="/dkpharmalogo.png"
            alt="DKPharma Logo"
            className="h-12 w-auto object-contain mb-1"
          />
          <CardTitle className="text-lg uppercase">Đăng nhập hệ thống</CardTitle>
          <CardDescription>
            Hệ thống Quản lý Hồ Sơ Công Bố &amp; Giấy Chứng Nhận (SCB)
          </CardDescription>
        </CardHeader>

        <CardContent>
          {errorMessage && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMessage}
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <Label htmlFor="username">Tài khoản</Label>
              <Input
                id="username"
                type="text"
                placeholder="Nhập username hoặc mã nhân viên..."
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoFocus
                disabled={isLoading}
                required
                className="h-10"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label htmlFor="password" className="mb-0">
                  Mật khẩu
                </Label>
                <a
                  href={`${HRM_WEB_URL}/forgot-password`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium text-emerald-600 hover:underline no-underline"
                >
                  Quên mật khẩu?
                </a>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Nhập mật khẩu..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  disabled={isLoading}
                  required
                  className="h-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer border-0 bg-transparent p-1 flex items-center justify-center"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full font-semibold"
              disabled={isLoading || !username || !password}
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              Đăng nhập
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center bg-slate-50/70">
          <p className="text-xs text-slate-500 m-0">
            Chưa có tài khoản?{' '}
            <a
              href={`${HRM_WEB_URL}/register`}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-emerald-600 hover:underline no-underline"
            >
              Đăng ký tại HRM
            </a>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
