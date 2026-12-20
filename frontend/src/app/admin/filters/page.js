"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Loader2, Plus, Trash2, Edit2, GraduationCap, Users, BookOpen,
  Layers, BookMarked, X, Save, Filter,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import Modal from "@/components/common/Modal";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";

const TABS = [
  { id: "levels", label: "Education Levels", icon: GraduationCap },
  { id: "classes", label: "Classes", icon: GraduationCap },
  { id: "groups", label: "Groups", icon: Users },
  { id: "class-groups", label: "Class → Group", icon: Users },
  { id: "subjects", label: "Subjects", icon: BookOpen },
  { id: "subject-mappings", label: "Subject Mapping", icon: BookOpen },
  { id: "subject-parts", label: "Paper/Parts", icon: Layers },
  { id: "chapters", label: "Chapters", icon: BookMarked },
];

export default function FilterManagementPage() {
  const [activeTab, setActiveTab] = useState("levels");
  return (
    <AdminLayout title="Filter Management" subtitle="সব filter chain manage করুন">
      <div className="bg-white dark:bg-darksurface rounded-card p-1.5 shadow-card border border-slate-100 dark:border-slate-700 mb-4 flex gap-1 overflow-x-auto no-scrollbar">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`min-w-fit px-4 py-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
                activeTab === t.id
                  ? "bg-primary text-white shadow-md"
                  : "text-textsecondary hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === "levels" && <LevelsTab />}
      {activeTab === "classes" && <ClassesTab />}
      {activeTab === "groups" && <GroupsTab />}
      {activeTab === "class-groups" && <ClassGroupsTab />}
      {activeTab === "subjects" && <SubjectsTab />}
      {activeTab === "subject-mappings" && <SubjectMappingsTab />}
      {activeTab === "subject-parts" && <SubjectPartsTab />}
      {activeTab === "chapters" && <ChaptersTab />}
    </AdminLayout>
  );
}

// ============ LEVELS ============

function LevelsTab() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", slug: "", order_index: 0 });
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["fm-levels"],
    queryFn: async () => (await api.get("/admin/filter/levels")).data.data,
  });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editing
        ? api.put(`/admin/filter/levels/${editing.id}`, payload)
        : api.post("/admin/filter/levels", payload),
    onSuccess: () => {
      toast.success(editing ? "আপডেট সফল" : "তৈরি সফল");
      qc.invalidateQueries(["fm-levels"]);
      setShowModal(false);
      setEditing(null);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/filter/levels/${id}`),
    onSuccess: () => { toast.success("ডিলিট সফল"); qc.invalidateQueries(["fm-levels"]); setConfirmDelete(null); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  function openCreate() {
    setEditing(null);
    setForm({ name: "", slug: "", order_index: 0 });
    setShowModal(true);
  }
  function openEdit(item) {
    setEditing(item);
    setForm({ name: item.name, slug: item.slug, order_index: item.order_index });
    setShowModal(true);
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={openCreate} className="h-10 px-4 rounded-input bg-primary text-white text-sm font-bold flex items-center gap-2">
          <Plus size={14} /> নতুন Level
        </button>
      </div>
      <div className="bg-white dark:bg-darksurface rounded-card shadow-card border border-slate-100 dark:border-slate-700 overflow-hidden">
        {isLoading ? (
          <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-primary" size={24} /></div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {data?.map((l) => (
              <div key={l.id} className="p-4 flex items-center justify-between">
                <div>
                  <div className="font-bold">{l.name}</div>
                  <div className="text-xs text-textsecondary">{l.slug} · order {l.order_index}</div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(l)} className="p-2 rounded-lg hover:bg-primary/10 text-primary"><Edit2 size={14} /></button>
                  <button onClick={() => setConfirmDelete(l)} className="p-2 rounded-lg hover:bg-danger/10 text-danger"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? "Level এডিট" : "নতুন Level"} icon={<GraduationCap size={24} />}>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1.5">নাম *</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Slug *</label>
            <input type="text" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Order</label>
            <input type="number" value={form.order_index} onChange={(e) => setForm({ ...form, order_index: Number(e.target.value) || 0 })} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button onClick={() => setShowModal(false)} className="h-11 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
            <button onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isLoading} className="h-11 rounded-xl bg-primary text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60">
              {saveMutation.isLoading ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              {editing ? "আপডেট" : "তৈরি করুন"}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Level ডিলিট করবেন?" icon={<Trash2 size={24} />}>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setConfirmDelete(null)} className="h-11 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
          <button onClick={() => deleteMutation.mutate(confirmDelete.id)} disabled={deleteMutation.isLoading} className="h-11 rounded-xl bg-gradient-to-r from-danger to-red-600 text-white text-sm font-bold">ডিলিট করুন</button>
        </div>
      </Modal>
    </div>
  );
}

// ============ CLASSES ============

function ClassesTab() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ education_level_id: "", name: "", slug: "", order_index: 0 });
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["fm-classes"],
    queryFn: async () => (await api.get("/admin/filter/classes")).data.data,
  });
  const { data: levels } = useQuery({
    queryKey: ["fm-levels"],
    queryFn: async () => (await api.get("/admin/filter/levels")).data.data,
  });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editing ? api.put(`/admin/filter/classes/${editing.id}`, payload) : api.post("/admin/filter/classes", payload),
    onSuccess: () => { toast.success("সফল"); qc.invalidateQueries(["fm-classes"]); setShowModal(false); setEditing(null); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/filter/classes/${id}`),
    onSuccess: () => { toast.success("ডিলিট সফল"); qc.invalidateQueries(["fm-classes"]); setConfirmDelete(null); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  function openCreate() {
    setEditing(null);
    setForm({ education_level_id: levels?.[0]?.id || "", name: "", slug: "", order_index: 0 });
    setShowModal(true);
  }
  function openEdit(item) {
    setEditing(item);
    setForm({ education_level_id: item.education_level_id, name: item.name, slug: item.slug, order_index: item.order_index });
    setShowModal(true);
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={openCreate} className="h-10 px-4 rounded-input bg-primary text-white text-sm font-bold flex items-center gap-2">
          <Plus size={14} /> নতুন Class
        </button>
      </div>
      <div className="bg-white dark:bg-darksurface rounded-card shadow-card border border-slate-100 dark:border-slate-700 overflow-hidden">
        {isLoading ? (
          <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-primary" size={24} /></div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {data?.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between">
                <div>
                  <div className="font-bold">{c.name}</div>
                  <div className="text-xs text-textsecondary">{c.education_levels?.name} · {c.slug} · order {c.order_index}</div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(c)} className="p-2 rounded-lg hover:bg-primary/10 text-primary"><Edit2 size={14} /></button>
                  <button onClick={() => setConfirmDelete(c)} className="p-2 rounded-lg hover:bg-danger/10 text-danger"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? "Class এডিট" : "নতুন Class"} icon={<GraduationCap size={24} />}>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Education Level *</label>
            <select value={form.education_level_id} onChange={(e) => setForm({ ...form, education_level_id: e.target.value })} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="">নির্বাচন করুন</option>
              {levels?.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">নাম *</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Slug *</label>
            <input type="text" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Order</label>
            <input type="number" value={form.order_index} onChange={(e) => setForm({ ...form, order_index: Number(e.target.value) || 0 })} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button onClick={() => setShowModal(false)} className="h-11 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
            <button onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isLoading} className="h-11 rounded-xl bg-primary text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60">
              {saveMutation.isLoading ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              {editing ? "আপডেট" : "তৈরি করুন"}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Class ডিলিট করবেন?" icon={<Trash2 size={24} />}>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setConfirmDelete(null)} className="h-11 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
          <button onClick={() => deleteMutation.mutate(confirmDelete.id)} className="h-11 rounded-xl bg-gradient-to-r from-danger to-red-600 text-white text-sm font-bold">ডিলিট করুন</button>
        </div>
      </Modal>
    </div>
  );
}

// ============ GROUPS ============

function GroupsTab() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", slug: "", type: "academic", order_index: 0 });
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["fm-groups"],
    queryFn: async () => (await api.get("/admin/filter/groups")).data.data,
  });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editing ? api.put(`/admin/filter/groups/${editing.id}`, payload) : api.post("/admin/filter/groups", payload),
    onSuccess: () => { toast.success("সফল"); qc.invalidateQueries(["fm-groups"]); setShowModal(false); setEditing(null); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/filter/groups/${id}`),
    onSuccess: () => { toast.success("ডিলিট সফল"); qc.invalidateQueries(["fm-groups"]); setConfirmDelete(null); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => { setEditing(null); setForm({ name: "", slug: "", type: "academic", order_index: 0 }); setShowModal(true); }} className="h-10 px-4 rounded-input bg-primary text-white text-sm font-bold flex items-center gap-2">
          <Plus size={14} /> নতুন Group
        </button>
      </div>
      <div className="bg-white dark:bg-darksurface rounded-card shadow-card border border-slate-100 dark:border-slate-700 overflow-hidden">
        {isLoading ? (
          <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-primary" size={24} /></div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {data?.map((g) => (
              <div key={g.id} className="p-4 flex items-center justify-between">
                <div>
                  <div className="font-bold">{g.name}</div>
                  <div className="text-xs text-textsecondary">{g.type} · {g.slug} · order {g.order_index}</div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => { setEditing(g); setForm({ name: g.name, slug: g.slug, type: g.type, order_index: g.order_index }); setShowModal(true); }} className="p-2 rounded-lg hover:bg-primary/10 text-primary"><Edit2 size={14} /></button>
                  <button onClick={() => setConfirmDelete(g)} className="p-2 rounded-lg hover:bg-danger/10 text-danger"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? "Group এডিট" : "নতুন Group"} icon={<Users size={24} />}>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1.5">নাম *</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Slug *</label>
            <input type="text" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Type</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="academic">Academic</option>
              <option value="admission">Admission</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Order</label>
            <input type="number" value={form.order_index} onChange={(e) => setForm({ ...form, order_index: Number(e.target.value) || 0 })} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button onClick={() => setShowModal(false)} className="h-11 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
            <button onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isLoading} className="h-11 rounded-xl bg-primary text-white text-sm font-bold">সেভ করুন</button>
          </div>
        </div>
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Group ডিলিট করবেন?" icon={<Trash2 size={24} />}>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setConfirmDelete(null)} className="h-11 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
          <button onClick={() => deleteMutation.mutate(confirmDelete.id)} className="h-11 rounded-xl bg-gradient-to-r from-danger to-red-600 text-white text-sm font-bold">ডিলিট করুন</button>
        </div>
      </Modal>
    </div>
  );
}

