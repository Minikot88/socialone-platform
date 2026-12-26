// src/locales/fr/validation.json
var required = "Renseignez ce champ.";
var email = "Saisissez une adresse e-mail valide.";
var invalid = "Vérifiez la valeur saisie.";
var passwordMismatch = "Les mots de passe ne correspondent pas.";
var minimumLength = "Saisissez au moins {count} caractères.";
var validation_default = {
	required,
	email,
	invalid,
	passwordMismatch,
	minimumLength
};
export { validation_default as default, email, invalid, minimumLength, passwordMismatch, required };
