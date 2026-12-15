'use client';

import React, { useState, useEffect } from 'react';
import { Mail, Send, Save, Plus, Trash2, CheckCircle2, Loader2, Server, Bell, Eye, EyeOff } from 'lucide-react';
import { usePermissions } from '@/hooks/usePermissions';
import {
  useSmtpConfig,
  useUpdateSmtpConfig,
  useTestSmtp,
  useRecipients,
  useAddRecipient,
  useDeleteRecipient,
  useEvents,
  useSaveEvents,
} from '@/hooks/queries/useEmailConfig';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Skeleton,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const EVENT_OPTIONS = [
  { label: 'Hồ sơ được tạo mới', value: 'HO_SO_CREATED' },
  { label: 'Hồ sơ được cập nhật', value: 'HO_SO_UPDATED' },
  { label: 'Hồ sơ sắp hết hạn', value: 'HO_SO_SAP_HET_HAN' },
  { label: 'Hồ sơ đã hết hạn', value: 'HO_SO_DA_HET_HAN' },
  { label: 'Hồ sơ được gia hạn', value: 'HO_SO_GIA_HAN' },
  { label: 'Hồ sơ bị thay thế', value: 'HO_SO_THAY_THE' },
  { label: 'Hồ sơ có lịch sử thay đổi', value: 'HO_SO_THAY_DOI' },
  { label: 'Giấy chứng nhận sắp hết hạn', value: 'GCN_SAP_HET_HAN' },
  { label: 'Giấy chứng nhận đã hết hạn', value: 'GCN_DA_HET_HAN' },
];

