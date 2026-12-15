'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import dayjs from 'dayjs';
import {
  ArrowLeft,
  ArrowLeftRight,
  ChevronRight,
  Clock,
  FilePlus2,
  Inbox,
  Loader2,
  Pencil,
  ShieldCheck,
} from 'lucide-react';
import { useHoSoDetail } from '@/hooks/queries/useHoSo';
import {
  extractThongTinRieng,
  findFieldConfig,
  getFieldLabel,
  getLoaiHoSoColorClass,
  isFileFieldKey,
} from '@/utils/loai-ho-so';
import { usePermissions } from '@/hooks/usePermissions';
import { openDocumentUrl } from '@/utils/file-viewer';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import HoSoTaiLieuTab from '@/components/ho-so/HoSoTaiLieuTab';
import HoSoTimelineTab from '@/components/ho-so/HoSoTimelineTab';
import HoSoNhatKyTab from '@/components/ho-so/HoSoNhatKyTab';
import HoSoFormModal from '@/components/ho-so/HoSoFormModal';
import CapSoModal from '@/components/ho-so/CapSoModal';
import GiaHanModal from '@/components/ho-so/GiaHanModal';
import ThayTheModal from '@/components/ho-so/ThayTheModal';
import ThayDoiModal from '@/components/ho-so/ThayDoiModal';
import QuyDinhTamThoiModal from '@/components/ho-so/QuyDinhTamThoiModal';

