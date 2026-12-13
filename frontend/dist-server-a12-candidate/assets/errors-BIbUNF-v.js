// src/locales/fr/errors.json
var unauthorized = "Connectez-vous pour continuer.";
var forbidden = "Votre compte ne peut pas effectuer cette action.";
var rateLimited = "Trop de requêtes. Réessayez plus tard.";
var conflict = "L’élément a changé ou n’a pas pu être traité. Vérifiez les détails et réessayez.";
var errors_default = {
	unauthorized,
	forbidden,
	rateLimited,
	conflict
};
export { conflict, errors_default as default, forbidden, rateLimited, unauthorized };
