import {
  CalendarCheck,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { extractErrorMessage } from '../../api/axiosInstance';
import { attendanceApi, childrenApi, classroomsApi } from '../../api/services';
import Badge from '../../components/ui/Badge';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import {
  formatDate,
  getTodayInputValue,
  toDateInputValue,
} from '../../utils/formatters';

export default function AttendanceManagement() {
  const { showSuccess, showError } = useToast();

  const [records, setRecords] = useState([]);
  const [children, setChildren] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [classroomFilter, setClassroomFilter] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [form, setForm] = useState({
    childrenId: '',
    classroomsId: '',
    date: getTodayInputValue(),
    status: 'present',
  });
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAllData = useCallback(async () => {
    try {
      const [attendanceRes, childrenRes, classroomsRes] = await Promise.all([
        attendanceApi.getAll(),
        childrenApi.getAll(1, 1000),
        classroomsApi.getAll(),
      ]);
      setRecords(attendanceRes?.data || []);
      setChildren(childrenRes?.data?.items || []);
      setClassrooms(classroomsRes?.data || []);
    } catch (err) {
      showError(extractErrorMessage(err, 'تعذر تحميل سجلات الحضور'));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [attendanceRes, childrenRes, classroomsRes] = await Promise.all([
          attendanceApi.getAll(),
          childrenApi.getAll(1, 1000),
          classroomsApi.getAll(),
        ]);
        if (cancelled) return;
        setRecords(attendanceRes?.data || []);
        setChildren(childrenRes?.data?.items || []);
        setClassrooms(classroomsRes?.data || []);
      } catch (err) {
        if (!cancelled) {
          showError(extractErrorMessage(err, 'تعذر تحميل سجلات الحضور'));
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

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      const recClassroomId = rec.classroomsId?._id || rec.classroomsId || '';
      const matchesStatus = statusFilter === 'all' || rec.status === statusFilter;
      const matchesClassroom =
        classroomFilter === 'all' || recClassroomId === classroomFilter;
      const matchesQuery =
        !q ||
        rec.childrenId?.fullName?.toLowerCase().includes(q) ||
        rec.classroomsId?.name?.toLowerCase().includes(q);
      return matchesStatus && matchesClassroom && matchesQuery;
    });
  }, [records, search, statusFilter, classroomFilter]);

  const handleSelectChild = (childId) => {
    const selectedChild = children.find((c) => c._id === childId);
    const syncedClassroomId =
      selectedChild?.classroomsId?._id || selectedChild?.classroomsId || '';
    setForm((prev) => ({
      ...prev,
      childrenId: childId,
      classroomsId: syncedClassroomId,
    }));
  };

  const openCreateModal = () => {
    setEditingRecord(null);
    const firstChild = children[0];
    setForm({
      childrenId: firstChild?._id || '',
      classroomsId:
        firstChild?.classroomsId?._id || firstChild?.classroomsId || '',
      date: getTodayInputValue(),
      status: 'present',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (record) => {
    setEditingRecord(record);
    setForm({
      childrenId: record.childrenId?._id || record.childrenId || '',
      classroomsId: record.classroomsId?._id || record.classroomsId || '',
      date: toDateInputValue(record.date),
      status: record.status || 'present',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.childrenId || !form.classroomsId || !form.date) {
      showError('يرجى اختيار الطفل والشعبة والتاريخ');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        childrenId: form.childrenId,
        classroomsId: form.classroomsId,
        date: form.date,
        status: form.status,
      };
      const res = editingRecord
        ? await attendanceApi.update(editingRecord._id, payload)
        : await attendanceApi.record(payload);

      if (res?.success) {
        showSuccess(
          editingRecord ? 'تم تعديل سجل الحضور بنجاح' : 'تم تسجيل الحضور بنجاح'
        );
        setIsModalOpen(false);
        fetchAllData();
      } else {
        showError(res?.message || 'تعذر حفظ سجل الحضور');
      }
    } catch (err) {
      showError(extractErrorMessage(err, 'تعذر حفظ سجل الحضور'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await attendanceApi.remove(deleteTarget._id);
      if (res?.success) {
        showSuccess('تم حذف سجل الحضور بنجاح');
        setRecords((prev) => prev.filter((r) => r._id !== deleteTarget._id));
        setDeleteTarget(null);
      } else {
        showError(res?.message || 'تعذر حذف السجل');
      }
    } catch (err) {
      showError(extractErrorMessage(err, 'تعذر حذف السجل'));
    } finally {
      setDeleting(false);
    }
  };

  const selectedChildClassroomName = useMemo(() => {
    const child = children.find((c) => c._id === form.childrenId);
    return child?.classroomsId?.name || classrooms.find((cl) => cl._id === form.classroomsId)?.name || '—';
  }, [children, classrooms, form.childrenId, form.classroomsId]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">إدارة الحضور والغياب</h1>
          <p className="mt-1 text-sm text-slate-500">
            تسجيل ومتابعة الحضور والغياب اليومي للأطفال حسب الشعبة
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" />
          <span>تسجيل حضور / غياب</span>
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
            placeholder="ابحث باسم الطفل أو الشعبة..."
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

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2 text-sm font-medium text-slate-700 focus:border-teal-500 focus:bg-white focus:outline-none"
        >
          <option value="all">كل الحالات</option>
          <option value="present">حاضر</option>
          <option value="absent">غائب</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner text="جاري تحميل سجل الحضور..." />
      ) : filteredRecords.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="لا توجد سجلات حضور"
          description="ابدأ بتسجيل حضور أو غياب الأطفال ليظهر هنا."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700"
            >
              تسجيل حضور
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-bold text-slate-500">
                <tr>
                  <th className="px-6 py-4">الطفل</th>
                  <th className="px-6 py-4">الشعبة</th>
                  <th className="px-6 py-4">التاريخ</th>
                  <th className="px-6 py-4">الحالة</th>
                  <th className="px-6 py-4 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((rec) => {
                  const isPresent = rec.status === 'present';
                  return (
                    <tr key={rec._id} className="transition hover:bg-slate-50/60">
                      <td className="px-6 py-4 font-bold text-slate-900">
                        {rec.childrenId?.fullName || 'طفل غير معروف'}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {rec.classroomsId?.name || '—'}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {formatDate(rec.date)}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={isPresent ? 'success' : 'danger'}>
                          {isPresent ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" />
                          )}
                          {isPresent ? 'حاضر' : 'غائب'}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(rec)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>تعديل</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(rec)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>حذف</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? 'تعديل سجل الحضور' : 'تسجيل حضور أو غياب'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              الطفل
            </label>
            <select
              value={form.childrenId}
              onChange={(e) => handleSelectChild(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
              required
            >
              <option value="">اختر الطفل...</option>
              {children.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.fullName} ({c.classroomsId?.name || 'بدون شعبة'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              الشعبة المرتبطة بالطفل
            </label>
            <input
              type="text"
              value={selectedChildClassroomName}
              readOnly
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                التاريخ
              </label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                الحالة
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
              >
                <option value="present">حاضر</option>
                <option value="absent">غائب</option>
              </select>
            </div>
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
              {submitting ? 'جاري الحفظ...' : editingRecord ? 'حفظ التعديلات' : 'تسجيل'}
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
        title="حذف سجل الحضور"
        message={`هل أنت متأكد من حذف سجل حضور الطفل "${deleteTarget?.childrenId?.fullName || ''}"؟`}
      />
    </div>
  );
}
