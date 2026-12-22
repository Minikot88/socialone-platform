import match from '../../../assets/editorial/sample-reviewing-a-close-match.webp'
import controller from '../../../assets/editorial/sample-controller-comfort.webp'
import arcade from '../../../assets/editorial/sample-rainy-day-arcade.webp'
import voice from '../../../assets/editorial/sample-team-voice-etiquette.webp'
import gameNight from '../../../assets/editorial/sample-friends-game-night.webp'
import savings from '../../../assets/editorial/sample-weekend-savings.webp'
import budget from '../../../assets/editorial/sample-new-season-budget.webp'
import lantern from '../../../assets/editorial/sample-skin-lantern-patrol.webp'
import kite from '../../../assets/editorial/sample-skin-rain-kite.webp'
import compass from '../../../assets/editorial/sample-community-map-workshop.webp'

export const contentSections = [
  { id: 'stories', label: 'ข่าวและกิจกรรม', pages: [
    { id: 'promotions', label: 'โปรโมชั่น' }, { id: 'news', label: 'ข่าวเกม' },
    { id: 'skins', label: 'สกินใหม่' }, { id: 'events', label: 'กิจกรรม' },
    { id: 'calendar', label: 'ปฏิทิน' }, { id: 'articles', label: 'บทความ' },
  ] },
  { id: 'help', label: 'ช่วยเหลือ', pages: [
    { id: 'faq', label: 'คำถามที่พบบ่อย' }, { id: 'contact', label: 'ติดต่อเรา' },
    { id: 'support', label: 'ศูนย์ช่วยเหลือ' }, { id: 'terms', label: 'เงื่อนไขการใช้บริการ' },
    { id: 'privacy', label: 'ความเป็นส่วนตัว' }, { id: 'refunds', label: 'แนวทางคืนเงิน' },
    { id: 'affiliate', label: 'การเปิดเผย Affiliate' },
  ] },
] as const

export const homeEditorialMedia = { controller, arcade, voice, gameNight, savings, match }

type StoryType = 'promotions' | 'news' | 'skins' | 'events' | 'articles'
type Story = {
  id: string
  type: StoryType
  title: string
  summary: string
  readingTime: number
  image: string
  body: readonly string[]
  day?: string
  hour?: string
}

