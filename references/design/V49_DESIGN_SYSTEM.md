> Canonical UI/UX reference and design requirements. The implementation directions below are not current execution authorization; follow the root `AGENTS.md` and project pause.

# UX/UI design system — Calm Sapphire, slim Version 49
**ความต้องการหลัก:** สมัยใหม่และมี fantasy นิด ๆ แต่ต้องเป็นทางการ สบายตา, Slim/Clean ไม่บวม, ใช้ได้จริง เข้าใจใน 3 วินาที, Thai first. ใช้ assets เดิมและ layout pattern เดียวกัน User/Admin. Version 49 เป็น source of truth สำหรับหน้าตาใหม่; old files ใน history ใช้อ้างอิงเท่านั้น.

## สี (จาก theme-v43.css + design-v49.css)

ใช้พื้นหลังหลัก Light `#F2F5FA` ตาม computed CSS จากต้นแบบ V49 หน้าแรกมี gradient ตามต้นแบบ
ผู้ใช้เปิด Dark Mode ผ่านตัวสลับธีมและระบบจำค่าที่เลือกไว้

| Token | Light | Dark | ความหมาย |
|---|---|---|---|
| --brand-primary | #205B9C | #205B9C | primary actions พื้นน้ำเงินข้อความขาว |
| --brand-bright | #286BB0 | #286BB0 | secondary brand blue |
| --brand-deep | #12345B | #12345B | brand depth |
| --brand-orange | #FF7B2C | #FF7B2C | เฉพาะ logo/รายละเอียดภาพ/จุดสำคัญจริง ไม่ใช่สีปุ่มพื้นหลัก |
| --navy | #172C46 | #EDF4FC | main text |
| --sub | #52667E | #B6C8DC | secondary text |
| --blue | #20598E | #A7CCF5 | ราคา/links/selected content |
| --bg | #F2F5FA | #0F1A2B | canvas |
| --surface | #FFFFFF | #17283C | card/panel |
| --line | #DCE5EF | #34495F | border |
| --soft | #EAF2FB | #20364E | selected/summary |
| --accent | #3877B5 | #87B8ED | selection border/focus |
| --success-ink | #16684E | #A5E8C9 | success |
| --success-soft | #E8F6EE | #1A3C35 | success ground |
| --featured-ink | #86451B | #FFD2B7 | featured accent (sparingly) |
| --featured-soft | #FFF0E6 | #3B2B25 | featured ground |

