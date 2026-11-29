-- Mirrors AUTH_VALIDATION.nicknameMaxLength in @ludora/contracts/auth.
ALTER TABLE "users" ADD CONSTRAINT "users_nickname_length_check" CHECK (char_length("nickname") <= 24);
