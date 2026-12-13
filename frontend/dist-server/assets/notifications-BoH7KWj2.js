// src/locales/pt/notifications.json
var bell = "Notificações, {count} não lidas";
var unread = "{count} não lidas";
var empty = "Nenhuma notificação por enquanto";
var refresh = "Atualizar";
var more = "Mostrar notificações anteriores";
var saved = "Preferências salvas";
var required = "As notificações de pedidos, pagamentos, entregas e segurança da conta estão sempre disponíveis no aplicativo. Configure abaixo as categorias opcionais, incluindo respostas do suporte.";
var follow = "Seguir este jogo";
var unfollow = "Deixar de seguir este jogo";
var preferences = {
	"game_updates": "Novas skins e eventos dos jogos que você segue",
	"restock": "Reposição de estoque dos produtos que você segue",
	"new_products": "Novos produtos para os jogos que você segue",
	"price_changes": "Alterações de preço dos produtos que você segue",
	"promotions": "Promoções",
	"game_reminders": "Lembretes antes dos eventos de jogos e dos lançamentos de skins",
	"support": "Respostas do suporte",
	"security": "Segurança da conta"
};
var admin = {
	"title": "Envio de notificações no aplicativo",
	"status": "Status",
	"queued": "Na fila",
	"retrying": "Nova tentativa agendada",
	"delivered": "Entregue",
	"skipped": "Nenhum destinatário elegível",
	"failed": "Falha",
	"deliveredCount": "Destinatários",
	"failures": "Falhas neste ciclo",
	"created": "Hora do evento",
	"actions": "Ações",
	"writeError": "Não foi possível salvar a notificação no aplicativo",
	"retry": "Tentar novamente o envio no aplicativo",
	"requeued": "O envio voltou para a fila"
};
var securityAlwaysOn = "Sempre ativa · apenas no aplicativo";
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
