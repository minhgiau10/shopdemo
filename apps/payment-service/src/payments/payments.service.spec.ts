import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PaymentService } from './payment.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';

describe('PaymentService', () => {
  let service: PaymentService;

  const prismaMock = {
    payment: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  };

  const createPaymentDto: CreatePaymentDto = {
    orderId: 'order-001',
    amount: 25000000,
    method: 'COD',
  };

  const mockPayment = {
    id: 'payment-001',
    orderId: 'order-001',
    userId: 'user-001',
    amount: 25000000,
    method: 'COD',
    transactionId: 'TXN_123456',
    paymentUrl: null,
    status: 'PENDING',
    createdAt: new Date(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    service = new PaymentService(prismaMock as unknown as PrismaService);
  });

  it('creates a COD payment record', async () => {
    prismaMock.payment.findUnique.mockResolvedValue(null);
    prismaMock.payment.create.mockResolvedValue(mockPayment);

    const result = await service.createPayment('user-001', createPaymentDto);

    expect(result).toEqual(mockPayment);
    expect(prismaMock.payment.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        orderId: 'order-001',
        userId: 'user-001',
        amount: 25000000,
        method: 'COD',
        status: 'PENDING',
        paymentUrl: null,
      }),
    });
  });

  it('updates an existing pending payment record', async () => {
    const updatedPayment = { ...mockPayment, amount: 30000000 };
    prismaMock.payment.findUnique.mockResolvedValue(mockPayment);
    prismaMock.payment.update.mockResolvedValue(updatedPayment);

    const result = await service.createPayment('user-001', {
      ...createPaymentDto,
      amount: 30000000,
    });

    expect(result).toEqual(updatedPayment);
    expect(prismaMock.payment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { orderId: 'order-001' },
        data: expect.objectContaining({ amount: 30000000, method: 'COD' }),
      }),
    );
    expect(prismaMock.payment.create).not.toHaveBeenCalled();
  });

  it('does not create another payment for an already paid order', async () => {
    prismaMock.payment.findUnique.mockResolvedValue({
      ...mockPayment,
      status: 'SUCCESS',
    });

    await expect(
      service.createPayment('user-001', createPaymentDto),
    ).rejects.toThrow(BadRequestException);

    expect(prismaMock.payment.create).not.toHaveBeenCalled();
    expect(prismaMock.payment.update).not.toHaveBeenCalled();
  });

  it('returns a payment by order id', async () => {
    prismaMock.payment.findUnique.mockResolvedValue(mockPayment);

    await expect(service.getPaymentByOrder('order-001')).resolves.toEqual(
      mockPayment,
    );
    expect(prismaMock.payment.findUnique).toHaveBeenCalledWith({
      where: { orderId: 'order-001' },
    });
  });

  it('returns payments newest first', async () => {
    prismaMock.payment.findMany.mockResolvedValue([mockPayment]);

    await expect(service.getAllPayments()).resolves.toEqual([mockPayment]);
    expect(prismaMock.payment.findMany).toHaveBeenCalledWith({
      orderBy: { createdAt: 'desc' },
    });
  });
});
