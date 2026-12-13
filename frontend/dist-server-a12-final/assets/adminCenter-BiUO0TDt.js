// src/locales/fr/adminCenter.json
var group = {
	"business": "Vue d’ensemble de l’activité",
	"customers": "Clients et accès",
	"catalog": "Catalogue",
	"orders": "Commandes et finances",
	"content": "Contenu et système"
};
var menu = {
	"dashboard": "Tableau de bord",
	"reports": "Rapports",
	"customers": "Gestion des clients",
	"roles": "Rôles et permissions",
	"membership": "Adhésion",
	"support": "Assistance",
	"providers": "Fournisseurs",
	"games": "Jeux",
	"packages": "Forfaits",
	"services": "Services",
	"products": "Produits",
	"inventory": "Stock",
	"orders": "Commandes",
	"payments": "Paiements",
	"wallets": "Portefeuilles",
	"refunds": "Remboursements",
	"pricing": "Tarifs",
	"promotions": "Promotions",
	"content": "Contenu",
	"seo": "SEO",
	"notifications": "Notifications",
	"system": "Administration système",
	"reviews": "Révision du brouillon",
	"images": "Images"
};
var controls = {
	"website": "Gestion du site web",
	"merchandising": "Gestion du marché",
	"studio": "Studio de contenu",
	"business": "Paramètres de l’entreprise",
	"operations": "Opérations des fournisseurs",
	"sources": "Sources de données"
};
var field = {
	"id": "ID",
	"label": "Fiche",
	"status": "Statut",
	"price": "Prix de vente",
	"cost": "Coût",
	"previousPrice": "Prix précédent",
	"total": "Nombre",
	"amount": "Montant",
	"balance": "Solde",
	"stock": "Stock",
	"updated": "Mise à jour",
	"markup": "Majoration (points de base)",
	"interval": "Intervalle (minutes)",
	"nextRun": "Prochaine exécution",
	"lastAttempt": "Dernière tentative",
	"lastOutcome": "Dernier résultat",
	"productId": "ID du produit",
	"actorId": "ID de l’auteur de l’action",
	"submitted": "Envoi pour examen",
	"decided": "Heure de la décision",
	"publishAt": "Publication prévue",
	"channel": "Canal",
	"recipients": "Destinataires",
	"attempts": "Tentatives de ce cycle",
	"lastError": "Dernière erreur",
	"lastFailure": "Dernier échec"
};
var status = {
	"active": "Actif",
	"suspended": "Suspendu",
	"published": "Publié",
	"draft": "Brouillon",
	"scheduled": "Planifié",
	"pending": "En attente de validation",
	"approved": "Approuvé",
	"rejected": "Renvoyé",
	"superseded": "Remplacé",
	"disabled": "Désactivé",
	"archived": "Archivé",
	"ok": "Réussi"
};
var bulk = {
	"suspend": "Suspendre le compte",
	"unpublish": "Dépublier",
	"archive": "Archiver",
	"disablePromotion": "Désactiver la promotion",
	"disableImages": "Désactiver les images"
};
var title = "Centre d’administration SocialOne";
var subtitle = "Gérer l’activité · En local / Portefeuille de test";
var navigation = "Chargement des éléments…";
var openManager = "Ouvrir les outils de gestion";
var review24Social = "Examiner les services 24Social";
var create = "Créer un élément";
var exportCsv = "Exporter en CSV";
var imported = "Importé dans la base de données";
var notImported = "Suivant";
var chooseAuthorizedMenu = "Choisissez une rubrique accessible pour commencer.";
var search = "Rechercher";
var all = "Tous";
var sortBy = "Trier par";
var order = "Ordre de tri";
var ascending = "Croissant";
var descending = "Décroissant";
var loading = "Éléments par page";
var empty = "Aucun résultat";
var select = "Sélectionner";
var actions = "Opérations";
var open = "Ouvrir";
var itemCount = "éléments";
var page = "Page n°";
var itemsPerPage = "En attente d’importation dans la base de données";
var previous = "Précédent";
var next = "Menu d’administration";
var scheduleLocal = "Programmer la publication à l’heure locale";
var submitDraft = "Soumettre le brouillon pour validation";
var draftChanged = "Le brouillon actuel diffère de la version soumise.";
var imagePreview = "Aperçu de l’image";
var approvePublish = "Approuver la publication";
var returnDraft = "Renvoyer le brouillon pour modification";
var saved = "Enregistré";
var requeued = "Envoi de nouveau mis en file d’attente";
var refreshPartial = "Modification enregistrée, actualisation de la liste impossible.";
var retryRefresh = "Réessayer actualisation";
var monitor = {
	"title": "Surveillance du système",
	"refresh": "Vérifier de nouveau",
	"loading": "Vérification de l’état du système…",
	"error": "Impossible de charger l’état du système.",
	"denied": "Votre compte ne peut pas consulter l’état du système.",
	"empty": "Aucun résultat de surveillance n’a été renvoyé.",
	"degraded": "Certaines vérifications signalent des problèmes.",
	"success": "Les vérifications effectuées ne signalent aucun problème.",
	"component": "Composant",
	"source": "Source",
	"checkedAt": "Heure de vérification",
	"details": "Détails",
	"components": {
		"celery_queue": "File d’attente par défaut de Celery",
		"notification_outbox": "File d’envoi des notifications",
		"provider_schedules": "Planification de la synchronisation des fournisseurs",
		"celery_worker": "Processus Celery",
		"ssr": "Rendu côté serveur",
		"frontend": "Interface du navigateur",
		"fastapi": "FastAPI",
		"postgresql": "PostgreSQL",
		"redis": "Redis",
		"celery_beat": "Celery Beat",
		"nginx": "NGINX"
	},
	"status": {
		"OK": "Opérationnel",
		"DEGRADED": "Dégradé",
		"UNAVAILABLE": "Indisponible",
		"NOT_CHECKED": "Non vérifié"
	},
	"reasons": {
		"not_configured": "Redis n’est pas configuré",
		"probe_failed": "La vérification n’a pas abouti",
		"broker_unavailable": "Connexion Redis indisponible",
		"schema_mismatch": "La révision de la base de données diffère de celle attendue par cette version",
		"import_incomplete": "L’importation de la base de données est incomplète",
		"recorded_failures": "Des échecs figurent dans les données enregistrées",
		"not_observable": "Aucun signal direct depuis cette API"
	},
	"sources": {
		"api_request": "Requête API en cours",
		"database_metadata": "Métadonnées de la base de données"
	},
	"counts": {
		"pending": "En attente",
		"failed": "Échecs",
		"enabled": "Activés",
		"due": "Arrivés à échéance",
		"waiting": "Dans la file"
	}
};
var metrics = {
	"audit": "Activité du système",
	"customers": "Clients actifs",
	"catalog": "Produits publiés",
	"payments": "Paiements dans l’environnement de test",
	"sales": "Ventes nettes de la boutique numérique (test)",
	"support": "Demandes d’assistance ouvertes"
};
var securityCenter = {
	"menu": "Centre de sécurité",
	"title": "Centre de sécurité",
	"description": "Connexions et événements de sécurité récents. Les données du compte et les identifiants ne sont pas affichés ici.",
	"loading": "Chargement du journal de sécurité…",
	"empty": "Aucun événement de sécurité.",
	"denied": "Accès au journal de sécurité non autorisé.",
	"event": "Événement",
	"outcome": "Résultat",
	"time": "Heure",
	"login": "Connexion",
	"success": "Réussie",
	"failure": "Échouée"
};
var analytics = {
	"intro": "Volume des commandes et popularité des articles terminés, selon les données internes.",
	"startDate": "Date de début",
	"endDate": "Date de fin",
	"market": "Marché",
	"compare": "Comparer avec une autre période",
	"comparisonStart": "Début de la période de comparaison",
	"comparisonEnd": "Fin de la période de comparaison",
	"apply": "Appliquer les filtres",
	"sourceClass": "Catégorie de source des données",
	"simulatedNotice": "Données simulées de fournisseur ou de commandes. Pas des revenus réels.",
	"fixtureNotice": "Données de test QA. Pas des revenus réels.",
	"scopeNotice": "Ce rapport présente uniquement le nombre de commandes. Les totaux financiers figurent dans le rapport réservé au personnel autorisé.",
	"statusSemantics": "Les statuts indiquent l’état actuel des commandes créées pendant les dates sélectionnées.",
	"totalOrders": "Nombre total de commandes",
	"comparisonTotal": "Commandes de la période comparée",
	"orders": "Commandes",
	"completedOrders": "Terminées",
	"cancelledOrders": "Annulées",
	"comparisonOrders": "Commandes comparées",
	"comparisonCompleted": "Terminées sur la période comparée",
	"comparisonCancelled": "Annulées sur la période comparée",
	"details": "Détails",
	"showDetails": "Afficher les articles populaires",
	"hideDetails": "Masquer les articles populaires",
	"popularItems": "Articles les plus souvent terminés",
	"noItems": "Aucun article terminé pour ce marché et cette période.",
	"unavailable": "Indicateurs indisponibles",
	"unavailableReason": "Aucune source vérifiée n’est disponible. Indisponible signifie inconnu, et non zéro.",
	"excludedSources": "Les commandes de la boutique numérique sont exclues, car les enregistrements ne stockent pas de classification de source vérifiée.",
	"empty": "Aucune donnée de commande pour cette période.",
	"invalidRange": "Choisissez une période valide.",
	"invalidComparisonRange": "Choisissez une période de comparaison valide.",
	"rangeLimit": "Chaque période peut couvrir au maximum 366 jours.",
	"exportCsv": "Exporter ce rapport en CSV",
	"exporting": "Préparation du CSV…",
	"exported": "CSV téléchargé.",
	"tableLabel": "Récapitulatif des commandes par marché",
	"financialReportLink": "Ouvrir le rapport financier",
	"markets": {
		"all": "Tous les marchés",
		"game": "Jeux",
		"social": "Services sociaux",
		"shop": "Boutique numérique"
	},
	"metrics": {
		"customerGrowth": "Croissance des clients",
		"activeCustomers": "Clients actifs",
		"searchKeywords": "Mots-clés recherchés",
		"conversionFunnel": "Entonnoir de conversion",
		"failedCheckoutEvents": "Échecs de paiement à la commande",
		"contentPerformance": "Consultations et conversions du contenu",
		"affiliateClicks": "Clics affiliés",
		"confirmedAffiliateConversions": "Conversions affiliées confirmées par le fournisseur",
		"affiliateCommission": "Commission affiliée confirmée",
		"shopOrderMetrics": "Indicateurs de commandes de la boutique numérique"
	},
	"loading": "Chargement du rapport…"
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