// ============ CLASS-GROUPS ============

function ClassGroupsTab() {
  const qc = useQueryClient();
  const [classId, setClassId] = useState("");
  const [selectedGroup, setSelectedGroup] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data: classes } = useQuery({
    queryKey: ["fm-classes"],
    queryFn: async () => (await api.get("/admin/filter/classes")).data.data,
  });
  const { data: groups } = useQuery({
    queryKey: ["fm-groups"],
    queryFn: async () => (await api.get("/admin/filter/groups")).data.data,
  });
  const { data: mappings, refetch } = useQuery({
    queryKey: ["fm-class-groups", classId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (classId) params.append("class_id", classId);
      return (await api.get(`/admin/filter/class-groups?${params}`)).data.data;
    },
  });

  const addMutation = useMutation({
    mutationFn: ({ class_id, group_id }) => api.post("/admin/filter/class-groups", { class_id, group_id }),
    onSuccess: () => { toast.success("যোগ সফল"); qc.invalidateQueries(["fm-class-groups"]); refetch(); setSelectedGroup(""); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/filter/class-groups/${id}`),
    onSuccess: () => { toast.success("সরানো সফল"); qc.invalidateQueries(["fm-class-groups"]); refetch(); setConfirmDelete(null); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const activeGroupIds = (mappings || []).map((m) => m.group_id);
  const availableGroups = (groups || []).filter((g) => !activeGroupIds.includes(g.id));

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <label className="block text-xs font-semibold mb-1.5">Class নির্বাচন</label>
        <select value={classId} onChange={(e) => setClassId(e.target.value)} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
          <option value="">সব class</option>
          {classes?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="text-xs font-bold text-textsecondary uppercase tracking-wide mb-3">
          বর্তমান ম্যাপিং ({mappings?.length || 0})
        </div>
        {!mappings?.length ? (
          <div className="text-sm text-textsecondary text-center py-4">কোনো mapping নেই</div>
        ) : (
          <div className="space-y-2">
            {mappings.map((m) => (
              <div key={m.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <div className="text-sm">
                  <div className="font-semibold">{m.classes?.name}</div>
                  <div className="text-xs text-textsecondary">{m.groups?.name} ({m.groups?.type})</div>
                </div>
                <button onClick={() => setConfirmDelete(m)} className="p-2 rounded-lg hover:bg-danger/10 text-danger"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        )}
      </div>

      {classId && availableGroups.length > 0 && (
        <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="text-xs font-bold text-textsecondary uppercase tracking-wide mb-3">নতুন Group যোগ করুন</div>
          <div className="space-y-2">
            {availableGroups.map((g) => (
              <button key={g.id} onClick={() => addMutation.mutate({ class_id: classId, group_id: g.id })} className="w-full flex items-center justify-between p-3 rounded-xl bg-primary/5 hover:bg-primary/10 border border-primary/20 text-sm font-medium text-primary">
                <span>+ {g.name} ({g.type})</span>
                <Plus size={14} />
              </button>
            ))}
          </div>
        </div>
      )}

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Mapping ডিলিট করবেন?" icon={<Trash2 size={24} />}>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setConfirmDelete(null)} className="h-11 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
          <button onClick={() => deleteMutation.mutate(confirmDelete.id)} className="h-11 rounded-xl bg-gradient-to-r from-danger to-red-600 text-white text-sm font-bold">ডিলিট করুন</button>
        </div>
      </Modal>
    </div>
  );
}

// ============ SUBJECTS ============

function SubjectsTab() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", slug: "", order_index: 0 });
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["fm-subjects"],
    queryFn: async () => (await api.get("/admin/filter/subjects")).data.data,
  });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editing ? api.put(`/admin/filter/subjects/${editing.id}`, payload) : api.post("/admin/filter/subjects", payload),
    onSuccess: () => { toast.success("সফল"); qc.invalidateQueries(["fm-subjects"]); setShowModal(false); setEditing(null); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/filter/subjects/${id}`),
    onSuccess: () => { toast.success("ডিলিট সফল"); qc.invalidateQueries(["fm-subjects"]); setConfirmDelete(null); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => { setEditing(null); setForm({ name: "", slug: "", order_index: 0 }); setShowModal(true); }} className="h-10 px-4 rounded-input bg-primary text-white text-sm font-bold flex items-center gap-2">
          <Plus size={14} /> নতুন Subject
        </button>
      </div>
      <div className="bg-white dark:bg-darksurface rounded-card shadow-card border border-slate-100 dark:border-slate-700 overflow-hidden">
        {isLoading ? (
          <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-primary" size={24} /></div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {data?.map((s) => (
              <div key={s.id} className="p-4 flex items-center justify-between">
                <div>
                  <div className="font-bold">{s.name}</div>
                  <div className="text-xs text-textsecondary">{s.slug} · order {s.order_index} · {s.subject_parts?.length || 0} parts</div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => { setEditing(s); setForm({ name: s.name, slug: s.slug, order_index: s.order_index }); setShowModal(true); }} className="p-2 rounded-lg hover:bg-primary/10 text-primary"><Edit2 size={14} /></button>
                  <button onClick={() => setConfirmDelete(s)} className="p-2 rounded-lg hover:bg-danger/10 text-danger"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? "Subject এডিট" : "নতুন Subject"} icon={<BookOpen size={24} />}>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1.5">নাম *</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Slug *</label>
            <input type="text" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Order</label>
            <input type="number" value={form.order_index} onChange={(e) => setForm({ ...form, order_index: Number(e.target.value) || 0 })} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button onClick={() => setShowModal(false)} className="h-11 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
            <button onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isLoading} className="h-11 rounded-xl bg-primary text-white text-sm font-bold">সেভ করুন</button>
          </div>
        </div>
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Subject ডিলিট করবেন?" icon={<Trash2 size={24} />}>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setConfirmDelete(null)} className="h-11 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
          <button onClick={() => deleteMutation.mutate(confirmDelete.id)} className="h-11 rounded-xl bg-gradient-to-r from-danger to-red-600 text-white text-sm font-bold">ডিলিট করুন</button>
        </div>
      </Modal>
    </div>
  );
}