export const editorialStories: readonly Story[] = [
  {
    id: 'weekend-budget', type: 'promotions', title: 'สุดสัปดาห์เล่นเกมงบสบาย', readingTime: 3, image: savings,
    summary: 'ใช้รายการโปรดเทียบแพ็กเกจ และตั้งงบที่เหมาะกับเกมที่เล่นประจำ',
    body: [
      'เริ่มจากดูจำนวนหน่วยที่ต้องการใช้จริง แล้วเทียบยอดจ่ายของแต่ละแพ็กเกจในหน้ารายละเอียด แพ็กเกจราคาต่ำที่สุดอาจมีจำนวนหน่วยไม่พอกับที่ตั้งใจไว้',
      'บันทึกเกมที่กำลังเปรียบเทียบไว้ แล้วกลับไปตรวจราคาและสถานะของแพ็กเกจจากหน้าเกมก่อนตัดสินใจ',
    ],
  },
  {
    id: 'season-spend', type: 'promotions', title: 'วางงบสำหรับซีซันใหม่', readingTime: 4, image: budget,
    summary: 'แยกสิ่งที่อยากได้ทันทีจากรายการที่ค่อยกลับมาพิจารณาได้',
    body: ['จดราคาของไอเทมที่สนใจทั้งหมดไว้ก่อน แล้วเลือกซื้อทีละอย่างตามความถี่ที่เล่นและงบที่กำหนดไว้'],
  },
  {
    id: 'team-night', type: 'news', title: 'เตรียมทีมสำหรับค่ำคืนเล่นเกม', readingTime: 4, image: gameNight,
    summary: 'ไอเดียจัดตารางกับเพื่อนและตั้งค่าห้องเสียงให้คุยกันได้ชัด',
    body: [
      'ตกลงรอบเริ่มและรอบพักก่อนเปิดห้อง หากทีมมีเวลาไม่ตรงกันให้เริ่มจากโหมดสั้น แล้วค่อยเปลี่ยนเป็นโหมดที่ใช้เวลานานเมื่อสมาชิกมาครบ',
      'ทดสอบไมค์ก่อนเริ่มแมตช์และตั้งคำเรียกตำแหน่งให้ตรงกัน ใช้ข้อความสั้นที่บอกทั้งตำแหน่งและสิ่งที่อยากให้เพื่อนช่วย',
    ],
  },
  {
    id: 'match-review', type: 'news', title: 'ย้อนดูแมตช์สูสีให้ได้บทเรียน', readingTime: 6, image: match,
    summary: 'เลือกดูช่วงตัดสินใจสำคัญ แล้วจดว่าทีมเห็นข้อมูลอะไรในตอนนั้น',
    body: ['เลือกช่วงสั้นก่อนผลของการตัดสินใจปรากฏ เปรียบเทียบทางเลือกที่ทำได้จริงในจังหวะนั้น และหยิบหนึ่งข้อไปลองในแมตช์ถัดไป'],
  },
  {
    id: 'lantern-patrol', type: 'skins', title: 'Lantern Patrol', readingTime: 3, image: lantern,
    summary: 'คอนเซปต์ชุดนักสำรวจยามค่ำคืน ใช้สีอำพันตัดกับน้ำเงินเข้ม',
    body: ['คอนเซปต์สมมติเน้นโทนเย็นของเมืองหลังพระอาทิตย์ตก และใช้แสงอุ่นที่ตะเกียงเป็นจุดเด่น ภาพถ่ายตะเกียงประกอบเรื่องเป็นภาพสร้างบรรยากาศ'],
  },
  {
    id: 'rain-kite', type: 'skins', title: 'Rain Kite', readingTime: 3, image: kite,
    summary: 'คอนเซปต์สีและลายผ้าสำหรับนักเดินทางในช่วงลมทะเล',
    body: ['คอนเซปต์สมมติใช้ริ้วผ้าที่พริ้วตามลมเพื่อสื่อถึงการเคลื่อนไหว ภาพว่าวประกอบเรื่องเป็นภาพสร้างบรรยากาศ'],
  },
  {
    id: 'arcade-night', type: 'events', title: 'คืนอาร์เคดกับเพื่อน', readingTime: 2, image: arcade, day: '2026-12-19', hour: '19:00',
    summary: 'รอบตัวอย่างสำหรับกลุ่มเพื่อนที่อยากสลับลองหลายโหมดในคืนเดียว',
    body: ['ตัวอย่างรอบ 90 นาทีสำหรับกลุ่มเล็ก เริ่มด้วยโหมดสั้นสามรอบ แล้วเลือกรอบสุดท้ายด้วยการโหวตของกลุ่ม'],
  },
  {
    id: 'map-night', type: 'events', title: 'ฝึกอ่านแผนที่เป็นทีม', readingTime: 2, image: compass, day: '2026-12-20', hour: '18:30',
    summary: 'รอบตัวอย่างสำหรับซ้อมสื่อสารเส้นทางและวางจุดนัดหมาย',
    body: ['แบ่งบทบาทเป็นผู้บอกทางและผู้สรุปตำแหน่ง ให้แต่ละคนอธิบายเส้นทางของตัวเอง แล้วเทียบกับภาพรวมในตอนท้าย'],
  },
  {
    id: 'comfort', type: 'articles', title: 'จัดมุมเล่นเกมให้สบายมือ', readingTime: 5, image: controller,
    summary: 'ลองปรับความสูงของโต๊ะและตำแหน่งวางมือก่อนเลือกอุปกรณ์ใหม่',
    body: ['ขยับอุปกรณ์ให้อยู่ในระยะหยิบโดยไม่ต้องยื่นไหล่ ลองขยับตำแหน่งทีละอย่างเพื่อหาตำแหน่งที่ใช้ได้ทั้งการเล่นและงานอื่นบนโต๊ะ'],
  },
  {
    id: 'voice-chat', type: 'articles', title: 'ตั้งเสียงคุยทีมให้ฟังชัด', readingTime: 5, image: voice,
    summary: 'ทดสอบระดับเสียงก่อนเล่นจริง และแยกปุ่มเปิดไมค์จากปุ่มที่ใช้บ่อย',
    body: ['ให้เพื่อนช่วยฟังระดับเสียงในห้องส่วนตัวก่อนเริ่ม ลดเสียงแจ้งเตือนที่ไม่จำเป็น และวางปุ่มเปิดไมค์ในจุดที่มือกดถึงง่าย'],
  },
]

