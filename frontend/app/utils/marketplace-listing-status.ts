export const listingStatusLabels: Readonly<Record<string, string>> = {
  draft: 'ฉบับร่าง',
  review: 'รอตรวจสอบ',
  published: 'เผยแพร่',
  rejected: 'ปฏิเสธแล้ว',
  archived: 'เก็บถาวร',
};

export const listingReportStatusLabels: Readonly<Record<string, string>> = {
  open: 'เปิด',
  reviewing: 'กำลังตรวจสอบ',
  actioned: 'ดำเนินการแล้ว',
  dismissed: 'ยกคำร้อง',
};

export const listingReportReasonLabels: Readonly<Record<string, string>> = {
  scam: 'สงสัยหลอกลวง',
  prohibited: 'เนื้อหาต้องห้าม',
  misleading: 'ข้อมูลชวนเข้าใจผิด',
  duplicate: 'ประกาศซ้ำ',
  unsafe_contact: 'ช่องทางติดต่อไม่ปลอดภัย',
  other: 'อื่น ๆ',
};
