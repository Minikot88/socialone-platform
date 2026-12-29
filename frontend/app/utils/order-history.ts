export type CustomerOrder = {
  id: string
  order_number: string
  status: string
  currency_code: string
  total_minor: string
  created_at: string
  fromCommerceOrderItemsOrderId?: Array<{ id: string; product_name_snapshot: string; variant_name_snapshot: string; quantity: string; line_total_minor: string }>
  fromCommerceOrderStatusHistoryOrderId?: Array<{ new_status: string; created_at: string }>
  fromCommerceReceiptsOrderId?: { id: string } | null
}

export const orderStatuses: Readonly<Record<string, string>> = {
  pending: 'รอดำเนินการ',
  awaiting_payment: 'รอการชำระเงิน',
  processing: 'กำลังดำเนินการ',
  completed: 'ดำเนินการสำเร็จ',
  failed: 'รายการไม่สำเร็จ',
  cancelled: 'ยกเลิกรายการ',
  partially_refunded: 'คืนเครดิตบางส่วน',
  refunded: 'คืนเครดิตแล้ว',
  unknown: 'รอตรวจสอบผลรายการ',
}

const englishOrderStatuses: Readonly<Record<string, string>> = {
  pending: 'Pending',
  awaiting_payment: 'Awaiting payment',
  processing: 'Processing',
  completed: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
  partially_refunded: 'Partially refunded',
  refunded: 'Refunded',
  unknown: 'Awaiting verification',
}

export function formatOrderStatus(status: string, locale = 'th') {
  if (locale === 'en') return englishOrderStatuses[status] ?? 'Awaiting status verification'
  return orderStatuses[status] ?? 'รอตรวจสอบสถานะ'
}
