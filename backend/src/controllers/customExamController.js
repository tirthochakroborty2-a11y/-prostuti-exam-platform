const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");
const { createNotification } = require("../utils/notification");
const { emitToUser, emitToAll } = require("../config/socket");

// ==================== HELPER: Generate Unique Code ====================

function generateCode(length = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return "QUIZ-" + result;
}

async function generateUniqueCode() {
  for (let i = 0; i < 10; i++) {
    const code = generateCode();
    const { data } = await supabase
      .from("custom_exams")
      .select("id")
      .eq("code", code)
      .maybeSingle();
    if (!data) return code;
  }
  return "QUIZ-" + Date.now().toString(36).toUpperCase();
}

// ==================== CREATE CUSTOM EXAM ====================

async function createCustomExam(req, res, next) {
  try {
    const {
      title, description, class_id, group_id,
      subject_ids, chapter_ids, content_category,
      question_count, duration, negative_marking,
      access_type, access_code, invited_emails,
      time_mode, start_at, end_at, window_start_at, window_end_at,
      result_visibility, max_participants,
    } = req.body;

    // Validation
    if (!title || !class_id || !subject_ids || subject_ids.length === 0) {
      return error(res, "title, class_id, subject_ids প্রয়োজন", [], 400);
    }
    if (!question_count || question_count < 1) {
      return error(res, "question_count প্রয়োজন", [], 400);
    }
    if (!duration || duration < 1) {
      return error(res, "duration প্রয়োজন", [], 400);
    }
    if (access_type === "private" && !access_code) {
      return error(res, "Private exam-এর জন্য access_code দিন", [], 400);
    }
    if (access_type === "email_selected" && (!invited_emails || invited_emails.length === 0)) {
      return error(res, "Email selected-এর জন্য invited_emails দিন", [], 400);
    }
    if (time_mode === "scheduled" && !start_at) {
      return error(res, "Scheduled mode-এর জন্য start_at দিন", [], 400);
    }
    if (time_mode === "live" && (!start_at || !end_at)) {
      return error(res, "Live mode-এর জন্য start_at ও end_at দিন", [], 400);
    }
    if (time_mode === "open_window" && (!window_start_at || !window_end_at)) {
      return error(res, "Open window-এর জন্য window_start_at ও window_end_at দিন", [], 400);
    }

    // Pick questions from pool
    let qQuery = supabase
      .from("questions")
      .select("id, marks, negative_marks")
      .eq("class_id", class_id)
      .in("subject_id", subject_ids)
      .eq("is_active", true);

    if (group_id) qQuery = qQuery.or(`group_id.eq.${group_id},group_id.is.null`);
    if (chapter_ids && chapter_ids.length > 0) {
      qQuery = qQuery.in("chapter_id", chapter_ids);
    }
    if (content_category) {
      // Map content_category to source_type if possible
      const sourceMap = {
        board_questions: "board",
        normal_practice: "practice",
        chapter_exam: "chapter",
        full_subject_practice: "practice",
        full_subject_exam: "model",
      };
      const sourceType = sourceMap[content_category];
      if (sourceType) qQuery = qQuery.eq("source_type", sourceType);
    }

    const { data: pool, error: qErr } = await qQuery;
    if (qErr) throw qErr;

    if (!pool || pool.length === 0) {
      return error(res, "এই ফিল্টারে কোনো প্রশ্ন নেই। অন্য ফিল্টার চেষ্টা করুন।", [], 400);
    }

    if (pool.length < question_count) {
      return error(res, `মাত্র ${pool.length}টি প্রশ্ন পাওয়া গেছে, ${question_count}টি চাওয়া হয়েছে।`, [], 400);
    }

    // Random pick
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, question_count);

    const total_marks = selected.reduce((s, q) => s + Number(q.marks || 0), 0);
    const avgNegative = selected[0]?.negative_marks || negative_marking || 0;

    // Generate unique code
    const code = await generateUniqueCode();

    // Calculate auto-close
    let effective_end_at = end_at;
    if (time_mode === "open_window") effective_end_at = window_end_at;

    // Insert custom exam
    const { data: exam, error: exErr } = await supabase
      .from("custom_exams")
      .insert({
        code,
        access_code: access_type === "private" ? access_code : null,
        access_type,
        title,
        description: description || null,
        class_id, group_id: group_id || null,
        subject_ids, chapter_ids: chapter_ids || [],
        content_category: content_category || "normal_practice",
        question_count: Number(question_count),
        duration: Number(duration),
        negative_marking: Number(avgNegative),
        time_mode,
        start_at: start_at || null,
        end_at: effective_end_at || null,
        window_start_at: window_start_at || null,
        window_end_at: window_end_at || null,
        result_visibility: result_visibility || "immediate",
        status: "active",
        max_participants: max_participants ? Number(max_participants) : null,
        creator_id: req.user.id,
      })
      .select("*")
      .single();

    if (exErr) throw exErr;

    // Insert questions
    const qRows = selected.map((q, i) => ({
      custom_exam_id: exam.id,
      question_id: q.id,
      order_index: i,
    }));
    const { error: cqErr } = await supabase
      .from("custom_exam_questions")
      .insert(qRows);
    if (cqErr) throw cqErr;

    // Insert invited emails
    if (access_type === "email_selected" && invited_emails?.length) {
      const emailRows = invited_emails.map((e) => ({
        custom_exam_id: exam.id,
        email: e.toLowerCase().trim(),
      }));
      await supabase.from("custom_exam_emails").insert(emailRows);
    }

    // Auto-add creator as participant
    await supabase.from("custom_exam_participants").insert({
      custom_exam_id: exam.id,
      user_id: req.user.id,
    });

    return success(
      res,
      {
        ...exam,
        share_link: `/q/${code}`,
        total_marks,
      },
      "Custom Exam তৈরি সফল!",
      201
    );
  } catch (e) {
    next(e);
  }
}

