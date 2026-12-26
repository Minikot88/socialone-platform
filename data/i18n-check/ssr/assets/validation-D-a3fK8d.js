// src/locales/pt/validation.json
var required = "Preencha este campo.";
var email = "Digite um endereço de e-mail válido.";
var invalid = "Confira o valor digitado.";
var passwordMismatch = "As senhas não correspondem.";
var minimumLength = "Digite pelo menos {count} caracteres.";
var validation_default = {
	required,
	email,
	invalid,
	passwordMismatch,
	minimumLength
};
export { validation_default as default, email, invalid, minimumLength, passwordMismatch, required };
