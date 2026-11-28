import {
  Baby,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { extractErrorMessage } from '../../api/axiosInstance';
import { authApi, childrenApi, classroomsApi } from '../../api/services';
import Badge from '../../components/ui/Badge';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import {
  calculateAgeLabel,
  formatDate,
  toDateInputValue,
} from '../../utils/formatters';

const INITIAL_FORM = {
  fullName: '',
  dateOfBirth: '',
  phone: '',
  usersId: '',
  classroomsId: '',
};

export default function ChildrenManagement() {
  const { showSuccess, showError } = useToast();

  const [children, setChildren] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    pages: 1,
    total: 0,
    isNext: false,
    isPrev: false,
  });
  const [parents, setParents] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [classroomFilter, setClassroomFilter] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingChild, setEditingChild] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchChildren = useCallback(
    async (targetPage) => {
      setLoading(true);
      try {
        const res = await childrenApi.getAll(targetPage, 10);
        const items = res?.data?.items || [];
        const pag = res?.data?.pagination || {
          page: targetPage,
          pages: 1,
          total: items.length,
          isNext: false,
          isPrev: false,
        };
        setChildren(items);
        setPagination(pag);
      } catch (err) {
        showError(extractErrorMessage(err, 'تعذر جلب قائمة الأطفال'));
      } finally {
        setLoading(false);
      }
    },
    [showError]
  );

  useEffect(() => {
    let cancelled = false;
    async function loadLookups() {
      try {
        const [usersRes, classroomsRes] = await Promise.all([
          authApi.getAllUsers(),
          classroomsApi.getAll(),
        ]);
        if (cancelled) return;
        const allUsers = usersRes?.data || [];
        setParents(allUsers.filter((u) => u.role === 'parent'));
        setClassrooms(classroomsRes?.data || []);
      } catch (err) {
        if (!cancelled) {
          showError(extractErrorMessage(err, 'تعذر جلب بيانات أولياء الأمور والشُعب'));
        }
      }
    }
    loadLookups();
    return () => {
      cancelled = true;
    };
  }, [showError]);

  useEffect(() => {
    let cancelled = false;
    async function loadChildren() {
      try {
        const res = await childrenApi.getAll(page, 10);
        if (cancelled) return;
        const items = res?.data?.items || [];
        const pag = res?.data?.pagination || {
          page,
          pages: 1,
          total: items.length,
          isNext: false,
          isPrev: false,
        };
        setChildren(items);
        setPagination(pag);
      } catch (err) {
        if (!cancelled) {
          showError(extractErrorMessage(err, 'تعذر جلب قائمة الأطفال'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadChildren();
    return () => {
      cancelled = true;
    };
  }, [page, showError]);

  const filteredChildren = useMemo(() => {
    const q = search.trim().toLowerCase();
    return children.filter((child) => {
      const childClassroomId =
        child.classroomsId?._id || child.classroomsId || '';
      const matchesClassroom =
        classroomFilter === 'all' || childClassroomId === classroomFilter;
      const matchesQuery =
        !q ||
        child.fullName?.toLowerCase().includes(q) ||
        child.phone?.toLowerCase().includes(q) ||
        child.usersId?.name?.toLowerCase().includes(q);
      return matchesClassroom && matchesQuery;
    });
  }, [children, search, classroomFilter]);

  const openCreateModal = () => {
    setEditingChild(null);
    setForm({
      fullName: '',
      dateOfBirth: '',
      phone: '',
      usersId: parents[0]?._id || '',
      classroomsId: classrooms[0]?._id || '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (child) => {
    setEditingChild(child);
    setForm({
      fullName: child.fullName || '',
      dateOfBirth: toDateInputValue(child.dateOfBirth),
      phone: child.phone || '',
      usersId: child.usersId?._id || child.usersId || '',
      classroomsId: child.classroomsId?._id || child.classroomsId || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      !form.fullName.trim() ||
      !form.dateOfBirth ||
      !form.phone.trim() ||
      !form.usersId ||
      !form.classroomsId
    ) {
      showError('جميع الحقول مطلوبة لإتمام تسجيل الطفل');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        dateOfBirth: form.dateOfBirth,
        phone: form.phone.trim(),
        usersId: form.usersId,
        classroomsId: form.classroomsId,
      };
      const res = editingChild
        ? await childrenApi.update(editingChild._id, payload)
        : await childrenApi.create(payload);

      if (res?.success) {
        showSuccess(
          editingChild ? 'تم تحديث بيانات الطفل بنجاح' : 'تمت إضافة الطفل بنجاح'
        );
        setIsModalOpen(false);
        fetchChildren(page);
      } else {
        showError(res?.message || 'تعذر حفظ بيانات الطفل');
      }
    } catch (err) {
      showError(extractErrorMessage(err, 'تعذر حفظ بيانات الطفل'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await childrenApi.remove(deleteTarget._id);
      if (res?.success) {
        showSuccess('تم حذف سجل الطفل بنجاح');
        setDeleteTarget(null);
        if (children.length === 1 && page > 1) {
          setPage((p) => p - 1);
        } else {
          fetchChildren(page);
        }
      } else {
        showError(res?.message || 'تعذر حذف الطفل');
      }
    } catch (err) {
      showError(extractErrorMessage(err, 'تعذر حذف الطفل'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">إدارة الأطفال</h1>
          <p className="mt-1 text-sm text-slate-500">
            تسجيل الأطفال وربطهم بأولياء الأمور والشُعب الدراسية
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" />
          <span>إضافة طفل جديد</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم الطفل أو ولي الأمر أو رقم الهاتف..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pr-10 pl-4 text-sm focus:border-teal-500 focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={classroomFilter}
          onChange={(e) => setClassroomFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2 text-sm font-medium text-slate-700 focus:border-teal-500 focus:bg-white focus:outline-none"
        >
          <option value="all">جميع الشُعب</option>
          {classrooms.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner text="جاري تحميل قائمة الأطفال..." />
      ) : filteredChildren.length === 0 ? (
        <EmptyState
          icon={Baby}
          title="لا توجد سجلات أطفال"
          description="أضف طفلاً جديداً واربطه بحساب ولي الأمر والشعبة المناسبة."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700"
            >
              إضافة طفل
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-bold text-slate-500">
                <tr>
                  <th className="px-6 py-4">اسم الطفل</th>
                  <th className="px-6 py-4">تاريخ الميلاد / العمر</th>
                  <th className="px-6 py-4">رقم الهاتف</th>
                  <th className="px-6 py-4">ولي الأمر</th>
                  <th className="px-6 py-4">الشعبة</th>
                  <th className="px-6 py-4 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredChildren.map((child) => (
                  <tr key={child._id} className="transition hover:bg-slate-50/60">
                    <td className="px-6 py-4 font-bold text-slate-900">
                      {child.fullName}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-slate-700">
                          {formatDate(child.dateOfBirth)}
                        </span>
                        <Badge variant="primary" className="w-fit">
                          {calculateAgeLabel(child.dateOfBirth)}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      <span className="inline-flex items-center gap-1.5" dir="ltr">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        {child.phone}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-800">
                        {child.usersId?.name || '—'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {child.usersId?.email || ''}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="info">
                        {child.classroomsId?.name || 'غير محدد'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-left">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(child)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>تعديل</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(child)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>حذف</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-6 py-3.5">
              <p className="text-xs font-medium text-slate-500">
                صفحة {pagination.page} من {pagination.pages} (الإجمالي: {pagination.total})
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.isPrev}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronRight className="h-4 w-4" />
                  <span>السابق</span>
                </button>
                <button
                  type="button"
                  disabled={!pagination.isNext}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>التالي</span>
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingChild ? 'تعديل بيانات الطفل' : 'إضافة طفل جديد'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              الاسم الكامل للطفل
            </label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="مثال: زيد خالد الأحمد"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                تاريخ الميلاد
              </label>
              <input
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                رقم الهاتف للتواصل
              </label>
              <input
                type="tel"
                dir="ltr"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="09xxxxxxxx"
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-left text-sm focus:border-teal-500 focus:outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              ولي الأمر
            </label>
            <select
              value={form.usersId}
              onChange={(e) => setForm({ ...form, usersId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
              required
            >
              <option value="">اختر ولي الأمر...</option>
              {parents.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.email})
                </option>
              ))}
            </select>
            {parents.length === 0 && (
              <p className="mt-1 text-xs text-amber-600">
                لا يوجد حسابات أولياء أمور بعد. يرجى إنشاء حساب ولي أمر من صفحة المستخدمين أولاً.
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              الشعبة الدراسية
            </label>
            <select
              value={form.classroomsId}
              onChange={(e) => setForm({ ...form, classroomsId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
              required
            >
              <option value="">اختر الشعبة...</option>
              {classrooms.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} {c.teacherName ? `- (${c.teacherName})` : ''}
                </option>
              ))}
            </select>
            {classrooms.length === 0 && (
              <p className="mt-1 text-xs text-amber-600">
                لا توجد شُعب بعد. يرجى إضافة شعبة من صفحة الشُعب أولاً.
              </p>
            )}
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
              {submitting ? 'جاري الحفظ...' : editingChild ? 'حفظ التعديلات' : 'تسجيل الطفل'}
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
        title="حذف سجل الطفل"
        message={`هل أنت متأكد من حذف بيانات الطفل "${deleteTarget?.fullName}"؟`}
      />
    </div>
  );
}
