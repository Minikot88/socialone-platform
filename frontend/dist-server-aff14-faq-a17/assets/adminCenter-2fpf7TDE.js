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
var controls = {
	"website": "Administración del sitio web",
	"merchandising": "Gestión del mercado",
	"studio": "Estudio de contenido",
	"business": "Configuración del negocio",
	"operations": "Operaciones del proveedor",
	"sources": "Fuentes de datos"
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
var monitor = {
	"title": "Supervisión del sistema",
	"refresh": "Volver a comprobar",
	"loading": "Comprobando el estado del sistema…",
	"error": "No se pudo cargar el estado del sistema.",
	"denied": "Tu cuenta no puede consultar el estado del sistema.",
	"empty": "No se recibieron resultados de la supervisión.",
	"degraded": "Algunas comprobaciones detectaron problemas.",
	"success": "Las comprobaciones realizadas no detectaron problemas.",
	"component": "Componente",
	"source": "Origen",
	"checkedAt": "Hora de comprobación",
	"details": "Detalles",
	"components": {
		"celery_queue": "Cola predeterminada de Celery",
		"notification_outbox": "Bandeja de salida de notificaciones",
		"provider_schedules": "Programación de sincronización de proveedores",
		"celery_worker": "Proceso de trabajo de Celery",
		"ssr": "Renderizado en el servidor",
		"frontend": "Interfaz del navegador",
		"fastapi": "FastAPI",
		"postgresql": "PostgreSQL",
		"redis": "Redis",
		"celery_beat": "Celery Beat",
		"nginx": "NGINX"
	},
	"status": {
		"OK": "Correcto",
		"DEGRADED": "Degradado",
		"UNAVAILABLE": "No disponible",
		"NOT_CHECKED": "Sin comprobar"
	},
	"reasons": {
		"not_configured": "Redis no está configurado",
		"probe_failed": "La comprobación no se completó",
		"broker_unavailable": "Conexión con Redis no disponible",
		"schema_mismatch": "La revisión de la base de datos difiere de esta compilación",
		"import_incomplete": "La importación de la base de datos está incompleta",
		"recorded_failures": "Hay fallos en los registros guardados",
		"not_observable": "Esta API no dispone de una señal directa"
	},
	"sources": {
		"api_request": "Solicitud de API actual",
		"database_metadata": "Metadatos de la base de datos"
	},
	"counts": {
		"pending": "Pendientes",
		"failed": "Fallidos",
		"enabled": "Habilitados",
		"due": "Listos para ejecutarse",
		"waiting": "En cola"
	}
};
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
