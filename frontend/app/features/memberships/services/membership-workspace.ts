import hboMax from '../../../assets/membership/hbo-max.webp'
import netflix from '../../../assets/membership/netflix.webp'
import youtube from '../../../assets/membership/youtube.webp'
import disney from '../../../assets/membership/disney-plus.webp'
import chatgpt from '../../../assets/membership/chatgpt.webp'
import gemini from '../../../assets/membership/gemini.webp'
import notion from '../../../assets/membership/notion.webp'
import figma from '../../../assets/membership/figma.webp'
import spotify from '../../../assets/membership/spotify.webp'
import dropbox from '../../../assets/membership/dropbox.webp'

type Bilingual = { th: string; en: string }
type Category = 'streaming' | 'ai' | 'productivity' | 'creative' | 'digital'

export interface WorkspacePlan {
  id: string
  title: string
  duration: Bilingual
  feature: Bilingual
  price: number
  regularPrice?: number
  destination?: string
}

export interface WorkspacePlatform {
  id: string
  name: string
  category: Category
  logo?: string
  destination?: string
  plans: readonly WorkspacePlan[]
}

const language = (th: string, en: string): Bilingual => ({ th, en })

export const workspaceCategories: readonly { id: Category; label: Bilingual }[] = [
  { id: 'streaming', label: language('สตรีมมิง', 'Streaming') },
  { id: 'ai', label: language('AI', 'AI') },
  { id: 'productivity', label: language('ทำงาน', 'Productivity') },
  { id: 'creative', label: language('งานสร้างสรรค์', 'Creative Tools') },
  { id: 'digital', label: language('บริการดิจิทัล', 'Digital Services') },
]

const month = language('รายเดือน', 'Monthly')
const days30 = language('30 วัน', '30 days')
const year = language('รายปี', 'Yearly')

