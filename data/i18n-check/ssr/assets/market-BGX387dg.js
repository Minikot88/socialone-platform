import { p as displayLocale } from "../entry-server.js";
// src/services/market.ts
var productCategories = {
	redeem: "shop.categoriesRedeem",
	license: "shop.categoriesLicense",
	gift: "shop.categoriesGift"
};
var thaiDate = (date) => new Date(date).toLocaleString(displayLocale(), {
	dateStyle: "medium",
	timeStyle: "short",
	timeZone: "Asia/Bangkok"
});
export { thaiDate as n, productCategories as t };
