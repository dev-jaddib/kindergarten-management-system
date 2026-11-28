import { Award, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { extractErrorMessage } from '../../api/axiosInstance';
import { childrenApi, classroomsApi, gradesApi } from '../../api/services';
import Badge from '../../components/ui/Badge';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { computeGradeSummary, translateTerm } from '../../utils/formatters';

const INITIAL_SUBJECTS = {
  math: '',
  science: '',
  arabic: '',
  english: '',
};

export default function GradesManagement() {
  const { showSuccess, showError } = useToast();

  const [grades, setGrades] = useState([]);
  const [children, setChildren] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [termFilter, setTermFilter] = useState('all');
  const [classroomFilter, setClassroomFilter] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGrade, setEditingGrade] = useState(null);
  const [form, setForm] = useState({
    childrenId: '',
    classroomsId: '',
    term: 'Term 1',
    subjects: INITIAL_SUBJECTS,
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAllData = useCallback(async () => {
    try {
      const [gradesRes, childrenRes, classroomsRes] = await Promise.all([
        gradesApi.getAll(),
        childrenApi.getAll(1, 1000),
        classroomsApi.getAll(),
      ]);
      setGrades(gradesRes?.data || []);
      setChildren(childrenRes?.data?.items || []);
      setClassrooms(classroomsRes?.data || []);
    } catch (err) {
      showError(extractErrorMessage(err, 'تعذر تحميل سجل العلامات'));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [gradesRes, childrenRes, classroomsRes] = await Promise.all([
          gradesApi.getAll(),
          childrenApi.getAll(1, 1000),
          classroomsApi.getAll(),
        ]);
        if (cancelled) return;
        setGrades(gradesRes?.data || []);
        setChildren(childrenRes?.data?.items || []);
        setClassrooms(classroomsRes?.data || []);
      } catch (err) {
        if (!cancelled) {
          showError(extractErrorMessage(err, 'تعذر تحميل سجل العلامات'));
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

  const filteredGrades = useMemo(() => {
    const q = search.trim().toLowerCase();
    return grades.filter((g) => {
      const gClassroomId = g.classroomsId?._id || g.classroomsId || '';
      const matchesTerm = termFilter === 'all' || g.term === termFilter;
      const matchesClassroom =
        classroomFilter === 'all' || gClassroomId === classroomFilter;
      const matchesQuery =
        !q ||
        g.childrenId?.fullName?.toLowerCase().includes(q) ||
        g.classroomsId?.name?.toLowerCase().includes(q);
      return matchesTerm && matchesClassroom && matchesQuery;
    });
  }, [grades, search, termFilter, classroomFilter]);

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
    setEditingGrade(null);
    const firstChild = children[0];
    setForm({
      childrenId: firstChild?._id || '',
      classroomsId:
        firstChild?.classroomsId?._id || firstChild?.classroomsId || '',
      term: 'Term 1',
      subjects: { math: '', science: '', arabic: '', english: '' },
      notes: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (grade) => {
    setEditingGrade(grade);
    setForm({
      childrenId: grade.childrenId?._id || grade.childrenId || '',
      classroomsId: grade.classroomsId?._id || grade.classroomsId || '',
      term: grade.term || 'Term 1',
      subjects: {
        math: grade.subjects?.math ?? '',
        science: grade.subjects?.science ?? '',
        arabic: grade.subjects?.arabic ?? '',
        english: grade.subjects?.english ?? '',
      },
      notes: grade.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleSubjectChange = (subjectKey, value) => {
    setForm((prev) => ({
      ...prev,
      subjects: {
        ...prev.subjects,
        [subjectKey]: value,
      },
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.childrenId || !form.classroomsId) {
      showError('يرجى اختيار الطفل والشعبة');
      return;
    }

    const { math, science, arabic, english } = form.subjects;
    const nums = [math, science, arabic, english].map(Number);
    if (
      math === '' ||
      science === '' ||
      arabic === '' ||
      english === '' ||
      nums.some((n) => Number.isNaN(n) || n < 0 || n > 10)
    ) {
      showError('يرجى إدخال علامات صالحة بين 0 و 10 لجميع المواد الأربع');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        childrenId: form.childrenId,
        classroomsId: form.classroomsId,
        term: form.term,
        subjects: {
          math: Number(math),
          science: Number(science),
          arabic: Number(arabic),
          english: Number(english),
        },
        notes: form.notes.trim(),
      };

      const res = editingGrade
        ? await gradesApi.update(editingGrade._id, payload)
        : await gradesApi.create(payload);

      if (res?.success) {
        showSuccess(
          editingGrade ? 'تم تحديث العلامات بنجاح' : 'تمت إضافة العلامات بنجاح'
        );
        setIsModalOpen(false);
        fetchAllData();
      } else {
        showError(res?.message || 'تعذر حفظ العلامات');
      }
    } catch (err) {
      showError(extractErrorMessage(err, 'تعذر حفظ العلامات'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await gradesApi.remove(deleteTarget._id);
      if (res?.success) {
        showSuccess('تم حذف سجل العلامات بنجاح');
        setGrades((prev) => prev.filter((g) => g._id !== deleteTarget._id));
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
    return (
      child?.classroomsId?.name ||
      classrooms.find((cl) => cl._id === form.classroomsId)?.name ||
      '—'
    );
  }, [children, classrooms, form.childrenId, form.classroomsId]);

  const livePreview = useMemo(
    () => computeGradeSummary(form.subjects),
    [form.subjects]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">إدارة العلامات</h1>
          <p className="mt-1 text-sm text-slate-500">
            رصد وتعديل علامات الأطفال في المواد الأربع (كل مادة من 10 حسب نموذج التقييم)
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" />
          <span>إضافة علامات طفل</span>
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
          value={termFilter}
          onChange={(e) => setTermFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2 text-sm font-medium text-slate-700 focus:border-teal-500 focus:bg-white focus:outline-none"
        >
          <option value="all">كل الفصول</option>
          <option value="Term 1">الفصل الدراسي الأول</option>
          <option value="Term 2">الفصل الدراسي الثاني</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner text="جاري تحميل سجل العلامات..." />
      ) : filteredGrades.length === 0 ? (
        <EmptyState
          icon={Award}
          title="لا توجد علامات مسجلة"
          description="أضف علامات الأطفال في المواد الأربع ليتمكن أولياء الأمور من متابعتها."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700"
            >
              إضافة علامات
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-bold text-slate-500">
                <tr>
                  <th className="px-4 py-4">الطفل</th>
                  <th className="px-4 py-4">الشعبة</th>
                  <th className="px-4 py-4">الفصل</th>
                  <th className="px-3 py-4 text-center">الرياضيات</th>
                  <th className="px-3 py-4 text-center">العلوم</th>
                  <th className="px-3 py-4 text-center">العربي</th>
                  <th className="px-3 py-4 text-center">الإنكليزي</th>
                  <th className="px-4 py-4 text-center">المجموع / المعدل</th>
                  <th className="px-4 py-4">التقدير</th>
                  <th className="px-4 py-4">ملاحظات</th>
                  <th className="px-4 py-4 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredGrades.map((grade) => {
                  const summary = computeGradeSummary(grade.subjects);
                  return (
                    <tr key={grade._id} className="transition hover:bg-slate-50/60">
                      <td className="px-4 py-4 font-bold text-slate-900">
                        {grade.childrenId?.fullName || '—'}
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        {grade.classroomsId?.name || '—'}
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        {translateTerm(grade.term)}
                      </td>
                      <td className="px-3 py-4 text-center font-semibold text-slate-800">
                        {summary.math}
                      </td>
                      <td className="px-3 py-4 text-center font-semibold text-slate-800">
                        {summary.science}
                      </td>
                      <td className="px-3 py-4 text-center font-semibold text-slate-800">
                        {summary.arabic}
                      </td>
                      <td className="px-3 py-4 text-center font-semibold text-slate-800">
                        {summary.english}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <div className="font-bold text-slate-900">
                          {summary.totalOutOf400} / 400
                        </div>
                        <div className="text-xs text-slate-500">
                          {!summary.usesHundredScale && `(${summary.rawTotal}/40) • `}
                          {summary.percentage}%
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant={summary.rating.variant}>
                          {summary.rating.label}
                        </Badge>
                      </td>
                      <td className="max-w-[160px] truncate px-4 py-4 text-xs text-slate-500">
                        {grade.notes || '—'}
                      </td>
                      <td className="px-4 py-4 text-left">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(grade)}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>تعديل</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(grade)}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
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
        title={editingGrade ? 'تعديل علامات الطفل' : 'إضافة علامات طفل'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                    {c.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                الشعبة
              </label>
              <input
                type="text"
                value={selectedChildClassroomName}
                readOnly
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              الفصل الدراسي
            </label>
            <select
              value={form.term}
              onChange={(e) => setForm({ ...form, term: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
            >
              <option value="Term 1">الفصل الدراسي الأول (Term 1)</option>
              <option value="Term 2">الفصل الدراسي الثاني (Term 2)</option>
            </select>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold text-slate-700">
              درجات المواد الأربع (من 0 إلى 10 لكل مادة)
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { key: 'math', label: 'الرياضيات' },
                { key: 'science', label: 'العلوم' },
                { key: 'arabic', label: 'العربي' },
                { key: 'english', label: 'الإنكليزي' },
              ].map((subj) => (
                <div key={subj.key}>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    {subj.label}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    step="0.5"
                    value={form.subjects[subj.key]}
                    onChange={(e) => handleSubjectChange(subj.key, e.target.value)}
                    placeholder="0 - 10"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-center text-sm font-bold focus:border-teal-500 focus:outline-none"
                    required
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Live summary preview */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs">
            <span className="font-semibold text-slate-600">
              المجموع: <strong className="text-slate-900">{livePreview.rawTotal} / 40</strong>{' '}
              (المكافئ: <strong className="text-slate-900">{livePreview.totalOutOf400} / 400</strong>)
            </span>
            <span className="font-semibold text-slate-600">
              المعدل: <strong className="text-teal-700">{livePreview.percentage}%</strong>
            </span>
            <Badge variant={livePreview.rating.variant}>
              {livePreview.rating.label}
            </Badge>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              ملاحظات المعلمة (اختياري)
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="ملاحظات حول أداء الطفل..."
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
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
              {submitting ? 'جاري الحفظ...' : editingGrade ? 'حفظ التعديلات' : 'حفظ العلامات'}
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
        title="حذف سجل العلامات"
        message={`هل أنت متأكد من حذف علامات الطفل "${deleteTarget?.childrenId?.fullName || ''}"؟`}
      />
    </div>
  );
}
