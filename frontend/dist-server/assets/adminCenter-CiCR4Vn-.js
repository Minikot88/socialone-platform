// src/locales/pt/adminCenter.json
var group = {
	"business": "Visão geral do negócio",
	"customers": "Clientes e acesso",
	"catalog": "Catálogo",
	"orders": "Pedidos e finanças",
	"content": "Conteúdo e sistema"
};
var menu = {
	"dashboard": "Painel do negócio",
	"reports": "Relatórios",
	"customers": "Gestão de clientes",
	"roles": "Funções e permissões",
	"membership": "Membros",
	"support": "Suporte",
	"providers": "Fornecedores",
	"games": "Jogos",
	"packages": "Pacotes",
	"services": "Serviços",
	"products": "Produtos",
	"inventory": "Inventário",
	"orders": "Pedidos",
	"payments": "Pagamentos",
	"wallets": "Carteiras",
	"refunds": "Reembolsos",
	"pricing": "Preços",
	"promotions": "Promoções",
	"content": "Conteúdo",
	"seo": "SEO",
	"notifications": "Notificações",
	"system": "Administração do sistema",
	"reviews": "Revisão de rascunho",
	"images": "Imagens"
};
var controls = {
	"website": "Gerenciamento do site",
	"merchandising": "Gestão de mercado",
	"studio": "Estúdio de conteúdo",
	"business": "Configurações do negócio",
	"operations": "Operações do provedor",
	"sources": "Fontes de dados"
};
var field = {
	"id": "ID",
	"label": "Registro",
	"status": "Status",
	"price": "Preço de venda",
	"cost": "Custo",
	"previousPrice": "Preço anterior",
	"total": "Quantidade",
	"amount": "Valor",
	"balance": "Saldo",
	"stock": "Estoque",
	"updated": "Atualização",
	"markup": "Acréscimo (pontos-base)",
	"interval": "Intervalo (minutos)",
	"nextRun": "Próxima execução",
	"lastAttempt": "Última tentativa",
	"lastOutcome": "Último resultado",
	"productId": "ID do produto",
	"actorId": "ID do responsável",
	"submitted": "Envio para análise",
	"decided": "Horário da decisão",
	"publishAt": "Publicação programada",
	"channel": "Canal",
	"recipients": "Destinatários",
	"attempts": "Tentativas neste ciclo",
	"lastError": "Último erro",
	"lastFailure": "Última falha"
};
var status = {
	"active": "Ativo",
	"suspended": "Suspenso",
	"published": "Publicado",
	"draft": "Rascunho",
	"scheduled": "Programado",
	"pending": "Aguardando análise",
	"approved": "Aprovado",
	"rejected": "Devolvido",
	"superseded": "Substituído",
	"disabled": "Desativado",
	"archived": "Arquivado",
	"ok": "Sucesso"
};
var bulk = {
	"suspend": "Suspender conta",
	"unpublish": "Retirar publicação",
	"archive": "Arquivar",
	"disablePromotion": "Desativar promoção",
	"disableImages": "Desativar imagens"
};
var title = "Central de administração da SocialOne";
var subtitle = "Gerenciar o negócio · Ambiente local / Carteira de teste";
var navigation = "Menu de administração";
var openManager = "Abrir ferramentas de gerenciamento";
var review24Social = "Revisar serviços da 24Social";
var create = "Criar registro";
var exportCsv = "Exportar para CSV";
var imported = "Importado para o banco de dados";
var notImported = "Aguardando importação para o banco de dados";
var chooseAuthorizedMenu = "Para começar, escolha uma seção à qual você tenha acesso.";
var search = "Pesquisar";
var all = "Todos";
var sortBy = "Classificar por";
var order = "Ordem de classificação";
var ascending = "Crescente";
var descending = "Decrescente";
var loading = "Carregando registros…";
var empty = "Nenhum registro encontrado";
var select = "Selecionar";
var actions = "Ações";
var open = "Abrir";
var itemCount = "itens";
var page = "Página";
var itemsPerPage = "Registros por página";
var previous = "Anterior";
var next = "Próxima";
var scheduleLocal = "Agendar publicação no horário local";
var submitDraft = "Enviar rascunho para revisão";
var draftChanged = "O rascunho atual é diferente da versão enviada.";
var imagePreview = "Prévia da imagem";
var approvePublish = "Aprovar publicação";
var returnDraft = "Devolver rascunho para ajustes";
var saved = "Salvo";
var requeued = "Envio recolocado na fila";
var refreshPartial = "Alteração salva, mas não foi possível atualizar a lista.";
var retryRefresh = "Tentar atualizar a lista novamente";
var monitor = {
	"title": "Monitoramento do sistema",
	"refresh": "Verificar novamente",
	"loading": "Verificando o estado do sistema…",
	"error": "Não foi possível carregar o estado do sistema.",
	"denied": "Sua conta não pode consultar o estado do sistema.",
	"empty": "Nenhum resultado de monitoramento foi retornado.",
	"degraded": "Algumas verificações detectaram problemas.",
	"success": "As verificações realizadas não detectaram problemas.",
	"component": "Componente",
	"source": "Fonte",
	"checkedAt": "Horário da verificação",
	"details": "Detalhes",
	"components": {
		"celery_queue": "Fila padrão do Celery",
		"notification_outbox": "Caixa de saída de notificações",
		"provider_schedules": "Agendamentos de sincronização dos provedores",
		"celery_worker": "Processo de trabalho do Celery",
		"ssr": "Renderizador no servidor",
		"frontend": "Interface no navegador",
		"fastapi": "FastAPI",
		"postgresql": "PostgreSQL",
		"redis": "Redis",
		"celery_beat": "Celery Beat",
		"nginx": "NGINX"
	},
	"status": {
		"OK": "Normal",
		"DEGRADED": "Degradado",
		"UNAVAILABLE": "Indisponível",
		"NOT_CHECKED": "Não verificado"
	},
	"reasons": {
		"not_configured": "O Redis não está configurado",
		"probe_failed": "A verificação não foi concluída",
		"broker_unavailable": "A conexão com o Redis está indisponível",
		"schema_mismatch": "A revisão do banco de dados difere da esperada por esta versão",
		"import_incomplete": "A importação do banco de dados está incompleta",
		"recorded_failures": "Há falhas nos registros armazenados",
		"not_observable": "Nenhum sinal direto desta API"
	},
	"sources": {
		"api_request": "Solicitação de API atual",
		"database_metadata": "Metadados do banco de dados"
	},
	"counts": {
		"pending": "Pendentes",
		"failed": "Falhas",
		"enabled": "Ativos",
		"due": "Prontos para execução",
		"waiting": "Na fila"
	}
};
var metrics = {
	"audit": "Atividade do sistema",
	"customers": "Clientes ativos",
	"catalog": "Produtos publicados",
	"payments": "Pagamentos no ambiente de teste",
	"sales": "Vendas líquidas da loja de produtos digitais (teste)",
	"support": "Chamados de suporte em aberto"
};
var securityCenter = {
	"menu": "Centro de segurança",
	"title": "Centro de segurança",
	"description": "Logins e eventos de segurança recentes. Dados da conta e credenciais não são exibidos aqui.",
	"loading": "Carregando histórico de segurança…",
	"empty": "Nenhum evento de segurança encontrado.",
	"denied": "Você não tem permissão para ver o histórico de segurança.",
	"event": "Evento",
	"outcome": "Resultado",
	"time": "Horário",
	"login": "Login",
	"success": "Bem-sucedido",
	"failure": "Falhou"
};
var analytics = {
	"intro": "Volume de pedidos e popularidade dos itens concluídos com base em registros próprios.",
	"startDate": "Data inicial",
	"endDate": "Data final",
	"market": "Mercado",
	"compare": "Comparar com outro período",
	"comparisonStart": "Início do período de comparação",
	"comparisonEnd": "Fim do período de comparação",
	"apply": "Aplicar filtros",
	"sourceClass": "Classe da fonte de dados",
	"simulatedNotice": "Dados simulados de provedor ou pedidos. Não são receita real.",
	"fixtureNotice": "Dados de teste de QA. Não são receita real.",
	"scopeNotice": "Este relatório mostra apenas a quantidade de pedidos. Totais financeiros estão no relatório para a equipe autorizada.",
	"statusSemantics": "Os status mostram o estado atual dos pedidos criados nas datas selecionadas.",
	"totalOrders": "Total de pedidos",
	"comparisonTotal": "Pedidos do período de comparação",
	"orders": "Pedidos",
	"completedOrders": "Concluídos",
	"cancelledOrders": "Cancelados",
	"comparisonOrders": "Pedidos comparativos",
	"comparisonCompleted": "Concluídos na comparação",
	"comparisonCancelled": "Cancelados na comparação",
	"details": "Detalhes",
	"showDetails": "Mostrar itens populares",
	"hideDetails": "Ocultar itens populares",
	"popularItems": "Itens com mais conclusões",
	"noItems": "Não há itens concluídos para este mercado e período.",
	"unavailable": "Métricas indisponíveis",
	"unavailableReason": "Não há fonte verificada para estas métricas. Indisponível significa desconhecido, não zero.",
	"excludedSources": "Os pedidos da loja digital são excluídos porque os registos não guardam uma classificação de origem verificada.",
	"empty": "Não há dados de pedidos para este período.",
	"invalidRange": "Selecione um intervalo de datas válido.",
	"invalidComparisonRange": "Selecione um intervalo de comparação válido.",
	"rangeLimit": "Cada intervalo pode incluir no máximo 366 dias.",
	"exportCsv": "Exportar este relatório como CSV",
	"exporting": "Preparando CSV…",
	"exported": "CSV baixado.",
	"tableLabel": "Resumo de pedidos por mercado",
	"financialReportLink": "Abrir relatório financeiro",
	"markets": {
		"all": "Todos os mercados",
		"game": "Jogos",
		"social": "Serviços sociais",
		"shop": "Loja digital"
	},
	"metrics": {
		"customerGrowth": "Crescimento de clientes",
		"activeCustomers": "Clientes ativos",
		"searchKeywords": "Termos de pesquisa",
		"conversionFunnel": "Funil de conversão",
		"failedCheckoutEvents": "Falhas na finalização da compra",
		"contentPerformance": "Visualizações e conversões do conteúdo",
		"affiliateClicks": "Cliques de afiliados",
		"confirmedAffiliateConversions": "Conversões de afiliados confirmadas pelo provedor",
		"affiliateCommission": "Comissão de afiliados confirmada",
		"shopOrderMetrics": "Métricas de pedidos da loja digital"
	},
	"loading": "Carregando relatório…"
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
