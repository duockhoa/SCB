import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  hoSoService,
  type TaiLieuPayload,
  type UpdateTaiLieuPayload,
  type ReplaceTaiLieuPayload,
} from '@/services/ho-so.service';

export const useHoSoList = (filters?: any) => {
  return useQuery({
    queryKey: ['HOSO_LIST', filters],
    queryFn: () => hoSoService.getAll(filters),
  });
};

export const useDashboard = (category: string, page: number, enabled = true) => useQuery({
  queryKey: ['HOSO_DASHBOARD', category, page],
  queryFn: () => hoSoService.getDashboard({ category, page, limit: 20 }),
  refetchInterval: 5 * 60 * 1000,
  enabled,
});

export const useHoSoDetail = (id: number) => {
  return useQuery({
    queryKey: ['HOSO_DETAIL', id],
    queryFn: () => hoSoService.getById(id),
    enabled: !!id,
  });
};

export const useCreateHoSo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => hoSoService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['HOSO_LIST'] });
      queryClient.invalidateQueries({ queryKey: ['HOSO_DASHBOARD'] });
    },
  });
};

export const useUpdateHoSo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => hoSoService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['HOSO_LIST'] });
      queryClient.invalidateQueries({ queryKey: ['HOSO_DASHBOARD'] });
    },
  });
};

export const useDeleteHoSo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => hoSoService.delete(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['HOSO_LIST'] });
      queryClient.invalidateQueries({ queryKey: ['HOSO_DASHBOARD'] });
    },
  });
};

export const useCapSo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => hoSoService.capSo(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['HOSO_LIST'] });
      queryClient.invalidateQueries({ queryKey: ['HOSO_DASHBOARD'] });
    },
  });
};

export const useGiaHan = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => hoSoService.giaHan(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['HOSO_LIST'] });
      queryClient.invalidateQueries({ queryKey: ['HOSO_DASHBOARD'] });
    },
  });
};

export const useThayThe = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => hoSoService.thayThe(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['HOSO_LIST'] });
      queryClient.invalidateQueries({ queryKey: ['HOSO_DASHBOARD'] });
    },
  });
};

export const useThayDoi = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => hoSoService.thayDoi(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['HOSO_LIST'] });
      queryClient.invalidateQueries({ queryKey: ['HOSO_DASHBOARD'] });
      queryClient.invalidateQueries({ queryKey: ['HOSO_DETAIL'] });
    },
  });
};

export const useUpdateLichSuThayDoi = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, lichSuId, data }: { id: number; lichSuId: number; data: any }) => hoSoService.updateLichSuThayDoi(id, lichSuId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['HOSO_DETAIL'] });
    },
  });
};

export const useDeleteLichSuThayDoi = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, lichSuId, reason }: { id: number; lichSuId: number; reason?: string }) =>
      hoSoService.deleteLichSuThayDoi(id, lichSuId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['HOSO_DETAIL'] });
    },
  });
};

export const useAddTaiLieu = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: TaiLieuPayload }) => hoSoService.addTaiLieu(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['HOSO_DETAIL'] });
    },
  });
};

export const useUpdateTaiLieu = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, taiLieuId, data }: { id: number; taiLieuId: number; data: UpdateTaiLieuPayload }) =>
      hoSoService.updateTaiLieu(id, taiLieuId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['HOSO_DETAIL'] });
    },
  });
};

export const useReplaceTaiLieu = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, taiLieuId, data }: { id: number; taiLieuId: number; data: ReplaceTaiLieuPayload }) =>
      hoSoService.replaceTaiLieu(id, taiLieuId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['HOSO_DETAIL'] });
    },
  });
};

export const useDeleteTaiLieu = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, taiLieuId, reason }: { id: number; taiLieuId: number; reason: string }) =>
      hoSoService.deleteTaiLieu(id, taiLieuId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['HOSO_DETAIL'] });
    },
  });
};

export const useApDungQuyDinh = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => hoSoService.apDungQuyDinh(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['HOSO_LIST'] });
      queryClient.invalidateQueries({ queryKey: ['HOSO_DASHBOARD'] });
      queryClient.invalidateQueries({ queryKey: ['HOSO_DETAIL'] });
    },
  });
};

