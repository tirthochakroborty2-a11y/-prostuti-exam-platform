const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");
const { examSchema, updateExamSchema } = require("../validators/exam");

function validate(schema, body) {
  const { value, error: err } = schema.validate(body, {
    abortEarly: false,
    stripUnknown: true,
  });
  if (err) {
    const errors = err.details.map((d) => ({
      field: d.path.join("."),
      message: d.message,
    }));
    const e = new Error("Validation failed");
    e.status = 400;
    e.errors = errors;
    throw e;
  }
  return value;
}

// ==================== ADMIN ====================

async function createExam(req, res, next) {
  try {
    const data = validate(examSchema, req.body);
    const { data: exam, error: dbErr } = await supabase
      .from("exams")
      .insert({ ...data, created_by: req.user.id })
      .select("*")
      .single();
    if (dbErr) throw dbErr;
    return success(res, exam, "পরীক্ষা তৈরি সফল", 201);
  } catch (e) {
    next(e);
  }
}

async function listAdminExams(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const search = (req.query.search || "").trim();
    const status = req.query.status;
    const category = req.query.category;
    const offset = (page - 1) * limit;

    let query = supabase
      .from("exams")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (search) query = query.ilike("title", `%${search}%`);
    if (status) query = query.eq("status", status);
    if (category) query = query.eq("category", category);

    const { data, error: dbErr, count } = await query;
    if (dbErr) throw dbErr;

    return success(
      res,
      {
        exams: data || [],
        pagination: {
          page,
          limit,
          total: count || 0,
          total_pages: Math.ceil((count || 0) / limit),
        },
      },
      "Exams fetched"
    );
  } catch (e) {
    next(e);
  }
}

async function updateExam(req, res, next) {
  try {
    const { id } = req.params;
    const data = validate(updateExamSchema, req.body);
    const { data: exam, error: dbErr } = await supabase
      .from("exams")
      .update(data)
      .eq("id", id)
      .select("*")
      .single();
    if (dbErr) throw dbErr;
    return success(res, exam, "পরীক্ষা আপডেট সফল");
  } catch (e) {
    next(e);
  }
}

async function deleteExam(req, res, next) {
  try {
    const { id } = req.params;
    const { error: dbErr } = await supabase.from("exams").delete().eq("id", id);
    if (dbErr) throw dbErr;
    return success(res, {}, "পরীক্ষা ডিলিট সফল");
  } catch (e) {
    next(e);
  }
}

// ==================== PUBLIC ====================

async function listPublicExams(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(30, Math.max(1, parseInt(req.query.limit) || 12));
    const search = (req.query.search || "").trim();
    const category = req.query.category;
    const exam_type = req.query.exam_type;
    const offset = (page - 1) * limit;

    let query = supabase
      .from("exams")
      .select("*", { count: "exact" })
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (search) query = query.ilike("title", `%${search}%`);
    if (category) query = query.eq("category", category);
    if (exam_type) query = query.eq("exam_type", exam_type);

    const { data, error: dbErr, count } = await query;
    if (dbErr) throw dbErr;

    return success(
      res,
      {
        exams: data || [],
        pagination: {
          page,
          limit,
          total: count || 0,
          total_pages: Math.ceil((count || 0) / limit),
        },
      },
      "Exams fetched"
    );
  } catch (e) {
    next(e);
  }
}

async function getPublicExam(req, res, next) {
  try {
    const { id } = req.params;
    const { data: exam, error: dbErr } = await supabase
      .from("exams")
      .select("*")
      .eq("id", id)
      .eq("status", "published")
      .single();
    if (dbErr || !exam)
      return error(res, "পরীক্ষা পাওয়া যায়নি", [], 404);

    // Count participants
    const { count } = await supabase
      .from("attempts")
      .select("*", { count: "exact", head: true })
      .eq("exam_id", id)
      .eq("status", "submitted");

    return success(
      res,
      {
        ...exam,
        participant_count: count || 0,
      },
      "Exam fetched"
    );
  } catch (e) {
    next(e);
  }
}

module.exports = {
  createExam,
  listAdminExams,
  updateExam,
  deleteExam,
  listPublicExams,
  getPublicExam,
};
