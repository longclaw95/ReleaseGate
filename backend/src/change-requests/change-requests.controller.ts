import { Body, Controller, Delete, Get, HttpCode, Param, Post, Headers, Query, BadRequestException } from '@nestjs/common';
import { ChangeRequestsService } from './change-requests.service.js';
import { CreateChangeRequestDto } from './dto/create-change-request.dto.js';
import { DecideChangeRequestDto } from './dto/decide-change-request.dto.js';
import { Actor } from '../domain/change-request/change-request.domain.service.js';
import { UserRole } from '../domain/change-request/types.js';

/*
 * Auth simplifiée pour la démo : l'acteur est passé en headers.
 * X-User-Id  : identifiant de l'utilisateur
 * X-User-Role: rôle parmi REQUESTER | APPROVER | MANAGER | READER
 * En production, ces valeurs viendraient d'un JWT validé.
 */
function extractActor(userId: string | undefined, userRole: string | undefined): Actor {
  if (!userId || !userRole) {
    throw new BadRequestException('Headers X-User-Id et X-User-Role requis');
  }
  if (!Object.values(UserRole).includes(userRole as UserRole)) {
    throw new BadRequestException(`Role invalide : ${userRole}`);
  }
  return { id: userId, role: userRole as UserRole };
}

@Controller('change-requests')
export class ChangeRequestsController {
  constructor(private readonly service: ChangeRequestsService) {}

  @Post()
  @HttpCode(201)
  create(
    @Headers('x-user-id') userId: string,
    @Headers('x-user-role') userRole: string,
    @Body() dto: CreateChangeRequestDto,
  ) {
    return this.service.create(extractActor(userId, userRole), dto);
  }

  @Post(':id/decisions')
  @HttpCode(201)
  decide(
    @Headers('x-user-id') userId: string,
    @Headers('x-user-role') userRole: string,
    @Param('id') id: string,
    @Body() dto: DecideChangeRequestDto,
  ) {
    return this.service.decide(extractActor(userId, userRole), id, dto);
  }

  @Delete(':id')
  @HttpCode(200)
  cancel(
    @Headers('x-user-id') userId: string,
    @Headers('x-user-role') userRole: string,
    @Param('id') id: string,
  ) {
    return this.service.cancel(extractActor(userId, userRole), id);
  }

  @Get()
  @HttpCode(200)
  findAll(@Query('status') status?: string) {
    return this.service.findAll(status);
  }

  @Get(':id')
  @HttpCode(200)
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Get(':id/history')
  @HttpCode(200)
  getHistory(@Param('id') id: string) {
    return this.service.getHistory(id);
  }
}
