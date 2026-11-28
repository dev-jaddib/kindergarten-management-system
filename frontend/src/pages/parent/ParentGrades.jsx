import { Award } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { extractErrorMessage } from '../../api/axiosInstance';
import { childrenApi, gradesApi } from '../../api/services';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useToast } from '../../context/ToastContext';
import { computeGradeSummary, translateTerm } from '../../utils/formatters';

export default function ParentGrades() {
  const { showError } = useToast();

  const [grades, setGrades] = useState([]);
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);

  const [childFilter, setChildFilter] = useState('all');
  const [termFilter, setTermFilter] = useState('all');

  useEffect(() => {
    let cancelled = false;
    async function loadGrades() {
      setLoading(true);
      try {
        const [gradesRes, childrenRes] = await Promise.all([
          gradesApi.getMyGrades(),
          childrenApi.getMyChildren(),
        ]);
        if (cancelled) return;
        setGrades(gradesRes?.data || []);
        setChildren(childrenRes?.data || []);
      } catch (err) {
        if (!cancelled) {
          showError(extractErrorMessage(err, 'تعذر تحميل سجل العلامات'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadGrades();
    return () => {
      cancelled = true;
    };
  }, [showError]);

  const filteredGrades = useMemo(() => {
    return grades.filter((g) => {
      const gChildId = g.childrenId?._id || g.childrenId || '';
      const matchesChild = childFilter === 'all' || gChildId === childFilter;
      const matchesTerm = termFilter === 'all' || g.term === termFilter;
      return matchesChild && matchesTerm;
    });
  }, [grades, childFilter, termFilter]);

  if (loading) {
    return <LoadingSpinner text="جاري تحميل جدول العلامات..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">جدول العلامات والتقديرات</h1>
        <p className="mt-1 text-sm text-slate-500">
          عرض علامات أبنائك في المواد الأربع مع المجموع من 400 والمعدل المئوي والتقدير العام
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center">
        <select
          value={childFilter}
          onChange={(e) => setChildFilter(e.target.value)}
          className="flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2 text-sm font-medium text-slate-700 focus:border-teal-500 focus:bg-white focus:outline-none"
        >
          <option value="all">جميع الأبناء</option>
          {children.map((c) => (
            <option key={c._id} value={c._id}>
              {c.fullName}
            </option>
          ))}
        </select>

        <select
          value={termFilter}
          onChange={(e) => setTermFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2 text-sm font-medium text-slate-700 focus:border-teal-500 focus:bg-white focus:outline-none"
        >
          <option value="all">جميع الفصول</option>
          <option value="Term 1">الفصل الدراسي الأول</option>
          <option value="Term 2">الفصل الدراسي الثاني</option>
        </select>
      </div>

      {/* Grades Table */}
      {filteredGrades.length === 0 ? (
        <EmptyState
          icon={Award}
          title="لا توجد علامات مرصودة"
          description="لم يتم إدخال علامات لأبنائك في هذا الفصل بعد."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-bold text-slate-500">
                <tr>
                  <th className="px-5 py-4">الطفل</th>
                  <th className="px-4 py-4">الشعبة</th>
                  <th className="px-4 py-4">الفصل</th>
                  <th className="px-3 py-4 text-center">الرياضيات</th>
                  <th className="px-3 py-4 text-center">العلوم</th>
                  <th className="px-3 py-4 text-center">العربي</th>
                  <th className="px-3 py-4 text-center">الإنكليزي</th>
                  <th className="px-4 py-4 text-center">المجموع من 400</th>
                  <th className="px-4 py-4 text-center">المعدل المئوي</th>
                  <th className="px-4 py-4">التقدير</th>
                  <th className="px-4 py-4">ملاحظات المعلمة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredGrades.map((grade) => {
                  const summary = computeGradeSummary(grade.subjects);
                  const subjectScale = summary.usesHundredScale ? 100 : 10;
                  return (
                    <tr key={grade._id} className="transition hover:bg-slate-50/60">
                      <td className="px-5 py-4 font-bold text-slate-900">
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
                        <span className="text-xs text-slate-400">/{subjectScale}</span>
                      </td>
                      <td className="px-3 py-4 text-center font-semibold text-slate-800">
                        {summary.science}
                        <span className="text-xs text-slate-400">/{subjectScale}</span>
                      </td>
                      <td className="px-3 py-4 text-center font-semibold text-slate-800">
                        {summary.arabic}
                        <span className="text-xs text-slate-400">/{subjectScale}</span>
                      </td>
                      <td className="px-3 py-4 text-center font-semibold text-slate-800">
                        {summary.english}
                        <span className="text-xs text-slate-400">/{subjectScale}</span>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <span className="font-extrabold text-slate-900">
                          {summary.totalOutOf400} / 400
                        </span>
                        {!summary.usesHundredScale && (
                          <span className="block text-xs text-slate-400">
                            ({summary.rawTotal} / 40)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-center font-extrabold text-teal-700">
                        {summary.percentage}%
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant={summary.rating.variant}>
                          {summary.rating.label}
                        </Badge>
                      </td>
                      <td className="max-w-xs px-4 py-4 text-xs text-slate-600">
                        {grade.notes || 'لا توجد ملاحظات'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
