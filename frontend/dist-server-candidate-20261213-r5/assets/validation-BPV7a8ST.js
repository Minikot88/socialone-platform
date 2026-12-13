// src/locales/es/validation.json
var required = "Completa este campo.";
var email = "Introduce un correo electrónico válido.";
var invalid = "Revisa el valor introducido.";
var passwordMismatch = "Las contraseñas no coinciden.";
var minimumLength = "Introduce al menos {count} caracteres.";
var validation_default = {
	required,
	email,
	invalid,
	passwordMismatch,
	minimumLength
};
export { validation_default as default, email, invalid, minimumLength, passwordMismatch, required };
