// src/locales/es/adminCenter.json
var group = {
	"business": "Resumen del negocio",
	"customers": "Clientes y acceso",
	"catalog": "Catálogo",
	"orders": "Pedidos y finanzas",
	"content": "Contenido y sistema"
};
var menu = {
	"dashboard": "Panel del negocio",
	"reports": "Informes",
	"customers": "Gestión de clientes",
	"roles": "Roles y permisos",
	"membership": "Membresía",
	"support": "Soporte",
	"providers": "Proveedores",
	"games": "Juegos",
	"packages": "Paquetes",
	"services": "Servicios",
	"products": "Productos",
	"inventory": "Inventario",
	"orders": "Pedidos",
	"payments": "Pagos",
	"wallets": "Carteras",
	"refunds": "Reembolsos",
	"pricing": "Precios",
	"promotions": "Promociones",
	"content": "Contenido",
	"seo": "SEO",
	"notifications": "Notificaciones",
	"system": "Administración del sistema",
	"reviews": "Revisión de borradores",
	"images": "Imágenes"
};
var field = {
	"id": "ID",
	"label": "Registro",
	"status": "Estado",
	"price": "Precio de venta",
	"cost": "Coste",
	"previousPrice": "Precio anterior",
	"total": "Cantidad",
	"amount": "Importe",
	"balance": "Saldo",
	"stock": "Existencias",
	"updated": "Actualización",
	"markup": "Recargo (puntos básicos)",
	"interval": "Intervalo (minutos)",
	"nextRun": "Próxima ejecución",
	"lastAttempt": "Último intento",
	"lastOutcome": "Último resultado",
	"productId": "ID del producto",
	"actorId": "ID del responsable",
	"submitted": "Envío a revisión",
	"decided": "Hora de la decisión",
	"publishAt": "Publicación programada",
	"channel": "Canal",
	"recipients": "Destinatarios",
	"attempts": "Intentos en este ciclo",
	"lastError": "Último error",
	"lastFailure": "Último fallo"
};
var status = {
	"active": "Activo",
	"suspended": "Suspendido",
	"published": "Publicado",
	"draft": "Borrador",
	"scheduled": "Programado",
	"pending": "Pendiente de revisión",
	"approved": "Aprobado",
	"rejected": "Devuelto",
	"superseded": "Sustituido",
	"disabled": "Desactivado",
	"archived": "Archivado",
	"ok": "Correcto"
};
var bulk = {
	"suspend": "Suspender cuenta",
	"unpublish": "Retirar publicación",
	"archive": "Archivar",
	"disablePromotion": "Desactivar promoción",
	"disableImages": "Desactivar imágenes"
};
var title = "Centro de administración de SocialOne";
var subtitle = "Gestionar el negocio · Entorno local / Monedero de pruebas";
var navigation = "Cargando registros…";
var openManager = "Abrir herramientas de gestión";
var review24Social = "Revisar los servicios de 24Social";
var create = "Crear registro";
var exportCsv = "Exportar a CSV";
var imported = "Importado a la base de datos";
var notImported = "Siguiente";
var chooseAuthorizedMenu = "Para empezar, elige una sección a la que tengas acceso.";
var search = "Buscar";
var all = "Todos";
var sortBy = "Ordenar por";
var order = "Orden de clasificación";
var ascending = "Ascendente";
var descending = "Descendente";
var loading = "Registros por página";
var empty = "No se encontraron registros";
var select = "Seleccionar";
var actions = "Acciones";
var open = "Abrir";
var itemCount = "elementos";
var page = "Página";
var itemsPerPage = "Pendiente de importación a la base de datos";
var previous = "Anterior";
var next = "Menú de administración";
var scheduleLocal = "Programar publicación en hora local";
var submitDraft = "Enviar borrador para revisión";
var draftChanged = "El borrador actual difiere de la versión enviada.";
var imagePreview = "Vista previa de la imagen";
var approvePublish = "Aprobar publicación";
var returnDraft = "Devolver el borrador para que se corrija";
var saved = "Guardado";
var requeued = "Envío devuelto a la cola";
var refreshPartial = "Cambio guardado, pero no se pudo actualizar la lista.";
var retryRefresh = "Reintentar actualización";
var metrics = {
	"audit": "Actividad del sistema",
	"customers": "Clientes activos",
	"catalog": "Productos publicados",
	"payments": "Pagos en el entorno de pruebas",
	"sales": "Ventas netas de la tienda de productos digitales (prueba)",
	"support": "Solicitudes de soporte abiertas"
};
var securityCenter = {
	"menu": "Centro de seguridad",
	"title": "Centro de seguridad",
	"description": "Inicios de sesión y eventos de seguridad recientes. Aquí no se muestran datos de cuenta ni credenciales.",
	"loading": "Cargando el historial de seguridad…",
	"empty": "No se encontraron eventos de seguridad.",
	"denied": "No tienes permiso para ver el historial de seguridad.",
	"event": "Evento",
	"outcome": "Resultado",
	"time": "Hora",
	"login": "Inicio de sesión",
	"success": "Correcto",
	"failure": "Fallido"
};
var analytics = {
	"intro": "Volumen de pedidos y popularidad de los artículos completados según registros propios.",
	"startDate": "Fecha de inicio",
	"endDate": "Fecha de fin",
	"market": "Mercado",
	"compare": "Comparar con otro periodo",
	"comparisonStart": "Inicio del periodo de comparación",
	"comparisonEnd": "Fin del periodo de comparación",
	"apply": "Aplicar filtros",
	"sourceClass": "Tipo de fuente de datos",
	"simulatedNotice": "Datos simulados de proveedor o pedidos. No son ingresos reales.",
	"fixtureNotice": "Datos de prueba de QA. No son ingresos reales.",
	"scopeNotice": "Este informe solo muestra el número de pedidos. El personal autorizado puede consultar los totales financieros en el informe financiero.",
	"statusSemantics": "Los estados muestran la situación actual de los pedidos creados dentro de las fechas seleccionadas.",
	"totalOrders": "Pedidos totales",
	"comparisonTotal": "Pedidos del periodo de comparación",
	"orders": "Pedidos",
	"completedOrders": "Completados",
	"cancelledOrders": "Cancelados",
	"comparisonOrders": "Pedidos comparativos",
	"comparisonCompleted": "Completados en la comparación",
	"comparisonCancelled": "Cancelados en la comparación",
	"details": "Detalles",
	"showDetails": "Mostrar artículos populares",
	"hideDetails": "Ocultar artículos populares",
	"popularItems": "Artículos con más pedidos completados",
	"noItems": "No hay artículos completados para este mercado y periodo.",
	"unavailable": "Métricas no disponibles",
	"unavailableReason": "No hay una fuente verificada para estas métricas. No disponible significa desconocido, no cero.",
	"excludedSources": "Se excluyen los pedidos de la tienda digital porque los registros no guardan una clasificación de origen verificada.",
	"empty": "No hay datos de pedidos para este periodo.",
	"invalidRange": "Elige un periodo válido.",
	"invalidComparisonRange": "Elige un periodo de comparación válido.",
	"rangeLimit": "Cada periodo puede incluir como máximo 366 días.",
	"exportCsv": "Exportar el informe como CSV",
	"exporting": "Preparando CSV…",
	"exported": "CSV descargado.",
	"tableLabel": "Resumen de pedidos por mercado",
	"financialReportLink": "Abrir el informe financiero",
	"markets": {
		"all": "Todos los mercados",
		"game": "Juegos",
		"social": "Servicios sociales",
		"shop": "Tienda digital"
	},
	"metrics": {
		"customerGrowth": "Crecimiento de clientes",
		"activeCustomers": "Clientes activos",
		"searchKeywords": "Términos de búsqueda",
		"conversionFunnel": "Embudo de conversión",
		"failedCheckoutEvents": "Intentos de compra fallidos",
		"contentPerformance": "Visitas y conversiones del contenido",
		"affiliateClicks": "Clics de afiliación",
		"confirmedAffiliateConversions": "Conversiones de afiliación confirmadas por el proveedor",
		"affiliateCommission": "Comisión de afiliación confirmada",
		"shopOrderMetrics": "Métricas de pedidos de la tienda digital"
	},
	"loading": "Cargando informe…"
};
var adminCenter_default = {
	group,
	menu,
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
	metrics,
	securityCenter,
	analytics
};
export { actions, all, analytics, approvePublish, ascending, bulk, chooseAuthorizedMenu, create, adminCenter_default as default, descending, draftChanged, empty, exportCsv, field, group, imagePreview, imported, itemCount, itemsPerPage, loading, menu, metrics, navigation, next, notImported, open, openManager, order, page, previous, refreshPartial, requeued, retryRefresh, returnDraft, review24Social, saved, scheduleLocal, search, securityCenter, select, sortBy, status, submitDraft, subtitle, title };
