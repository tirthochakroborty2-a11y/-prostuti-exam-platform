const Joi = require("joi");

const updateProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100),
  phone: Joi.string().trim().max(20).allow(""),
  institution: Joi.string().trim().max(150).allow(""),
  class: Joi.string().trim().max(50).allow(""),
  avatar: Joi.string().uri().allow(""),
});

const changePasswordSchema = Joi.object({
  current_password: Joi.string().required(),
  new_password: Joi.string()
    .min(8)
    .max(100)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
    .required()
    .messages({
      "string.pattern.base":
        "পাসওয়ার্ডে ছোট-বড় হাতের অক্ষর ও একটি সংখ্যা থাকতে হবে",
    }),
});

module.exports = { updateProfileSchema, changePasswordSchema };
