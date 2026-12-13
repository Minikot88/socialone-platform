// src/locales/es/financeReport.json
var period = {
	"label": "Periodo del informe",
	"day": "Diario",
	"week": "Semanal (lunes–domingo)",
	"month": "Mensual",
	"year": "Anual",
	"custom": "Personalizado"
};
var date = { "label": "Fecha dentro del periodo del informe" };
var submit = "Ver informe";
var bounds = "Desde {first} hasta antes de {next}, hora de Tailandia (Asia/Bangkok)";
var range = {
	"start": "Fecha de inicio",
	"end": "Fecha de fin",
	"invalid": "Introduce fechas de inicio y fin válidas y en orden.",
	"tooLong": "El intervalo no puede superar 366 días."
};
var title = "Libro contable y conciliación";
var metrics = {
	"testSales": "Ventas de prueba",
	"testRefunds": "Reembolsos de prueba",
	"testRevenue": "Ingresos netos de prueba",
	"inventoryCost": "Coste de códigos entregados",
	"estimatedTestCost": "Coste estimado de redes sociales y juegos",
	"estimatedTestGrossProfit": "Beneficio bruto estimado de prueba",
	"reservedWallet": "Saldo de prueba reservado al cierre del periodo",
	"actualPayments": "Pagos reales",
	"actualRefunds": "Reembolsos reales",
	"actualProviderCost": "Coste neto real del proveedor"
};
var provider = {
	"balance": "Saldo de {provider}",
	"empty": "No hay observación de saldo hasta el final de este periodo"
};
var stock = {
	"reserve": "Stock reservado",
	"capture": "Retirado del stock reservado",
	"release": "Reserva liberada",
	"expire": "Reserva vencida"
};
var anomalies = {
	"title": "Todas las incidencias detectadas actualmente",
	"differences": "Diferencias del libro mayor",
	"review": "Pendientes de revisión",
	"account": "Cuenta de usuario #{id}"
};
var journal = {
	"title": "Libro de partida doble · {count} asientos",
	"time": "Hora",
	"accountReference": "Cuenta y referencia",
	"debit": "Debe",
	"credit": "Haber",
	"amount": "Importe"
};
var pagination = {
	"previous": "Página anterior",
	"next": "Página siguiente"
};
var financeReport_default = {
	period,
	date,
	submit,
	bounds,
	range,
	title,
	metrics,
	provider,
	stock,
	anomalies,
	journal,
	pagination
};
export { anomalies, bounds, date, financeReport_default as default, journal, metrics, pagination, period, provider, range, stock, submit, title };
