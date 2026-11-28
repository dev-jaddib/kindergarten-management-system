import { Pencil, Plus, School, Search, Trash2, User } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { extractErrorMessage } from '../../api/axiosInstance';
import { classroomsApi } from '../../api/services';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';

const INITIAL_FORM = {
  name: '',
  teacherName: '',
};

export default function ClassroomsManagement() {
  const { showSuccess, showError } = useToast();

  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchClassrooms = useCallback(async () => {
    try {
      const res = await classroomsApi.getAll();
      setClassrooms(res?.data || []);
    } catch (err) {
      showError(extractErrorMessage(err, 'تعذر جلب الشُعب الدراسية'));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await classroomsApi.getAll();
        if (!cancelled) setClassrooms(res?.data || []);
      } catch (err) {
        if (!cancelled) {
          showError(extractErrorMessage(err, 'تعذر جلب الشُعب الدراسية'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [showError]);

  const filteredClassrooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return classrooms;
    return classrooms.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        c.teacherName?.toLowerCase().includes(q)
    );
  }, [classrooms, search]);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm(INITIAL_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (classroom) => {
    setEditingItem(classroom);
    setForm({
      name: classroom.name || '',
      teacherName: classroom.teacherName || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showError('يرجى إدخال اسم الشعبة');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        teacherName: form.teacherName.trim(),
      };
      const res = editingItem
        ? await classroomsApi.update(editingItem._id, payload)
        : await classroomsApi.create(payload);

      if (res?.success) {
        showSuccess(
          editingItem ? 'تم تعديل الشعبة بنجاح' : 'تمت إضافة الشعبة بنجاح'
        );
        setIsModalOpen(false);
        fetchClassrooms();
      } else {
        showError(res?.message || 'تعذر حفظ بيانات الشعبة');
      }
    } catch (err) {
      showError(extractErrorMessage(err, 'تعذر حفظ بيانات الشعبة'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await classroomsApi.remove(deleteTarget._id);
      if (res?.success) {
        showSuccess('تم حذف الشعبة بنجاح');
        setClassrooms((prev) => prev.filter((c) => c._id !== deleteTarget._id));
        setDeleteTarget(null);
      } else {
        showError(res?.message || 'تعذر حذف الشعبة');
      }
    } catch (err) {
      showError(extractErrorMessage(err, 'تعذر حذف الشعبة'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">إدارة الشُعب الدراسية</h1>
          <p className="mt-1 text-sm text-slate-500">
            إضافة وتعديل وحذف الشُعب الصفية وتعيين المعلمات المشرفات
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" />
          <span>إضافة شعبة جديدة</span>
        </button>
      </div>

      {/* Search */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم الشعبة أو اسم المعلمة..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pr-10 pl-4 text-sm focus:border-teal-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Grid / Table */}
      {loading ? (
        <LoadingSpinner text="جاري تحميل الشُعب..." />
      ) : filteredClassrooms.length === 0 ? (
        <EmptyState
          icon={School}
          title="لا توجد شُعب مسجلة"
          description="أضف الشعبة الأولى للبدء بتسجيل الأطفال فيها."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700"
            >
              إضافة شعبة
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredClassrooms.map((classroom) => (
            <div
              key={classroom._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                      <School className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {classroom.name || 'شعبة بدون اسم'}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                        <User className="h-3.5 w-3.5" />
                        <span>المعلمة: {classroom.teacherName || 'غير محددة'}</span>
                      </p>
                    </div>
                  </div>
                </div>
                <p className="mt-4 text-xs text-slate-400">
                  تاريخ الإنشاء: {formatDate(classroom.createdAt)}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => openEditModal(classroom)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-teal-700 transition hover:bg-teal-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>تعديل</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(classroom)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>حذف</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'تعديل بيانات الشعبة' : 'إضافة شعبة جديدة'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              اسم الشعبة
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="مثال: شعبة الزهور - KG1"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              اسم المعلمة المشرفة
            </label>
            <input
              type="text"
              value={form.teacherName}
              onChange={(e) => setForm({ ...form, teacherName: e.target.value })}
              placeholder="مثال: أ. ريم محمود"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-bold text-white transition hover:bg-teal-700 disabled:opacity-60"
            >
              {submitting ? 'جاري الحفظ...' : editingItem ? 'حفظ التعديلات' : 'إضافة الشعبة'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="حذف الشعبة"
        message={`هل أنت متأكد من حذف شعبة "${deleteTarget?.name || 'هذه الشعبة'}"؟`}
      />
    </div>
  );
}
