// src/locales/es/notifications.json
var bell = "Notificaciones, {count} sin leer";
var unread = "{count} sin leer";
var empty = "Aún no hay notificaciones";
var refresh = "Actualizar";
var more = "Mostrar notificaciones anteriores";
var saved = "Preferencias guardadas";
var required = "Siempre recibirás notificaciones sobre pedidos, transacciones, entregas, respuestas de soporte y seguridad.";
var follow = "Seguir este juego";
var unfollow = "Dejar de seguir este juego";
var preferences = {
	"game_updates": "Nuevas skins y eventos de los juegos que sigues",
	"restock": "Reposición de los productos que sigues",
	"new_products": "Nuevos productos de los juegos que sigues",
	"price_changes": "Cambios de precio de los productos que sigues",
	"promotions": "Promociones",
	"game_reminders": "Recordatorios antes de los eventos de juegos y los lanzamientos de skins"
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
