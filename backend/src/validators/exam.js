const Joi = require("joi");

const examSchema = Joi.object({
  title: Joi.string().trim().min(3).max(200).required(),
  description: Joi.string().allow("").max(2000),
  category: Joi.string().valid("HSC", "SSC", "Admission").required(),
  subject: Joi.string().trim().max(100).allow(""),
  class: Joi.string().trim().max(50).allow(""),
  duration: Joi.number().integer().min(1).max(600).required(),
  total_questions: Joi.number().integer().min(0).default(0),
  total_marks: Joi.number().integer().min(0).default(0),
  negative_marking: Joi.number().min(0).max(10).default(0),
  max_attempts: Joi.number().integer().min(1).max(100).default(1),
  exam_type: Joi.string().valid("normal", "live").default("normal"),
  start_at: Joi.date().allow(null),
  end_at: Joi.date().allow(null),
  result_policy: Joi.string()
    .valid("immediate", "after_end", "manual")
    .default("immediate"),
  status: Joi.string()
    .valid("draft", "published", "archived")
    .default("draft"),
});

const updateExamSchema = examSchema.fork(
  ["title", "category", "duration"],
  (s) => s.optional()
);

module.exports = { examSchema, updateExamSchema };