export const helpQuestions = [
  { id: 'packages', category: 'orders', title: 'ทดลองเลือกแพ็กเกจได้อย่างไร?', answer: 'เปิดตลาดเติมเกม เลือกเกมและแพ็กเกจ จากนั้นเปิดสรุปรายการเพื่อตรวจเกม จำนวน และยอดรวมก่อนดำเนินการ' },
  { id: 'identifier', category: 'orders', title: 'ควรทำอย่างไรเมื่อไม่แน่ใจว่า UID ถูกต้อง?', answer: 'เทียบชื่อเกมและ UID กับหน้าโปรไฟล์ในเกมอีกครั้ง หากเกมแยกเซิร์ฟเวอร์ ให้เลือกเซิร์ฟเวอร์ตามคำแนะนำบนหน้ารายละเอียดเกม' },
  { id: 'credits', category: 'payments', title: 'ยอดเงินใน Preview เป็นยอดเงินจริงหรือไม่?', answer: 'Wallet และประวัติใน Preview ใช้เครดิตตัวอย่างเพื่อทดลองขั้นตอน ตัวเลขเหล่านี้ไม่ถูกบันทึกในบัญชีจริง' },
  { id: 'refunds', category: 'payments', title: 'ตรวจคำขอคืนเงินได้ที่ไหน?', answer: 'เปิดประวัติคำสั่งซื้อ แล้วเลือกรายการที่ต้องการตรวจ ใช้เลขอ้างอิงของรายการเมื่อติดต่อฝ่ายช่วยเหลือ' },
  { id: 'seller', category: 'accounts', title: 'ตลาดไอดีเกมติดต่อผู้ขายอย่างไร?', answer: 'เปิดประกาศแล้วตรวจรายละเอียด ผู้ซื้อกับผู้ลงประกาศติดต่อกันภายนอก การซื้อขายและโอนบัญชีไม่อยู่ในขั้นตอนชำระเงินของ SocialOne' },
  { id: 'password', category: 'accounts', title: 'ควรให้รหัสผ่านกับฝ่ายช่วยเหลือหรือไม่?', answer: 'ใช้เลขอ้างอิงและคำอธิบายปัญหาในการติดต่อฝ่ายช่วยเหลือ เก็บรหัสผ่านและรหัสยืนยันไว้กับตัวเอง' },
] as const

