"use client";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Loader2, Plus, Trash2, ChevronRight, Layers, BookOpen,
  GraduationCap, BookMarked, AlertTriangle,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import Modal from "@/components/common/Modal";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";

const TABS = [
  { id: "classes", label: "ক্লাস → গ্রুপ", icon: GraduationCap },
  { id: "subjects", label: "গ্রুপ → বিষয়", icon: BookOpen },
  { id: "parts", label: "বিষয়ের Parts", icon: Layers },
  { id: "chapters", label: "বিষয় → চ্যাপ্টার", icon: BookMarked },
];

export default function AdminFiltersPage() {
  const [activeTab, setActiveTab] = useState("classes");
  return (
    <AdminLayout title="ফিল্টার ম্যানেজমেন্ট" subtitle="কোন filter chain এ কোন ডেটা show হবে তা নিয়ন্ত্রণ">
      <div className="bg-white dark:bg-darksurface rounded-card p-1.5 shadow-card border border-slate-100 dark:border-slate-700 mb-4 flex gap-1 overflow-x-auto no-scrollbar">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex-1 min-w-fit flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition whitespace-nowrap ${
                activeTab === t.id
                  ? "bg-primary text-white shadow-md"
                  : "text-textsecondary hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>
      {activeTab === "classes" && <ClassGroupsTab />}
      {activeTab === "subjects" && <SubjectMappingsTab />}
      {activeTab === "parts" && <SubjectPartsTab />}
      {activeTab === "chapters" && <ChaptersTab />}
    </AdminLayout>
  );
}

// ============ TAB 1: CLASS → GROUP ============

function ClassGroupsTab() {
  const qc = useQueryClient();
  const [selectedClass, setSelectedClass] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data: classes } = useQuery({
    queryKey: ["admin-classes"],
    queryFn: async () => (await api.get("/filters/classes")).data.data,
  });

  const { data: allGroups } = useQuery({
    queryKey: ["admin-all-groups"],
    queryFn: async () => (await api.get("/admin/groups")).data.data,
  });

  const { data: mappings, isLoading, refetch } = useQuery({
    queryKey: ["class-groups", selectedClass],
    queryFn: async () => {
      const url = selectedClass
        ? `/admin/class-groups?class_id=${selectedClass}`
        : "/admin/class-groups";
      return (await api.get(url)).data.data;
    },
  });

  const addMutation = useMutation({
    mutationFn: ({ class_id, group_id }) =>
      api.post("/admin/class-groups", { class_id, group_id }),
    onSuccess: () => {
      toast.success("Group যোগ সফল ✅");
      qc.invalidateQueries(["class-groups"]);
      refetch();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const delMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/class-groups/${id}`),
    onSuccess: () => {
      toast.success("Group সরানো হয়েছে ✅");
      qc.invalidateQueries(["class-groups"]);
      setConfirmDelete(null);
      refetch();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const activeGroupIds = (mappings || []).map((m) => m.group_id);
  const availableGroups = (allGroups || []).filter((g) => !activeGroupIds.includes(g.id));

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <label className="block text-sm font-semibold mb-2">ক্লাস নির্বাচন করুন</label>
        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
        >
          <option value="">সব দেখুন</option>
          {classes?.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="text-xs font-bold text-textsecondary uppercase tracking-wide mb-3">
          বর্তমান ম্যাপিং ({mappings?.length || 0})
        </div>
        {isLoading ? (
          <div className="py-6 flex justify-center">
            <Loader2 className="animate-spin text-primary" size={20} />
          </div>
        ) : !mappings || mappings.length === 0 ? (
          <div className="text-sm text-textsecondary text-center py-4">
            কোনো group যোগ করা হয়নি
          </div>
        ) : (
          <div className="space-y-2">
            {mappings.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800"
              >
                <div className="text-sm flex-1 min-w-0">
                  <div className="font-semibold truncate">{m.classes?.name}</div>
                  <div className="text-xs text-textsecondary flex items-center gap-1 mt-0.5">
                    <ChevronRight size={12} /> {m.groups?.name} ({m.groups?.type})
                  </div>
                </div>
                <button
                  onClick={() => setConfirmDelete(m)}
                  className="p-2 rounded-lg hover:bg-danger/10 text-danger transition shrink-0"
                  title="ডিলিট"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedClass && availableGroups.length > 0 && (
        <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="text-xs font-bold text-textsecondary uppercase tracking-wide mb-3">
            নতুন group যোগ করুন ({availableGroups.length})
          </div>
          <div className="space-y-2">
            {availableGroups.map((g) => (
              <button
                key={g.id}
                onClick={() => addMutation.mutate({ class_id: selectedClass, group_id: g.id })}
                disabled={addMutation.isLoading}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-primary/5 hover:bg-primary/10 border border-primary/20 text-sm font-medium text-primary transition disabled:opacity-50"
              >
                <span>+ {g.name} ({g.type})</span>
                <Plus size={16} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        icon={<AlertTriangle size={28} />}
        title="Group সরাবেন?"
        subtitle={`${confirmDelete?.groups?.name} (${confirmDelete?.classes?.name}) সরিয়ে ফেলা হবে`}
      >
        <div className="bg-danger/10 border-2 border-danger/30 rounded-xl p-3 mb-4">
          <div className="text-xs text-danger font-bold mb-1">⚠️ সতর্কতা!</div>
          <div className="text-xs text-textsecondary leading-relaxed">
            এই group সরালে user-রা filter-এ এই group দেখতে পাবে না। কিন্তু 관련 exam/প্রশ্ন থাকলে সেগুলো অক্ষত থাকবে।
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setConfirmDelete(null)}
            className="h-12 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold text-textprimary dark:text-darktext hover:bg-slate-200 transition"
          >
            বাতিল
          </button>
          <button
            onClick={() => delMutation.mutate(confirmDelete.id)}
            disabled={delMutation.isLoading}
            className="h-12 rounded-xl bg-gradient-to-r from-danger to-red-600 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-danger/30 disabled:opacity-60"
          >
            {delMutation.isLoading ? (
              <><Loader2 size={16} className="animate-spin" /> সরানো হচ্ছে...</>
            ) : (
              <><Trash2 size={16} /> সরান</>
            )}
          </button>
        </div>
      </Modal>
    </div>
  );
}

// ============ TAB 2: SUBJECT MAPPINGS ============

function SubjectMappingsTab() {
  const qc = useQueryClient();
  const [classId, setClassId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [partId, setPartId] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data: classes } = useQuery({
    queryKey: ["admin-classes"],
    queryFn: async () => (await api.get("/filters/classes")).data.data,
  });

  const { data: groups } = useQuery({
    queryKey: ["admin-groups", classId],
    queryFn: async () => (await api.get(`/filters/groups?class_id=${classId}`)).data.data,
    enabled: !!classId,
  });

  const { data: subjects } = useQuery({
    queryKey: ["admin-subjects"],
    queryFn: async () => (await api.get("/admin/subjects-full")).data.data,
  });

  const { data: mappings, isLoading, refetch } = useQuery({
    queryKey: ["subject-mappings", classId, groupId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (classId) params.append("class_id", classId);
      if (groupId) params.append("group_id", groupId);
      return (await api.get(`/admin/subject-mappings?${params}`)).data.data;
    },
  });

  const addMutation = useMutation({
    mutationFn: (payload) => api.post("/admin/subject-mappings", payload),
    onSuccess: () => {
      toast.success("Subject যোগ সফল ✅");
      qc.invalidateQueries(["subject-mappings"]);
      refetch();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const delMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/subject-mappings/${id}`),
    onSuccess: () => {
      toast.success("Subject সরানো হয়েছে ✅");
      qc.invalidateQueries(["subject-mappings"]);
      setConfirmDelete(null);
      refetch();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const selectedSubject = subjects?.find((s) => s.id === subjectId);
  const subjectParts = selectedSubject?.subject_parts || [];

  function handleAdd() {
    if (!classId || !subjectId) {
      toast.error("Class ও Subject নির্বাচন করুন");
      return;
    }
    addMutation.mutate({
      class_id: classId,
      group_id: groupId || null,
      subject_id: subjectId,
      part_id: partId || null,
    });
  }

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1.5">ক্লাস *</label>
            <select
              value={classId}
              onChange={(e) => { setClassId(e.target.value); setGroupId(""); }}
              className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">নির্বাচন করুন</option>
              {classes?.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">গ্রুপ</label>
            <select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              disabled={!classId}
              className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm disabled:opacity-50"
            >
              <option value="">(সব গ্রুপ)</option>
              {groups?.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="text-xs font-bold text-textsecondary uppercase tracking-wide mb-3">
          বর্তমান বিষয় ({mappings?.length || 0})
        </div>
        {isLoading ? (
          <div className="py-6 flex justify-center">
            <Loader2 className="animate-spin text-primary" size={20} />
          </div>
        ) : !mappings || mappings.length === 0 ? (
          <div className="text-sm text-textsecondary text-center py-4">
            কোনো subject যোগ করা হয়নি
          </div>
        ) : (
          <div className="space-y-2">
            {mappings.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800"
              >
                <div className="text-sm flex-1 min-w-0">
                  <div className="font-semibold truncate">{m.subjects?.name}</div>
                  <div className="text-xs text-textsecondary mt-0.5">
                    {m.classes?.name} · {m.groups?.name || "সব গ্রুপ"}
                    {m.subject_parts?.name && ` · ${m.subject_parts.name}`}
                  </div>
                </div>
                <button
                  onClick={() => setConfirmDelete(m)}
                  className="p-2 rounded-lg hover:bg-danger/10 text-danger transition"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="text-xs font-bold text-textsecondary uppercase tracking-wide mb-3">
          নতুন বিষয় যোগ করুন
        </div>
        <div className="space-y-3">
          <select
            value={subjectId}
            onChange={(e) => { setSubjectId(e.target.value); setPartId(""); }}
            className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          >
            <option value="">বিষয় নির্বাচন করুন</option>
            {subjects?.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          {subjectParts.length > 0 && (
            <select
              value={partId}
              onChange={(e) => setPartId(e.target.value)}
              className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">(সব part)</option>
              {subjectParts.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          )}
          <button
            onClick={handleAdd}
            disabled={addMutation.isLoading || !subjectId || !classId}
            className="w-full h-10 rounded-input bg-primary text-white text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Plus size={14} /> যোগ করুন
          </button>
        </div>
      </div>

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        icon={<AlertTriangle size={28} />}
        title="Subject সরাবেন?"
        subtitle={`${confirmDelete?.subjects?.name} (${confirmDelete?.classes?.name}) সরিয়ে ফেলা হবে`}
      >
        <div className="bg-danger/10 border-2 border-danger/30 rounded-xl p-3 mb-4">
          <div className="text-xs text-danger font-bold mb-1">⚠️ সতর্কতা!</div>
          <div className="text-xs text-textsecondary leading-relaxed">
            এই subject সরালে filter-এ দেখাবে না। কিন্তু পরীক্ষার প্রশ্ন অক্ষত থাকবে।
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setConfirmDelete(null)}
            className="h-12 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold"
          >
            বাতিল
          </button>
          <button
            onClick={() => delMutation.mutate(confirmDelete.id)}
            disabled={delMutation.isLoading}
            className="h-12 rounded-xl bg-gradient-to-r from-danger to-red-600 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-danger/30 disabled:opacity-60"
          >
            {delMutation.isLoading ? (
              <><Loader2 size={16} className="animate-spin" /> সরানো হচ্ছে...</>
            ) : (
              <><Trash2 size={16} /> সরান</>
            )}
          </button>
        </div>
      </Modal>
    </div>
  );
}

// ============ TAB 3: SUBJECT PARTS ============

function SubjectPartsTab() {
  const qc = useQueryClient();
  const [subjectId, setSubjectId] = useState("");
  const [name, setName] = useState("");
  const [order, setOrder] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data: subjects } = useQuery({
    queryKey: ["admin-subjects"],
    queryFn: async () => (await api.get("/admin/subjects-full")).data.data,
  });

  const { data: parts, isLoading, refetch } = useQuery({
    queryKey: ["subject-parts", subjectId],
    queryFn: async () => {
      const url = subjectId
        ? `/admin/subject-parts?subject_id=${subjectId}`
        : "/admin/subject-parts";
      return (await api.get(url)).data.data;
    },
  });

  const addMutation = useMutation({
    mutationFn: (payload) => api.post("/admin/subject-parts", payload),
    onSuccess: () => {
      toast.success("Part যোগ সফল ✅");
      setName("");
      setOrder(0);
      qc.invalidateQueries(["subject-parts"]);
      refetch();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const delMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/subject-parts/${id}`),
    onSuccess: () => {
      toast.success("Part ডিলিট সফল ✅");
      qc.invalidateQueries(["subject-parts"]);
      setConfirmDelete(null);
      refetch();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <label className="block text-xs font-semibold mb-1.5">বিষয় নির্বাচন করুন</label>
        <select
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
        >
          <option value="">সব বিষয়</option>
          {subjects?.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="text-xs font-bold text-textsecondary uppercase tracking-wide mb-3">
          Parts ({parts?.length || 0})
        </div>
        {isLoading ? (
          <div className="py-6 flex justify-center">
            <Loader2 className="animate-spin text-primary" size={20} />
          </div>
        ) : !parts || parts.length === 0 ? (
          <div className="text-sm text-textsecondary text-center py-4">
            কোনো part নেই
          </div>
        ) : (
          <div className="space-y-2">
            {parts.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800"
              >
                <div className="text-sm">
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-xs text-textsecondary">
                    {p.subjects?.name} · order {p.order_index}
                  </div>
                </div>
                <button
                  onClick={() => setConfirmDelete(p)}
                  className="p-2 rounded-lg hover:bg-danger/10 text-danger"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="text-xs font-bold text-textsecondary uppercase tracking-wide mb-3">
          নতুন Part যোগ করুন
        </div>
        <div className="space-y-3">
          <input
            type="text"
            placeholder="Part name (যেমন: ১ম পত্র)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <input
            type="number"
            placeholder="Order"
            value={order}
            onChange={(e) => setOrder(Number(e.target.value) || 0)}
            className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <button
            onClick={() => {
              if (!subjectId || !name) {
                toast.error("Subject ও name দিন");
                return;
              }
              addMutation.mutate({ subject_id: subjectId, name, order_index: order });
            }}
            disabled={addMutation.isLoading}
            className="w-full h-10 rounded-input bg-primary text-white text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Plus size={14} /> Part যোগ করুন
          </button>
        </div>
      </div>

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        icon={<AlertTriangle size={28} />}
        title="Part ডিলিট করবেন?"
        subtitle={`"${confirmDelete?.name}" (${confirmDelete?.subjects?.name}) ডিলিট হবে`}
      >
        <div className="bg-danger/10 border-2 border-danger/30 rounded-xl p-3 mb-4">
          <div className="text-xs text-danger font-bold mb-1">⚠️ সতর্কতা!</div>
          <div className="text-xs text-textsecondary">
            এই part-এর সাথে যুক্ত chapter/প্রশ্ন থাকলে সেগুলোর part_id null হয়ে যাবে।
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setConfirmDelete(null)}
            className="h-12 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold"
          >
            বাতিল
          </button>
          <button
            onClick={() => delMutation.mutate(confirmDelete.id)}
            disabled={delMutation.isLoading}
            className="h-12 rounded-xl bg-gradient-to-r from-danger to-red-600 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-danger/30 disabled:opacity-60"
          >
            {delMutation.isLoading ? (
              <><Loader2 size={16} className="animate-spin" /> ডিলিট হচ্ছে...</>
            ) : (
              <><Trash2 size={16} /> ডিলিট করুন</>
            )}
          </button>
        </div>
      </Modal>
    </div>
  );
}

// ============ TAB 4: CHAPTERS ============

function ChaptersTab() {
  const qc = useQueryClient();
  const [subjectId, setSubjectId] = useState("");
  const [classId, setClassId] = useState("");
  const [partId, setPartId] = useState("");
  const [name, setName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data: classes } = useQuery({
    queryKey: ["admin-classes"],
    queryFn: async () => (await api.get("/filters/classes")).data.data,
  });

  const { data: subjects } = useQuery({
    queryKey: ["admin-subjects"],
    queryFn: async () => (await api.get("/admin/subjects-full")).data.data,
  });

  const selectedSubject = subjects?.find((s) => s.id === subjectId);
  const subjectParts = selectedSubject?.subject_parts || [];

  const { data: chapters, isLoading, refetch } = useQuery({
    queryKey: ["chapters", subjectId, classId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (subjectId) params.append("subject_id", subjectId);
      if (classId) params.append("class_id", classId);
      return (await api.get(`/admin/chapters?${params}`)).data.data;
    },
  });

  const addMutation = useMutation({
    mutationFn: (payload) => api.post("/admin/chapters", payload),
    onSuccess: () => {
      toast.success("Chapter যোগ সফল ✅");
      setName("");
      qc.invalidateQueries(["chapters"]);
      refetch();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const delMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/chapters/${id}`),
    onSuccess: () => {
      toast.success("Chapter ডিলিট সফল ✅");
      qc.invalidateQueries(["chapters"]);
      setConfirmDelete(null);
      refetch();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1.5">বিষয় *</label>
            <select
              value={subjectId}
              onChange={(e) => { setSubjectId(e.target.value); setPartId(""); }}
              className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">সব বিষয়</option>
              {subjects?.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">ক্লাস</label>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">সব ক্লাস</option>
              {classes?.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="text-xs font-bold text-textsecondary uppercase tracking-wide mb-3">
          Chapters ({chapters?.length || 0})
        </div>
        {isLoading ? (
          <div className="py-6 flex justify-center">
            <Loader2 className="animate-spin text-primary" size={20} />
          </div>
        ) : !chapters || chapters.length === 0 ? (
          <div className="text-sm text-textsecondary text-center py-4">
            কোনো chapter নেই
          </div>
        ) : (
          <div className="space-y-2">
            {chapters.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800"
              >
                <div className="text-sm">
                  <div className="font-semibold">{c.name}</div>
                  <div className="text-xs text-textsecondary">
                    {c.subjects?.name} · {c.classes?.name || "সব ক্লাস"}
                  </div>
                </div>
                <button
                  onClick={() => setConfirmDelete(c)}
                  className="p-2 rounded-lg hover:bg-danger/10 text-danger"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {subjectId && (
        <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="text-xs font-bold text-textsecondary uppercase tracking-wide mb-3">
            নতুন Chapter যোগ করুন
          </div>
          <div className="space-y-3">
            {subjectParts.length > 0 && (
              <select
                value={partId}
                onChange={(e) => setPartId(e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="">(সব part)</option>
                {subjectParts.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            )}
            <input
              type="text"
              placeholder="Chapter name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <button
              onClick={() => {
                if (!name) { toast.error("Name দিন"); return; }
                addMutation.mutate({
                  subject_id: subjectId,
                  class_id: classId || null,
                  part_id: partId || null,
                  name,
                });
              }}
              disabled={addMutation.isLoading}
              className="w-full h-10 rounded-input bg-primary text-white text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Plus size={14} /> Chapter যোগ করুন
            </button>
          </div>
        </div>
      )}

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        icon={<AlertTriangle size={28} />}
        title="Chapter ডিলিট করবেন?"
        subtitle={`"${confirmDelete?.name}" ডিলিট হবে`}
      >
        <div className="bg-danger/10 border-2 border-danger/30 rounded-xl p-3 mb-4">
          <div className="text-xs text-danger font-bold mb-1">⚠️ সতর্কতা!</div>
          <div className="text-xs text-textsecondary">
            এই chapter-এর সাথে যুক্ত প্রশ্নগুলো অক্ষত থাকবে, কিন্তু chapter_id null হয়ে যাবে।
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setConfirmDelete(null)}
            className="h-12 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold"
          >
            বাতিল
          </button>
          <button
            onClick={() => delMutation.mutate(confirmDelete.id)}
            disabled={delMutation.isLoading}
            className="h-12 rounded-xl bg-gradient-to-r from-danger to-red-600 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-danger/30 disabled:opacity-60"
          >
            {delMutation.isLoading ? (
              <><Loader2 size={16} className="animate-spin" /> ডিলিট হচ্ছে...</>
            ) : (
              <><Trash2 size={16} /> ডিলিট করুন</>
            )}
          </button>
        </div>
      </Modal>
    </div>
  );
}
