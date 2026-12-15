import { Controller, Get, Post, Body, Put, Patch, Param, Delete, ParseIntPipe, Query, UseGuards, Req } from '@nestjs/common';
import { HoSoService } from './ho-so.service';
import { CreateHoSoDto } from './dto/create-ho-so.dto';
import { UpdateHoSoDto } from './dto/update-ho-so.dto';
import { CapSoDto } from './dto/cap-so.dto';
import { GiaHanDto } from './dto/gia-han.dto';
import { ThayTheDto } from './dto/thay-the.dto';
import { QuyDinhTamThoiDto } from './dto/quy-dinh-tam-thoi.dto';
import { TaiLieuDto, UpdateTaiLieuDto, ReplaceTaiLieuDto } from './dto/tai-lieu.dto';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RequirePermissions } from '../auth/decorators/roles.decorator';
import { extractGxpActor } from '../common/gxp/gxp-audit.util';

@ApiTags('Hồ Sơ')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('ho-so')
export class HoSoController {
  constructor(private readonly hoSoService: HoSoService) {}

  @Post()
  @ApiOperation({ summary: 'Tạo mới hồ sơ' })
  @RequirePermissions('HOSO_CREATE')
  create(@Body() createHoSoDto: CreateHoSoDto, @Req() req: any) {
    return this.hoSoService.create(createHoSoDto, req.user?.userId, extractGxpActor(req));
  }

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách hồ sơ (có filter)' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'loai_ho_so', required: false })
  @ApiQuery({ name: 'tinh_trang', required: false })
  @ApiQuery({ name: 'cong_ty_id', required: false })
  @ApiQuery({ name: 'ngay_het_han_from', required: false })
  @ApiQuery({ name: 'ngay_het_han_to', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @RequirePermissions('HOSO_VIEW')
  findAll(@Query() query: any) {
    return this.hoSoService.findAll(query);
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Thống kê và danh sách hồ sơ theo trạng thái' })
  @RequirePermissions('HOSO_VIEW')
  dashboard(@Query() query: { category?: string; page?: string; limit?: string }) {
    return this.hoSoService.dashboard(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy thông tin chi tiết hồ sơ' })
  @RequirePermissions('HOSO_VIEW')
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.hoSoService.findOne(id, req.user);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Cập nhật hồ sơ' })
  @RequirePermissions('HOSO_UPDATE')
  update(@Param('id', ParseIntPipe) id: number, @Body() updateHoSoDto: UpdateHoSoDto, @Req() req: any) {
    return this.hoSoService.update(id, updateHoSoDto, req.user?.userId, extractGxpActor(req));
  }

  @Patch(':id/cap-so')
  @ApiOperation({ summary: 'Cấp số công bố cho hồ sơ' })
  @RequirePermissions('HOSO_CAP_SO', 'HOSO_UPDATE')
  capSo(@Param('id', ParseIntPipe) id: number, @Body() capSoDto: CapSoDto, @Req() req: any) {
    return this.hoSoService.capSo(id, capSoDto, req.user?.userId);
  }

  @Post(':id/gia-han')
  @ApiOperation({ summary: 'Gia hạn hồ sơ' })
  @RequirePermissions('HOSO_GIA_HAN', 'HOSO_UPDATE')
  giaHan(@Param('id', ParseIntPipe) id: number, @Body() giaHanDto: GiaHanDto, @Req() req: any) {
    return this.hoSoService.giaHan(id, giaHanDto, req.user?.userId);
  }

  @Patch(':id/quy-dinh-tam-thoi')
  @ApiOperation({ summary: 'Áp dụng / hủy quy định tạm thời duy trì hiệu lực hồ sơ' })
  @RequirePermissions('HOSO_UPDATE')
  apDungQuyDinh(
    @Param('id', ParseIntPipe) id: number,
    @Body() quyDinhDto: QuyDinhTamThoiDto,
    @Req() req: any
  ) {
    return this.hoSoService.apDungQuyDinh(id, quyDinhDto, req.user?.userId);
  }

  @Post(':id/thay-the')
  @ApiOperation({ summary: 'Thay thế hồ sơ (Đổi số công bố)' })
  @RequirePermissions('HOSO_THAY_THE', 'HOSO_UPDATE')
  thayThe(@Param('id', ParseIntPipe) id: number, @Body() thayTheDto: ThayTheDto, @Req() req: any) {
    return this.hoSoService.thayThe(id, thayTheDto, req.user?.userId);
  }

  @Post(':id/thay-doi')
  @ApiOperation({ summary: 'Thêm lịch sử thay đổi bổ sung' })
  @RequirePermissions('HOSO_THAY_DOI_CREATE', 'HOSO_THAY_DOI')
  thayDoi(@Param('id', ParseIntPipe) id: number, @Body() thayDoiDto: import('./dto/thay-doi.dto').ThayDoiDto, @Req() req: any) {
    return this.hoSoService.thayDoi(id, thayDoiDto, req.user?.userId);
  }

  @Patch(':id/lich-su-thay-doi/:lichSuId')
  @ApiOperation({ summary: 'Cập nhật lịch sử thay đổi' })
  @RequirePermissions('HOSO_THAY_DOI_UPDATE', 'HOSO_THAY_DOI')
  updateLichSuThayDoi(
    @Param('id', ParseIntPipe) id: number,
    @Param('lichSuId', ParseIntPipe) lichSuId: number,
    @Body() thayDoiDto: import('./dto/thay-doi.dto').ThayDoiDto,
    @Req() req: any
  ) {
    return this.hoSoService.updateLichSuThayDoi(id, lichSuId, thayDoiDto, req.user?.userId);
  }

  @Delete(':id/lich-su-thay-doi/:lichSuId')
  @ApiOperation({ summary: 'Xóa mềm lịch sử thay đổi (ALCOA+)' })
  @RequirePermissions('HOSO_THAY_DOI_DELETE', 'HOSO_THAY_DOI', 'HOSO_DELETE')
  deleteLichSuThayDoi(
    @Param('id', ParseIntPipe) id: number,
    @Param('lichSuId', ParseIntPipe) lichSuId: number,
    @Body() body: { reason?: string },
    @Query('reason') queryReason: string | undefined,
    @Req() req: any
  ) {
    return this.hoSoService.deleteLichSuThayDoi(
      id,
      lichSuId,
      req.user?.userId,
      body?.reason || queryReason,
      extractGxpActor(req),
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Xóa mềm hồ sơ (ALCOA+ — bắt buộc nhập lý do)' })
  @RequirePermissions('HOSO_DELETE')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { reason?: string },
    @Query('reason') queryReason: string | undefined,
    @Req() req: any,
  ) {
    return this.hoSoService.remove(id, body?.reason || queryReason, extractGxpActor(req));
  }

  @Post(':id/restore')
  @ApiOperation({ summary: 'Khôi phục hồ sơ đã xóa mềm' })
  @RequirePermissions('SYSTEM_LOGS_VIEW', 'SYSTEM_LOGS', 'HOSO_DELETE')
  restore(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { reason?: string },
    @Req() req: any,
  ) {
    return this.hoSoService.restore(id, body?.reason, extractGxpActor(req));
  }

  @Post(':id/tai-lieu')
  @ApiOperation({ summary: 'Thêm tài liệu đính kèm theo loại tài liệu' })
  @RequirePermissions('HOSO_TAI_LIEU_UPLOAD', 'HOSO_TAI_LIEU')
  addTaiLieu(@Param('id', ParseIntPipe) id: number, @Body() data: TaiLieuDto, @Req() req: any) {
    return this.hoSoService.addTaiLieu(id, data, req.user?.userId, req.user);
  }

  @Patch(':id/tai-lieu/:taiLieuId')
  @ApiOperation({ summary: 'Cập nhật thông tin & trường động tài liệu đính kèm' })
  @RequirePermissions('HOSO_TAI_LIEU_UPLOAD', 'HOSO_TAI_LIEU_REPLACE', 'HOSO_TAI_LIEU')
  updateTaiLieu(
    @Param('id', ParseIntPipe) id: number,
    @Param('taiLieuId', ParseIntPipe) taiLieuId: number,
    @Body() data: UpdateTaiLieuDto,
    @Req() req: any,
  ) {
    return this.hoSoService.updateTaiLieu(id, taiLieuId, data, req.user?.userId, req.user);
  }

  @Delete(':id/tai-lieu/:taiLieuId')
  @ApiOperation({ summary: 'Xóa mềm tài liệu đính kèm (ALCOA+)' })
  @RequirePermissions('HOSO_TAI_LIEU_DELETE', 'HOSO_TAI_LIEU', 'HOSO_DELETE')
  deleteTaiLieu(
    @Param('id', ParseIntPipe) id: number,
    @Param('taiLieuId', ParseIntPipe) taiLieuId: number,
    @Body() body: { reason?: string },
    @Query('reason') queryReason: string | undefined,
    @Req() req: any
  ) {
    return this.hoSoService.deleteTaiLieu(
      id,
      taiLieuId,
      req.user?.userId,
      req.user,
      body?.reason || queryReason,
      extractGxpActor(req),
    );
  }

  @Post(':id/tai-lieu/:taiLieuId/thay-the')
  @ApiOperation({ summary: 'Upload thay thế tài liệu (Giữ lại bản cũ và đánh dấu hết hiệu lực)' })
  @RequirePermissions('HOSO_TAI_LIEU_REPLACE', 'HOSO_TAI_LIEU')
  replaceTaiLieu(
    @Param('id', ParseIntPipe) id: number,
    @Param('taiLieuId', ParseIntPipe) taiLieuId: number,
    @Body() data: ReplaceTaiLieuDto,
    @Req() req: any
  ) {
    return this.hoSoService.replaceTaiLieu(id, taiLieuId, data, req.user?.userId, req.user);
  }
}