// These are design fixtures in THB, kept independent from the sourced
// affiliate catalog. The destinations are provider information pages only.
export const workspacePlatforms: readonly WorkspacePlatform[] = [
  {
    id: 'hbo-max', name: 'HBO Max', category: 'streaming', logo: hboMax,
    destination: 'https://www.hbomax.com/th/th',
    plans: [
      { id: 'hbo-4k', title: 'HBO Max 4K', duration: days30, feature: language('ภาพ 4K UHD · โปรไฟล์ส่วนตัว', '4K UHD · Personal profile'), price: 99, regularPrice: 299 },
      { id: 'hbo-hd', title: 'HBO Max HD', duration: days30, feature: language('ภาพ Full HD · ดูบนอุปกรณ์ที่รองรับ', 'Full HD · Supported devices'), price: 59, regularPrice: 199 },
      { id: 'hbo-monthly', title: 'HBO Max Standard', duration: month, feature: language('เลือกดูซีรีส์และภาพยนตร์', 'Film and series library'), price: 149, regularPrice: 199 },
      { id: 'hbo-yearly', title: 'HBO Max Premium', duration: year, feature: language('ภาพ 4K · เหมาะกับการใช้งานต่อเนื่อง', '4K · Designed for ongoing viewing'), price: 1450 },
    ],
  },
  {
    id: 'netflix', name: 'Netflix', category: 'streaming', logo: netflix,
    destination: 'https://help.netflix.com/th/node/24926',
    plans: [
      { id: 'netflix-standard', title: 'Netflix Standard', duration: month, feature: language('ภาพ Full HD · ภาพยนตร์และซีรีส์', 'Full HD · Movies and series'), price: 179, regularPrice: 219 },
      { id: 'netflix-premium', title: 'Netflix Premium', duration: month, feature: language('ภาพ 4K UHD · โปรไฟล์ส่วนตัว', '4K UHD · Personal profile'), price: 289 },
    ],
  },
  {
    id: 'youtube', name: 'YouTube', category: 'streaming', logo: youtube,
    destination: 'https://www.youtube.com/premium',
    plans: [
      { id: 'youtube-premium', title: 'YouTube Premium', duration: month, feature: language('ดูวิดีโอแบบไม่มีโฆษณา', 'Ad-free videos'), price: 129 },
      { id: 'youtube-music', title: 'YouTube Music Premium', duration: month, feature: language('เล่นเพลงเบื้องหลังบนอุปกรณ์ที่รองรับ', 'Background music on supported devices'), price: 99 },
    ],
  },
  {
    id: 'disney-plus', name: 'Disney+', category: 'streaming', logo: disney,
    destination: 'https://www.disneyplus.com/',
    plans: [
      { id: 'disney-monthly', title: 'Disney+ Monthly', duration: month, feature: language('รวมภาพยนตร์และซีรีส์สำหรับครอบครัว', 'Film and family series library'), price: 159 },
      { id: 'disney-yearly', title: 'Disney+ Annual', duration: year, feature: language('รูปแบบสมาชิกระยะ 12 เดือน', 'Twelve-month membership format'), price: 1459 },
    ],
  },
  {
    id: 'chatgpt', name: 'ChatGPT', category: 'ai', logo: chatgpt,
    destination: 'https://chatgpt.com/pricing/',
    plans: [
      { id: 'chatgpt-plus', title: 'ChatGPT Plus', duration: month, feature: language('ตัวอย่างแผนสำหรับเขียนและวิเคราะห์ไฟล์', 'Example plan for writing and file analysis'), price: 690 },
    ],
  },
  {
    id: 'gemini', name: 'Google Gemini', category: 'ai', logo: gemini,
    destination: 'https://one.google.com/about/google-ai-plans/',
    plans: [
      { id: 'gemini-pro', title: 'Google AI Pro', duration: month, feature: language('ตัวอย่างแผนผู้ช่วย AI และพื้นที่จัดเก็บ', 'Example AI assistant and storage plan'), price: 649 },
    ],
  },
  {
    id: 'notion', name: 'Notion', category: 'productivity', logo: notion,
    destination: 'https://www.notion.com/pricing',
    plans: [
      { id: 'notion-plus', title: 'Notion Plus', duration: month, feature: language('พื้นที่ทำงานสำหรับโน้ตและโปรเจกต์', 'Workspace for notes and projects'), price: 349 },
      { id: 'notion-business', title: 'Notion Business', duration: month, feature: language('สิทธิ์และพื้นที่ทำงานของทีม', 'Team access and workspace'), price: 549 },
    ],
  },
  {
    id: 'figma', name: 'Figma', category: 'creative', logo: figma,
    destination: 'https://www.figma.com/pricing/',
    plans: [
      { id: 'figma-professional', title: 'Figma Professional', duration: month, feature: language('ออกแบบ สร้างต้นแบบ และทำงานร่วมกัน', 'Design, prototyping and collaboration'), price: 449 },
    ],
  },
  {
    id: 'spotify', name: 'Spotify', category: 'streaming', logo: spotify,
    destination: 'https://www.spotify.com/th-th/premium/',
    plans: [
      { id: 'spotify-individual', title: 'Spotify Premium Individual', duration: month, feature: language('ฟังเพลงแบบไม่มีโฆษณาสำหรับผู้ใช้หนึ่งคน', 'Ad-free music for one listener'), price: 129 },
    ],
  },
  {
    id: 'dropbox', name: 'Dropbox', category: 'digital', logo: dropbox,
    destination: 'https://www.dropbox.com/plans',
    plans: [
      { id: 'dropbox-plus', title: 'Dropbox Plus', duration: month, feature: language('พื้นที่จัดเก็บและซิงก์ไฟล์', 'Cloud storage and file sync'), price: 319 },
    ],
  },
]

const providerPages = new Set(workspacePlatforms.flatMap(platform => [
  platform.destination,
  ...platform.plans.map(plan => plan.destination),
].filter((url): url is string => !!url)))

export function safeWorkspaceDestination(url: string | undefined): string | undefined {
  return url && providerPages.has(url) ? url : undefined
}
