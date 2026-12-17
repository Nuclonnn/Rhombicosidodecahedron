import type { Prisma } from '@prisma/client';

/**
 * Возвращает остатки по всем позициям заказа внутри открытой транзакции.
 * Сортировка по variantId предотвращает дедлоки при параллельных отменах и оформлениях.
 */
export async function restoreOrderStock(
  tx: Prisma.TransactionClient,
  orderId: bigint,
): Promise<void> {
  const items = await tx.orderItem.findMany({
    where: { orderId },
    select: { variantId: true, quantity: true },
    orderBy: { variantId: 'asc' },
  });

  for (const item of items) {
    await tx.$executeRaw`
      UPDATE product_variants
      SET stock = stock + ${item.quantity}
      WHERE id = ${item.variantId}
    `;
  }
}
