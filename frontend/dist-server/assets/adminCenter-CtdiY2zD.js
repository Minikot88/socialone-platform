// src/locales/de/adminCenter.json
var group = {
	"business": "Geschäftsübersicht",
	"customers": "Kunden und Zugriffe",
	"catalog": "Katalog",
	"orders": "Bestellungen und Finanzen",
	"content": "Inhalte und System"
};
var menu = {
	"dashboard": "Geschäftsübersicht",
	"reports": "Berichte",
	"customers": "Kundenverwaltung",
	"roles": "Rollen und Berechtigungen",
	"membership": "Mitgliedschaft",
	"support": "Support",
	"providers": "Anbieter",
	"games": "Spiele",
	"packages": "Pakete",
	"services": "Dienste",
	"products": "Produkte",
	"inventory": "Lagerbestand",
	"orders": "Bestellungen",
	"payments": "Zahlungen",
	"wallets": "Geldbörsen",
	"refunds": "Rückerstattungen",
	"pricing": "Preise",
	"promotions": "Aktionen",
	"content": "Inhalte",
	"seo": "SEO",
	"notifications": "Benachrichtigungen",
	"system": "Systemverwaltung",
	"reviews": "Entwurfsprüfung",
	"images": "Bilder"
};
var controls = {
	"website": "Website-Verwaltung",
	"merchandising": "Marktverwaltung",
	"studio": "Content-Studio",
	"business": "Geschäftseinstellungen",
	"operations": "Anbieterbetrieb",
	"sources": "Datenquellen"
};
var field = {
	"id": "ID",
	"label": "Eintrag",
	"status": "Status",
	"price": "Verkaufspreis",
	"cost": "Kosten",
	"previousPrice": "Vorheriger Preis",
	"total": "Anzahl",
	"amount": "Betrag",
	"balance": "Guthaben",
	"stock": "Bestand",
	"updated": "Aktualisiert",
	"markup": "Aufschlag (Basispunkte)",
	"interval": "Intervall (Minuten)",
	"nextRun": "Nächster Lauf",
	"lastAttempt": "Letzter Versuch",
	"lastOutcome": "Letztes Ergebnis",
	"productId": "Produkt-ID",
	"actorId": "ID der ausführenden Person",
	"submitted": "Zur Prüfung eingereicht",
	"decided": "Entscheidungszeitpunkt",
	"publishAt": "Geplante Veröffentlichung",
	"channel": "Kanal",
	"recipients": "Empfänger",
	"attempts": "Versuche in diesem Zyklus",
	"lastError": "Letzter Fehler",
	"lastFailure": "Letzter Fehlschlag"
};
var status = {
	"active": "Aktiv",
	"suspended": "Gesperrt",
	"published": "Veröffentlicht",
	"draft": "Entwurf",
	"scheduled": "Geplant",
	"pending": "Prüfung ausstehend",
	"approved": "Genehmigt",
	"rejected": "Zurückgegeben",
	"superseded": "Ersetzt",
	"disabled": "Deaktiviert",
	"archived": "Archiviert",
	"ok": "Erfolgreich"
};
var bulk = {
	"suspend": "Konto sperren",
	"unpublish": "Veröffentlichung zurücknehmen",
	"archive": "Archivieren",
	"disablePromotion": "Werbeaktion deaktivieren",
	"disableImages": "Bilder deaktivieren"
};
var title = "SocialOne-Verwaltungszentrale";
var subtitle = "Geschäft verwalten · Lokal / Test-Wallet";
var navigation = "Verwaltungsmenü";
var openManager = "Verwaltungstools öffnen";
var review24Social = "24Social-Dienste prüfen";
var create = "Eintrag erstellen";
var exportCsv = "Als CSV exportieren";
var imported = "In die Datenbank importiert";
var notImported = "Datenbankimport ausstehend";
var chooseAuthorizedMenu = "Wählen Sie einen Menüpunkt, für den Sie berechtigt sind.";
var search = "Suchen";
var all = "Alle";
var sortBy = "Sortieren nach";
var order = "Sortierreihenfolge";
var ascending = "Aufsteigend";
var descending = "Absteigend";
var loading = "Einträge werden geladen…";
var empty = "Keine Einträge gefunden";
var select = "Auswählen";
var actions = "Aktionen";
var open = "Öffnen";
var itemCount = "Einträge";
var page = "Seite";
var itemsPerPage = "Einträge pro Seite";
var previous = "Zurück";
var next = "Weiter";
var scheduleLocal = "Veröffentlichung in Ortszeit planen";
var submitDraft = "Entwurf zur Prüfung einreichen";
var draftChanged = "Der aktuelle Entwurf weicht von der eingereichten Fassung ab.";
var imagePreview = "Bildvorschau";
var approvePublish = "Veröffentlichung freigeben";
var returnDraft = "Entwurf zur Überarbeitung zurückgeben";
var saved = "Gespeichert";
var requeued = "Erneut zur Zustellung eingeplant";
var refreshPartial = "Änderung gespeichert, Liste konnte nicht aktualisiert werden.";
var retryRefresh = "Liste erneut laden";
var monitor = {
	"title": "Systemüberwachung",
	"refresh": "Erneut prüfen",
	"loading": "Systemstatus wird geprüft…",
	"error": "Der Systemstatus konnte nicht geladen werden.",
	"denied": "Ihr Konto darf den Systemstatus nicht einsehen.",
	"empty": "Es wurden keine Systemprüfungen zurückgegeben.",
	"degraded": "Einige Prüfungen melden Probleme.",
	"success": "Die ausgeführten Prüfungen melden keine Probleme.",
	"component": "Komponente",
	"source": "Quelle",
	"checkedAt": "Geprüft am",
	"details": "Details",
	"components": {
		"celery_queue": "Standardwarteschlange von Celery",
		"notification_outbox": "Postausgang für Benachrichtigungen",
		"provider_schedules": "Zeitpläne für die Anbietersynchronisierung",
		"celery_worker": "Celery-Worker",
		"ssr": "Serverseitiger Renderer",
		"frontend": "Browseroberfläche",
		"fastapi": "FastAPI",
		"postgresql": "PostgreSQL",
		"redis": "Redis",
		"celery_beat": "Celery Beat",
		"nginx": "NGINX"
	},
	"status": {
		"OK": "In Ordnung",
		"DEGRADED": "Beeinträchtigt",
		"UNAVAILABLE": "Nicht verfügbar",
		"NOT_CHECKED": "Nicht geprüft"
	},
	"reasons": {
		"not_configured": "Redis ist nicht konfiguriert",
		"probe_failed": "Die Prüfung wurde nicht abgeschlossen",
		"broker_unavailable": "Redis-Verbindung nicht verfügbar",
		"schema_mismatch": "Die Datenbankrevision weicht von diesem Build ab",
		"import_incomplete": "Der Datenbankimport ist unvollständig",
		"recorded_failures": "Fehler in den gespeicherten Datensätzen",
		"not_observable": "Keine direkte Messung über diese API"
	},
	"sources": {
		"api_request": "Aktuelle API-Anfrage",
		"database_metadata": "Datenbankmetadaten"
	},
	"counts": {
		"pending": "Ausstehend",
		"failed": "Fehlgeschlagen",
		"enabled": "Aktiviert",
		"due": "Fällig",
		"waiting": "In der Warteschlange"
	}
};
var metrics = {
	"audit": "Systemaktivität",
	"customers": "Aktive Kunden",
	"catalog": "Veröffentlichte Produkte",
	"payments": "Sandbox-Zahlungen",
	"sales": "Nettoumsatz des Digitalshops (Test)",
	"support": "Offene Supportanfragen"
};
var securityCenter = {
	"menu": "Sicherheitscenter",
	"title": "Sicherheitscenter",
	"description": "Letzte Anmeldungen und Sicherheitsereignisse. Kontodaten und Zugangsdaten werden hier nicht angezeigt.",
	"loading": "Sicherheitsprotokoll wird geladen…",
	"empty": "Keine Sicherheitsereignisse gefunden.",
	"denied": "Du darfst das Sicherheitsprotokoll nicht anzeigen.",
	"event": "Ereignis",
	"outcome": "Ergebnis",
	"time": "Zeit",
	"login": "Anmeldung",
	"success": "Erfolgreich",
	"failure": "Fehlgeschlagen"
};
var analytics = {
	"intro": "Bestellvolumen und Beliebtheit abgeschlossener Artikel auf Basis eigener Datensätze.",
	"startDate": "Startdatum",
	"endDate": "Enddatum",
	"market": "Markt",
	"compare": "Mit einem anderen Zeitraum vergleichen",
	"comparisonStart": "Beginn des Vergleichszeitraums",
	"comparisonEnd": "Ende des Vergleichszeitraums",
	"apply": "Filter anwenden",
	"sourceClass": "Datenquellenklasse",
	"simulatedNotice": "Simulierte Anbieter- oder Bestelldaten. Kein echter Umsatz.",
	"fixtureNotice": "QA-Testdaten. Kein echter Umsatz.",
	"scopeNotice": "Dieser Bericht enthält nur Bestellzahlen. Finanzsummen sind für berechtigte Mitarbeitende im Finanzbericht verfügbar.",
	"statusSemantics": "Statuswerte zeigen den aktuellen Zustand der Bestellungen, die im gewählten Zeitraum erstellt wurden.",
	"totalOrders": "Bestellungen insgesamt",
	"comparisonTotal": "Bestellungen im Vergleich",
	"orders": "Bestellungen",
	"completedOrders": "Abgeschlossen",
	"cancelledOrders": "Storniert",
	"comparisonOrders": "Bestellungen im Vergleich",
	"comparisonCompleted": "Im Vergleich abgeschlossen",
	"comparisonCancelled": "Im Vergleich storniert",
	"details": "Details",
	"showDetails": "Beliebte Artikel anzeigen",
	"hideDetails": "Beliebte Artikel ausblenden",
	"popularItems": "Meist abgeschlossene Artikel",
	"noItems": "Für diesen Markt und Zeitraum gibt es keine abgeschlossenen Artikel.",
	"unavailable": "Nicht verfügbare Kennzahlen",
	"unavailableReason": "Für diese Kennzahlen liegt keine verifizierte Quelle vor. Nicht verfügbar bedeutet unbekannt, nicht null.",
	"excludedSources": "Bestellungen im digitalen Shop werden ausgeschlossen, da den Datensätzen eine verifizierte Quellenklassifizierung fehlt.",
	"empty": "Keine Bestelldaten für diesen Zeitraum.",
	"invalidRange": "Wählen Sie einen gültigen Zeitraum.",
	"invalidComparisonRange": "Wählen Sie einen gültigen Vergleichszeitraum.",
	"rangeLimit": "Jeder Zeitraum darf höchstens 366 Tage umfassen.",
	"exportCsv": "Bericht als CSV exportieren",
	"exporting": "CSV wird vorbereitet…",
	"exported": "CSV heruntergeladen.",
	"tableLabel": "Bestellübersicht nach Markt",
	"financialReportLink": "Finanzbericht öffnen",
	"markets": {
		"all": "Alle Märkte",
		"game": "Spiele",
		"social": "Soziale Dienste",
		"shop": "Digitaler Shop"
	},
	"metrics": {
		"customerGrowth": "Kundenwachstum",
		"activeCustomers": "Aktive Kunden",
		"searchKeywords": "Suchbegriffe",
		"conversionFunnel": "Conversion-Trichter",
		"failedCheckoutEvents": "Fehlgeschlagene Checkout-Ereignisse",
		"contentPerformance": "Inhaltsaufrufe und Conversions",
		"affiliateClicks": "Affiliate-Klicks",
		"confirmedAffiliateConversions": "Vom Anbieter bestätigte Affiliate-Conversions",
		"affiliateCommission": "Bestätigte Affiliate-Provision",
		"shopOrderMetrics": "Kennzahlen für Bestellungen im digitalen Shop"
	},
	"loading": "Bericht wird geladen…"
};
var adminCenter_default = {
	group,
	menu,
	controls,
	field,
	status,
	bulk,
	title,
	subtitle,
	navigation,
	openManager,
	review24Social,
	create,
	exportCsv,
	imported,
	notImported,
	chooseAuthorizedMenu,
	search,
	all,
	sortBy,
	order,
	ascending,
	descending,
	loading,
	empty,
	select,
	actions,
	open,
	itemCount,
	page,
	itemsPerPage,
	previous,
	next,
	scheduleLocal,
	submitDraft,
	draftChanged,
	imagePreview,
	approvePublish,
	returnDraft,
	saved,
	requeued,
	refreshPartial,
	retryRefresh,
	monitor,
	metrics,
	securityCenter,
	analytics
};
export { actions, all, analytics, approvePublish, ascending, bulk, chooseAuthorizedMenu, controls, create, adminCenter_default as default, descending, draftChanged, empty, exportCsv, field, group, imagePreview, imported, itemCount, itemsPerPage, loading, menu, metrics, monitor, navigation, next, notImported, open, openManager, order, page, previous, refreshPartial, requeued, retryRefresh, returnDraft, review24Social, saved, scheduleLocal, search, securityCenter, select, sortBy, status, submitDraft, subtitle, title };
