'use client';

import { useEffect } from 'react';
import { Loader2, ShieldAlert } from 'lucide-react';
import AppSidebar from './AppSidebar';
import AppHeader from './AppHeader';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { user, hasScbAccess, fetchUser } = useAuthStore();

  useEffect(() => {
    if (user === null) {
      fetchUser();
    }
  }, [user, fetchUser]);

  if (hasScbAccess === null) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-3 bg-slate-50">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
        <span className="text-sm text-slate-500">Đang kiểm tra quyền truy cập...</span>
      </div>
    );
  }

  if (hasScbAccess === false) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50 p-4">
        <Card className="max-w-sm w-full p-6 text-center space-y-3 shadow-lg">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-base font-semibold text-slate-900 m-0">Truy cập bị từ chối</h2>
          <p className="text-xs text-slate-500 m-0">
            Bạn không có quyền truy cập ứng dụng này hoặc phiên đăng nhập đã hết hạn.
          </p>
          <Button
            className="w-full"
            onClick={() => {
              const hrmUrl =
                process.env.NEXT_PUBLIC_FRONTEND_ROOT_URL || 'https://hrm.dkpharma.io.vn';
              window.location.href = `${hrmUrl}/login`;
            }}
          >
            Đăng nhập lại
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-[100dvh] bg-slate-50">
      <AppHeader />
      <div className="flex flex-1 min-h-0">
        <AppSidebar />
        <main className="flex-1 bg-slate-50 flex flex-col h-[calc(100dvh-60px)] overflow-hidden min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