// ==================== GET CUSTOM EXAM BY CODE ====================

async function getCustomExamByCode(req, res, next) {
  try {
    const { code } = req.params;
    if (!code) return error(res, "Code প্রয়োজন", [], 400);

    const { data: exam, error: dbErr } = await supabase
      .from("custom_exams")
      .select(`
        *,
        creator:users!custom_exams_creator_id_fkey(id, name, avatar)
      `)
      .eq("code", code.toUpperCase())
      .maybeSingle();

    if (dbErr || !exam) return error(res, "Exam পাওয়া যায়নি", [], 404);
    if (exam.status === "cancelled") return error(res, "Exam বাতিল হয়েছে", [], 400);
    if (exam.status === "closed") return error(res, "Exam বন্ধ হয়েছে", [], 400);

    // Check participant count
    const { count } = await supabase
      .from("custom_exam_participants")
      .select("*", { count: "exact", head: true })
      .eq("custom_exam_id", exam.id);

    // Check if already joined
    const { data: joined } = await supabase
      .from("custom_exam_participants")
      .select("*")
      .eq("custom_exam_id", exam.id)
      .eq("user_id", req.user.id)
      .maybeSingle();

    // Time mode status
    const now = new Date();
    let canStart = false;
    let timeInfo = "";

    if (exam.time_mode === "start_now") {
      canStart = !!joined;
      timeInfo = "শুরু করতে পারবেন";
    } else if (exam.time_mode === "scheduled") {
      if (exam.start_at) {
        const startTime = new Date(exam.start_at);
        const endTime = new Date(startTime.getTime() + exam.duration * 60 * 1000);
        if (now < startTime) {
          const diff = Math.floor((startTime - now) / 1000 / 60);
          timeInfo = `শুরু হবে ${diff} মিনিটে`;
        } else if (now > endTime) {
          timeInfo = "সময় শেষ";
        } else {
          canStart = !!joined;
          timeInfo = `চলছে (${Math.floor((endTime - now) / 1000 / 60)} মিনিট বাকি)`;
        }
      }
    } else if (exam.time_mode === "open_window") {
      if (exam.window_start_at && exam.window_end_at) {
        const wStart = new Date(exam.window_start_at);
        const wEnd = new Date(exam.window_end_at);
        if (now < wStart) {
          const diff = Math.floor((wStart - now) / 1000 / 60);
          timeInfo = `শুরু হবে ${diff} মিনিটে`;
        } else if (now > wEnd) {
          timeInfo = "Window শেষ";
        } else {
          canStart = !!joined;
          timeInfo = "চলছে — যেকোনো সময় শুরু করুন";
        }
      }
    } else if (exam.time_mode === "live") {
      if (exam.start_at && exam.end_at) {
        const startTime = new Date(exam.start_at);
        const endTime = new Date(exam.end_at);
        if (now < startTime) {
          const diff = Math.floor((startTime - now) / 1000 / 60);
          timeInfo = `শুরু হবে ${diff} মিনিটে`;
        } else if (now > endTime) {
          timeInfo = "শেষ";
        } else {
          canStart = !!joined;
          const left = Math.floor((endTime - now) / 1000 / 60);
          timeInfo = `চলছে (${left} মিনিট বাকি)`;
        }
      }
    }

    // Check max participants
    const isFull = exam.max_participants && count >= exam.max_participants && !joined;

    return success(
      res,
      {
        ...exam,
        creator_name: exam.creator?.name,
        creator_avatar: exam.creator?.avatar,
        participant_count: count || 0,
        joined: !!joined,
        joined_status: joined?.status || null,
        can_start: canStart && !isFull,
        is_full: isFull,
        time_info: timeInfo,
        // Don't expose access_code
        access_code: undefined,
      },
      "Exam fetched"
    );
  } catch (e) {
    next(e);
  }
}

