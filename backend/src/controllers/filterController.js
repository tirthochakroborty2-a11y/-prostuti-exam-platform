const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");

async function getClasses(req, res, next) {
  try {
    const { data, error: dbErr } = await supabase
      .from("classes")
      .select("id, name, slug, order_index, education_level_id, education_levels(name, slug)")
      .eq("is_active", true)
      .order("order_index", { ascending: true });
    if (dbErr) throw dbErr;
    return success(res, data || [], "Classes fetched");
  } catch (e) { next(e); }
}

async function getGroups(req, res, next) {
  try {
    const { class_id } = req.query;
    if (!class_id) return error(res, "class_id প্রয়োজন", [], 400);

    const { data, error: dbErr } = await supabase
      .from("class_groups")
      .select("groups(id, name, slug, type, order_index, is_active)")
      .eq("class_id", class_id);
    if (dbErr) throw dbErr;

    const groups = (data || [])
      .map((cg) => cg.groups)
      .filter((g) => g && g.is_active !== false)
      .sort((a, b) => a.order_index - b.order_index);

    return success(res, groups, "Groups fetched");
  } catch (e) { next(e); }
}

async function getSubjects(req, res, next) {
  try {
    const { class_id, group_id } = req.query;
    if (!class_id) return error(res, "class_id প্রয়োজন", [], 400);

    let q = supabase
      .from("subject_mappings")
      .select("subjects(id, name, slug, icon, order_index, subject_parts(id, name, order_index))")
      .eq("class_id", class_id);

    if (group_id) q = q.or(`group_id.eq.${group_id},group_id.is.null`);
    else q = q.is("group_id", null);

    const { data, error: dbErr } = await q;
    if (dbErr) throw dbErr;

    const subjectsMap = new Map();
    (data || []).forEach((sm) => {
      if (sm.subjects) {
        const existing = subjectsMap.get(sm.subjects.id);
        if (!existing) {
          subjectsMap.set(sm.subjects.id, {
            ...sm.subjects,
            subject_parts: sm.subjects.subject_parts
              ? [sm.subjects.subject_parts].filter((p) => p && p.id)
              : [],
          });
        }
      }
    });

    const subjects = Array.from(subjectsMap.values()).sort(
      (a, b) => a.order_index - b.order_index
    );

    return success(res, subjects, "Subjects fetched");
  } catch (e) { next(e); }
}

async function getChapters(req, res, next) {
  try {
    const { subject_id, class_id, part_id } = req.query;
    if (!subject_id) return error(res, "subject_id প্রয়োজন", [], 400);

    let q = supabase
      .from("chapters")
      .select("id, name, order_index, subject_id, class_id, part_id")
      .eq("subject_id", subject_id)
      .eq("is_active", true)
      .order("order_index", { ascending: true });

    if (class_id) q = q.or(`class_id.eq.${class_id},class_id.is.null`);
    if (part_id) q = q.or(`part_id.eq.${part_id},part_id.is.null`);

    const { data, error: dbErr } = await q;
    if (dbErr) throw dbErr;
    return success(res, data || [], "Chapters fetched");
  } catch (e) { next(e); }
}

async function getBoards(req, res, next) {
  try {
    const { data, error: dbErr } = await supabase
      .from("boards")
      .select("id, name, slug")
      .eq("is_active", true)
      .order("name", { ascending: true });
    if (dbErr) throw dbErr;
    return success(res, data || [], "Boards fetched");
  } catch (e) { next(e); }
}

async function getYears(req, res, next) {
  try {
    const { data, error: dbErr } = await supabase
      .from("years")
      .select("id, year")
      .eq("is_active", true)
      .order("year", { ascending: false });
    if (dbErr) throw dbErr;
    return success(res, data || [], "Years fetched");
  } catch (e) { next(e); }
}

function getContentCategories(req, res) {
  const categories = [
    { value: "board_questions", label: "বোর্ড প্রশ্ন", description: "বিগত বছরের বোর্ড প্রশ্ন" },
    { value: "normal_practice", label: "সাধারণ প্র্যাকটিস", description: "টপিক-ভিত্তিক প্র্যাকটিস" },
    { value: "chapter_exam", label: "চ্যাপ্টার পরীক্ষা", description: "নির্দিষ্ট চ্যাপ্টারের পরীক্ষা" },
    { value: "full_subject_practice", label: "পূর্ণ বিষয় প্র্যাকটিস", description: "পুরো বিষয়ের প্রশ্ন" },
    { value: "full_subject_exam", label: "পূর্ণ বিষয় পরীক্ষা", description: "মডেল টেস্ট" },
  ];
  return success(res, categories, "Content categories fetched");
}

module.exports = {
  getClasses, getGroups, getSubjects, getChapters,
  getBoards, getYears, getContentCategories,
};
