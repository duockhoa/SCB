import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Req,
  Res,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import type { Response } from 'express';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RequirePermissions } from '../auth/decorators/roles.decorator';
import { GiayChungNhanService } from './giay-chung-nhan.service';
import { extractGxpActor } from '../common/gxp/gxp-audit.util';

@ApiTags('Giấy chứng nhận & Pháp lý cơ sở')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('giay-chung-nhan')
export class GiayChungNhanController {
  constructor(private readonly service: GiayChungNhanService) {}

  // ==========================================
  // THỐNG KÊ & EXPORT
  // ==========================================

  @Get('stats')
  @RequirePermissions('GCN_VIEW')
  @ApiOperation({ summary: 'Thống kê tổng quan Giấy chứng nhận & lịch đánh giá theo tháng' })
  getStats() {
    return this.service.getStats();
  }

  @Get('export/excel')
  @RequirePermissions('GCN_EXPORT')
  @ApiOperation({ summary: 'Xuất file Excel tổng hợp Giấy chứng nhận' })
  async exportExcel(@Query() query: any, @Res() res: Response) {
    const buffer = await this.service.exportExcel(query);
    const filename = `Giay_Chung_Nhan_${new Date().toISOString().slice(0, 10)}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }

  // ==========================================
  // DANH MỤC CƠ SỞ
  // ==========================================

  @Get('co-so')
  @RequirePermissions('GCN_VIEW', 'GCN_CO_SO_VIEW', 'GCN_CO_SO_MANAGE')
  @ApiOperation({ summary: 'Danh sách Cơ sở / Nhà máy / Chi nhánh' })
  getCoSoList() {
    return this.service.getCoSoList();
  }

  @Post('co-so')
  @RequirePermissions('GCN_CO_SO_MANAGE')
  @ApiOperation({ summary: 'Thêm mới Cơ sở' })
  createCoSo(@Body() dto: any) {
    return this.service.createCoSo(dto);
  }

  @Put('co-so/:id')
  @RequirePermissions('GCN_CO_SO_MANAGE')
  @ApiOperation({ summary: 'Cập nhật Cơ sở' })
  updateCoSo(@Param('id', ParseIntPipe) id: number, @Body() dto: any) {
    return this.service.updateCoSo(id, dto);
  }

  @Delete('co-so/:id')
  @RequirePermissions('GCN_CO_SO_MANAGE')
  @ApiOperation({ summary: 'Xóa Cơ sở' })
  deleteCoSo(@Param('id', ParseIntPipe) id: number) {
    return this.service.deleteCoSo(id);
  }

  // ==========================================
  // DANH MỤC LOẠI GCN
  // ==========================================

  @Get('loai')
  @RequirePermissions('GCN_VIEW', 'GCN_LOAI_VIEW', 'GCN_LOAI_MANAGE')
  @ApiOperation({ summary: 'Danh sách Loại Giấy chứng nhận' })
  getLoaiGcnList() {
    return this.service.getLoaiGcnList();
  }

  @Post('loai')
  @RequirePermissions('GCN_LOAI_MANAGE')
  @ApiOperation({ summary: 'Thêm mới Loại GCN' })
  createLoaiGcn(@Body() dto: any) {
    return this.service.createLoaiGcn(dto);
  }

  @Put('loai/:id')
  @RequirePermissions('GCN_LOAI_MANAGE')
  @ApiOperation({ summary: 'Cập nhật Loại GCN' })
  updateLoaiGcn(@Param('id', ParseIntPipe) id: number, @Body() dto: any) {
    return this.service.updateLoaiGcn(id, dto);
  }

  @Delete('loai/:id')
  @RequirePermissions('GCN_LOAI_MANAGE')
  @ApiOperation({ summary: 'Xóa Loại GCN' })
  deleteLoaiGcn(@Param('id', ParseIntPipe) id: number) {
    return this.service.deleteLoaiGcn(id);
  }

  // ==========================================
  // DANH BẠ CƠ QUAN LIÊN HỆ
  // ==========================================

  @Get('co-quan')
  @RequirePermissions('GCN_VIEW', 'GCN_CO_QUAN_VIEW', 'GCN_CO_QUAN_MANAGE')
  @ApiOperation({ summary: 'Danh bạ Cơ quan quản lý & Tổ chức chứng nhận' })
  getCoQuanList(@Query('search') search?: string) {
    return this.service.getCoQuanList(search);
  }

  @Post('co-quan')
  @RequirePermissions('GCN_CO_QUAN_MANAGE')
  @ApiOperation({ summary: 'Thêm mới Cơ quan liên hệ' })
  createCoQuan(@Body() dto: any) {
    return this.service.createCoQuan(dto);
  }

  @Put('co-quan/:id')
  @RequirePermissions('GCN_CO_QUAN_MANAGE')
  @ApiOperation({ summary: 'Cập nhật Cơ quan liên hệ' })
  updateCoQuan(@Param('id', ParseIntPipe) id: number, @Body() dto: any) {
    return this.service.updateCoQuan(id, dto);
  }

  @Delete('co-quan/:id')
  @RequirePermissions('GCN_CO_QUAN_MANAGE')
  @ApiOperation({ summary: 'Xóa Cơ quan liên hệ' })
  deleteCoQuan(@Param('id', ParseIntPipe) id: number) {
    return this.service.deleteCoQuan(id);
  }

  // ==========================================
  // LỊCH SỬ DUY TRÌ
  // ==========================================

  @Post(':id/lich-su')
  @RequirePermissions('GCN_LICH_SU_CREATE', 'GCN_LICH_SU_MANAGE')
  @ApiOperation({ summary: 'Thêm bản ghi lịch sử duy trì / công văn / đánh giá / gia hạn' })
  addLichSu(@Param('id', ParseIntPipe) id: number, @Body() dto: any, @Req() req: any) {
    return this.service.addLichSu(id, dto, req.user?.userId, extractGxpActor(req));
  }

  @Delete('lich-su/:lichSuId')
  @RequirePermissions('GCN_LICH_SU_DELETE', 'GCN_LICH_SU_MANAGE')
  @ApiOperation({ summary: 'Xóa mềm bản ghi lịch sử duy trì (ALCOA+)' })
  deleteLichSu(
    @Param('lichSuId', ParseIntPipe) lichSuId: number,
    @Body() body: { reason?: string },
    @Query('reason') queryReason: string | undefined,
    @Req() req: any,
  ) {
    return this.service.deleteLichSu(lichSuId, body?.reason || queryReason, extractGxpActor(req));
  }

  // ==========================================
  // CRUD GIẤY CHỨNG NHẬN CHÍNH
  // ==========================================

  @Get('deleted')
  @RequirePermissions('SYSTEM_LOGS_VIEW', 'SYSTEM_LOGS', 'GCN_DELETE')
  @ApiOperation({ summary: 'Danh sách Giấy chứng nhận đã xóa mềm (dành cho QA / Admin)' })
  findDeleted() {
    return this.service.findDeleted();
  }

  @Get()
  @RequirePermissions('GCN_VIEW')
  @ApiOperation({ summary: 'Danh sách Giấy chứng nhận' })
  findAll(@Query() query: any) {
    return this.service.findAll(query);
  }

  @Get(':id')
  @RequirePermissions('GCN_VIEW')
  @ApiOperation({ summary: 'Chi tiết Giấy chứng nhận kèm lịch sử duy trì' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  @RequirePermissions('GCN_CREATE')
  @ApiOperation({ summary: 'Thêm mới Giấy chứng nhận' })
  create(@Body() dto: any, @Req() req: any) {
    return this.service.create(dto, extractGxpActor(req));
  }

  @Put(':id')
  @RequirePermissions('GCN_UPDATE', 'GCN_UPLOAD')
  @ApiOperation({ summary: 'Cập nhật Giấy chứng nhận' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: any, @Req() req: any) {
    return this.service.update(id, dto, extractGxpActor(req));
  }

  @Delete(':id')
  @RequirePermissions('GCN_DELETE')
  @ApiOperation({ summary: 'Xóa mềm Giấy chứng nhận (ALCOA+ — bắt buộc nhập lý do)' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { reason?: string },
    @Query('reason') queryReason: string | undefined,
    @Req() req: any,
  ) {
    return this.service.remove(id, body?.reason || queryReason, extractGxpActor(req));
  }

  @Post(':id/restore')
  @RequirePermissions('SYSTEM_LOGS_VIEW', 'SYSTEM_LOGS', 'GCN_DELETE')
  @ApiOperation({ summary: 'Khôi phục Giấy chứng nhận đã xóa mềm' })
  restore(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { reason?: string },
    @Req() req: any,
  ) {
    return this.service.restore(id, body?.reason, extractGxpActor(req));
  }
}
