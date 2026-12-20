const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");

// ==================== EDUCATION LEVELS ====================

async function listLevels(req, res, next) {
  try {
    const { data, error: dbErr } = await supabase
      .from("education_levels").select("*").order("order_index", { ascending: true });
    if (dbErr) throw dbErr;
    return success(res, data || [], "Levels fetched");
  } catch (e) { next(e); }
}

async function createLevel(req, res, next) {
  try {
    const { name, slug, order_index = 0 } = req.body;
    if (!name || !slug) return error(res, "name, slug প্রয়োজন", [], 400);
    const { data, error: dbErr } = await supabase
      .from("education_levels").insert({ name, slug, order_index }).select("*").single();
    if (dbErr) {
      if (dbErr.code === "23505") return error(res, "এই level আগেই আছে", [], 409);
      throw dbErr;
    }
    return success(res, data, "Level তৈরি সফল", 201);
  } catch (e) { next(e); }
}

async function updateLevel(req, res, next) {
  try {
    const { id } = req.params;
    const { name, order_index, is_active } = req.body;
    const patch = {};
    if (name !== undefined) patch.name = name;
    if (order_index !== undefined) patch.order_index = order_index;
    if (is_active !== undefined) patch.is_active = is_active;
    const { data, error: dbErr } = await supabase
      .from("education_levels").update(patch).eq("id", id).select("*").single();
    if (dbErr) throw dbErr;
    return success(res, data, "Level আপডেট সফল");
  } catch (e) { next(e); }
}

async function deleteLevel(req, res, next) {
  try {
    const { id } = req.params;
    const { error: dbErr } = await supabase.from("education_levels").delete().eq("id", id);
    if (dbErr) throw dbErr;
    return success(res, {}, "Level ডিলিট সফল");
  } catch (e) { next(e); }
}

// ==================== CLASSES ====================

async function listClasses(req, res, next) {
  try {
    const { data, error: dbErr } = await supabase
      .from("classes")
      .select("*, education_levels(name, slug)")
      .order("order_index", { ascending: true });
    if (dbErr) throw dbErr;
    return success(res, data || [], "Classes fetched");
  } catch (e) { next(e); }
}

async function createClass(req, res, next) {
  try {
    const { education_level_id, name, slug, order_index = 0 } = req.body;
    if (!education_level_id || !name || !slug)
      return error(res, "education_level_id, name, slug প্রয়োজন", [], 400);
    const { data, error: dbErr } = await supabase
      .from("classes").insert({ education_level_id, name, slug, order_index }).select("*").single();
    if (dbErr) {
      if (dbErr.code === "23505") return error(res, "এই class আগেই আছে", [], 409);
      throw dbErr;
    }
    return success(res, data, "Class তৈরি সফল", 201);
  } catch (e) { next(e); }
}

async function updateClass(req, res, next) {
  try {
    const { id } = req.params;
    const { name, order_index, is_active, education_level_id } = req.body;
    const patch = {};
    if (name !== undefined) patch.name = name;
    if (order_index !== undefined) patch.order_index = order_index;
    if (is_active !== undefined) patch.is_active = is_active;
    if (education_level_id !== undefined) patch.education_level_id = education_level_id;
    const { data, error: dbErr } = await supabase
      .from("classes").update(patch).eq("id", id).select("*").single();
    if (dbErr) throw dbErr;
    return success(res, data, "Class আপডেট সফল");
  } catch (e) { next(e); }
}

async function deleteClass(req, res, next) {
  try {
    const { id } = req.params;
    const { error: dbErr } = await supabase.from("classes").delete().eq("id", id);
    if (dbErr) throw dbErr;
    return success(res, {}, "Class ডিলিট সফল");
  } catch (e) { next(e); }
}

// ==================== GROUPS ====================

async function listGroups(req, res, next) {
  try {
    const { type } = req.query;
    let q = supabase.from("groups").select("*").order("order_index", { ascending: true });
    if (type) q = q.eq("type", type);
    const { data, error: dbErr } = await q;
    if (dbErr) throw dbErr;
    return success(res, data || [], "Groups fetched");
  } catch (e) { next(e); }
}

async function createGroup(req, res, next) {
  try {
    const { name, slug, type = "academic", order_index = 0 } = req.body;
    if (!name || !slug) return error(res, "name, slug প্রয়োজন", [], 400);
    const { data, error: dbErr } = await supabase
      .from("groups").insert({ name, slug, type, order_index }).select("*").single();
    if (dbErr) {
      if (dbErr.code === "23505") return error(res, "এই group আগেই আছে", [], 409);
      throw dbErr;
    }
    return success(res, data, "Group তৈরি সফল", 201);
  } catch (e) { next(e); }
}

async function updateGroup(req, res, next) {
  try {
    const { id } = req.params;
    const { name, order_index, is_active, type } = req.body;
    const patch = {};
    if (name !== undefined) patch.name = name;
    if (order_index !== undefined) patch.order_index = order_index;
    if (is_active !== undefined) patch.is_active = is_active;
    if (type !== undefined) patch.type = type;
    const { data, error: dbErr } = await supabase
      .from("groups").update(patch).eq("id", id).select("*").single();
    if (dbErr) throw dbErr;
    return success(res, data, "Group আপডেট সফল");
  } catch (e) { next(e); }
}

