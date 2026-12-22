import { ref } from "vue";
// src/v49/theme.ts
var storageKey = "socialone-v49-theme";
function savedTheme() {
	if (typeof localStorage === "undefined") return "light";
	return localStorage.getItem(storageKey) === "dark" ? "dark" : "light";
}
function useV49Theme() {
	const theme = ref(savedTheme());
	function toggleTheme() {
		theme.value = theme.value === "light" ? "dark" : "light";
		if (typeof localStorage !== "undefined") localStorage.setItem(storageKey, theme.value);
	}
	return {
		theme,
		toggleTheme
	};
}
export { useV49Theme as t };