Appbar/footer navy #10263F, subtle cool gradient, active navigation blue. Primary/action including "สร้างคำขอและชำระ", payment, checkout, utility buy, hero CTA สีน้ำเงินเหมือนกัน. Ghost = neutral surface + border + navy text. Danger/error semantic red; warning amber; success green. ไม่ใช้สีเป็นสัญญาณเดียว; icon + text. Focus ring contrast ชัด. ไม่วางสีส้มลงทุกข้อความ/ปุ่ม. 
Typography: ใช้ Noto Sans Thai/Inter ที่มาพร้อม asset; ฟอนต์ Caveat เฉพาะงาน hero/ข้อความบนปกเกมแนวลายมือ. UI text อ่านง่าย, base ประมาณ 16px, label 14px ขึ้น, metadata 12–13px ไม่ลดจนอ่านไม่ออก. 
Spacing v49: gap clamp(8px,.85vw,12px), panel padding clamp(12px,1vw,15px), compact control สูง ~36px desktop (mobile ~40–44px ตาม content/touch target), padding 6x11, border radius 7–10px, large feature ~13px. ไม่บังคับความสูงจน text clip; responsive tap targets/keyboard. Header catalog title ~76px desktop/tablet, mobile ~65px min, รูปตกแต่ง absolute ไม่กำหนดความสูง. 
## Responsive / layout
17 preset widths×height: 320×720,360×800,390×844,430×932,640×900,641×900,768×1024,820×1024,844×390,960×720,961×720,1024×768,1180×820,1181×820,1440×900,1920×1080,2560×1440. ทดสอบ breakpoints รวมค่าขอบทั้งสองฝั่ง และความกว้างอื่นแบบ fluid; no page-wide overflow. Desktop show sidebar, filter collapsible in mobile/tablet <=960 default collapsed, desktop expanded; when resize update state/aria; checkbox grouping correct/reset. Tablet filter เมื่อเปิดเรียงสองกลุ่ม/ตัวเลือกย่อย ไม่ทิ้งพื้นที่ว่างมาก; ปุ่มล้างกระชับ. Mobile columns 2/1 ตามเนื้อหา, category tabs grid/wrap; header nav horizontal scroll ซ่อน scrollbar ตามที่เหมาะ, bottom nav accessible. Cards สูงเท่ากันต่อ row; ราคาชิดแนวเดียว; tablet vs desktop widths fluid. Footer bottom when short content. Table row density; mobile reflow record cards, comparison table accessible local horizontal scroll.
## Components
- AppBar: logo white/light variant บน dark navy, search, cart count, account, menu, theme/language และ footer, no oversize. Favicon/app icon; preserve aspect ratio 750:157 and SVG icon consistency.
- Market navigation: 9 tabs home, game, social, account market, gear, membership, mobile, prepaid, activities. Breadcrumb, header title, one useful subtitle only, activity link, no redundant explanatory banners. 
- Catalog: blue signature game art, game cards with favorite/starting price, grid no pagination limit 10 for game catalog, vertical page scroll shows all games; search/filter/sort with result count. Account and gear catalog use same shell. 
- Utility/Membership: full-width provider picker in 3 cols desktop; brand sketches uniform image 54px desktop / 47px mobile v49, mobile cards ~96px min, clearly selected radio marker. Choose contact/phone next, packages left + order summary right sticky desktop and below on mobile. Package tiles separate value/price, avoid oversize. 
- Game purchase detail: same game selection, compact 16:9 game-specific activity posters above form, uid validation, currency amount dark band white readable text, actual Thai baht cost separate light/dark ground, selected ring/tick, summary separated from CTA. Keep image ratios and typography, no fake price info.
- Social: platform line art consistent custom original sketch icons, platform tabs/list, category/service dropdown, single/multi URL selector, saved links, quantity, compact summary with price/1k, links, ETA, total, wallet balance / remaining. Submit blue. 
- Listings: original design (do not reproduce competitor image/interface). Gallery of relevant own/authorized images only, zoom/thumbs/thumbnails, item code and title, status/price/features and details, rank/level/server, pros/info vs terms, contact/report, related accounts. Avoid claims not actually supported.
- Homepage: soft attractive background not busy; market shortcuts, games and events + social, account marketplace, gear, membership/mobile/prepaid; multiple rails with small 16:9 cards; no scrollbars on carousels; user can tap arrow/swipe horizontally and auto cycle smoothly. 
- Activity: central poster gallery aspect 3:4 in current v49; horizontal 16:9 on home/game detail. Filter & search, detail, date/status. Extend mock seed to cover all seven market types and promotions; verify current coverage before claiming completion. Activity CRUD title/market/subject/type/date/status/description/image/link, preview.
- Wallet/checkout: single-page payment selected, clear status, summary/coupon/cart items, QR mock, no visible fake refund for OpenID. Order history compact searchable table, detail tracking + explicit back to order history, shop-branded receipt screenshot/download/print only when completed, mark mock financial data as simulated.
- Support: attach file then detail visible name/attached state, admin open/download by role; accessibility named controls match visible label (Voice Control).
- Admin: professional quiet theme, sidebar categories, CRUD in place, tables, search filters, consistent dialogs, KPI/analytics, status mark, inline management; no fake data in production. 
## Animation/accessibility
Use transform/opacity transitions 150–250ms typical, route <=500ms, avoid layout thrash. Smooth scroll carousel with auto timer, no visible pause button per current request but pause on hover/focus/drag and reduced-motion; previous/next disabled appropriately, keyboard Home/End, swipe; hide scrollbar only if still navigable. Use `prefers-reduced-motion`, no movement/auto timer if requested. Respect keyboard focus, native form label, accessible names, live status and errors; AA 4.5:1 body text and 3:1 applicable large/nontext; no contrast dependent on color alone. Test visual screenshot plus DOM. 
## Reference assets
Use retained files in `references/assets/v49-design-references/01_Web_Assets/` and `03_Design_References/`; owner feedback and screen/action inventories remain canonical requirements. The removed handoff build is not part of this repository. Earlier uploaded reference images are inspiration, not final layout. Preserve design identity; don't reuse foreign marketplace branding, screenshots or exact interface as own.
