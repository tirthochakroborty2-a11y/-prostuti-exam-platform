const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");

async function createExamFromQuestionBank(req, res, next) {
  let createdExamId = null;
  let createdQuestionIds = [];

  try {
    const {
      title,
      description,
      class_id,
      group_id,
      subject_id,
      chapter_id,
      content_category,
      duration,
      max_attempts,
      exam_type,
      result_policy,
      status,
      question_ids,
    } = req.body;

    const requestedStatus = status || "draft";
    const durationValue = Number(duration);
    const attemptsValue = Number(max_attempts || 1);

    // Basic validation
    if (
      !title ||
      !String(title).trim() ||
      !class_id ||
      !subject_id ||
      !Number.isFinite(durationValue) ||
      durationValue <= 0 ||
      !Array.isArray(question_ids) ||
      question_ids.length === 0
    ) {
      return error(
        res,
        "title, class_id, subject_id, valid duration এবং question_ids প্রয়োজন",
        [],
        400
      );
    }

    if (!["draft", "published"].includes(requestedStatus)) {
      return error(res, "Invalid exam status", [], 400);
    }

    if (!Number.isInteger(attemptsValue) || attemptsValue < 1) {
      return error(res, "max_attempts কমপক্ষে ১ হতে হবে", [], 400);
    }

    const uniqueQuestionIds = [...new Set(question_ids)];

    if (
      uniqueQuestionIds.length !== question_ids.length ||
      uniqueQuestionIds.some(
        (id) => typeof id !== "string" || !id.trim()
      )
    ) {
      return error(
        res,
        "Duplicate অথবা invalid Question ID পাওয়া গেছে",
        [],
        400
      );
    }

    // Verify class
    const { data: classRow, error: classErr } = await supabase
      .from("classes")
      .select("id")
      .eq("id", class_id)
      .eq("is_active", true)
      .maybeSingle();

    if (classErr) throw classErr;

    if (!classRow) {
      return error(
        res,
        "নির্বাচিত Class পাওয়া যায়নি বা inactive",
        [],
        400
      );
    }

    // Verify subject mapping
    let mappingQuery = supabase
      .from("subject_mappings")
      .select("id")
      .eq("class_id", class_id)
      .eq("subject_id", subject_id);

    if (group_id) {
      mappingQuery = mappingQuery.or(
        `group_id.eq.${group_id},group_id.is.null`
      );
    } else {
      mappingQuery = mappingQuery.is("group_id", null);
    }

    const { data: mappings, error: mappingErr } =
      await mappingQuery.limit(1);

    if (mappingErr) throw mappingErr;

    if (!mappings || mappings.length === 0) {
      return error(
        res,
        "এই Class/Group-এর সঙ্গে নির্বাচিত Subject যুক্ত নেই",
        [],
        400
      );
    }

    // Verify group
    if (group_id) {
      const { data: classGroup, error: groupErr } = await supabase
        .from("class_groups")
        .select("class_id, group_id")
        .eq("class_id", class_id)
        .eq("group_id", group_id)
        .maybeSingle();

      if (groupErr) throw groupErr;

      if (!classGroup) {
        return error(
          res,
          "নির্বাচিত Group এই Class-এর নয়",
          [],
          400
        );
      }
    }

    // Verify chapter
    if (chapter_id) {
      const { data: chapter, error: chapterErr } = await supabase
        .from("chapters")
        .select("id")
        .eq("id", chapter_id)
        .eq("subject_id", subject_id)
        .or(`class_id.eq.${class_id},class_id.is.null`)
        .maybeSingle();

      if (chapterErr) throw chapterErr;

      if (!chapter) {
        return error(
          res,
          "নির্বাচিত Chapter এই Class/Subject-এর নয়",
          [],
          400
        );
      }
    }

    // Fetch selected questions from question_bank
    const { data: bankQuestions, error: questionErr } =
      await supabase
        .from("question_bank")
        .select(`
          id,
          subject_id,
          chapter_id,
          question_type,
          question_text,
          question_image,
          options_json,
          correct_answer,
          cq_passage,
          cq_questions,
          written_answer,
          explanation,
          marks,
          negative_marks,
          difficulty
        `)
        .in("id", uniqueQuestionIds);

    if (questionErr) throw questionErr;

    if (
      !bankQuestions ||
      bankQuestions.length !== uniqueQuestionIds.length
    ) {
      return error(
        res,
        "নির্বাচিত কিছু Question Bank-এ পাওয়া যায়নি",
        [],
        400
      );
    }

    // Preserve the order selected by frontend
    const questionMap = new Map(
      bankQuestions.map((question) => [question.id, question])
    );

    const orderedBankQuestions = uniqueQuestionIds.map(
      (id) => questionMap.get(id)
    );

    // Validate subject
    const wrongSubjectQuestion = orderedBankQuestions.find(
      (question) =>
        question.subject_id &&
        question.subject_id !== subject_id
    );

    if (wrongSubjectQuestion) {
      return error(
        res,
        "নির্বাচিত Question-গুলোর মধ্যে অন্য Subject-এর Question রয়েছে",
        [],
        400
      );
    }

    // Validate chapter when both are specified
    const wrongChapterQuestion = chapter_id
      ? orderedBankQuestions.find(
          (question) =>
            question.chapter_id &&
            question.chapter_id !== chapter_id
        )
      : null;

    if (wrongChapterQuestion) {
      return error(
        res,
        "নির্বাচিত Question-গুলোর মধ্যে অন্য Chapter-এর Question রয়েছে",
        [],
        400
      );
    }

    // Calculate total marks
    const totalMarks = orderedBankQuestions.reduce(
      (sum, question) => sum + Number(question.marks || 1),
      0
    );

    // IMPORTANT:
    // question_bank.id cannot be used as exam_questions.question_id.
    // First create actual rows in questions table.

    const questionsToInsert = orderedBankQuestions.map(
      (question) => ({
        class_id,
        group_id: group_id || null,
        subject_id,

        chapter_id: question.chapter_id || chapter_id || null,

        question_text: question.question_text,
        image_url: question.question_image || null,

        options_json: question.options_json || null,
        correct_answer: question.correct_answer,

        marks: Number(question.marks || 1),
        negative_marks: Number(question.negative_marks || 0),

        explanation: question.explanation || null,
        difficulty: question.difficulty || "medium",
        question_type: question.question_type || "mcq",

        source_type: "practice",
        is_active: true,

        created_by: req.user.id,
      })
    );

    // Insert into questions table
    const { data: insertedQuestions, error: insertQuestionErr } =
      await supabase
        .from("questions")
        .insert(questionsToInsert)
        .select("id, marks");

    if (insertQuestionErr) throw insertQuestionErr;

    if (
      !insertedQuestions ||
      insertedQuestions.length !== questionsToInsert.length
    ) {
      throw new Error(
        "সব Question questions টেবিলে তৈরি করা যায়নি"
      );
    }

    createdQuestionIds = insertedQuestions.map(
      (question) => question.id
    );

    // Create exam as draft first
    const { data: exam, error: examErr } = await supabase
      .from("exams")
      .insert({
        title: String(title).trim(),
        description: description || null,

        class_id,
        group_id: group_id || null,
        subject_id,
        chapter_id: chapter_id || null,

        content_category:
          content_category || "normal_practice",

        duration: durationValue,
        total_questions: insertedQuestions.length,
        total_marks: totalMarks,

        negative_marking: 0,
        max_attempts: attemptsValue,

        exam_type: exam_type || "normal",
        result_policy: result_policy || "immediate",

        status: "draft",
        is_random_pool: false,

        created_by: req.user.id,
      })
      .select("*")
      .single();

    if (examErr) throw examErr;

    createdExamId = exam.id;

    // Link using questions.id, NOT question_bank.id
    const examQuestionRows = insertedQuestions.map(
      (question, index) => ({
        exam_id: exam.id,
        question_id: question.id,
        order_index: index,
      })
    );

    const { error: linkErr } = await supabase
      .from("exam_questions")
      .insert(examQuestionRows);

    if (linkErr) throw linkErr;

    // Publish only after all links are successful
    let finalExam = exam;

    if (requestedStatus === "published") {
      const { data: publishedExam, error: publishErr } =
        await supabase
          .from("exams")
          .update({ status: "published" })
          .eq("id", exam.id)
          .select("*")
          .single();

      if (publishErr) throw publishErr;

      finalExam = publishedExam;
    }

    return success(
      res,
      finalExam,
      requestedStatus === "published"
        ? "Exam সফলভাবে Publish হয়েছে"
        : "Exam Draft তৈরি হয়েছে",
      201
    );

  } catch (e) {
    console.error("Create Exam From Question Bank Error:", e);

    // Cleanup partially created exam
    if (createdExamId) {
      const { error: unlinkErr } = await supabase
        .from("exam_questions")
        .delete()
        .eq("exam_id", createdExamId);

      if (unlinkErr) {
        console.error(
          "Exam question cleanup failed:",
          unlinkErr
        );
      }

      const { error: deleteExamErr } = await supabase
        .from("exams")
        .delete()
        .eq("id", createdExamId);

      if (deleteExamErr) {
        console.error(
          "Exam cleanup failed:",
          deleteExamErr
        );
      }
    }

    // Cleanup newly created questions
    if (createdQuestionIds.length > 0) {
      const { error: deleteQuestionsErr } = await supabase
        .from("questions")
        .delete()
        .in("id", createdQuestionIds);

      if (deleteQuestionsErr) {
        console.error(
          "Question cleanup failed:",
          deleteQuestionsErr
        );
      }
    }

    next(e);
  }
}

module.exports = {
  createExamFromQuestionBank,
};
