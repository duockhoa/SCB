'use client';

import { useRouter, usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  ShieldCheck,
  Building2,
  Settings,
} from 'lucide-react';
import { useUiStore } from '@/store/uiStore';
import { usePermissions } from '@/hooks/usePermissions';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface NavItem {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export default function AppSidebar() {
  const { sidebarCollapsed, mobileMenuOpen, setMobileMenuOpen, setGlobalSearch } = useUiStore();
  const router = useRouter();
  const pathname = usePathname();
  const {
    canView,
    canCongTyView,
    canConfigEmail,
    canViewSystemLogs,
    canViewDanhMuc,
    canGcnView,
    canGcnCoSoView,
    canGcnLoaiView,
    canGcnCoQuanView,
    isDeveloper,
    isAdmin,
  } = usePermissions();

  const navItems: NavItem[] = [
    { key: '/', label: 'Dashboard', icon: LayoutDashboard },
    ...(canView ? [{ key: '/ho-so', label: 'Hồ Sơ Công Bố', icon: FileText }] : []),
    ...(canGcnView ? [{ key: '/giay-chung-nhan', label: 'Giấy chứng nhận', icon: ShieldCheck }] : []),
    ...(canCongTyView ? [{ key: '/cong-ty', label: 'Quản lý Công ty', icon: Building2 }] : []),
  ];

  const canAccessSettings =
    isDeveloper ||
    isAdmin ||
    canConfigEmail ||
    canViewSystemLogs ||
    canViewDanhMuc ||
    canGcnCoSoView ||
    canGcnLoaiView ||
    canGcnCoQuanView;
  if (canAccessSettings) {
    navItems.push({ key: '/settings', label: 'Cài đặt hệ thống', icon: Settings });
  }

  const selectedKey = pathname.startsWith('/settings')
    ? '/settings'
    : pathname.startsWith('/giay-chung-nhan')
      ? '/giay-chung-nhan'
      : pathname.startsWith('/ho-so')
        ? '/ho-so'
        : pathname.startsWith('/cong-ty')
          ? '/cong-ty'
          : pathname;

  const handleNavigate = (key: string) => {
    setGlobalSearch('');
    setMobileMenuOpen(false);
    router.push(key);
  };

  const renderNav = (collapsed: boolean) => (
    <nav className="flex flex-col gap-1 p-3">
      {!collapsed && (
        <div className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Điều hướng
        </div>
      )}
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = selectedKey === item.key;
        return (
          <button
            key={item.key}
            type="button"
            title={collapsed ? item.label : undefined}
            onClick={() => handleNavigate(item.key)}
            className={cn(
              'group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-all cursor-pointer border-0 w-full text-left',
              collapsed && 'justify-center px-0',
              active
                ? 'bg-emerald-50 text-emerald-700 font-semibold shadow-2xs'
                : 'bg-transparent text-slate-600 hover:bg-slate-100/80 hover:text-slate-900',
            )}
          >
            {active && !collapsed && (
              <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-emerald-600" />
            )}
            <Icon
              className={cn(
                'h-[18px] w-[18px] shrink-0 transition-colors',
                active ? 'text-emerald-600' : 'text-slate-400 group-hover:text-slate-700',
              )}
            />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden md:flex flex-col border-r border-slate-200/80 bg-white h-[calc(100dvh-60px)] overflow-y-auto shrink-0 transition-all duration-200',
          sidebarCollapsed ? 'w-[68px]' : 'w-[240px]',
        )}
      >
        {renderNav(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="p-0">
          <SheetHeader className="px-4 py-3.5">
            <SheetTitle className="flex items-center gap-2 text-sm">
              <img src="/dkpharmalogo.png" alt="DKPharma" className="h-6 w-auto object-contain" />
              <span>Hệ thống SCB</span>
            </SheetTitle>
          </SheetHeader>
          {renderNav(false)}
        </SheetContent>
      </Sheet>
    </>
  );
}
