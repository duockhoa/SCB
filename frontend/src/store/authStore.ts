import { create } from 'zustand';
import Cookies from 'js-cookie';
import { axiosInstance } from '@/services/api';

interface AuthState {
  token: string | null;
  user: any | null;
  hasScbAccess: boolean | null;
  setAuth: (token: string, user: any) => void;
  logout: () => void;
  fetchUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  hasScbAccess: null,
  setAuth: (token, user) => set({ token, user }),
  logout: () => set({ token: null, user: null, hasScbAccess: null }),
  fetchUser: async () => {
    try {
      const token = Cookies.get('accessToken');
      const refreshToken = Cookies.get('refreshToken');
      if (!token && !refreshToken) {
        set({ hasScbAccess: false });
        return;
      }

      const hrmApiUrl = process.env.NEXT_PUBLIC_AUTH_URL || 'https://server.dkpharma.io.vn';

      // Lấy thông tin người dùng & quyền RBAC trực tiếp từ SCB Backend
      const response = await axiosInstance.get('/users/me');
      const scbUser = response?.data || response;

      if (!scbUser) {
        set({ hasScbAccess: false });
        return;
      }

      const rawAvatar = scbUser.avatar as string | undefined;
      const avatar = rawAvatar
        ? rawAvatar.startsWith('http')
          ? rawAvatar
          : `${hrmApiUrl}${rawAvatar}`
        : null;

      const mergedUser = {
        ...scbUser,
        username: scbUser.username || scbUser.ma_nguoi_dung,
        name: scbUser.name || scbUser.ho_ten,
        department: scbUser.department || scbUser.phong_ban,
        position: scbUser.position || scbUser.chuc_vu,
        role: scbUser.role,
        roleName: scbUser.roleName,
        permissions: scbUser.permissions || [],
        isAdmin: scbUser.isAdmin,
        vai_tro: scbUser.vai_tro,
        userId: scbUser.userId || scbUser.id,
        avatar,
      };

      set({ user: mergedUser, token: Cookies.get('accessToken') || null, hasScbAccess: true });
    } catch (error) {
      console.error('Failed to fetch user profile:', error);
      set({ hasScbAccess: false });
    }
  },
}));
