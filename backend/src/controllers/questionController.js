const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");

// ==================== CHAPTERS ====================

async function createChapter(req, res, next) {
  try {
    const { subject_id, class_id, name, order_index = 0 } = req.body;
    if (!subject_id || !name)
      return error(res, "subject_id এবং name প্রয়োজন", [], 400);

    const { data, error: dbErr } = await supabase
      .from("chapters")
      .insert({ subject_id, class_id: class_id || null, name, order_index })
      .select("*")
      .single();
    if (dbErr) throw dbErr;
    return success(res, data, "চ্যাপ্টার তৈরি সফল", 201);
  } catch (e) {
    next(e);
  }
}

async function listChapters(req, res, next) {
  try {
    const { subject_id, class_id } = req.query;
    let query = supabase
      .from("chapters")
      .select("*, subjects(name), classes(name)")
      .order("order_index", { ascending: true });
    if (subject_id) query = query.eq("subject_id", subject_id);
    if (class_id) query = query.eq("class_id", class_id);
    const { data, error: dbErr } = await query;
    if (dbErr) throw dbErr;
    return success(res, data || [], "Chapters fetched");
  } catch (e) {
    next(e);
  }
}

async function deleteChapter(req, res, next) {
  try {
    const { id } = req.params;
    const { error: dbErr } = await supabase
      .from("chapters")
      .delete()
      .eq("id", id);
    if (dbErr) throw dbErr;
    return success(res, {}, "চ্যাপ্টার ডিলিট সফল");
  } catch (e) {
    next(e);
  }
}

// ==================== SUBJECT MAPPINGS ====================

async function createSubjectMapping(req, res, next) {
  try {
    const { subject_id, class_id, group_id } = req.body;
    if (!subject_id || !class_id)
      return error(res, "subject_id এবং class_id প্রয়োজন", [], 400);

    const { data, error: dbErr } = await supabase
      .from("subject_mappings")
      .insert({ subject_id, class_id, group_id: group_id || null })
      .select("*")
      .single();
    if (dbErr) throw dbErr;
    return success(res, data, "Subject mapping সফল", 201);
  } catch (e) {
    next(e);
  }
}

async function listSubjectMappings(req, res, next) {
  try {
    const { class_id, group_id, subject_id } = req.query;
    let query = supabase
      .from("subject_mappings")
      .select(
        "id, class_id, group_id, subject_id, subjects(name, slug), classes(name), groups(name)"
      )
      .order("created_at", { ascending: false });
    if (class_id) query = query.eq("class_id", class_id);
    if (group_id) query = query.eq("group_id", group_id);
    if (subject_id) query = query.eq("subject_id", subject_id);
    const { data, error: dbErr } = await query;
    if (dbErr) throw dbErr;
    return success(res, data || [], "Mappings fetched");
  } catch (e) {
    next(e);
  }
}

// ==================== QUESTIONS ====================

function validateQuestion(body) {
  const errors = [];
  if (!body.question_text || body.question_text.trim().length < 3)
    errors.push("question_text প্রয়োজন (কমপক্ষে ৩ অক্ষর)");
  if (!Array.isArray(body.options_json) || body.options_json.length !== 4)
    errors.push("options_json অবশ্যই ৪টি option-এর array হতে হবে");
  else if (body.options_json.some((o) => !o || !String(o).trim()))
    errors.push("সব option পূরণ করুন");
  if (
    typeof body.correct_answer !== "number" ||
    body.correct_answer < 0 ||
    body.correct_answer > 3
  )
    errors.push("correct_answer ০-৩ এর মধ্যে হতে হবে");
  if (!body.class_id) errors.push("class_id প্রয়োজন");
  if (!body.subject_id) errors.push("subject_id প্রয়োজন");
  return errors;
}

async function createQuestion(req, res, next) {
  try {
    const errs = validateQuestion(req.body);
    if (errs.length) return error(res, "Validation failed", errs, 400);

    const payload = {
      class_id: req.body.class_id,
      group_id: req.body.group_id || null,
      subject_id: req.body.subject_id,
      chapter_id: req.body.chapter_id || null,
      question_text: req.body.question_text.trim(),
      image_url: req.body.image_url || null,
      options_json: req.body.options_json,
      correct_answer: req.body.correct_answer,
      marks: req.body.marks || 1,
      negative_marks: req.body.negative_marks || 0,
      explanation: req.body.explanation || null,
      difficulty: req.body.difficulty || "medium",
      question_type: req.body.question_type || "mcq",
      source_type: req.body.source_type || "practice",
      board_id: req.body.board_id || null,
      year_id: req.body.year_id || null,
      created_by: req.user.id,
    };

    const { data, error: dbErr } = await supabase
      .from("questions")
      .insert(payload)
      .select("*")
      .single();
    if (dbErr) throw dbErr;
    return success(res, data, "প্রশ্ন তৈরি সফল", 201);
  } catch (e) {
    next(e);
  }
}