export default function EmailSettingsTab() {
  const { canConfigEmail } = usePermissions();

  const { data: smtpConfig, isLoading: isSmtpLoading } = useSmtpConfig();
  const { mutate: updateSmtp, isPending: isUpdatingSmtp } = useUpdateSmtpConfig();
  const { mutate: testSmtp, isPending: isTestingSmtp } = useTestSmtp();

  const { data: events, isLoading: isEventsLoading } = useEvents();
  const { mutate: saveEvents, isPending: isSavingEvents } = useSaveEvents();

  const { data: recipients, isLoading: isRecipientsLoading } = useRecipients();
  const { mutate: addRecipient, isPending: isAddingRecipient } = useAddRecipient();
  const { mutate: deleteRecipient } = useDeleteRecipient();

  const [smtpForm, setSmtpForm] = useState({
    host: '',
    port: 587,
    secure: false,
    user: '',
    from_email: '',
    pass: '',
    is_active: true,
  });
  const [checkedEvents, setCheckedEvents] = useState<string[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    if (smtpConfig) {
      setSmtpForm({
        host: smtpConfig.host || '',
        port: smtpConfig.port || 587,
        secure: !!smtpConfig.secure,
        user: smtpConfig.user || '',
        from_email: smtpConfig.from_email || '',
        is_active: smtpConfig.is_active !== false,
        pass: '',
      });
    }
  }, [smtpConfig]);

  useEffect(() => {
    if (events) setCheckedEvents(events);
  }, [events]);

  if (!canConfigEmail) {
    return (
      <Card className="p-8 text-center text-sm text-slate-500">
        Bạn không có quyền cấu hình email hệ thống.
      </Card>
    );
  }

  const toggleEvent = (val: string) => {
    setCheckedEvents((prev) =>
      prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val],
    );
  };

  const handleSmtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSmtp(smtpForm);
  };

  const handleAddEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) return;
    addRecipient({ gia_tri: newEmail.trim() }, { onSuccess: () => setNewEmail('') });
  };

  const handleTestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testEmail.trim()) return;
    testSmtp(testEmail.trim(), {
      onSuccess: () => {
        setIsTestModalOpen(false);
        setTestEmail('');
      },
    });
  };

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      <h2 className="text-base font-semibold text-slate-900 m-0 flex items-center gap-2">
        <Mail className="h-4 w-4 text-emerald-600" />
        Cấu hình Email Thông báo Hệ thống
      </h2>

      <Tabs defaultValue="smtp">
        <TabsList>
          <TabsTrigger value="smtp">
            <Server className="h-3.5 w-3.5" />
            Cấu hình Mail Gửi (SMTP)
          </TabsTrigger>
          <TabsTrigger value="recipients">
            <Bell className="h-3.5 w-3.5" />
            Nhận Thông báo &amp; Sự kiện
          </TabsTrigger>
        </TabsList>

        <TabsContent value="smtp">
          {isSmtpLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <form
              onSubmit={handleSmtpSubmit}
              className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-5 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="smtp-host">Máy chủ SMTP (Host) *</Label>
                  <Input
                    id="smtp-host"
                    name="host"
                    required
                    placeholder="VD: smtp.gmail.com"
                    value={smtpForm.host}
                    onChange={(e) => setSmtpForm((p) => ({ ...p, host: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="smtp-port">Cổng (Port) *</Label>
                  <Input
                    id="smtp-port"
                    name="port"
                    required
                    type="number"
                    placeholder="VD: 587"
                    value={smtpForm.port}
                    onChange={(e) => setSmtpForm((p) => ({ ...p, port: Number(e.target.value) }))}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={smtpForm.secure}
                    onCheckedChange={(v) => setSmtpForm((p) => ({ ...p, secure: v }))}
                  />
                  <span className="text-xs font-medium text-slate-700">Bảo mật SSL/TLS</span>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={smtpForm.is_active}
                    onCheckedChange={(v) => setSmtpForm((p) => ({ ...p, is_active: v }))}
                  />
                  <span className="text-xs font-medium text-slate-700">Kích hoạt gửi mail</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="smtp-user">Tài khoản đăng nhập *</Label>
                  <Input
                    id="smtp-user"
                    name="user"
                    autoComplete="username"
                    required
                    placeholder="VD: email@example.com"
                    value={smtpForm.user}
                    onChange={(e) => setSmtpForm((p) => ({ ...p, user: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="smtp-from">Email hiển thị người gửi *</Label>
                  <Input
                    id="smtp-from"
                    name="from_email"
                    required
                    placeholder="VD: noreply@example.com"
                    value={smtpForm.from_email}
                    onChange={(e) => setSmtpForm((p) => ({ ...p, from_email: e.target.value }))}
                  />
                </div>
              </div>

              <div className="max-w-md">
                <Label htmlFor="smtp-pass">Mật khẩu ứng dụng</Label>
                <div className="relative">
                  <Input
                    id="smtp-pass"
                    name="pass"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Để trống nếu không muốn đổi mật khẩu"
                    value={smtpForm.pass}
                    onChange={(e) => setSmtpForm((p) => ({ ...p, pass: e.target.value }))}
                    className="pr-9"
                  />
                  <button
                    type="button"
                    aria-label={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 border-0 bg-transparent p-0 cursor-pointer"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {smtpConfig?.pass_configured && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  Mật khẩu SMTP đã được cấu hình và lưu an toàn.
                </div>
              )}

              <div className="flex flex-wrap gap-2.5 pt-2">
                <Button type="submit" disabled={isUpdatingSmtp}>
                  {isUpdatingSmtp ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Lưu cấu hình SMTP
                </Button>
                <Button variant="outline" onClick={() => setIsTestModalOpen(true)}>
                  <Send className="h-4 w-4" />
                  Gửi mail thử nghiệm
                </Button>
              </div>
            </form>
          )}
        </TabsContent>

        <TabsContent value="recipients">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <Card className="md:col-span-5 p-4 space-y-4">
              <div className="text-sm font-semibold text-slate-900">Sự kiện Kích hoạt Gửi Mail</div>
              {isEventsLoading ? (
                <Skeleton className="h-40 w-full" />
              ) : (
                <div className="space-y-2.5">
                  {EVENT_OPTIONS.map((opt) => (
                    <label
                      key={opt.value}
                      className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={checkedEvents.includes(opt.value)}
                        onChange={() => toggleEvent(opt.value)}
                        className="h-4 w-4 rounded border-slate-300 accent-emerald-600 cursor-pointer"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              )}
              <Button
                size="sm"
                disabled={isSavingEvents}
                onClick={() => saveEvents(checkedEvents)}
              >
                {isSavingEvents ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Lưu cài đặt sự kiện
              </Button>
            </Card>

            <Card className="md:col-span-7 p-4 space-y-4">
              <div className="text-sm font-semibold text-slate-900">
                Danh sách Email Nhận Thông Báo
              </div>
              <form onSubmit={handleAddEmail} className="flex gap-2">
                <Input
                  type="email"
                  required
                  placeholder="Nhập địa chỉ email nhận..."
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="flex-1"
                />
                <Button type="submit" size="sm" disabled={isAddingRecipient}>
                  <Plus className="h-3.5 w-3.5" />
                  Thêm
                </Button>
              </form>

              <div className="rounded-xl border border-slate-200/80 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Địa chỉ Email nhận thông báo</TableHead>
                      <TableHead className="w-20 text-right">Xóa</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isRecipientsLoading ? (
                      <TableRow>
                        <TableCell colSpan={2}>
                          <Skeleton className="h-8 w-full" />
                        </TableCell>
                      </TableRow>
                    ) : !recipients || recipients.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={2} className="py-6 text-center text-xs text-slate-400">
                          Chưa có email nào
                        </TableCell>
                      </TableRow>
                    ) : (
                      recipients.map((r: any) => (
                        <TableRow key={r.id}>
                          <TableCell className="text-xs font-medium text-slate-800">
                            {r.gia_tri}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label="Xóa email"
                              title="Xóa email"
                              className="text-slate-400 hover:text-red-600 hover:bg-red-50"
                              onClick={() => {
                                if (window.confirm(`Xóa email ${r.gia_tri}?`)) {
                                  deleteRecipient(r.id);
                                }
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={isTestModalOpen} onOpenChange={setIsTestModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Gửi email thử nghiệm</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleTestSubmit}>
            <div className="px-6 py-4">
              <Label>Email nhận thư test *</Label>
              <Input
                type="email"
                required
                placeholder="Nhập địa chỉ email của bạn..."
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsTestModalOpen(false)}>
                Hủy
              </Button>
              <Button type="submit" disabled={isTestingSmtp}>
                {isTestingSmtp ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Gửi ngay
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