export const previewPolicies = {
  terms: {
    title: 'เงื่อนไขการใช้บริการ',
    intro: 'ข้อควรตรวจสอบก่อนเลือกแพ็กเกจ ประกาศ หรือข้อเสนอจากผู้ขายภายนอก',
    sections: [
      { title: 'ก่อนยืนยันรายการ', text: 'ตรวจเกม แพ็กเกจ ภูมิภาค และข้อมูลผู้เล่นตามที่หน้ารายละเอียดแสดง รายการใน Preview มีไว้สำหรับทดลองขั้นตอน' },
      { title: 'ประกาศและข้อเสนอภายนอก', text: 'ตรวจเงื่อนไขผู้ให้บริการ เกม และผู้ลงประกาศจากต้นทางก่อนติดต่อ ไม่มีขั้นตอนชำระเงินผ่าน SocialOne ในตลาดประกาศไอดีเกม' },
      { title: 'เมื่อพบข้อมูลที่คลาดเคลื่อน', text: 'เปิดคำร้องช่วยเหลือพร้อมชื่อหน้าที่พบปัญหา รายละเอียดผู้ให้บริการ และเลขอ้างอิงถ้ามี' },
    ],
  },
  privacy: {
    title: 'ความเป็นส่วนตัว',
    intro: 'แนวทางใช้ข้อมูลตัวอย่างและช่องทางขอความช่วยเหลือด้านข้อมูลส่วนบุคคล',
    sections: [
      { title: 'ข้อมูลระหว่างทดลอง', text: 'ใช้ UID และรายละเอียดที่สร้างขึ้นสำหรับทดสอบ ฟอร์มใน Preview แสดงผลในหน้าปัจจุบันโดยไม่มีการส่งคำร้องหรือบันทึกข้อมูลบัญชี' },
      { title: 'การแชร์ข้อมูล', text: 'เลือกให้เฉพาะข้อมูลที่ช่วยตรวจสอบปัญหา หลีกเลี่ยงการส่งรหัสผ่าน รหัสยืนยัน หรือรายละเอียดการชำระเงิน' },
      { title: 'เมื่อเปิดเว็บไซต์ภายนอก', text: 'ตรวจนโยบายความเป็นส่วนตัวของปลายทางก่อนลงชื่อเข้าใช้หรือกรอกข้อมูล' },
    ],
  },
  refunds: {
    title: 'แนวทางคืนเงิน',
    intro: 'ขั้นตอนตรวจสถานะและเตรียมข้อมูลสำหรับขอความช่วยเหลือเรื่องรายการ',
    sections: [
      { title: 'ตรวจสถานะรายการ', text: 'ดูสถานะล่าสุดและเลขอ้างอิงจากหน้าประวัติ รายการที่อยู่ระหว่างดำเนินการอาจต้องรอการยืนยันจากผู้ให้บริการ' },
      { title: 'เพิ่มรายละเอียดในคำร้อง', text: 'ระบุชื่อเกมหรือบริการ เลขอ้างอิง และอาการที่พบ หากมีภาพหน้าจอให้ปิดข้อมูลที่ไม่เกี่ยวข้องก่อนแนบ' },
      { title: 'รายการใน Preview', text: 'การทดลองใช้เครดิตตัวอย่างไม่มีการชำระเงินหรือคืนยอดเงินจริง' },
    ],
  },
  affiliate: {
    title: 'การเปิดเผย Affiliate',
    intro: 'วิธีอ่านและตรวจสอบข้อเสนอที่พาไปยังเว็บไซต์ของร้านค้าภายนอก',
    sections: [
      { title: 'ข้อเสนอและค่าตอบแทน', text: 'เมื่อเปิดใช้งานลิงก์ Affiliate ในอนาคต SocialOne อาจได้รับค่าตอบแทนจากร้านค้าบางรายเมื่อมีการซื้อผ่านลิงก์นั้น' },
      { title: 'เปรียบเทียบก่อนเปิดร้านค้า', text: 'ตรวจราคา สต็อก การรับประกัน และเงื่อนไขการต่ออายุจากร้านค้าปลายทางในวันซื้อ' },
      { title: 'ตัวอย่างข้อเสนอ', text: 'รายละเอียดสินค้า สมาชิก และราคาใน Preview มีไว้ทดลองเปรียบเทียบหน้าจอ' },
    ],
  },
} as const

export type PreviewReview = {
  id: string
  game: string
  rating: number
  date: string
  body: string
  language?: 'th'
}

export const previewReviews: readonly PreviewReview[] = [
  { id: 'example-1', game: 'Garena RoV', rating: 5, date: '2026-12-14', body: 'ดูยอดรวมกับชื่อแพ็กเกจในหน้าสรุปได้ง่าย ก่อนกดยืนยันก็ยังย้อนกลับมาเลือกใหม่ได้', language: 'th' },
  { id: 'example-2', game: 'Garena Free Fire', rating: 4, date: '2026-12-12', body: 'คู่มือหาไอดีอยู่ใกล้ช่องกรอกดี อยากให้บอกวิธีแก้เมื่อกรอกผิดไว้ในหน้าสรุปด้วย', language: 'th' },
  { id: 'example-3', game: 'Valorant', rating: 4, date: '2026-12-09', body: 'ลองเทียบแพ็กเกจบนมือถือได้สะดวก และเห็นราคาอยู่กับแพ็กเกจที่เลือก', language: 'th' },
]
