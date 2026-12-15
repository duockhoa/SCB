'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Bell, CheckCheck } from 'lucide-react';
import { useNotificationStore, type AppNotification } from '@/store/notificationStore';
import { useRouter } from 'next/navigation';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/vi';
import { cn } from '@/lib/utils';

dayjs.extend(relativeTime);
dayjs.locale('vi');

export default function HeaderNotification() {
  const { notifications, markAsRead, markAllAsRead } = useNotificationStore();
  const unreadCount = useNotificationStore((s) => s.unreadCount());
  const router = useRouter();

  const handleClickNotification = (item: AppNotification) => {
    markAsRead(item.id);
    if (item.link) router.push(item.link);
  };

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Thông báo"
          className="relative inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer border-0 bg-transparent"
        >
          <Bell className="h-[18px] w-[18px]" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white tabular-nums">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-[min(360px,calc(100vw-24px))] max-h-[75dvh] sm:max-h-[480px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <span className="font-semibold text-sm text-slate-900">Thông báo</span>
            {unreadCount > 0 && (
              <button
                type="button"
                title="Đánh dấu tất cả đã đọc"
                onClick={(e) => {
                  e.stopPropagation();
                  markAllAsRead();
                }}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-emerald-700 border-0 bg-transparent p-0 cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Đã đọc hết
              </button>
            )}
          </div>

          <div className="overflow-y-auto max-h-[400px] divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-slate-400">
                <Bell className="h-7 w-7 mb-2 opacity-40" />
                <span className="text-xs">Không có thông báo</span>
              </div>
            ) : (
              notifications.map((item) => (
                <DropdownMenu.Item
                  key={item.id}
                  onSelect={() => handleClickNotification(item)}
                  className={cn(
                    'flex flex-col gap-1 px-4 py-3 cursor-pointer outline-none transition-colors hover:bg-slate-50',
                    !item.read && 'bg-emerald-50/40',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={cn(
                        'text-xs leading-snug',
                        !item.read ? 'font-semibold text-slate-900' : 'font-medium text-slate-600',
                      )}
                    >
                      {item.title}
                    </span>
                    {!item.read && (
                      <span className="mt-1 shrink-0 h-2 w-2 rounded-full bg-emerald-500" />
                    )}
                  </div>
                  <span className="text-xs text-slate-500 leading-relaxed whitespace-pre-wrap">
                    {item.message}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {dayjs(item.createdAt).fromNow()}
                  </span>
                </DropdownMenu.Item>
              ))
            )}
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
