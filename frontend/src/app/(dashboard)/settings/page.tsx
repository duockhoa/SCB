'use client';

import React, { useState, useEffect, Suspense } from 'react';
import {
  Settings,
  Users,
  Mail,
  History,
  Database,
  ShieldCheck,
  BookUser,
  Building2,
  Tags,
} from 'lucide-react';
import { useSearchParams, useRouter } from 'next/navigation';
import { usePermissions } from '@/hooks/usePermissions';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

import UserSettingsTab from '@/components/settings/UserSettingsTab';
import RolesManagementTab from '@/components/settings/RolesManagementTab';
import EmailSettingsTab from '@/components/settings/EmailSettingsTab';
import LogsSettingsTab from '@/components/settings/LogsSettingsTab';
import DanhMucSettingsTab from '@/components/settings/DanhMucSettingsTab';
import {
  GcnCoQuanSettingsTab,
  GcnCoSoSettingsTab,
  GcnLoaiSettingsTab,
} from '@/components/settings/GcnSettingsTabs';

interface MenuItem {
  key: string;
  icon: React.ComponentType<{ className?: string }>;
  iconClass: string;
  title: string;
  description: string;
  visible: boolean;
}

interface MenuGroup {
  groupTitle: string;
  items: MenuItem[];
}

function SettingsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tabFromUrl = searchParams.get('tab');

  const {
    canConfigEmail,
    canViewSystemLogs,
    canViewDanhMuc,
    canManageRoles,
    canManageUsers,
    canGcnCoSoView,
    canGcnLoaiView,
    canGcnCoQuanView,
    isDeveloper,
    isAdmin,
  } = usePermissions();

  const groups: MenuGroup[] = [
    {
      groupTitle: 'Danh mục hệ thống',
      items: [
        {
          key: 'danh-muc',
          icon: Database,
          iconClass: 'text-emerald-600',
          title: 'Danh mục Hồ sơ',
          description: 'Loại hồ sơ, trạng thái & thông số',
          visible: canViewDanhMuc,
        },
        {
          key: 'gcn-co-so',
          icon: Building2,
          iconClass: 'text-teal-600',
          title: 'Danh mục Cơ sở / Nhà máy',
          description: 'DKP, Bắc Ninh, Lương Sơn, chi nhánh',
          visible: Boolean(isDeveloper || isAdmin || canGcnCoSoView),
        },
        {
          key: 'gcn-loai',
          icon: Tags,
          iconClass: 'text-cyan-600',
          title: 'Loại Giấy chứng nhận',
          description: 'ĐKKD, GMP, GDP, ISO & hạn cảnh báo',
          visible: Boolean(isDeveloper || isAdmin || canGcnLoaiView),
        },
        {
          key: 'gcn-co-quan',
          icon: BookUser,
          iconClass: 'text-blue-600',
          title: 'Danh bạ Cơ quan liên hệ',
          description: 'Sở Y tế, Viện ISSQ, Viện VQA...',
          visible: Boolean(isDeveloper || isAdmin || canGcnCoQuanView),
        },
      ],
    },
    {
      groupTitle: 'Người dùng & Phân quyền',
      items: [
        {
          key: 'users',
          icon: Users,
          iconClass: 'text-sky-600',
          title: 'Người dùng & Tài khoản',
          description: 'Đồng bộ HRM & gán nhóm quyền',
          visible: Boolean(isDeveloper || isAdmin || canManageUsers),
        },
        {
          key: 'roles',
          icon: ShieldCheck,
          iconClass: 'text-indigo-600',
          title: 'Quản lý Nhóm quyền (RBAC)',
          description: 'Cấu hình phân quyền nhóm vai trò',
          visible: Boolean(isDeveloper || isAdmin || canManageRoles),
        },
      ],
    },
    {
      groupTitle: 'Thông báo & Kiểm toán',
      items: [
        {
          key: 'email',
          icon: Mail,
          iconClass: 'text-amber-600',
          title: 'Cấu hình Email',
          description: 'Cấu hình SMTP & thông báo nhắc hạn',
          visible: canConfigEmail,
        },
        {
          key: 'logs',
          icon: History,
          iconClass: 'text-violet-600',
          title: 'Nhật ký Hệ thống',
          description: 'Lịch sử thao tác & kiểm toán',
          visible: canViewSystemLogs,
        },
      ],
    },
  ];

  const visibleKeys = groups.flatMap((g) => g.items).filter((i) => i.visible).map((i) => i.key);
  const visibleKeysSig = visibleKeys.join(',');
  const defaultTab = visibleKeys[0] || 'users';

  const [activeTab, setActiveTab] = useState<string>(tabFromUrl || defaultTab);

  useEffect(() => {
    const keys = visibleKeysSig ? visibleKeysSig.split(',') : [];
    if (tabFromUrl && keys.includes(tabFromUrl)) {
      setActiveTab((prev) => (prev === tabFromUrl ? prev : tabFromUrl));
    } else if (keys.length > 0 && !keys.includes(activeTab)) {
      setActiveTab(keys[0]);
    }
  }, [tabFromUrl, visibleKeysSig, activeTab]);

  const handleSelectTab = (key: string) => {
    setActiveTab(key);
    router.replace(`/settings?tab=${key}`);
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-slate-50/60">
      <div className="p-4 sm:p-6 max-w-[1600px] mx-auto pb-12 space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3 pb-4 border-b border-slate-200/80">
          <div className="h-10 w-10 rounded-xl bg-emerald-100/80 text-emerald-700 flex items-center justify-center shrink-0">
            <Settings className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 m-0">
              Cài đặt &amp; Cấu hình hệ thống
            </h1>
          </div>
        </div>

        {/* Layout 2 cột */}
        <div className="flex flex-col lg:flex-row gap-5 items-start">
          <Card className="w-full lg:w-72 xl:w-80 shrink-0 p-3 lg:sticky lg:top-4">
            {groups.map((group, gIdx) => {
              const visibleItems = group.items.filter((i) => i.visible);
              if (visibleItems.length === 0) return null;

              return (
                <div
                  key={group.groupTitle}
                  className={gIdx > 0 ? 'mt-3.5 pt-3.5 border-t border-slate-100' : ''}
                >
                  <div className="px-2.5 pb-1.5 text-[10px] font-semibold text-slate-400 tracking-wider uppercase">
                    {group.groupTitle}
                  </div>
                  <div className="flex flex-col gap-1">
                    {visibleItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.key;
                      return (
                        <button
                          key={item.key}
                          onClick={() => handleSelectTab(item.key)}
                          type="button"
                          className={cn(
                            'w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-left transition-all cursor-pointer border',
                            isActive
                              ? 'bg-emerald-50/90 border-emerald-200 text-emerald-800 shadow-2xs'
                              : 'bg-transparent border-transparent text-slate-700 hover:bg-slate-50',
                          )}
                        >
                          <div
                            className={cn(
                              'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors',
                              isActive ? 'bg-white shadow-2xs' : 'bg-slate-100/80',
                            )}
                          >
                            <Icon className={cn('h-4 w-4', item.iconClass)} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div
                              className={cn(
                                'text-xs sm:text-sm truncate leading-tight',
                                isActive
                                  ? 'font-semibold text-emerald-800'
                                  : 'text-slate-800 font-medium',
                              )}
                            >
                              {item.title}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate mt-0.5 leading-tight">
                              {item.description}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </Card>

          <div className="flex-1 w-full min-w-0">
            {activeTab === 'users' && <UserSettingsTab />}
            {activeTab === 'roles' && <RolesManagementTab />}
            {activeTab === 'email' && <EmailSettingsTab />}
            {activeTab === 'logs' && <LogsSettingsTab />}
            {activeTab === 'danh-muc' && <DanhMucSettingsTab />}
            {activeTab === 'gcn-co-so' && <GcnCoSoSettingsTab />}
            {activeTab === 'gcn-loai' && <GcnLoaiSettingsTab />}
            {activeTab === 'gcn-co-quan' && <GcnCoQuanSettingsTab />}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={<div className="p-8 text-center text-sm text-slate-500">Đang tải cấu hình hệ thống...</div>}
    >
      <SettingsContent />
    </Suspense>
  );
}
