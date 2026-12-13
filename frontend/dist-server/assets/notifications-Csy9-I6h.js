// src/locales/es/notifications.json
var bell = "Notificaciones, {count} sin leer";
var unread = "{count} sin leer";
var empty = "Aún no hay notificaciones";
var refresh = "Actualizar";
var more = "Mostrar notificaciones anteriores";
var saved = "Preferencias guardadas";
var required = "Las notificaciones de pedidos, pagos, entregas y seguridad de la cuenta siempre llegan a la aplicación. Configura abajo las categorías opcionales, incluidas las respuestas de soporte.";
var follow = "Seguir este juego";
var unfollow = "Dejar de seguir este juego";
var preferences = {
	"game_updates": "Nuevas skins y eventos de los juegos que sigues",
	"restock": "Reposición de los productos que sigues",
	"new_products": "Nuevos productos de los juegos que sigues",
	"price_changes": "Cambios de precio de los productos que sigues",
	"promotions": "Promociones",
	"game_reminders": "Recordatorios antes de los eventos de juegos y los lanzamientos de skins",
	"support": "Respuestas de soporte",
	"security": "Seguridad de la cuenta"
};
var admin = {
	"title": "Envío de notificaciones en la app",
	"status": "Estado",
	"queued": "En cola",
	"retrying": "Reintento programado",
	"delivered": "Entregada",
	"skipped": "No hay destinatarios que cumplan los requisitos",
	"failed": "Fallida",
	"deliveredCount": "Destinatarios",
	"failures": "Fallos en este ciclo",
	"created": "Hora del evento",
	"actions": "Acciones",
	"writeError": "No se pudo guardar la notificación en la app",
	"retry": "Reintentar la entrega en la app",
	"requeued": "La entrega ha vuelto a la cola"
};
var securityAlwaysOn = "Siempre activas · solo en la aplicación";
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
	admin,
	securityAlwaysOn
};
export { admin, bell, notifications_default as default, empty, follow, more, preferences, refresh, required, saved, securityAlwaysOn, unfollow, unread };
