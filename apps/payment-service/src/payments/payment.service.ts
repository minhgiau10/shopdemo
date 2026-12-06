import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';

@Injectable()
export class PaymentService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async createPayment(userId: string, dto: CreatePaymentDto) {
    const existing = await this.prisma.payment.findUnique({
      where: { orderId: dto.orderId },
    });
    if (existing && existing.status === 'SUCCESS') {
      throw new BadRequestException('Đơn hàng này đã được thanh toán');
    }

    const txnRef = `TXN_${Date.now()}`;

    const payment = existing
      ? await this.prisma.payment.update({
          where: { orderId: dto.orderId },
          data: {
            amount: dto.amount,
            method: dto.method,
            transactionId: txnRef,
            paymentUrl: null,
            status: 'PENDING',
          },
        })
      : await this.prisma.payment.create({
          data: {
            orderId: dto.orderId,
            userId,
            amount: dto.amount,
            method: dto.method,
            transactionId: txnRef,
            paymentUrl: null,
            status: 'PENDING',
          },
        });

    return payment;
  }

  async getPaymentByOrder(orderId: string) {
    return this.prisma.payment.findUnique({ where: { orderId } });
  }

  async getAllPayments() {
    return this.prisma.payment.findMany({ orderBy: { createdAt: 'desc' } });
  }
}