async function listQuestions(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const offset = (page - 1) * limit;
    const { class_id, group_id, subject_id, chapter_id, source_type, difficulty, search } =
      req.query;

    let query = supabase
      .from("questions")
      .select(
        `*, classes(name), subjects(name), chapters(name), groups(name), boards(name), years(year)`,
        { count: "exact" }
      )
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (class_id) query = query.eq("class_id", class_id);
    if (group_id) query = query.eq("group_id", group_id);
    if (subject_id) query = query.eq("subject_id", subject_id);
    if (chapter_id) query = query.eq("chapter_id", chapter_id);
    if (source_type) query = query.eq("source_type", source_type);
    if (difficulty) query = query.eq("difficulty", difficulty);
    if (search) query = query.ilike("question_text", `%${search}%`);

    const { data, error: dbErr, count } = await query;
    if (dbErr) throw dbErr;

    return success(
      res,
      {
        questions: data || [],
        pagination: {
          page,
          limit,
          total: count || 0,
          total_pages: Math.ceil((count || 0) / limit),
        },
      },
      "Questions fetched"
    );
  } catch (e) {
    next(e);
  }
}

async function updateQuestion(req, res, next) {
  try {
    const { id } = req.params;
    const allowedFields = [
      "class_id", "group_id", "subject_id", "chapter_id",
      "question_text", "image_url", "options_json", "correct_answer",
      "marks", "negative_marks", "explanation", "difficulty",
      "question_type", "source_type", "board_id", "year_id", "is_active",
    ];
    const patch = {};
    allowedFields.forEach((f) => {
      if (req.body[f] !== undefined) patch[f] = req.body[f];
    });
    if (!Object.keys(patch).length)
      return error(res, "কোনো field দেওয়া হয়নি", [], 400);

    const { data, error: dbErr } = await supabase
      .from("questions")
      .update(patch)
      .eq("id", id)
      .select("*")
      .single();
    if (dbErr) throw dbErr;
    return success(res, data, "প্রশ্ন আপডেট সফল");
  } catch (e) {
    next(e);
  }
}

async function deleteQuestion(req, res, next) {
  try {
    const { id } = req.params;
    const { error: dbErr } = await supabase
      .from("questions")
      .delete()
      .eq("id", id);
    if (dbErr) throw dbErr;
    return success(res, {}, "প্রশ্ন ডিলিট সফল");
  } catch (e) {
    next(e);
  }
}

async function bulkImportQuestions(req, res, next) {
  try {
    const { questions } = req.body;
    if (!Array.isArray(questions) || !questions.length)
      return error(res, "questions array প্রয়োজন", [], 400);

    const allErrors = [];
    questions.forEach((q, i) => {
      const errs = validateQuestion(q);
      if (errs.length) allErrors.push({ row: i + 1, errors: errs });
    });
    if (allErrors.length) {
      return error(res, "কিছু প্রশ্নে ভুল আছে", allErrors, 400);
    }

    const payloads = questions.map((q) => ({
      class_id: q.class_id,
      group_id: q.group_id || null,
      subject_id: q.subject_id,
      chapter_id: q.chapter_id || null,
      question_text: q.question_text.trim(),
      image_url: q.image_url || null,
      options_json: q.options_json,
      correct_answer: q.correct_answer,
      marks: q.marks || 1,
      negative_marks: q.negative_marks || 0,
      explanation: q.explanation || null,
      difficulty: q.difficulty || "medium",
      question_type: q.question_type || "mcq",
      source_type: q.source_type || "practice",
      board_id: q.board_id || null,
      year_id: q.year_id || null,
      created_by: req.user.id,
    }));

    const { data, error: dbErr } = await supabase
      .from("questions")
      .insert(payloads)
      .select("id");
    if (dbErr) throw dbErr;

    return success(
      res,
      { inserted: data.length },
      `${data.length}টি প্রশ্ন সফলভাবে যোগ হয়েছে`,
      201
    );
  } catch (e) {
    next(e);
  }
}

module.exports = {
  createChapter,
  listChapters,
  deleteChapter,
  createSubjectMapping,
  listSubjectMappings,
  createQuestion,
  listQuestions,
  updateQuestion,
  deleteQuestion,
  bulkImportQuestions,
};