export default function HoSoDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);
  const { canUpdate, canCapSo, canGiaHan, canThayThe, canThayDoiCreate } = usePermissions();

  const { data: responseData, isLoading, isError, refetch } = useHoSoDetail(id);
  const hoSoData = responseData?.data;

  const [openEditModal, setOpenEditModal] = useState(false);
  const [openCapSoModal, setOpenCapSoModal] = useState(false);
  const [openGiaHanModal, setOpenGiaHanModal] = useState(false);
  const [openThayTheModal, setOpenThayTheModal] = useState(false);
  const [openThayDoiModal, setOpenThayDoiModal] = useState(false);
  const [openQuyDinhModal, setOpenQuyDinhModal] = useState(false);

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center p-12 text-slate-500 gap-2">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        <span className="text-sm">Đang tải hồ sơ...</span>
      </div>
    );
  }

  if (isError || !hoSoData) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-slate-400">
        <Inbox className="h-10 w-10 mb-2 text-slate-300" />
        <span className="text-sm">Không tìm thấy hồ sơ</span>
      </div>
    );
  }

  const ttMa = hoSoData.tinh_trang?.ma_tinh_trang || '';
  const thong_tin_rieng = extractThongTinRieng(hoSoData);

  const renderThongTinDacThu = () => {
    if (!thong_tin_rieng) {
      return <div className="py-8 text-center text-sm text-slate-400">Không có thông tin đặc thù</div>;
    }

    const items = Object.entries(thong_tin_rieng)
      .filter(
        ([k, v]) =>
          k !== 'id' &&
          k !== 'ho_so_chung_id' &&
          !isFileFieldKey(k, hoSoData.loai_ho_so) &&
          v !== null &&
          v !== undefined &&
          v !== '',
      )
      .map(([k, v], idx) => {
        const fieldCfg = findFieldConfig(k, hoSoData.loai_ho_so);
        let display: React.ReactNode = String(v);
        if (fieldCfg?.type === 'date' && dayjs(String(v)).isValid()) {
          display = dayjs(String(v)).format('DD/MM/YYYY');
        }
        return {
          key: idx.toString(),
          label: getFieldLabel(k, hoSoData.loai_ho_so),
          value: display,
        };
      });

    if (items.length === 0) {
      return <div className="py-8 text-center text-sm text-slate-400">Không có thông tin đặc thù</div>;
    }

    return (
      <div className="divide-y divide-slate-100 text-sm">
        {items.map((item) => (
          <div key={item.key} className="grid grid-cols-12 gap-2 py-2.5">
            <div className="col-span-12 sm:col-span-4 text-slate-500">{item.label}</div>
            <div className="col-span-12 sm:col-span-8 font-medium text-slate-800 break-words">
              {item.value}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="h-full overflow-y-auto bg-slate-50/70 p-4 sm:p-6 space-y-5">
      <nav className="flex items-center gap-1.5 text-xs text-slate-500">
        <button
          type="button"
          onClick={() => router.push('/ho-so')}
          className="hover:text-emerald-700 cursor-pointer"
        >
          Danh sách hồ sơ
        </button>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <span className="font-mono font-medium text-slate-800">{hoSoData.ma_ho_so}</span>
      </nav>

      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-4 rounded-xl border border-slate-200/80 bg-white p-4 sm:p-6 shadow-xs">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => router.push('/ho-so')}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 break-words">
              {hoSoData.ten_san_pham}
            </h1>
            <Badge variant="outline">{hoSoData.tinh_trang?.ten_tinh_trang || 'Khởi tạo'}</Badge>
          </div>
          <div className="text-slate-600 ml-0 sm:ml-11 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm">
            <span>
              Mã HS: <strong className="font-mono text-slate-900">{hoSoData.ma_ho_so}</strong>
            </span>
            <span className="hidden sm:inline text-slate-300">|</span>
            <span>
              Số công bố: <strong className="text-slate-900">{hoSoData.so_chinh || 'Chưa có'}</strong>
            </span>
            <span className="hidden sm:inline text-slate-300">|</span>
            <span className="inline-flex items-center gap-1.5">
              Loại SP:
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${getLoaiHoSoColorClass(
                  hoSoData.loai_ho_so?.ma_loai,
                  hoSoData.loai_ho_so?.mau_sac,
                )}`}
              >
                {hoSoData.loai_ho_so?.ten_loai || 'N/A'}
              </span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {canUpdate && (
            <Button variant="outline" size="sm" onClick={() => setOpenEditModal(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Sửa hồ sơ
            </Button>
          )}
          {(ttMa === 'DANG_XU_LY' || !ttMa) && (canCapSo || canUpdate) && (
            <Button size="sm" onClick={() => setOpenCapSoModal(true)}>
              <FilePlus2 className="h-3.5 w-3.5" />
              Cấp số
            </Button>
          )}
          {(ttMa === 'CON_HIEU_LUC' || ttMa === 'SAP_HET_HAN') && (
            <>
              {(canGiaHan || canUpdate) && (
                <Button
                  size="sm"
                  className="bg-violet-600 hover:bg-violet-700"
                  onClick={() => setOpenGiaHanModal(true)}
                >
                  <Clock className="h-3.5 w-3.5" />
                  Gia hạn
                </Button>
              )}
              {(canThayThe || canUpdate) && (
                <Button
                  size="sm"
                  className="bg-amber-600 hover:bg-amber-700"
                  onClick={() => setOpenThayTheModal(true)}
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  Thay thế
                </Button>
              )}
            </>
          )}
          {canUpdate && (
            <Button
              variant="outline"
              size="sm"
              className="border-violet-300 text-violet-700 hover:bg-violet-50"
              onClick={() => setOpenQuyDinhModal(true)}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              QĐ Tạm Thời
            </Button>
          )}
          {canThayDoiCreate && (
            <Button variant="outline" size="sm" onClick={() => setOpenThayDoiModal(true)}>
              <FilePlus2 className="h-3.5 w-3.5" />
              Thêm thay đổi
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="tong-quan" className="w-full">
        <TabsList>
          <TabsTrigger value="tong-quan">Tổng quan</TabsTrigger>
          <TabsTrigger value="dac-thu">Thông tin đặc thù</TabsTrigger>
          <TabsTrigger value="tai-lieu">Tài liệu đính kèm</TabsTrigger>
          <TabsTrigger value="timeline">Timeline vòng đời</TabsTrigger>
          <TabsTrigger value="nhat-ky">Nhật ký thao tác</TabsTrigger>
        </TabsList>

        <TabsContent value="tong-quan">
          <Card>
            <CardContent className="pt-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs text-slate-500">Mã hồ sơ</div>
                <div className="font-mono font-medium text-slate-900 mt-0.5">{hoSoData.ma_ho_so}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Số công bố</div>
                <div className="font-medium text-slate-900 mt-0.5">
                  {hoSoData.so_chinh || 'Chưa cấp'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Tên sản phẩm</div>
                <div className="font-medium text-slate-900 mt-0.5">{hoSoData.ten_san_pham}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Loại hồ sơ</div>
                <div className="text-slate-800 mt-0.5">{hoSoData.loai_ho_so?.ten_loai}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Công ty sở hữu</div>
                <div className="text-slate-800 mt-0.5">
                  {hoSoData.cong_ty_so_huu?.ten_cong_ty || 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Trạng thái</div>
                <div className="mt-0.5">
                  <Badge variant="outline">{hoSoData.tinh_trang?.ten_tinh_trang || 'Mới'}</Badge>
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Ngày công bố/cấp</div>
                <div className="text-slate-800 mt-0.5">
                  {hoSoData.ngay_cong_bo ? dayjs(hoSoData.ngay_cong_bo).format('DD/MM/YYYY') : 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Ngày hết hạn</div>
                <div className="text-slate-800 mt-0.5">
                  <div>
                    {hoSoData.ngay_het_han
                      ? dayjs(hoSoData.ngay_het_han).format('DD/MM/YYYY')
                      : 'N/A'}
                  </div>
                  {hoSoData.ap_dung_quy_dinh_tam_thoi && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className="inline-block rounded-md border border-violet-200 bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700"
                        title={
                          hoSoData.ngay_het_han_quy_dinh
                            ? `Hạn hiệu lực QĐ: ${dayjs(hoSoData.ngay_het_han_quy_dinh).format('DD/MM/YYYY')}`
                            : undefined
                        }
                      >
                        {hoSoData.can_cu_quy_dinh || 'Áp dụng quy định tạm thời'}
                      </span>
                      {hoSoData.tai_lieu_quy_dinh_url && (
                        <button
                          type="button"
                          onClick={() => openDocumentUrl(hoSoData.tai_lieu_quy_dinh_url)}
                          className="text-xs text-emerald-700 hover:underline cursor-pointer"
                        >
                          [Xem văn bản]
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Ngày nhắc hạn</div>
                <div className="text-slate-800 mt-0.5">
                  {hoSoData.ngay_nhac_han
                    ? dayjs(hoSoData.ngay_nhac_han).format('DD/MM/YYYY')
                    : 'N/A'}
                </div>
              </div>
              <div className="md:col-span-2">
                <div className="text-xs text-slate-500">Ghi chú</div>
                <div className="text-slate-800 mt-0.5">{hoSoData.ghi_chu || '-'}</div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="dac-thu">
          <Card>
            <CardContent className="pt-5">{renderThongTinDacThu()}</CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tai-lieu">
          <Card>
            <CardContent className="pt-5">
              <HoSoTaiLieuTab hoSo={hoSoData} thongTinRieng={thong_tin_rieng} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeline">
          <Card>
            <CardContent className="pt-5">
              <HoSoTimelineTab lichSuData={hoSoData.lich_su_thay_doi} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="nhat-ky">
          <Card>
            <CardContent className="pt-5">
              <HoSoNhatKyTab nhatKyData={hoSoData.nhat_ky} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <HoSoFormModal
        mode="edit"
        open={openEditModal}
        initialData={hoSoData}
        onCancel={() => {
          setOpenEditModal(false);
          refetch();
        }}
      />
      <CapSoModal
        open={openCapSoModal}
        hoSo={hoSoData}
        onCancel={() => {
          setOpenCapSoModal(false);
          refetch();
        }}
      />
      <GiaHanModal
        open={openGiaHanModal}
        hoSo={hoSoData}
        onCancel={() => {
          setOpenGiaHanModal(false);
          refetch();
        }}
      />
      <QuyDinhTamThoiModal
        open={openQuyDinhModal}
        hoSo={hoSoData}
        onCancel={() => {
          setOpenQuyDinhModal(false);
          refetch();
        }}
      />
      <ThayTheModal
        open={openThayTheModal}
        hoSo={hoSoData}
        onCancel={() => {
          setOpenThayTheModal(false);
          refetch();
        }}
      />
      <ThayDoiModal
        open={openThayDoiModal}
        hoSo={hoSoData}
        onCancel={() => {
          setOpenThayDoiModal(false);
          refetch();
        }}
      />
    </div>
  );
}
