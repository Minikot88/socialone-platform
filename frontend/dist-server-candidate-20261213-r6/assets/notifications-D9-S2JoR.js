// src/locales/fr/notifications.json
var bell = "Notifications, {count} non lues";
var unread = "{count} à lire";
var empty = "Aucune notification pour le moment";
var refresh = "Actualiser";
var more = "Afficher les notifications précédentes";
var saved = "Préférences enregistrées";
var required = "Vous recevrez toujours les notifications relatives aux commandes, aux transactions, aux livraisons, aux réponses de l’assistance et à la sécurité.";
var follow = "Suivre ce jeu";
var unfollow = "Ne plus suivre ce jeu";
var preferences = {
	"game_updates": "Nouveaux skins et événements des jeux suivis",
	"restock": "Retour en stock des produits suivis",
	"new_products": "Nouveaux produits pour les jeux suivis",
	"price_changes": "Changements de prix des produits suivis",
	"promotions": "Promotions",
	"game_reminders": "Rappels avant les événements de jeu et les sorties de skins"
};
var admin = {
	"title": "Envoi des notifications dans l’application",
	"status": "État",
	"queued": "En file d’attente",
	"retrying": "Nouvelle tentative programmée",
	"delivered": "Envoyée",
	"skipped": "Aucun destinataire admissible",
	"failed": "Échec",
	"deliveredCount": "Destinataires",
	"failures": "Échecs pendant ce cycle",
	"created": "Heure de l’événement",
	"actions": "Actions",
	"writeError": "Impossible d’enregistrer la notification dans l’application",
	"retry": "Réessayer l’envoi dans l’application",
	"requeued": "Envoi remis en file d’attente"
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
