// src/locales/de/notifications.json
var bell = "Benachrichtigungen, {count} ungelesen";
var unread = "{count} ungelesen";
var empty = "Noch keine Benachrichtigungen";
var refresh = "Aktualisieren";
var more = "Ältere Benachrichtigungen anzeigen";
var saved = "Einstellungen gespeichert";
var required = "Benachrichtigungen zu Bestellungen, Zahlungen, Lieferungen, Supportantworten und Sicherheit erhältst du immer.";
var follow = "Diesem Spiel folgen";
var unfollow = "Diesem Spiel nicht mehr folgen";
var preferences = {
	"game_updates": "Neue Skins und Events für Spiele, denen du folgst",
	"restock": "Produkte, denen du folgst, sind wieder verfügbar",
	"new_products": "Neue Produkte für Spiele, denen du folgst",
	"price_changes": "Preisänderungen bei Produkten, denen du folgst",
	"promotions": "Aktionen",
	"game_reminders": "Erinnerungen vor Spiel-Events und der Veröffentlichung neuer Skins"
};
var admin = {
	"title": "Versand von In-App-Benachrichtigungen",
	"status": "Status",
	"queued": "In der Warteschlange",
	"retrying": "Erneuter Versuch geplant",
	"delivered": "Zugestellt",
	"skipped": "Keine berechtigten Empfänger",
	"failed": "Fehlgeschlagen",
	"deliveredCount": "Empfänger",
	"failures": "Fehlversuche in diesem Durchlauf",
	"created": "Zeitpunkt des Ereignisses",
	"actions": "Aktionen",
	"writeError": "In-App-Benachrichtigung konnte nicht gespeichert werden",
	"retry": "In-App-Zustellung erneut versuchen",
	"requeued": "Erneut in die Warteschlange gestellt"
};
var notifications_default = {
	bell,
	unread,
	empty,
	refresh,
	more,
	saved,
	required,
	follow,
	unfollow,
	preferences,
	admin
};
export { admin, bell, notifications_default as default, empty, follow, more, preferences, refresh, required, saved, unfollow, unread };
