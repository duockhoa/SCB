import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PERMISSION_MODULES, buildTaiLieuGroupPermissions, expandPermissions } from './rbac.constants';
import { GxpActorContext, writeGxpAudit } from '../common/gxp/gxp-audit.util';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const users = await this.prisma.nguoi_dung.findMany({
      include: {
        vai_tro: true,
      },
      orderBy: {
        id: 'asc',
      },
    });

    return users.map((u) => {
      let rolePerms: string[] = [];
      if (u.vai_tro?.quyen_han) {
        try {
          rolePerms = JSON.parse(u.vai_tro.quyen_han);
        } catch {
          rolePerms = [];
        }
      }
      let customPerms: string[] = [];
      if (u.quyen_rieng) {
        try {
          customPerms = JSON.parse(u.quyen_rieng);
        } catch {
          customPerms = [];
        }
      }
      const expandedRolePerms = expandPermissions(rolePerms);
      const expandedCustomPerms = expandPermissions(customPerms);
      return {
        ...u,
        rolePermissions: expandedRolePerms,
        customPermissions: expandedCustomPerms,
        effectivePermissions: Array.from(new Set([...expandedRolePerms, ...expandedCustomPerms])),
      };
    });
  }

  async getRoles() {
    const roles = await this.prisma.vai_tro.findMany({
      include: {
        _count: {
          select: { nguoi_dung: true }
        }
      },
      orderBy: { id: 'asc' }
    });

    return roles.map(r => {
      let parsedPerms: string[] = [];
      if (r.quyen_han) {
        try {
          parsedPerms = JSON.parse(r.quyen_han);
        } catch {
          parsedPerms = [];
        }
      }
      return {
        ...r,
        permissions: expandPermissions(parsedPerms),
        userCount: r._count?.nguoi_dung || 0
      };
    });
  }

  async getPermissionsCatalog() {
    const groups = await this.prisma.dm_nhom_tai_lieu.findMany({
      where: { trang_thai: true },
      select: {
        ma_nhom: true,
        ten_nhom: true,
      },
      orderBy: [{ thu_tu: 'asc' }, { id: 'asc' }],
    });
    return [...PERMISSION_MODULES, ...buildTaiLieuGroupPermissions(groups)];
  }

  async createRole(data: { ma_vai_tro: string; ten_vai_tro: string; mo_ta?: string; quyen_han?: string[] }) {
    const code = data.ma_vai_tro.trim().toUpperCase();
    const existing = await this.prisma.vai_tro.findUnique({ where: { ma_vai_tro: code } });
    if (existing) {
      throw new ConflictException(`Mã vai trò ${code} đã tồn tại`);
    }

    const permsJson = data.quyen_han ? JSON.stringify(data.quyen_han) : null;

    return this.prisma.vai_tro.create({
      data: {
        ma_vai_tro: code,
        ten_vai_tro: data.ten_vai_tro.trim(),
        mo_ta: data.mo_ta?.trim() || null,
        quyen_han: permsJson,
      }
    });
  }

  async updateRoleDetail(id: number, data: { ten_vai_tro?: string; mo_ta?: string; quyen_han?: string[] }, actor?: GxpActorContext) {
    const role = await this.prisma.vai_tro.findUnique({ where: { id } });
    if (!role) throw new NotFoundException('Không tìm thấy vai trò');

    const updateData: any = {};
    if (data.ten_vai_tro !== undefined) updateData.ten_vai_tro = data.ten_vai_tro.trim();
    if (data.mo_ta !== undefined) updateData.mo_ta = data.mo_ta?.trim() || null;
    if (data.quyen_han !== undefined) {
      updateData.quyen_han = JSON.stringify(data.quyen_han);
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.vai_tro.update({
        where: { id },
        data: updateData,
      });

      await writeGxpAudit(tx, {
        module: 'RBAC',
        entityType: 'vai_tro',
        entityId: id,
        action: 'ROLE_CHANGE',
        actor,
        oldValue: { ma_vai_tro: role.ma_vai_tro, ten_vai_tro: role.ten_vai_tro, quyen_han: role.quyen_han },
        newValue: { ma_vai_tro: updated.ma_vai_tro, ten_vai_tro: updated.ten_vai_tro, quyen_han: updated.quyen_han },
        changedFields: Object.keys(updateData),
      });

      return updated;
    });
  }

  async deleteRole(id: number) {
    const role = await this.prisma.vai_tro.findUnique({
      where: { id },
      include: { _count: { select: { nguoi_dung: true } } }
    });
    if (!role) throw new NotFoundException('Không tìm thấy vai trò');

    if (role.ma_vai_tro === 'ADMIN') {
      throw new BadRequestException('Không thể xóa vai trò Quản trị viên ADMIN mặc định');
    }

    if (role._count?.nguoi_dung > 0) {
      throw new BadRequestException(`Không thể xóa vai trò này vì đang có ${role._count.nguoi_dung} người dùng được gán.`);
    }

    return this.prisma.vai_tro.delete({ where: { id } });
  }

  async updateRole(userId: number, roleId: number | null, actor?: GxpActorContext) {
    const user = await this.prisma.nguoi_dung.findUnique({
      where: { id: userId },
      include: { vai_tro: true },
    });

    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.nguoi_dung.update({
        where: { id: userId },
        data: { vai_tro_id: roleId },
        include: { vai_tro: true },
      });

      await writeGxpAudit(tx, {
        module: 'RBAC',
        entityType: 'nguoi_dung',
        entityId: userId,
        action: 'USER_ROLE_ASSIGN',
        actor,
        oldValue: { ho_ten: user.ho_ten, vai_tro: user.vai_tro?.ma_vai_tro || null },
        newValue: { ho_ten: updated.ho_ten, vai_tro: updated.vai_tro?.ma_vai_tro || null },
        changedFields: ['vai_tro_id'],
      });

      return updated;
    });
  }

  async updateCustomPermissions(userId: number, permissions: string[], actor?: GxpActorContext) {
    const user = await this.prisma.nguoi_dung.findUnique({
      where: { id: userId },
      include: { vai_tro: true },
    });

    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    const permsJson = permissions && permissions.length > 0 ? JSON.stringify(permissions) : null;

    const updated = await this.prisma.$transaction(async (tx) => {
      const res = await tx.nguoi_dung.update({
        where: { id: userId },
        data: { quyen_rieng: permsJson },
        include: { vai_tro: true },
      });

      await writeGxpAudit(tx, {
        module: 'RBAC',
        entityType: 'nguoi_dung',
        entityId: userId,
        action: 'USER_CUSTOM_PERMISSIONS',
        actor,
        oldValue: { ho_ten: user.ho_ten, quyen_rieng: user.quyen_rieng },
        newValue: { ho_ten: res.ho_ten, quyen_rieng: res.quyen_rieng },
        changedFields: ['quyen_rieng'],
      });

      return res;
    });

    let rolePerms: string[] = [];
    if (updated.vai_tro?.quyen_han) {
      try {
        rolePerms = JSON.parse(updated.vai_tro.quyen_han);
      } catch {
        rolePerms = [];
      }
    }
    let customPerms: string[] = [];
    if (updated.quyen_rieng) {
      try {
        customPerms = JSON.parse(updated.quyen_rieng);
      } catch {
        customPerms = [];
      }
    }

    const expandedRolePerms = expandPermissions(rolePerms);
    const expandedCustomPerms = expandPermissions(customPerms);

    return {
      ...updated,
      rolePermissions: expandedRolePerms,
      customPermissions: expandedCustomPerms,
      effectivePermissions: Array.from(new Set([...expandedRolePerms, ...expandedCustomPerms])),
    };
  }
}
