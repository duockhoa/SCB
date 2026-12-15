import { 
  Controller, Get, Post, Put, Delete, Body, Param, ParseIntPipe, UseGuards, Req 
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RequirePermissions } from '../auth/decorators/roles.decorator';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { extractGxpActor } from '../common/gxp/gxp-audit.util';

@ApiTags('Users & RBAC Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách người dùng' })
  @RequirePermissions('USERS_VIEW', 'USERS_MANAGE', 'ROLES_VIEW', 'ROLES_MANAGE')
  findAll() {
    return this.usersService.findAll();
  }

  @Get('roles')
  @ApiOperation({ summary: 'Lấy danh sách vai trò (kèm danh sách quyền và số lượng người dùng)' })
  @RequirePermissions('ROLES_VIEW', 'ROLES_MANAGE', 'USERS_VIEW', 'USERS_MANAGE')
  getRoles() {
    return this.usersService.getRoles();
  }

  @Get('permissions')
  @ApiOperation({ summary: 'Lấy danh mục các quyền hạn (Permission Catalog)' })
  @RequirePermissions('ROLES_VIEW', 'ROLES_MANAGE', 'USERS_VIEW', 'USERS_MANAGE', 'USERS_CUSTOM_PERM')
  getPermissionsCatalog() {
    return this.usersService.getPermissionsCatalog();
  }

  @Post('roles')
  @ApiOperation({ summary: 'Tạo vai trò mới' })
  @RequirePermissions('ROLES_CREATE', 'ROLES_MANAGE')
  createRole(
    @Body() body: { ma_vai_tro: string; ten_vai_tro: string; mo_ta?: string; quyen_han?: string[] }
  ) {
    return this.usersService.createRole(body);
  }

  @Put('roles/:id')
  @ApiOperation({ summary: 'Cập nhật vai trò và phân quyền chi tiết' })
  @RequirePermissions('ROLES_UPDATE', 'ROLES_MANAGE')
  updateRoleDetail(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { ten_vai_tro?: string; mo_ta?: string; quyen_han?: string[] },
    @Req() req: any,
  ) {
    return this.usersService.updateRoleDetail(id, body, extractGxpActor(req));
  }

  @Delete('roles/:id')
  @ApiOperation({ summary: 'Xóa vai trò' })
  @RequirePermissions('ROLES_DELETE', 'ROLES_MANAGE')
  deleteRole(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.deleteRole(id);
  }

  @Put(':id/role')
  @ApiOperation({ summary: 'Cập nhật vai trò người dùng' })
  @RequirePermissions('USERS_ASSIGN_ROLE', 'USERS_MANAGE')
  updateRole(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { roleId: number | null },
    @Req() req: any,
  ) {
    return this.usersService.updateRole(id, body.roleId, extractGxpActor(req));
  }

  @Put(':id/custom-permissions')
  @ApiOperation({ summary: 'Cập nhật quyền riêng biệt ngoại lệ cho từng nhân sự' })
  @RequirePermissions('USERS_CUSTOM_PERM', 'USERS_MANAGE')
  updateCustomPermissions(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { permissions: string[] },
    @Req() req: any,
  ) {
    return this.usersService.updateCustomPermissions(id, body.permissions || [], extractGxpActor(req));
  }

  @Get('me')
  @ApiOperation({ summary: 'Lấy thông tin tài khoản hiện tại kèm vai trò & quyền hạn từ DB' })
  getMe(@Req() req: any) {
    return req.user;
  }
}
