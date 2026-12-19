const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");

// ==================== SUBJECT PARTS ====================

async function createSubjectPart(req, res, next) {
  try {
    const { subject_id, name, order_index = 0 } = req.body;
    if (!subject_id || !name)
      return error(res, "subject_id এবং name প্রয়োজন", [], 400);

    const { data, error: dbErr } = await supabase
      .from("subject_parts")
      .insert({ subject_id, name, order_index })
      .select("*")
      .single();
    if (dbErr) throw dbErr;
    return success(res, data, "Part তৈরি সফল", 201);
  } catch (e) { next(e); }
}

async function listSubjectParts(req, res, next) {
  try {
    const { subject_id } = req.query;
    let q = supabase
      .from("subject_parts")
      .select("*, subjects(name, slug)")
      .eq("is_active", true)
      .order("order_index", { ascending: true });
    if (subject_id) q = q.eq("subject_id", subject_id);
    const { data, error: dbErr } = await q;
    if (dbErr) throw dbErr;
    return success(res, data || [], "Parts fetched");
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

// ==================== CLASS GROUPS ====================

async function listClassGroups(req, res, next) {
  try {
    const { class_id } = req.query;
    console.log("📋 listClassGroups called - class_id:", class_id);

    let q = supabase
      .from("class_groups")
      .select(`
        id, class_id, group_id,
        classes(id, name, slug),
        groups(id, name, slug, type)
      `)
      .order("id", { ascending: true });

    if (class_id) {
      q = q.eq("class_id", class_id);
    }

    const { data, error: dbErr } = await q;
    if (dbErr) {
      console.error("❌ listClassGroups DB error:", dbErr);
      throw dbErr;
    }

    console.log("✅ listClassGroups found:", data?.length || 0, "records");

    // Format for frontend
    const formatted = (data || []).map((m) => ({
      id: m.id,
      class_id: m.class_id,
      group_id: m.group_id,
      classes: m.classes,
      groups: m.groups,
    }));

    return success(res, formatted, "Class groups fetched");
  } catch (e) { next(e); }
}

async function createClassGroup(req, res, next) {
  try {
    const { class_id, group_id } = req.body;
    if (!class_id || !group_id)
      return error(res, "class_id এবং group_id প্রয়োজন", [], 400);

    // Check if exists
    const { data: existing } = await supabase
      .from("class_groups")
      .select("id")
      .eq("class_id", class_id)
      .eq("group_id", group_id)
      .maybeSingle();

    if (existing) {
      return error(res, "এই mapping আগেই আছে", [], 409);
    }

    const { data, error: dbErr } = await supabase
      .from("class_groups")
      .insert({ class_id, group_id })
      .select(`
        id, class_id, group_id,
        classes(id, name, slug),
        groups(id, name, slug, type)
      `)
      .single();

    if (dbErr) throw dbErr;

    const formatted = {
      id: data.id,
      class_id: data.class_id,
      group_id: data.group_id,
      classes: data.classes,
      groups: data.groups,
    };

    return success(res, formatted, "Class-group mapping সফল", 201);
  } catch (e) { next(e); }
}

async function deleteClassGroup(req, res, next) {
  try {
    const { id } = req.params;
    console.log("🗑️ Deleting class_group:", id);

    const { error: dbErr } = await supabase
      .from("class_groups")
      .delete()
      .eq("id", id);

    if (dbErr) throw dbErr;
    return success(res, {}, "Class-group mapping ডিলিট সফল");
  } catch (e) { next(e); }
}

// ==================== SUBJECT MAPPINGS ====================

async function listSubjectMappings(req, res, next) {
  try {
    const { class_id, group_id, subject_id } = req.query;

    let q = supabase
      .from("subject_mappings")
      .select(`
        id, subject_id, class_id, group_id, part_id,
        subjects(id, name, slug),
        classes(id, name),
        groups(id, name),
        subject_parts(id, name)
      `)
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
    const { subject_id, class_id, group_id, part_id } = req.body;
    if (!subject_id || !class_id)
      return error(res, "subject_id এবং class_id প্রয়োজন", [], 400);

    const { data, error: dbErr } = await supabase
      .from("subject_mappings")
      .insert({
        subject_id,
        class_id,
        group_id: group_id || null,
        part_id: part_id || null,
      })
      .select("*")
      .single();

    if (dbErr) {
      if (dbErr.code === "23505")
        return error(res, "এই mapping আগেই আছে", [], 409);
      throw dbErr;
    }
    return success(res, data, "Subject mapping সফল", 201);
  } catch (e) { next(e); }
}

async function deleteSubjectMapping(req, res, next) {
  try {
    const { id } = req.params;
    const { error: dbErr } = await supabase
      .from("subject_mappings").delete().eq("id", id);
    if (dbErr) throw dbErr;
    return success(res, {}, "Subject mapping ডিলিট সফল");
  } catch (e) { next(e); }
}

// ==================== EDUCATION LEVELS / CLASSES / GROUPS ====================

async function listEducationLevels(req, res, next) {
  try {
    const { data, error: dbErr } = await supabase
      .from("education_levels")
      .select("*")
      .eq("is_active", true)
      .order("order_index", { ascending: true });
    if (dbErr) throw dbErr;
    return success(res, data || [], "Levels fetched");
  } catch (e) { next(e); }
}

async function createClass(req, res, next) {
  try {
    const { education_level_id, name, slug, order_index = 0 } = req.body;
    if (!education_level_id || !name || !slug)
      return error(res, "education_level_id, name, slug প্রয়োজন", [], 400);
    const { data, error: dbErr } = await supabase
      .from("classes")
      .insert({ education_level_id, name, slug, order_index })
      .select("*")
      .single();
    if (dbErr) throw dbErr;
    return success(res, data, "Class তৈরি সফল", 201);
  } catch (e) { next(e); }
}

async function updateClass(req, res, next) {
  try {
    const { id } = req.params;
    const { name, order_index, is_active } = req.body;
    const patch = {};
    if (name !== undefined) patch.name = name;
    if (order_index !== undefined) patch.order_index = order_index;
    if (is_active !== undefined) patch.is_active = is_active;
    const { data, error: dbErr } = await supabase
      .from("classes").update(patch).eq("id", id).select("*").single();
    if (dbErr) throw dbErr;
    return success(res, data, "Class আপডেট সফল");
  } catch (e) { next(e); }
}

async function listAllGroups(req, res, next) {
  try {
    const { type } = req.query;
    let q = supabase
      .from("groups")
      .select("*")
      .eq("is_active", true)
      .order("order_index", { ascending: true });
    if (type) q = q.eq("type", type);
    const { data, error: dbErr } = await q;
    if (dbErr) throw dbErr;
    return success(res, data || [], "Groups fetched");
  } catch (e) { next(e); }
}

async function updateGroup(req, res, next) {
  try {
    const { id } = req.params;
    const { name, order_index, is_active } = req.body;
    const patch = {};
    if (name !== undefined) patch.name = name;
    if (order_index !== undefined) patch.order_index = order_index;
    if (is_active !== undefined) patch.is_active = is_active;
    const { data, error: dbErr } = await supabase
      .from("groups").update(patch).eq("id", id).select("*").single();
    if (dbErr) throw dbErr;
    return success(res, data, "Group আপডেট সফল");
  } catch (e) { next(e); }
}

async function listAllSubjects(req, res, next) {
  try {
    const { data, error: dbErr } = await supabase
      .from("subjects")
      .select("*, subject_parts(id, name, order_index)")
      .eq("is_active", true)
      .order("order_index", { ascending: true });
    if (dbErr) throw dbErr;
    return success(res, data || [], "Subjects fetched");
  } catch (e) { next(e); }
}

module.exports = {
  createSubjectPart,
  listSubjectParts,
  updateSubjectPart,
  deleteSubjectPart,
  listSubjectMappings,
  createSubjectMapping,
  deleteSubjectMapping,
  listClassGroups,
  createClassGroup,
  deleteClassGroup,
  createClass,
  updateClass,
  listEducationLevels,
  listAllGroups,
  updateGroup,
  listAllSubjects,
};