// ==================== JOIN CUSTOM EXAM ====================

async function joinCustomExam(req, res, next) {
  try {
    const { code } = req.params;
    const { access_code } = req.body;

    const { data: exam, error: dbErr } = await supabase
      .from("custom_exams")
      .select("*")
      .eq("code", code.toUpperCase())
      .maybeSingle();

    if (dbErr || !exam) return error(res, "Exam পাওয়া যায়নি", [], 404);
    if (exam.status !== "active") return error(res, "Exam সক্রিয় নয়", [], 400);

    // Access check
    if (exam.access_type === "private") {
      if (!access_code || access_code !== exam.access_code) {
        return error(res, "Access code ভুল", [], 403);
      }
    } else if (exam.access_type === "email_selected") {
      const { data: user } = await supabase
        .from("users")
        .select("email")
        .eq("id", req.user.id)
        .single();

      const { data: invited } = await supabase
        .from("custom_exam_emails")
        .select("id")
        .eq("custom_exam_id", exam.id)
        .eq("email", user.email.toLowerCase())
        .maybeSingle();

      if (!invited) {
        return error(res, "আপনি এই exam-এ invited নন", [], 403);
      }
    }

    // Already joined?
    const { data: existing } = await supabase
      .from("custom_exam_participants")
      .select("*")
      .eq("custom_exam_id", exam.id)
      .eq("user_id", req.user.id)
      .maybeSingle();

    if (existing) {
      return success(res, existing, "ইতিমধ্যে joined আছেন");
    }

    // Max participants check
    if (exam.max_participants) {
      const { count } = await supabase
        .from("custom_exam_participants")
        .select("*", { count: "exact", head: true })
        .eq("custom_exam_id", exam.id);

      if (count >= exam.max_participants) {
        return error(res, "Exam full — আর join করা যাবে না", [], 403);
      }
    }

    // Insert participant
    const { data: participant, error: pErr } = await supabase
      .from("custom_exam_participants")
      .insert({
        custom_exam_id: exam.id,
        user_id: req.user.id,
      })
      .select("*")
      .single();

    if (pErr) throw pErr;

    // Notify creator
    try {
      const { data: joiner } = await supabase
        .from("users")
        .select("name")
        .eq("id", req.user.id)
        .single();

      await createNotification(
        exam.creator_id,
        "নতুন অংশগ্রহণকারী",
        `${joiner?.name || "কেউ"} "${exam.title}" exam-এ যোগ দিয়েছেন`,
        "system"
      );
    } catch (notifErr) {
      console.error("Notification error:", notifErr.message);
    }

    return success(res, participant, "সফলভাবে join করেছেন!");
  } catch (e) {
    next(e);
  }
}


// ==================== CREATE CUSTOM EXAM FROM QUESTION BANK ====================

