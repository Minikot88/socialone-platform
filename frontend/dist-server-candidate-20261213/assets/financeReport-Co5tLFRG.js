// src/locales/pt/financeReport.json
var period = {
	"label": "Período do relatório",
	"day": "Diário",
	"week": "Semanal (segunda-feira–domingo)",
	"month": "Mensal",
	"year": "Anual",
	"custom": "Intervalo personalizado"
};
var date = { "label": "Data dentro do período do relatório" };
var submit = "Ver relatório";
var bounds = "De {first} até antes de {next}, horário da Tailândia (Asia/Bangkok)";
var range = {
	"start": "Data inicial",
	"end": "Data final",
	"invalid": "Insira datas inicial e final válidas, na ordem correta.",
	"tooLong": "O intervalo não pode exceder 366 dias."
};
var title = "Contabilidade e conciliação";
var metrics = {
	"testSales": "Vendas de teste",
	"testRefunds": "Reembolsos de teste",
	"testRevenue": "Receita líquida de teste",
	"inventoryCost": "Custo dos códigos entregues",
	"estimatedTestCost": "Custo estimado de serviços sociais e jogos",
	"estimatedTestGrossProfit": "Lucro bruto estimado de teste",
	"reservedWallet": "Saldo de teste reservado no encerramento do período",
	"actualPayments": "Pagamentos reais",
	"actualRefunds": "Reembolsos reais",
	"actualProviderCost": "Custo líquido real do fornecedor"
};
var provider = {
	"balance": "Saldo de {provider}",
	"empty": "Não há observação de saldo até o fim deste período"
};
var stock = {
	"reserve": "Estoque reservado",
	"capture": "Retirado do estoque reservado",
	"release": "Reserva liberada",
	"expire": "Reserva expirada"
};
var anomalies = {
	"title": "Todos os problemas ainda detectados",
	"differences": "Diferenças do razão",
	"review": "Aguardando revisão",
	"account": "Conta do usuário nº {id}"
};
var journal = {
	"title": "Diário de partidas dobradas · {count} lançamentos",
	"time": "Horário",
	"accountReference": "Conta e referência",
	"debit": "Débito",
	"credit": "Crédito",
	"amount": "Valor"
};
var pagination = {
	"previous": "Página anterior",
	"next": "Próxima página"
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