// ============ SUBJECT MAPPINGS ============

function SubjectMappingsTab() {
  const qc = useQueryClient();
  const [classId, setClassId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data: classes } = useQuery({
    queryKey: ["fm-classes"],
    queryFn: async () => (await api.get("/admin/filter/classes")).data.data,
  });
  const { data: groups } = useQuery({
    queryKey: ["fm-groups"],
    queryFn: async () => (await api.get("/admin/filter/groups")).data.data,
  });
  const { data: subjects } = useQuery({
    queryKey: ["fm-subjects"],
    queryFn: async () => (await api.get("/admin/filter/subjects")).data.data,
  });
  const { data: mappings, refetch } = useQuery({
    queryKey: ["fm-subj-mappings", classId, groupId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (classId) params.append("class_id", classId);
      if (groupId) params.append("group_id", groupId);
      return (await api.get(`/admin/filter/subject-mappings?${params}`)).data.data;
    },
  });

  const addMutation = useMutation({
    mutationFn: (payload) => api.post("/admin/filter/subject-mappings", payload),
    onSuccess: () => { toast.success("যোগ সফল"); qc.invalidateQueries(["fm-subj-mappings"]); refetch(); setSubjectId(""); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/filter/subject-mappings/${id}`),
    onSuccess: () => { toast.success("সরানো সফল"); qc.invalidateQueries(["fm-subj-mappings"]); refetch(); setConfirmDelete(null); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Class *</label>
            <select value={classId} onChange={(e) => setClassId(e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="">সব class</option>
              {classes?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Group</label>
            <select value={groupId} onChange={(e) => setGroupId(e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="">সব group</option>
              {groups?.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="text-xs font-bold text-textsecondary uppercase tracking-wide mb-3">ম্যাপিং ({mappings?.length || 0})</div>
        {!mappings?.length ? (
          <div className="text-sm text-textsecondary text-center py-4">কোনো mapping নেই</div>
        ) : (
          <div className="space-y-2">
            {mappings.map((m) => (
              <div key={m.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <div className="text-sm">
                  <div className="font-semibold">{m.subjects?.name}</div>
                  <div className="text-xs text-textsecondary">{m.classes?.name} · {m.groups?.name || "সব group"}</div>
                </div>
                <button onClick={() => setConfirmDelete(m)} className="p-2 rounded-lg hover:bg-danger/10 text-danger"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="text-xs font-bold text-textsecondary uppercase tracking-wide mb-3">নতুন Subject যোগ করুন</div>
        <div className="space-y-3">
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="">বিষয় নির্বাচন করুন</option>
            {subjects?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <button onClick={() => addMutation.mutate({ subject_id: subjectId, class_id: classId || null, group_id: groupId || null })} disabled={!subjectId || addMutation.isLoading} className="w-full h-10 rounded-input bg-primary text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50">
            <Plus size={14} /> যোগ করুন
          </button>
        </div>
      </div>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Mapping ডিলিট করবেন?" icon={<Trash2 size={24} />}>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setConfirmDelete(null)} className="h-11 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
          <button onClick={() => deleteMutation.mutate(confirmDelete.id)} className="h-11 rounded-xl bg-gradient-to-r from-danger to-red-600 text-white text-sm font-bold">ডিলিট করুন</button>
        </div>
      </Modal>
    </div>
  );
}

// ============ SUBJECT PARTS (Paper) ============

function SubjectPartsTab() {
  const qc = useQueryClient();
  const [subjectId, setSubjectId] = useState("");
  const [name, setName] = useState("");
  const [order, setOrder] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data: subjects } = useQuery({
    queryKey: ["fm-subjects"],
    queryFn: async () => (await api.get("/admin/filter/subjects")).data.data,
  });
  const { data: parts, refetch } = useQuery({
    queryKey: ["fm-parts", subjectId],
    queryFn: async () => {
      const p = new URLSearchParams();
      if (subjectId) p.append("subject_id", subjectId);
      return (await api.get(`/admin/filter/subject-parts?${p}`)).data.data;
    },
  });

  const addMutation = useMutation({
    mutationFn: (payload) => api.post("/admin/filter/subject-parts", payload),
    onSuccess: () => { toast.success("Part যোগ সফল"); setName(""); setOrder(0); qc.invalidateQueries(["fm-parts"]); refetch(); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/filter/subject-parts/${id}`),
    onSuccess: () => { toast.success("ডিলিট সফল"); qc.invalidateQueries(["fm-parts"]); refetch(); setConfirmDelete(null); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <label className="block text-xs font-semibold mb-1.5">Subject নির্বাচন</label>
        <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
          <option value="">সব subject</option>
          {subjects?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="text-xs font-bold text-textsecondary uppercase tracking-wide mb-3">Parts ({parts?.length || 0})</div>
        {!parts?.length ? (
          <div className="text-sm text-textsecondary text-center py-4">কোনো part নেই</div>
        ) : (
          <div className="space-y-2">
            {parts.map((p) => (
              <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <div className="text-sm">
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-xs text-textsecondary">{p.subjects?.name} · order {p.order_index}</div>
                </div>
                <button onClick={() => setConfirmDelete(p)} className="p-2 rounded-lg hover:bg-danger/10 text-danger"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="text-xs font-bold text-textsecondary uppercase tracking-wide mb-3">নতুন Part যোগ করুন</div>
        <div className="space-y-3">
          <input type="text" placeholder="1st Paper / 2nd Paper" value={name} onChange={(e) => setName(e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input type="number" placeholder="Order" value={order} onChange={(e) => setOrder(Number(e.target.value) || 0)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <button onClick={() => { if (!subjectId || !name) { toast.error("Subject ও name দিন"); return; } addMutation.mutate({ subject_id: subjectId, name, order_index: order }); }} className="w-full h-10 rounded-input bg-primary text-white text-sm font-bold flex items-center justify-center gap-2">
            <Plus size={14} /> Part যোগ করুন
          </button>
        </div>
      </div>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Part ডিলিট করবেন?" icon={<Trash2 size={24} />}>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setConfirmDelete(null)} className="h-11 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
          <button onClick={() => deleteMutation.mutate(confirmDelete.id)} className="h-11 rounded-xl bg-gradient-to-r from-danger to-red-600 text-white text-sm font-bold">ডিলিট করুন</button>
        </div>
      </Modal>
    </div>
  );
}

// ============ CHAPTERS ============

function ChaptersTab() {
  const qc = useQueryClient();
  const [subjectId, setSubjectId] = useState("");
  const [classId, setClassId] = useState("");
  const [name, setName] = useState("");
  const [order, setOrder] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data: subjects } = useQuery({
    queryKey: ["fm-subjects"],
    queryFn: async () => (await api.get("/admin/filter/subjects")).data.data,
  });
  const { data: classes } = useQuery({
    queryKey: ["fm-classes"],
    queryFn: async () => (await api.get("/admin/filter/classes")).data.data,
  });
  const { data: chapters, refetch } = useQuery({
    queryKey: ["fm-chapters", subjectId, classId],
    queryFn: async () => {
      const p = new URLSearchParams();
      if (subjectId) p.append("subject_id", subjectId);
      if (classId) p.append("class_id", classId);
      return (await api.get(`/admin/filter/chapters?${p}`)).data.data;
    },
  });

  const addMutation = useMutation({
    mutationFn: (payload) => api.post("/admin/filter/chapters", payload),
    onSuccess: () => { toast.success("Chapter যোগ সফল"); setName(""); setOrder(0); qc.invalidateQueries(["fm-chapters"]); refetch(); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/filter/chapters/${id}`),
    onSuccess: () => { toast.success("ডিলিট সফল"); qc.invalidateQueries(["fm-chapters"]); refetch(); setConfirmDelete(null); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Subject</label>
            <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="">সব subject</option>
              {subjects?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Class</label>
            <select value={classId} onChange={(e) => setClassId(e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="">সব class</option>
              {classes?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="text-xs font-bold text-textsecondary uppercase tracking-wide mb-3">Chapters ({chapters?.length || 0})</div>
        {!chapters?.length ? (
          <div className="text-sm text-textsecondary text-center py-4">কোনো chapter নেই</div>
        ) : (
          <div className="space-y-2">
            {chapters.map((c) => (
              <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <div className="text-sm">
                  <div className="font-semibold">{c.name}</div>
                  <div className="text-xs text-textsecondary">{c.subjects?.name} · {c.classes?.name || "সব class"}</div>
                </div>
                <button onClick={() => setConfirmDelete(c)} className="p-2 rounded-lg hover:bg-danger/10 text-danger"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="text-xs font-bold text-textsecondary uppercase tracking-wide mb-3">নতুন Chapter যোগ করুন</div>
        <div className="space-y-3">
          <input type="text" placeholder="Chapter name" value={name} onChange={(e) => setName(e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input type="number" placeholder="Order" value={order} onChange={(e) => setOrder(Number(e.target.value) || 0)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <button onClick={() => { if (!subjectId || !name) { toast.error("Subject ও name দিন"); return; } addMutation.mutate({ subject_id: subjectId, class_id: classId || null, name, order_index: order }); }} className="w-full h-10 rounded-input bg-primary text-white text-sm font-bold flex items-center justify-center gap-2">
            <Plus size={14} /> Chapter যোগ করুন
          </button>
        </div>
      </div>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Chapter ডিলিট করবেন?" icon={<Trash2 size={24} />}>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setConfirmDelete(null)} className="h-11 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
          <button onClick={() => deleteMutation.mutate(confirmDelete.id)} className="h-11 rounded-xl bg-gradient-to-r from-danger to-red-600 text-white text-sm font-bold">ডিলিট করুন</button>
        </div>
      </Modal>
    </div>
  );
}