async function createCustomExamFromBank(req, res, next) {
  try {
    const {
      title, description, class_id, group_id, subject_ids,
      part_id, chapter_ids, content_category,
      duration, negative_marking, access_type, access_code,
      invited_emails, time_mode, start_at, end_at,
      window_start_at, window_end_at, result_visibility,
      max_participants, question_ids,
    } = req.body;

    if (!title || !class_id || !duration || !question_ids?.length)
      return error(res, "title, class_id, duration, question_ids প্রয়োজন", [], 400);

    // Fetch questions from bank (public only)
    const { data: questions, error: qErr } = await supabase
      .from("question_bank")
      .select("*")
      .in("id", question_ids)
      .eq("is_public", true)
      .eq("status", "public");

    if (qErr) throw qErr;
    if (!questions?.length) return error(res, "কোনো public প্রশ্ন পাওয়া যায়নি", [], 400);

    // Generate unique code
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code;
    for (let i = 0; i < 10; i++) {
      let c = "QUIZ-";
      for (let j = 0; j < 6; j++) c += chars.charAt(Math.floor(Math.random() * chars.length));
      const { data: exists } = await supabase.from("custom_exams").select("id").eq("code", c).maybeSingle();
      if (!exists) { code = c; break; }
    }
    if (!code) code = "QUIZ-" + Date.now().toString(36).toUpperCase();

    const total_marks = questions.reduce((s, q) => s + Number(q.marks || 1), 0);

    // Create custom exam
    const { data: exam, error: exErr } = await supabase
      .from("custom_exams")
      .insert({
        code,
        access_code: access_type === "private" ? access_code : null,
        access_type,
        title,
        description: description || null,
        class_id,
        group_id: group_id || null,
        subject_ids: subject_ids || [],
        part_id: part_id || null,
        chapter_ids: chapter_ids || [],
        content_category: "normal_practice",
        question_count: questions.length,
        duration: Number(duration),
        negative_marking: Number(negative_marking || 0),
        time_mode,
        start_at: start_at || null,
        end_at: end_at || null,
        window_start_at: window_start_at || null,
        window_end_at: window_end_at || null,
        result_visibility: result_visibility || "immediate",
        status: "active",
        max_participants: max_participants ? Number(max_participants) : null,
        creator_id: req.user.id,
      })
      .select("*")
      .single();

    if (exErr) throw exErr;

    // Insert question snapshots (custom_exam_questions_v2)
    const snaps = questions.map((q, idx) => ({
      custom_exam_id: exam.id,
      question_bank_id: q.id,
      question_snapshot: {
        id: q.id,
        education_level: q.education_level,
        group_name: q.group_name,
        subject_id: q.subject_id,
        paper: q.paper,
        chapter_id: q.chapter_id,
        question_type: q.question_type,
        question_text: q.question_text,
        question_image: q.question_image,
        options_json: q.options_json,
        marks: Number(q.marks || 1),
        negative_marks: Number(q.negative_marks || 0),
        difficulty: q.difficulty,
        cq_passage: q.cq_passage,
        cq_questions: q.cq_questions ? q.cq_questions.map((cq) => ({ question: cq.question, marks: cq.marks })) : null,
        // SECURITY: no correct_answer, no explanation
      },
      marks: Number(q.marks || 1),
      negative_marks: Number(q.negative_marks || 0),
      order_index: idx,
    }));

    const { error: qInsErr } = await supabase.from("custom_exam_questions_v2").insert(snaps);
    if (qInsErr) throw qInsErr;

    // Insert invited emails if email_selected
    if (access_type === "email_selected" && invited_emails?.length) {
      const emailRows = invited_emails.map((e) => ({
        custom_exam_id: exam.id,
        email: e.toLowerCase().trim(),
      }));
      await supabase.from("custom_exam_emails").insert(emailRows);
    }

    // Auto-add creator as participant
    await supabase.from("custom_exam_participants").insert({
      custom_exam_id: exam.id,
      user_id: req.user.id,
    });

    return success(res, { ...exam, share_link: `/q/${code}`, total_marks }, "Custom Exam তৈরি সফল!", 201);
  } catch (e) { next(e); }
}

module.exports = {
  createCustomExam,
  getCustomExamByCode,
  joinCustomExam,
  createCustomExamFromBank,
};