async function deleteGroup(req, res, next) {
  try {
    const { id } = req.params;
    const { error: dbErr } = await supabase.from("groups").delete().eq("id", id);
    if (dbErr) throw dbErr;
    return success(res, {}, "Group ডিলিট সফল");
  } catch (e) { next(e); }
}

// ==================== CLASS-GROUP MAPPINGS ====================

async function listClassGroups(req, res, next) {
  try {
    const { class_id } = req.query;
    let q = supabase
      .from("class_groups")
      .select(`id, class_id, group_id, classes(name), groups(name, type)`)
      .order("id", { ascending: true });
    if (class_id) q = q.eq("class_id", class_id);
    const { data, error: dbErr } = await q;
    if (dbErr) throw dbErr;
    return success(res, data || [], "Class groups fetched");
  } catch (e) { next(e); }
}

async function createClassGroup(req, res, next) {
  try {
    const { class_id, group_id } = req.body;
    if (!class_id || !group_id)
      return error(res, "class_id, group_id প্রয়োজন", [], 400);
    const { data: existing } = await supabase
      .from("class_groups").select("id").eq("class_id", class_id).eq("group_id", group_id).maybeSingle();
    if (existing) return error(res, "এই mapping আগেই আছে", [], 409);
    const { data, error: dbErr } = await supabase
      .from("class_groups").insert({ class_id, group_id }).select("*").single();
    if (dbErr) throw dbErr;
    return success(res, data, "Class-group mapping সফল", 201);
  } catch (e) { next(e); }
}

async function deleteClassGroup(req, res, next) {
  try {
    const { id } = req.params;
    const { error: dbErr } = await supabase.from("class_groups").delete().eq("id", id);
    if (dbErr) throw dbErr;
    return success(res, {}, "Mapping ডিলিট সফল");
  } catch (e) { next(e); }
}

// ==================== SUBJECTS ====================

async function listSubjects(req, res, next) {
  try {
    const { data, error: dbErr } = await supabase
      .from("subjects")
      .select("*, subject_parts(id, name, order_index)")
      .order("order_index", { ascending: true });
    if (dbErr) throw dbErr;
    return success(res, data || [], "Subjects fetched");
  } catch (e) { next(e); }
}

async function createSubject(req, res, next) {
  try {
    const { name, slug, icon, order_index = 0 } = req.body;
    if (!name || !slug) return error(res, "name, slug প্রয়োজন", [], 400);
    const { data, error: dbErr } = await supabase
      .from("subjects").insert({ name, slug, icon: icon || null, order_index }).select("*").single();
    if (dbErr) {
      if (dbErr.code === "23505") return error(res, "এই subject আগেই আছে", [], 409);
      throw dbErr;
    }
    return success(res, data, "Subject তৈরি সফল", 201);
  } catch (e) { next(e); }
}

async function updateSubject(req, res, next) {
  try {
    const { id } = req.params;
    const { name, order_index, is_active, icon } = req.body;
    const patch = {};
    if (name !== undefined) patch.name = name;
    if (order_index !== undefined) patch.order_index = order_index;
    if (is_active !== undefined) patch.is_active = is_active;
    if (icon !== undefined) patch.icon = icon;
    const { data, error: dbErr } = await supabase
      .from("subjects").update(patch).eq("id", id).select("*").single();
    if (dbErr) throw dbErr;
    return success(res, data, "Subject আপডেট সফল");
  } catch (e) { next(e); }
}

async function deleteSubject(req, res, next) {
  try {
    const { id } = req.params;
    const { error: dbErr } = await supabase.from("subjects").delete().eq("id", id);
    if (dbErr) throw dbErr;
    return success(res, {}, "Subject ডিলিট সফল");
  } catch (e) { next(e); }
}

// ==================== SUBJECT MAPPINGS ====================

async function listSubjectMappings(req, res, next) {
  try {
    const { class_id, group_id, subject_id } = req.query;
    let q = supabase
      .from("subject_mappings")
      .select(`id, subject_id, class_id, group_id, subjects(name, slug), classes(name), groups(name)`)
      .order("id", { ascending: true });
    if (class_id) q = q.eq("class_id", class_id);
    if (group_id) q = q.eq("group_id", group_id);
    if (subject_id) q = q.eq("subject_id", subject_id);
    const { data, error: dbErr } = await q;
    if (dbErr) throw dbErr;
    return success(res, data || [], "Mappings fetched");
  } catch (e) { next(e); }
}

async function createSubjectMapping(req, res, next) {
  try {
    const { subject_id, class_id, group_id } = req.body;
    if (!subject_id || !class_id)
      return error(res, "subject_id, class_id প্রয়োজন", [], 400);
    const { data, error: dbErr } = await supabase
      .from("subject_mappings")
      .insert({ subject_id, class_id, group_id: group_id || null })
      .select("*").single();
    if (dbErr) {
      if (dbErr.code === "23505") return error(res, "এই mapping আগেই আছে", [], 409);
      throw dbErr;
    }
    return success(res, data, "Subject mapping সফল", 201);
  } catch (e) { next(e); }
}

