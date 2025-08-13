import React, { useEffect, useMemo, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { format } from "date-fns";
import { arSA } from "date-fns/locale";
import { motion } from "framer-motion";
import {
  Plus,
  Trash2,
  Pencil,
  Monitor,
  RefreshCw,
  CheckCircle2,
  Circle,
  Clock,
  AlertTriangle,
} from "lucide-react";

// ===== شعار الشركة (تأكد من وجود الملف داخل src) =====
import logo from "./logo.png";

// ===== إعدادات Firebase =====
const firebaseConfig = {
  apiKey: "AIzaSyATcYqzsL8a3kmtrTK5bdaE3Wu2JAKZKCI",
  authDomain: "task-prof.firebaseapp.com",
  databaseURL: "https://task-prof-default-rtdb.firebaseio.com",
  projectId: "task-prof",
  storageBucket: "task-prof.appspot.com",
  messagingSenderId: "457784029096",
  appId: "1:457784029096:web:f7de2aa5e155eb2ad2379d",
};

// --- Firebase (modular) ---
import { initializeApp, getApps } from "firebase/app";
import { getDatabase, ref, onValue, set, remove } from "firebase/database";

function initFirebase() {
  if (!getApps().length) initializeApp(firebaseConfig);
  return getDatabase();
}

// --- النماذج ---
const emptyTask = {
  id: "",
  title: "",
  assignee: "",
  dueDate: "",
  status: "planned", // planned | in_progress | done
  priority: "normal", // low | normal | high
  notes: "",
  createdAt: Date.now(),
};

const statusOptions = [
  { value: "planned", label: "مجدولة", icon: Circle },
  { value: "in_progress", label: "تحت التنفيذ", icon: Clock },
  { value: "done", label: "مكتملة", icon: CheckCircle2 },
];

const priorityMap = {
  low: { label: "منخفضة", badge: "border px-2 py-0.5 rounded-full text-xs" },
  normal: { label: "عادية", badge: "border px-2 py-0.5 rounded-full text-xs" },
  high: { label: "عاجلة", badge: "border px-2 py-0.5 rounded-full text-xs" },
};

// --- أدوات ---
function groupBy(arr, key) {
  return arr.reduce((acc, item) => {
    const k = key(item);
    acc[k] = acc[k] || [];
    acc[k].push(item);
    return acc;
  }, {});
}

function useQuery() {
  return useMemo(() => new URLSearchParams(window.location.search), []);
}

// --- التطبيق ---
export default function App() {
  const db = useMemo(() => initFirebase(), []);
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState({ ...emptyTask });
  const [editingId, setEditingId] = useState(null);

  const qs = useQuery();
  const displayMode = qs.get("display") === "1";

  // إظهار/إخفاء المكتمل (يُحفظ محليًا)
  const [showCompleted, setShowCompleted] = useState(() => {
    const v = localStorage.getItem("pp_show_completed");
    return v === null ? true : v === "1";
  });
  useEffect(() => {
    localStorage.setItem("pp_show_completed", showCompleted ? "1" : "0");
  }, [showCompleted]);

  // استماع فوري للمهام
  useEffect(() => {
    const tasksRef = ref(db, "tasks");
    const unsub = onValue(tasksRef, (snap) => {
      const val = snap.val() || {};
      const list = Object.values(val);
      list.sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));
      setTasks(list);
    });
    return () => unsub();
  }, [db]);

  // وضع الشاشة: تحديث ناعم
  useEffect(() => {
    if (!displayMode) return;
    const iv = setInterval(() => setTasks((t) => [...t]), 10000);
    return () => clearInterval(iv);
  }, [displayMode]);

  // تجميع للأعمدة (للوضع الجداري)
  const groupsRaw = useMemo(
    () => groupBy(tasks, (t) => t.status || "planned"),
    [tasks]
  );

  // تطبيق فلترة المكتمل عند الحاجة (صفحة الإدارة)
  const adminTasks = useMemo(
    () => (showCompleted ? tasks : tasks.filter((t) => t.status !== "done")),
    [tasks, showCompleted]
  );

  async function saveTask() {
    const id = editingId || uuidv4();
    const payload = {
      ...form,
      id,
      createdAt: editingId ? form.createdAt || Date.now() : Date.now(),
    };
    await set(ref(db, `tasks/${id}`), payload);
    resetForm();
  }

  function resetForm() {
    setForm({ ...emptyTask, id: "" });
    setEditingId(null);
  }

  function editTask(t) {
    setForm({ ...t });
    setEditingId(t.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteTask(id) {
    await remove(ref(db, `tasks/${id}`));
    if (editingId === id) resetForm();
  }

  // ===== الشريط العلوي =====
  function HeaderBar({ dark }) {
    return (
      <div className="w-full relative z-10 flex items-center justify-between gap-2 py-3">
        <div className="flex items-center gap-3">
          <Monitor className="w-6 h-6" />
          <h1 className="text-2xl sm:text-3xl font-semibold">لوحة المهام</h1>
          {displayMode && (
            <span className="text-xs opacity-70">وضع الشاشة</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!displayMode && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="scale-125 accent-current"
                checked={showCompleted}
                onChange={(e) => setShowCompleted(e.target.checked)}
              />
              {showCompleted ? "إظهار المكتملة" : "إخفاء المكتملة"}
            </label>
          )}
          {displayMode ? (
            <a href={window.location.pathname} className="text-sm underline">
              دخول الإدارة
            </a>
          ) : (
            <a
              href={window.location.pathname + "?display=1"}
              className="text-sm underline"
            >
              وضع الشاشة
            </a>
          )}
          <button
            onClick={() => window.location.reload()}
            className={`flex items-center gap-1 text-sm border px-4 py-1.5 rounded-xl ${
              dark ? "border-neutral-700" : ""
            }`}
          >
            <RefreshCw className="w-4 h-4" /> تحديث
          </button>
        </div>
      </div>
    );
  }

  // ===== وضع الشاشة الجداري =====
  if (displayMode) {
    return (
      <div className="relative min-h-screen bg-neutral-950 text-neutral-50 p-5 sm:p-8">
        {/* العلامة المائية بالشعار */}
        <div
          className="pointer-events-none fixed inset-0 opacity-[0.06] bg-no-repeat bg-center bg-contain"
          style={{ backgroundImage: `url(${logo})` }}
        />
        <HeaderBar dark />
        <DisplayWall groups={groupsRaw} />
      </div>
    );
  }

  // ===== صفحة الإدارة (غامقة، أكبر) =====
  return (
    <div className="relative min-h-screen bg-neutral-900 text-neutral-100 p-5 sm:p-8">
      {/* العلامة المائية بالشعار */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.06] bg-no-repeat bg-center bg-contain"
        style={{ backgroundImage: `url(${logo})` }}
      />
      <HeaderBar dark />
      <AdminPanel
        form={form}
        setForm={setForm}
        onSave={saveTask}
        onReset={resetForm}
        editingId={editingId}
      />
      <TasksTable
        tasks={adminTasks}
        onEdit={editTask}
        onDelete={deleteTask}
        dark
      />
    </div>
  );
}

// ===== لوحة الإدارة =====
function AdminPanel({ form, setForm, onSave, onReset, editingId }) {
  return (
    <motion.div layout className="grid gap-6 sm:grid-cols-2">
      <div className="bg-neutral-800/60 backdrop-blur rounded-2xl border border-neutral-700 p-5 sm:p-7">
        <h2 className="text-xl font-semibold mb-5 flex items-center gap-2">
          <Plus className="w-5 h-5" /> إضافة/تعديل مهمة
        </h2>

        <div className="grid gap-4 text-base">
          <Input
            label="العنوان"
            value={form.title}
            onChange={(v) => setForm({ ...form, title: v })}
            placeholder="مثال: تجهيز عرض الباصات"
            dark
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="المسؤول"
              value={form.assignee}
              onChange={(v) => setForm({ ...form, assignee: v })}
              placeholder="اسم الموظف"
              dark
            />
            <Input
              type="date"
              label="تاريخ الاستحقاق"
              value={form.dueDate}
              onChange={(v) => setForm({ ...form, dueDate: v })}
              dark
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="الحالة"
              value={form.status}
              onChange={(v) => setForm({ ...form, status: v })}
              options={statusOptions}
              dark
            />
            <Select
              label="الأولوية"
              value={form.priority}
              onChange={(v) => setForm({ ...form, priority: v })}
              options={[
                { value: "low", label: "منخفضة" },
                { value: "normal", label: "عادية" },
                { value: "high", label: "عاجلة" },
              ]}
              dark
            />
          </div>

          <TextArea
            label="ملاحظات"
            value={form.notes}
            onChange={(v) => setForm({ ...form, notes: v })}
            placeholder="تفاصيل إضافية"
            dark
          />
        </div>

        <div className="flex items-center gap-3 mt-6">
          <button className="bg-white text-neutral-900 px-5 py-2.5 rounded-xl shadow font-medium">
            <span onClick={onSave}>
              {editingId ? "حفظ التعديل" : "إضافة مهمة"}
            </span>
          </button>
          {editingId && (
            <button
              onClick={onReset}
              className="border border-neutral-600 px-5 py-2.5 rounded-xl"
            >
              إلغاء
            </button>
          )}
        </div>
      </div>

      <TipsCard dark />
    </motion.div>
  );
}

// ===== بطاقة النصائح =====
function TipsCard({ dark }) {
  return (
    <div className="bg-neutral-800/60 backdrop-blur rounded-2xl border border-neutral-700 p-5 sm:p-7">
      <h3 className="text-lg font-semibold mb-4">طريقة الاستخدام</h3>
      <ul className="list-disc pr-5 space-y-2 text-sm/6 opacity-90">
        <li>
          للعرض على الشاشة: افتح الرابط مع <code>?display=1</code> ثم فعّل ملء
          الشاشة (من إعدادات المتصفح).
        </li>
        <li>التحديث لحظي عبر Firebase. أي تعديل يظهر فورًا على الشاشة.</li>
        <li>يمكنك ترتيب المهام حسب التاريخ أو الحالة لاحقًا بسهولة.</li>
        <li>لإخفاء عناصر من شاشة العرض، استخدم الحالة “مكتملة”.</li>
      </ul>

      <div className="mt-5 p-3 rounded-xl bg-amber-100/10 border border-amber-400/30 text-amber-200 text-sm flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 mt-0.5" />
        <div>
          هذه نسخة أولية. قبل الإنتاج، فعّل صلاحيات القراءة فقط لحساب الشاشة من
          إعدادات قواعد قاعدة البيانات.
        </div>
      </div>
    </div>
  );
}

// ===== جدول المهام =====
function TasksTable({ tasks, onEdit, onDelete, dark = false }) {
  return (
    <div className="bg-neutral-800/60 backdrop-blur rounded-2xl border border-neutral-700 p-5 sm:p-7 mt-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">قائمة المهام</h3>
        <span className="text-xs opacity-70">{tasks.length} مهمة</span>
      </div>

      <div className="overflow-auto">
        <table className="w-full text-sm sm:text-base">
          <thead>
            <tr className="text-left border-b border-neutral-700">
              <th className="py-2">العنوان</th>
              <th className="py-2">المسؤول</th>
              <th className="py-2">التاريخ</th>
              <th className="py-2">الحالة</th>
              <th className="py-2">الأولوية</th>
              <th className="py-2">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((t) => (
              <tr key={t.id} className="border-b border-neutral-800">
                <td className="py-3 font-medium">{t.title}</td>
                <td className="py-3">{t.assignee || "-"}</td>
                <td className="py-3">
                  {t.dueDate
                    ? format(new Date(t.dueDate), "d MMM yyyy", {
                        locale: arSA,
                      })
                    : "-"}
                </td>
                <td className="py-3">
                  {statusOptions.find((s) => s.value === t.status)?.label ||
                    "-"}
                </td>
                <td className="py-3">
                  <span
                    className={
                      priorityMap[t.priority || "normal"].badge +
                      " border-neutral-500"
                    }
                  >
                    {priorityMap[t.priority || "normal"].label}
                  </span>
                </td>
                <td className="py-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onEdit(t)}
                      className="border border-neutral-600 px-3 py-1.5 rounded-xl flex items-center gap-1"
                    >
                      <Pencil className="w-4 h-4" /> تعديل
                    </button>
                    <button
                      onClick={() => onDelete(t.id)}
                      className="border border-neutral-600 px-3 py-1.5 rounded-xl flex items-center gap-1"
                    >
                      <Trash2 className="w-4 h-4" /> حذف
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ===== العرض الجداري =====
function DisplayWall({ groups }) {
  const order = ["planned", "in_progress", "done"];

  return (
    <div className="grid gap-5 sm:gap-6 grid-cols-3 xl:grid-cols-4">
      {order.map((key) => (
        <div key={key} className="bg-neutral-900/60 rounded-2xl p-4 border border-neutral-800">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold">
              {statusOptions.find((s) => s.value === key)?.label}
            </h3>
            <span className="text-xs opacity-60">
              {(groups[key] || []).length} مهمة
            </span>
          </div>

          <div className="space-y-3">
            {(groups[key] || []).map((t) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl bg-neutral-800 p-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="text-base font-semibold">{t.title}</div>
                    {t.priority === "high" && (
                      <span className="text-xs">🔥 عاجلة</span>
                    )}
                  </div>

                  {t.assignee && (
                    <div className="text-sm opacity-80">
                      المسؤول: {t.assignee}
                    </div>
                  )}

                  {t.dueDate && (
                    <div className="text-xs opacity-70">
                      التاريخ:{" "}
                      {format(new Date(t.dueDate), "d MMM yyyy", {
                        locale: arSA,
                      })}
                    </div>
                  )}

                  {t.notes && (
                    <div className="text-sm opacity-80">{t.notes}</div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ===== عناصر إدخال مساعدة =====
function Input({ label, value, onChange, placeholder, type = "text", dark }) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="opacity-90">{label}</span>
      <input
        type={type}
        className={`rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 ${
          dark
            ? "bg-neutral-900 border border-neutral-700 focus:ring-neutral-400 text-neutral-100"
            : "border focus:ring-neutral-900"
        }`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}

function TextArea({ label, value, onChange, placeholder, dark }) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="opacity-90">{label}</span>
      <textarea
        className={`rounded-xl px-3 py-2.5 min-h-[110px] focus:outline-none focus:ring-2 ${
          dark
            ? "bg-neutral-900 border border-neutral-700 focus:ring-neutral-400 text-neutral-100"
            : "border focus:ring-neutral-900"
        }`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}

function Select({ label, value, onChange, options, dark }) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="opacity-90">{label}</span>
      <select
        className={`rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 ${
          dark
            ? "bg-neutral-900 border border-neutral-700 focus:ring-neutral-400 text-neutral-100"
            : "border focus:ring-neutral-900 bg-white"
        }`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
