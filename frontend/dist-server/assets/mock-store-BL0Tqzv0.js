import { defineStore } from "pinia";
import { shallowRef } from "vue";
// src/v49/mock-repositories.ts
var catalogFixture = [
	{
		id: "game-pack-100",
		market: "games",
		title: "แพ็ก 100 เครดิต (RoV)",
		description: "ตัวอย่างแพ็กเติมเกม RoV คูปองเข้าไว",
		priceMinor: 4900,
		stock: null,
		published: true,
		category: "RoV",
		unitLabel: "100 คูปอง",
		openIdOnly: true,
		meta: {
			game: "RoV",
			mode: "OpenID"
		}
	},
	{
		id: "game-pack-350",
		market: "games",
		title: "แพ็ก 350 เครดิต (VALORANT)",
		description: "ตัวอย่างแพ็ก VP สำหรับ VALORANT",
		priceMinor: 14900,
		stock: null,
		published: true,
		category: "VALORANT",
		unitLabel: "350 VP",
		openIdOnly: false,
		meta: {
			game: "VALORANT",
			mode: "Riot ID"
		}
	},
	{
		id: "game-pack-600",
		market: "games",
		title: "แพ็ก 600 เครดิต (Free Fire)",
		description: "ตัวอย่างแพ็กเพชร Free Fire",
		priceMinor: 19900,
		stock: null,
		published: true,
		category: "Free Fire",
		unitLabel: "600 Diamonds",
		openIdOnly: false,
		meta: {
			game: "Free Fire",
			mode: "UID"
		}
	},
	{
		id: "social-content-plan",
		market: "social",
		title: "วางแผนคอนเทนต์",
		description: "บริการตัวอย่างที่ไม่สร้าง engagement ปลอม",
		priceMinor: 19900,
		stock: null,
		published: true,
		category: "Content",
		unitLabel: "1,000 หน่วย",
		meta: {
			platform: "YouTube / TikTok",
			eta: "24 ชม."
		}
	},
	{
		id: "social-channel-audit",
		market: "social",
		title: "ตรวจความพร้อมช่องทางโซเชียล",
		description: "ตรวจโปรไฟล์และการตั้งค่าสาธารณะอย่างถูกต้องตามกฎแพลตฟอร์ม",
		priceMinor: 34900,
		stock: null,
		published: true,
		category: "Audit",
		unitLabel: "1 ช่องทาง",
		meta: {
			platform: "Facebook / IG",
			eta: "12 ชม."
		}
	},
	{
		id: "account-rov-01",
		market: "accounts",
		title: "ไอดี RoV แรงก์ Conqueror (ตัวอย่าง)",
		description: "ฮีโร่ 92 ตัว · สกิน 48 ชุด · ผูกอีเมลทดสอบ",
		priceMinor: 145e3,
		stock: 1,
		published: true,
		category: "RoV",
		meta: {
			server: "TH",
			level: "30",
			rank: "Conqueror",
			delivery: "โอนสิทธิ์อีเมลตัวอย่าง"
		}
	},
	{
		id: "account-genshin-02",
		market: "accounts",
		title: "ไอดี Genshin Impact AR 58 (ตัวอย่าง)",
		description: "ตัวละคร 5★ 14 ตัว · อาวุธประจำตัว 5 ชิ้น",
		priceMinor: 21e4,
		stock: 1,
		published: true,
		category: "Genshin Impact",
		meta: {
			server: "Asia",
			level: "AR 58",
			rank: "Spiral 12",
			delivery: "นัดส่งมอบผ่านกลาง"
		}
	},
	{
		id: "gear-kbd-75",
		market: "gear",
		title: "คีย์บอร์ด Mechanical 75% (ตัวอย่าง)",
		description: "Linear Switch · Hot-swap · USB-C",
		priceMinor: 229e3,
		stock: 15,
		published: true,
		category: "คีย์บอร์ด",
		meta: {
			switch: "Linear",
			connection: "USB-C / 2.4GHz",
			warranty: "2 ปี (ตัวอย่าง)",
			partner: "Partner Mall"
		}
	},
	{
		id: "gear-mouse-59g",
		market: "gear",
		title: "เมาส์เกมมิ่งไร้สาย 59 กรัม (ตัวอย่าง)",
		description: "เซ็นเซอร์ 26,000 DPI · แบต 70 ชม.",
		priceMinor: 179e3,
		stock: 8,
		published: true,
		category: "เมาส์",
		meta: {
			weight: "59g",
			connection: "2.4GHz / BT",
			warranty: "2 ปี (ตัวอย่าง)",
			partner: "ProGear Store"
		}
	},
	{
		id: "membership-standard",
		market: "memberships",
		title: "สมาชิก Standard 30 วัน",
		description: "สิทธิ์ตัวอย่าง ไม่ใช่บัญชีจริง",
		priceMinor: 9900,
		stock: 20,
		published: true,
		category: "Streaming",
		meta: {
			duration: "30 วัน",
			devices: "2 จอ",
			quality: "Full HD"
		}
	},
	{
		id: "membership-pro-ai",
		market: "memberships",
		title: "สมาชิก Creative & AI Pro 30 วัน",
		description: "แพ็กเกจทำงานตัวอย่าง ไม่ใช่บัญชีจริง",
		priceMinor: 39900,
		stock: 12,
		published: true,
		category: "AI & Creative",
		meta: {
			duration: "30 วัน",
			devices: "3 อุปกรณ์",
			quality: "Pro Tier"
		}
	},
	{
		id: "mobile-100",
		market: "mobile",
		title: "เติมเงินมือถือ 100 บาท",
		description: "รายการจำลอง AIS / TRUE / DTAC",
		priceMinor: 1e4,
		stock: null,
		published: true,
		category: "AIS / TRUE / DTAC",
		meta: { network: "ทุกเครือข่าย" }
	},
	{
		id: "mobile-300",
		market: "mobile",
		title: "เติมเงินมือถือ 300 บาท + เน็ตเสริมตัวอย่าง",
		description: "รายการจำลองพร้อมโบนัสตัวอย่าง",
		priceMinor: 3e4,
		stock: null,
		published: true,
		category: "AIS / TRUE / DTAC",
		meta: { network: "ทุกเครือข่าย" }
	},
	{
		id: "prepaid-300",
		market: "prepaid",
		title: "บัตรเติมเงิน 300 บาท",
		description: "รหัสตัวอย่างใช้ไม่ได้จริง",
		priceMinor: 3e4,
		stock: 10,
		published: true,
		category: "Game & Wallet Card",
		meta: { brand: "SocialOne Demo Card" }
	},
	{
		id: "prepaid-500",
		market: "prepaid",
		title: "บัตรเติมเงิน 500 บาท",
		description: "รหัสตัวอย่างใช้ไม่ได้จริง",
		priceMinor: 5e4,
		stock: 5,
		published: true,
		category: "Game & Wallet Card",
		meta: { brand: "Global Demo Card" }
	}
];
var activitiesFixture = [
	{
		id: "ACT-01",
		title: "เทศกาลสกิน RoV ฤดูกาลใหม่ (ตัวอย่าง)",
		market: "games",
		gameTag: "RoV",
		summary: "โปรโมชันจำลองและกิจกรรมสกินประจำเดือน ไม่มีมูลค่าการค้าจริง",
		startDate: "2026-12-01",
		endDate: "2026-12-31",
		priority: 1,
		status: "published",
		imageKey: "rov"
	},
	{
		id: "ACT-02",
		title: "ทัวร์นาเมนต์ Esports ประจำสัปดาห์",
		market: "all",
		summary: "ติดตามตารางแข่งขันและกิจกรรมพิเศษในแพลตฟอร์มตัวอย่าง",
		startDate: "2026-12-10",
		endDate: "2026-12-28",
		priority: 2,
		status: "published",
		imageKey: "esports"
	},
	{
		id: "ACT-03",
		title: "ดีลบัตรเติมเงินและเติมมือถือส่งท้ายปี",
		market: "prepaid",
		summary: "รวมแพ็กเกจบัตรเติมเงินและเติมมือถือตัวอย่างในหน้าเดียว",
		startDate: "2026-12-15",
		endDate: "2027-01-05",
		priority: 3,
		status: "published",
		imageKey: "utility"
	},
	{
		id: "ACT-04",
		title: "แคมเปญอุปกรณ์เกมมิ่งไร้สาย",
		market: "gear",
		summary: "เปรียบเทียบสเปกและลิงก์พันธมิตรตัวอย่าง",
		startDate: "2026-12-05",
		endDate: "2026-12-30",
		priority: 4,
		status: "draft",
		imageKey: "controller"
	}
];
var notificationsFixture = [{
	id: "NTF-01",
	title: "ยินดีต้อนรับสู่ SocialOne V49 Preview",
	category: "ระบบ",
	detail: "ข้อมูลทั้งหมดในหน้านี้เป็นข้อมูลจำลองเพื่อการตรวจสอบ Frontend",
	read: false,
	createdAt: "2026-12-21T09:00:00Z"
}, {
	id: "NTF-02",
	title: "คูปองต้อนรับ V49DEMO พร้อมใช้งาน",
	category: "สิทธิประโยชน์",
	detail: "ทดลองใช้ส่วนลด ฿20 เมื่อยอดสั่งซื้อตั้งแต่ ฿100",
	read: false,
	createdAt: "2026-12-21T10:00:00Z"
}];
var couponsFixture = [{
	code: "V49DEMO",
	title: "ส่วนลดทดสอบ ฿20",
	discountMinor: 2e3,
	minSpendMinor: 1e4,
	claimed: true
}, {
	code: "GAME50",
	title: "ส่วนลดเติมเกมตัวอย่าง ฿50",
	discountMinor: 5e3,
	minSpendMinor: 3e4,
	claimed: false
}];
function cloneLine(line) {
	return { ...line };
}
function cloneOrder(order) {
	return {
		...order,
		lines: order.lines.map(cloneLine)
	};
}
function cloneItem(item) {
	return {
		...item,
		meta: item.meta ? { ...item.meta } : void 0
	};
}
function safeBasename(name) {
	return name.replaceAll("\\", "/").split("/").at(-1)?.trim() || "attachment";
}
function createV49MockRepositories(seed = {}) {
	const initialBalance = seed.walletBalanceMinor ?? 1e5;
	const now = seed.now ?? (() => "2026-12-21T00:00:00.000Z");
	let balance = initialBalance;
	let catalogItems = catalogFixture.map(cloneItem);
	let activitiesList = activitiesFixture.map((item) => ({ ...item }));
	let notificationsList = notificationsFixture.map((item) => ({ ...item }));
	let couponsList = couponsFixture.map((item) => ({ ...item }));
	let cartLines = [];
	let orders = [];
	let transactions = [];
	let tickets = [];
	let favorites = ["game-pack-100", "gear-kbd-75"];
	let recentIds = ["game-pack-350", "membership-standard"];
	let loyaltyPoints = 240;
	let checkedInToday = false;
	let authState = {
		signedIn: true,
		email: "sample@example.test",
		role: "customer",
		twoFactorVerified: true
	};
	let auditLogs = [{
		id: "AUD-001",
		actor: "admin@example.test",
		action: "INIT_SEED",
		target: "catalog-v49",
		createdAt: now()
	}];
	const checkoutReplays = /* @__PURE__ */ new Map();
	const ticketReplays = /* @__PURE__ */ new Map();
	function recordAudit(action, target, actor = "admin@example.test") {
		auditLogs.unshift({
			id: `AUD-${String(auditLogs.length + 1).padStart(3, "0")}`,
			actor,
			action,
			target,
			createdAt: now()
		});
	}
	const catalog = {
		list: (market) => catalogItems.filter((item) => !market || item.market === market).map(cloneItem),
		listPublished: (market) => catalogItems.filter((item) => item.published && (!market || item.market === market)).map(cloneItem),
		find: (id) => {
			const item = catalogItems.find((entry) => entry.id === id);
			return item ? cloneItem(item) : void 0;
		},
		create(input) {
			const title = input.title.trim();
			if (!title || !Number.isInteger(input.priceMinor) || input.priceMinor < 0) return {
				ok: false,
				code: "invalid_item"
			};
			const item = {
				id: `${input.market}-custom-${catalogItems.length + 1}`,
				market: input.market,
				title,
				description: input.description?.trim() || "รายการตัวอย่างที่สร้างจาก Admin Mock",
				priceMinor: input.priceMinor,
				stock: input.stock ?? null,
				published: input.published ?? false
			};
			catalogItems.unshift(item);
			recordAudit("CREATE_ITEM", item.id);
			return {
				ok: true,
				value: cloneItem(item)
			};
		},
		update(id, patch) {
			const item = catalogItems.find((entry) => entry.id === id);
			if (!item) return {
				ok: false,
				code: "not_found"
			};
			if (patch.title !== void 0 && patch.title.trim()) item.title = patch.title.trim();
			if (patch.description !== void 0) item.description = patch.description.trim();
			if (patch.priceMinor !== void 0 && Number.isInteger(patch.priceMinor) && patch.priceMinor >= 0) item.priceMinor = patch.priceMinor;
			if (patch.stock !== void 0) item.stock = patch.stock;
			if (patch.published !== void 0) item.published = patch.published;
			recordAudit("UPDATE_ITEM", item.id);
			return {
				ok: true,
				value: cloneItem(item)
			};
		},
		togglePublish(id) {
			const item = catalogItems.find((entry) => entry.id === id);
			if (!item) return {
				ok: false,
				code: "not_found"
			};
			item.published = !item.published;
			recordAudit(item.published ? "PUBLISH_ITEM" : "PAUSE_ITEM", item.id);
			return {
				ok: true,
				value: cloneItem(item)
			};
		},
		remove(id) {
			const idx = catalogItems.findIndex((entry) => entry.id === id);
			if (idx === -1) return {
				ok: false,
				code: "not_found"
			};
			catalogItems.splice(idx, 1);
			recordAudit("DELETE_ITEM", id);
			return {
				ok: true,
				value: true
			};
		}
	};
	const wallet = {
		balanceMinor: () => balance,
		transactions: () => transactions.map((item) => ({ ...item })),
		credit(amountMinor, requestId, note) {
			if (!Number.isInteger(amountMinor) || amountMinor <= 0 || !requestId.trim()) return {
				ok: false,
				code: "invalid_amount"
			};
			const replay = transactions.find((item) => item.requestId === requestId);
			if (replay) return {
				ok: true,
				value: { ...replay }
			};
			balance += amountMinor;
			const entry = {
				id: `WT-V49-${transactions.length + 1}`,
				requestId,
				type: "credit",
				amountMinor,
				balanceMinor: balance,
				note,
				createdAt: now()
			};
			transactions.push(entry);
			return {
				ok: true,
				value: { ...entry }
			};
		},
		debit(amountMinor, requestId, note) {
			if (!Number.isInteger(amountMinor) || amountMinor <= 0 || !requestId.trim()) return {
				ok: false,
				code: "invalid_amount"
			};
			const replay = transactions.find((item) => item.requestId === requestId);
			if (replay) return {
				ok: true,
				value: { ...replay }
			};
			if (balance < amountMinor) return {
				ok: false,
				code: "insufficient_balance"
			};
			balance -= amountMinor;
			const entry = {
				id: `WT-V49-${transactions.length + 1}`,
				requestId,
				type: "debit",
				amountMinor,
				balanceMinor: balance,
				note,
				createdAt: now()
			};
			transactions.push(entry);
			return {
				ok: true,
				value: { ...entry }
			};
		}
	};
	const orderRepository = {
		cart: () => cartLines.map(cloneLine),
		list: () => orders.map(cloneOrder),
		addToCart(itemId, quantity, note) {
			if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return {
				ok: false,
				code: "invalid_quantity"
			};
			const item = catalogItems.find((entry) => entry.id === itemId && entry.published);
			if (!item) return {
				ok: false,
				code: "not_found"
			};
			if (item.stock !== null && item.stock < quantity) return {
				ok: false,
				code: "out_of_stock"
			};
			const line = cartLines.find((entry) => entry.itemId === itemId);
			if (line) {
				line.quantity = Math.min(99, line.quantity + quantity);
				if (note) line.note = note;
			} else cartLines.push({
				itemId,
				quantity,
				unitPriceMinor: item.priceMinor,
				note
			});
			return {
				ok: true,
				value: cloneLine(cartLines.find((entry) => entry.itemId === itemId))
			};
		},
		clearCart() {
			cartLines = [];
		},
		checkout(input) {
			const requestId = input.requestId.trim();
			if (!requestId) return {
				ok: false,
				code: "invalid_request"
			};
			const replay = checkoutReplays.get(requestId);
			if (replay) return replay.ok ? {
				ok: true,
				value: cloneOrder(replay.value)
			} : replay;
			if (!cartLines.length) return {
				ok: false,
				code: "empty_cart"
			};
			const totalMinor = cartLines.reduce((sum, line) => sum + line.unitPriceMinor * line.quantity, 0);
			if (input.payment === "wallet") {
				const debit = wallet.debit(totalMinor, `checkout:${requestId}`, "ชำระคำสั่งซื้อจำลอง");
				if (!debit.ok) return debit;
			}
			const hasOpenId = cartLines.some((line) => catalogItems.find((item) => item.id === line.itemId)?.openIdOnly);
			const order = {
				id: `SO-V49-${String(orders.length + 1).padStart(4, "0")}`,
				requestId,
				payment: input.payment,
				lines: cartLines.map(cloneLine),
				totalMinor,
				status: "pending",
				receiptAvailable: false,
				openIdOnly: hasOpenId,
				createdAt: now()
			};
			orders.push(order);
			cartLines = [];
			const result = {
				ok: true,
				value: cloneOrder(order)
			};
			checkoutReplays.set(requestId, result);
			return result;
		},
		advanceStatus(orderId, status) {
			const order = orders.find((entry) => entry.id === orderId);
			if (!order) return {
				ok: false,
				code: "not_found"
			};
			order.status = status;
			order.receiptAvailable = status === "completed";
			recordAudit(`ORDER_STATUS_${status.toUpperCase()}`, order.id);
			return {
				ok: true,
				value: cloneOrder(order)
			};
		},
		requestRefund(orderId) {
			const order = orders.find((entry) => entry.id === orderId);
			if (!order) return {
				ok: false,
				code: "not_found"
			};
			if (order.openIdOnly) return {
				ok: false,
				code: "openid_no_refund"
			};
			order.status = "failed";
			order.receiptAvailable = false;
			wallet.credit(order.totalMinor, `refund:${order.id}`, `คืนเครดิตจำลอง ${order.id}`);
			recordAudit("REFUND_ORDER", order.id);
			return {
				ok: true,
				value: cloneOrder(order)
			};
		}
	};
	const support = {
		list: () => tickets.map((ticket) => ({
			...ticket,
			attachment: ticket.attachment ? { ...ticket.attachment } : void 0
		})),
		createTicket(input) {
			const requestId = input.requestId.trim();
			if (!requestId || !input.subject.trim() || !input.detail.trim()) return {
				ok: false,
				code: "required"
			};
			const replay = ticketReplays.get(requestId);
			if (replay) return replay.ok ? {
				ok: true,
				value: {
					...replay.value,
					attachment: replay.value.attachment && { ...replay.value.attachment }
				}
			} : replay;
			let attachment;
			if (input.attachment) {
				if (input.attachment.size > 1048576) return {
					ok: false,
					code: "file_too_large"
				};
				if (![
					"image/png",
					"image/jpeg",
					"application/pdf",
					"text/plain"
				].includes(input.attachment.type)) return {
					ok: false,
					code: "file_type"
				};
				attachment = {
					name: safeBasename(input.attachment.name),
					type: input.attachment.type,
					size: input.attachment.size,
					status: "attached"
				};
			}
			const ticket = {
				id: `SUP-V49-${String(tickets.length + 1).padStart(3, "0")}`,
				requestId,
				subject: input.subject.trim(),
				detail: input.detail.trim(),
				status: "open",
				attachment,
				replies: [{
					sender: "user",
					text: input.detail.trim(),
					createdAt: now()
				}],
				createdAt: now()
			};
			tickets.push(ticket);
			const result = {
				ok: true,
				value: {
					...ticket,
					attachment: attachment && { ...attachment }
				}
			};
			ticketReplays.set(requestId, result);
			return result;
		},
		openAttachment(ticketId, role) {
			const ticket = tickets.find((item) => item.id === ticketId);
			if (!ticket?.attachment) return {
				ok: false,
				code: "not_found"
			};
			if (role !== "support" && role !== "admin") return {
				ok: false,
				code: "denied"
			};
			return {
				ok: true,
				value: { ...ticket.attachment }
			};
		}
	};
	const activities = {
		list: () => [...activitiesList].sort((a, b) => a.priority - b.priority).map((item) => ({ ...item })),
		create(input) {
			if (!input.title.trim()) return {
				ok: false,
				code: "required"
			};
			const item = {
				id: `ACT-${String(activitiesList.length + 1).padStart(2, "0")}`,
				title: input.title.trim(),
				market: input.market,
				summary: input.summary.trim() || "กิจกรรมตัวอย่าง",
				startDate: input.startDate || "2026-12-21",
				endDate: input.endDate || "2026-12-31",
				priority: activitiesList.length + 1,
				status: "draft",
				imageKey: input.imageKey ?? "hero"
			};
			activitiesList.push(item);
			recordAudit("CREATE_ACTIVITY", item.id);
			return {
				ok: true,
				value: { ...item }
			};
		},
		setStatus(id, status) {
			const item = activitiesList.find((entry) => entry.id === id);
			if (!item) return {
				ok: false,
				code: "not_found"
			};
			item.status = status;
			recordAudit(`ACTIVITY_${status.toUpperCase()}`, id);
			return {
				ok: true,
				value: { ...item }
			};
		},
		remove(id) {
			const idx = activitiesList.findIndex((entry) => entry.id === id);
			if (idx === -1) return {
				ok: false,
				code: "not_found"
			};
			activitiesList.splice(idx, 1);
			recordAudit("DELETE_ACTIVITY", id);
			return {
				ok: true,
				value: true
			};
		}
	};
	const customer = {
		auth: () => ({ ...authState }),
		login(email, role = "customer") {
			authState = {
				signedIn: true,
				email: email.trim() || "sample@example.test",
				role,
				twoFactorVerified: true
			};
			return { ...authState };
		},
		logout() {
			authState.signedIn = false;
			return { ...authState };
		},
		favorites: () => [...favorites],
		toggleFavorite(itemId) {
			favorites = favorites.includes(itemId) ? favorites.filter((id) => id !== itemId) : [...favorites, itemId];
			return [...favorites];
		},
		recent: () => [...recentIds],
		notifications: () => notificationsList.map((item) => ({ ...item })),
		markNotificationRead(id) {
			const n = notificationsList.find((item) => item.id === id);
			if (n) n.read = true;
		},
		coupons: () => couponsList.map((item) => ({ ...item })),
		claimCoupon(code) {
			const c = couponsList.find((item) => item.code === code);
			if (c) c.claimed = true;
		},
		loyalty: () => ({
			points: loyaltyPoints,
			tier: loyaltyPoints >= 500 ? "Gold (ตัวอย่าง)" : "Silver (ตัวอย่าง)",
			checkedInToday
		}),
		checkIn() {
			if (checkedInToday) return {
				ok: false,
				code: "already_checked_in"
			};
			checkedInToday = true;
			loyaltyPoints += 25;
			return {
				ok: true,
				points: loyaltyPoints
			};
		}
	};
	const admin = {
		auditLogs: () => auditLogs.map((item) => ({ ...item })),
		clearAuditLogs() {
			auditLogs = [];
		}
	};
	function reset() {
		balance = initialBalance;
		catalogItems = catalogFixture.map(cloneItem);
		activitiesList = activitiesFixture.map((item) => ({ ...item }));
		notificationsList = notificationsFixture.map((item) => ({ ...item }));
		couponsList = couponsFixture.map((item) => ({ ...item }));
		cartLines = [];
		orders = [];
		transactions = [];
		tickets = [];
		favorites = ["game-pack-100", "gear-kbd-75"];
		recentIds = ["game-pack-350", "membership-standard"];
		loyaltyPoints = 240;
		checkedInToday = false;
		authState = {
			signedIn: true,
			email: "sample@example.test",
			role: "customer",
			twoFactorVerified: true
		};
		auditLogs = [{
			id: "AUD-001",
			actor: "admin@example.test",
			action: "INIT_SEED",
			target: "catalog-v49",
			createdAt: now()
		}];
		checkoutReplays.clear();
		ticketReplays.clear();
	}
	return {
		catalog,
		wallet,
		orders: orderRepository,
		support,
		activities,
		customer,
		admin,
		reset
	};
}
// src/v49/mock-store.ts
var useV49MockStore = defineStore("socialone-v49-mock", () => {
	const repositories = shallowRef(createV49MockRepositories());
	const revision = shallowRef(0);
	function reset() {
		repositories.value = createV49MockRepositories();
		revision.value += 1;
	}
	return {
		repositories,
		revision,
		reset
	};
});
export { useV49MockStore as t };
