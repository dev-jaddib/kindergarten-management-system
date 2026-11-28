import { CalendarCheck, CheckCircle2, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { extractErrorMessage } from '../../api/axiosInstance';
import { attendanceApi, childrenApi } from '../../api/services';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import StatCard from '../../components/ui/StatCard';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';

export default function ParentAttendance() {
  const { showError } = useToast();

  const [records, setRecords] = useState([]);
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);

  const [childFilter, setChildFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    let cancelled = false;
    async function loadAttendance() {
      setLoading(true);
      try {
        const [attendanceRes, childrenRes] = await Promise.all([
          attendanceApi.getMyAttendance(),
          childrenApi.getMyChildren(),
        ]);
        if (cancelled) return;
        setRecords(attendanceRes?.data || []);
        setChildren(childrenRes?.data || []);
      } catch (err) {
        if (!cancelled) {
          showError(extractErrorMessage(err, 'تعذر تحميل سجل الحضور والغياب'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadAttendance();
    return () => {
      cancelled = true;
    };
  }, [showError]);

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      const recChildId = rec.childrenId?._id || rec.childrenId || '';
      const matchesChild = childFilter === 'all' || recChildId === childFilter;
      const matchesStatus = statusFilter === 'all' || rec.status === statusFilter;
      return matchesChild && matchesStatus;
    });
  }, [records, childFilter, statusFilter]);

  const stats = useMemo(() => {
    const total = filteredRecords.length;
    const present = filteredRecords.filter((r) => r.status === 'present').length;
    const absent = filteredRecords.filter((r) => r.status === 'absent').length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { total, present, absent, rate };
  }, [filteredRecords]);

  if (loading) {
    return <LoadingSpinner text="جاري تحميل سجل الحضور..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">سجل الحضور والغياب</h1>
        <p className="mt-1 text-sm text-slate-500">
          متابعة حضور وغياب أبنائك المسجلين يوماً بيوم
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="أيام الحضور"
          value={stats.present}
          subtitle={`نسبة الحضور ${stats.rate}%`}
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          title="أيام الغياب"
          value={stats.absent}
          subtitle="إجمالي الغياب المسجل"
          icon={XCircle}
          color="rose"
        />
        <StatCard
          title="إجمالي السجلات"
          value={stats.total}
          subtitle="سجل حضور وغياب"
          icon={CalendarCheck}
          color="teal"
        />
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
      {filteredRecords.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="لا توجد سجلات حضور"
          description="لم يتم تسجيل أي حضور أو غياب مطابق لمعايير البحث بعد."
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
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((rec) => {
                  const isPresent = rec.status === 'present';
                  return (
                    <tr key={rec._id} className="transition hover:bg-slate-50/60">
                      <td className="px-6 py-4 font-bold text-slate-900">
                        {rec.childrenId?.fullName || '—'}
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
