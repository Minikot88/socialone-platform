// src/locales/id/validation.json
var required = "Isi kolom ini.";
var email = "Masukkan alamat email yang valid.";
var invalid = "Periksa nilai yang dimasukkan.";
var passwordMismatch = "Kata sandi tidak cocok.";
var minimumLength = "Masukkan minimal {count} karakter.";
var validation_default = {
	required,
	email,
	invalid,
	passwordMismatch,
	minimumLength
};
export { validation_default as default, email, invalid, minimumLength, passwordMismatch, required };
