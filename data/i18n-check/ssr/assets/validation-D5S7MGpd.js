// src/locales/th/validation.json
var required = "กรุณากรอกข้อมูลในช่องนี้";
var email = "กรุณากรอกอีเมลให้ถูกต้อง";
var invalid = "กรุณาตรวจสอบค่าที่กรอก";
var passwordMismatch = "รหัสผ่านที่กรอกทั้งสองครั้งไม่ตรงกัน";
var minimumLength = "กรอกอย่างน้อย {count} อักขระ";
var validation_default = {
	required,
	email,
	invalid,
	passwordMismatch,
	minimumLength
};
export { validation_default as default, email, invalid, minimumLength, passwordMismatch, required };