async function deleteSubjectMapping(req, res, next) {
  try {
    const { id } = req.params;
    const { error: dbErr } = await supabase.from("subject_mappings").delete().eq("id", id);
    if (dbErr) throw dbErr;
    return success(res, {}, "Mapping ডিলিট সফল");
  } catch (e) { next(e); }
}

// ==================== SUBJECT PARTS (Paper) ====================

async function listSubjectParts(req, res, next) {
  try {
    const { subject_id } = req.query;
    let q = supabase
      .from("subject_parts")
      .select("*, subjects(name, slug)")
      .order("order_index", { ascending: true });
    if (subject_id) q = q.eq("subject_id", subject_id);
    const { data, error: dbErr } = await q;
    if (dbErr) throw dbErr;
    return success(res, data || [], "Parts fetched");
  } catch (e) { next(e); }
}

async function createSubjectPart(req, res, next) {
  try {
    const { subject_id, name, order_index = 0 } = req.body;
    if (!subject_id || !name) return error(res, "subject_id, name প্রয়োজন", [], 400);
    const { data, error: dbErr } = await supabase
      .from("subject_parts").insert({ subject_id, name, order_index }).select("*").single();
    if (dbErr) throw dbErr;
    return success(res, data, "Part তৈরি সফল", 201);
  } catch (e) { next(e); }
}

async function updateSubjectPart(req, res, next) {
  try {
    const { id } = req.params;
    const { name, order_index, is_active } = req.body;
    const patch = {};
    if (name !== undefined) patch.name = name;
    if (order_index !== undefined) patch.order_index = order_index;
    if (is_active !== undefined) patch.is_active = is_active;
    const { data, error: dbErr } = await supabase
      .from("subject_parts").update(patch).eq("id", id).select("*").single();
    if (dbErr) throw dbErr;
    return success(res, data, "Part আপডেট সফল");
  } catch (e) { next(e); }
}

async function deleteSubjectPart(req, res, next) {
  try {
    const { id } = req.params;
    const { error: dbErr } = await supabase.from("subject_parts").delete().eq("id", id);
    if (dbErr) throw dbErr;
    return success(res, {}, "Part ডিলিট সফল");
  } catch (e) { next(e); }
}

// ==================== CHAPTERS ====================

async function listChapters(req, res, next) {
  try {
    const { subject_id, class_id } = req.query;
    let q = supabase
      .from("chapters")
      .select("*, subjects(name), classes(name)")
      .order("order_index", { ascending: true });
    if (subject_id) q = q.eq("subject_id", subject_id);
    if (class_id) q = q.eq("class_id", class_id);
    const { data, error: dbErr } = await q;
    if (dbErr) throw dbErr;
    return success(res, data || [], "Chapters fetched");
  } catch (e) { next(e); }
}

async function createChapter(req, res, next) {
  try {
    const { subject_id, class_id, name, order_index = 0 } = req.body;
    if (!subject_id || !name) return error(res, "subject_id, name প্রয়োজন", [], 400);
    const { data, error: dbErr } = await supabase
      .from("chapters")
      .insert({ subject_id, class_id: class_id || null, name, order_index })
      .select("*").single();
    if (dbErr) throw dbErr;
    return success(res, data, "Chapter তৈরি সফল", 201);
  } catch (e) { next(e); }
}

async function updateChapter(req, res, next) {
  try {
    const { id } = req.params;
    const { name, order_index, is_active, class_id } = req.body;
    const patch = {};
    if (name !== undefined) patch.name = name;
    if (order_index !== undefined) patch.order_index = order_index;
    if (is_active !== undefined) patch.is_active = is_active;
    if (class_id !== undefined) patch.class_id = class_id;
    const { data, error: dbErr } = await supabase
      .from("chapters").update(patch).eq("id", id).select("*").single();
    if (dbErr) throw dbErr;
    return success(res, data, "Chapter আপডেট সফল");
  } catch (e) { next(e); }
}

async function deleteChapter(req, res, next) {
  try {
    const { id } = req.params;
    const { error: dbErr } = await supabase.from("chapters").delete().eq("id", id);
    if (dbErr) throw dbErr;
    return success(res, {}, "Chapter ডিলিট সফল");
  } catch (e) { next(e); }
}

module.exports = {
  listLevels, createLevel, updateLevel, deleteLevel,
  listClasses, createClass, updateClass, deleteClass,
  listGroups, createGroup, updateGroup, deleteGroup,
  listClassGroups, createClassGroup, deleteClassGroup,
  listSubjects, createSubject, updateSubject, deleteSubject,
  listSubjectMappings, createSubjectMapping, deleteSubjectMapping,
  listSubjectParts, createSubjectPart, updateSubjectPart, deleteSubjectPart,
  listChapters, createChapter, updateChapter, deleteChapter,
};
