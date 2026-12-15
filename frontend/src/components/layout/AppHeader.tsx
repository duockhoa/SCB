'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Cookies from 'js-cookie';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  Search,
  X,
  LogOut,
  User as UserIcon,
  Settings,
  LayoutGrid,
  ChevronDown,
} from 'lucide-react';
import { useUiStore } from '@/store/uiStore';
import { useAuthStore } from '@/store/authStore';
import HeaderSearch from '@/components/common/HeaderSearch';
import HeaderNotification from '@/components/common/HeaderNotification';
import { Input } from '@/components/ui/input';

export default function AppHeader() {
  const { sidebarCollapsed, toggleSidebar, toggleMobileMenu, globalSearch, setGlobalSearch } =
    useUiStore();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const { user, logout, fetchUser } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  const pageTitle = pathname.startsWith('/giay-chung-nhan')
    ? 'Giấy chứng nhận'
    : pathname.startsWith('/ho-so')
      ? 'Hồ Sơ Công Bố'
      : pathname.startsWith('/cong-ty')
        ? 'Quản lý Công ty'
        : pathname.startsWith('/settings')
          ? 'Cài đặt hệ thống'
          : 'Hệ thống SCB';

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const handleLogout = () => {
    const domain = process.env.NEXT_PUBLIC_DOMAIN;
    const isLocal = !domain || domain === 'localhost';
    const authUrl = process.env.NEXT_PUBLIC_FRONTEND_ROOT_URL || 'https://hrm.dkpharma.io.vn';

    logout();
    const removeOpts = isLocal ? { path: '/' } : { domain, path: '/' };
    Cookies.remove('accessToken', removeOpts);
    Cookies.remove('refreshToken', removeOpts);
    Cookies.remove('id', removeOpts);
    window.location.href = `${authUrl}/login`;
  };

  return (
    <>
      <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-3 sm:px-4 backdrop-blur-xs">
        {/* Trái: Toggle + Logo + Tên hệ thống */}
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Mobile toggle */}
          <button
            type="button"
            aria-label="Mở menu"
            onClick={toggleMobileMenu}
            className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors border-0 bg-transparent cursor-pointer shrink-0"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Desktop toggle */}
          <button
            type="button"
            aria-label="Thu gọn menu"
            onClick={toggleSidebar}
            className="hidden md:inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors border-0 bg-transparent cursor-pointer shrink-0"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-[18px] w-[18px]" />
            ) : (
              <PanelLeftClose className="h-[18px] w-[18px]" />
            )}
          </button>

          <img
            src="/dkpharmalogo.png"
            alt="DKPharma Logo"
            className="h-7 sm:h-8 w-auto max-w-[110px] sm:max-w-[130px] object-contain shrink-0"
          />

          <div className="hidden md:flex items-center gap-2">
            <span className="h-5 w-px bg-slate-200" />
            <h1 className="text-base font-semibold tracking-tight text-slate-900 m-0 whitespace-nowrap">
              {pageTitle}
            </h1>
          </div>
        </div>

        {/* Phải: Search, Notification, User Dropdown */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            aria-label="Tìm kiếm"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 border-0 bg-transparent cursor-pointer"
          >
            {mobileSearchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </button>

          <HeaderSearch />
          <HeaderNotification />

          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                className="flex items-center gap-2 rounded-full border border-slate-200/70 bg-white p-1 pr-2.5 hover:bg-slate-50 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              >
                <img
                  src={
                    user?.avatar ||
                    `https://api.dicebear.com/7.x/notionists/svg?seed=${user?.username || 'Admin'}`
                  }
                  alt={user?.name || 'User'}
                  className="h-7 w-7 rounded-full object-cover bg-slate-100 border border-slate-200"
                />
                <div className="hidden md:flex flex-col items-start text-left leading-tight">
                  {user ? (
                    <>
                      <span className="text-xs font-semibold text-slate-800 max-w-[180px] truncate">
                        {user.name}
                      </span>
                      <span
                        className="text-[11px] text-slate-500 max-w-[210px] truncate"
                        title={user.roleName || user.department || user.username}
                      >
                        {user.roleName || user.department || user.username}
                      </span>
                    </>
                  ) : (
                    <span className="h-3.5 w-20 rounded bg-slate-200 animate-pulse" />
                  )}
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden md:block" />
              </button>
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={6}
                className="z-50 min-w-[200px] rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg text-sm"
              >
                {user && (
                  <div className="px-2.5 py-2 border-b border-slate-100 mb-1">
                    <div className="text-xs font-semibold text-slate-900">{user.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {[user.position, user.department].filter(Boolean).join(' • ') || user.username}
                    </div>
                  </div>
                )}

                <DropdownMenu.Item
                  onSelect={() => router.push('/settings')}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 outline-none cursor-pointer hover:bg-slate-100 hover:text-slate-900"
                >
                  <Settings className="h-3.5 w-3.5 text-slate-400" />
                  Cài đặt hệ thống
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={() => router.push('/profile')}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 outline-none cursor-pointer hover:bg-slate-100 hover:text-slate-900"
                >
                  <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                  Hồ sơ cá nhân
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={() => {
                    window.location.href =
                      process.env.NEXT_PUBLIC_FRONTEND_ROOT_URL || 'https://hrm.dkpharma.io.vn';
                  }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 outline-none cursor-pointer hover:bg-slate-100 hover:text-slate-900"
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-slate-400" />
                  Tất cả ứng dụng
                </DropdownMenu.Item>

                <DropdownMenu.Separator className="my-1 h-px bg-slate-100" />

                <DropdownMenu.Item
                  onSelect={handleLogout}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-red-600 outline-none cursor-pointer hover:bg-red-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Đăng xuất
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </header>

      {mobileSearchOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-3 py-2 sticky top-[60px] z-10 shadow-xs">
          <Input
            placeholder="Tìm kiếm mã, tên sản phẩm, công ty..."
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            autoFocus
          />
        </div>
      )}
    </>
  );
}
