import {
  ArrowLeft,
  Award,
  Baby,
  CalendarCheck,
  CheckCircle2,
  School,
  Users,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage } from '../../api/axiosInstance';
import {
  attendanceApi,
  authApi,
  childrenApi,
  classroomsApi,
  gradesApi,
} from '../../api/services';
import Badge from '../../components/ui/Badge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import StatCard from '../../components/ui/StatCard';
import { useToast } from '../../context/ToastContext';
import { calculateAgeLabel, computeGradeSummary, formatDate, translateTerm } from '../../utils/formatters';

export default function AdminOverview() {
  const { showError } = useToast();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    usersCount: 0,
    parentsCount: 0,
    classroomsCount: 0,
    childrenCount: 0,
    attendanceCount: 0,
    presentCount: 0,
    gradesCount: 0,
  });
  const [recentChildren, setRecentChildren] = useState([]);
  const [recentAttendance, setRecentAttendance] = useState([]);
  const [recentGrades, setRecentGrades] = useState([]);

  useEffect(() => {
    let cancelled = false;
    async function loadOverview() {
      setLoading(true);
      try {
        const [usersRes, classroomsRes, childrenRes, attendanceRes, gradesRes] =
          await Promise.all([
            authApi.getAllUsers(),
            classroomsApi.getAll(),
            childrenApi.getAll(1, 5),
            attendanceApi.getAll(),
            gradesApi.getAll(),
          ]);

        if (cancelled) return;

        const users = usersRes?.data || [];
        const classrooms = classroomsRes?.data || [];
        const childrenItems = childrenRes?.data?.items || [];
        const childrenTotal =
          childrenRes?.data?.pagination?.total ?? childrenItems.length;
        const attendance = attendanceRes?.data || [];
        const grades = gradesRes?.data || [];

        setStats({
          usersCount: users.length,
          parentsCount: users.filter((u) => u.role === 'parent').length,
          classroomsCount: classrooms.length,
          childrenCount: childrenTotal,
          attendanceCount: attendance.length,
          presentCount: attendance.filter((a) => a.status === 'present').length,
          gradesCount: grades.length,
        });
        setRecentChildren(childrenItems.slice(0, 5));
        setRecentAttendance(attendance.slice(0, 5));
        setRecentGrades(grades.slice(0, 5));
      } catch (err) {
        if (!cancelled) {
          showError(extractErrorMessage(err, 'تعذر تحميل بيانات لوحة المعلومات'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadOverview();
    return () => {
      cancelled = true;
    };
  }, [showError]);

  if (loading) {
    return <LoadingSpinner text="جاري تحميل إحصائيات الروضة..." />;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">نظرة عامة على الروضة</h1>
        <p className="mt-1 text-sm text-slate-500">
          ملخص فوري لجميع البيانات والأنشطة المسجلة في النظام
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="إجمالي المستخدمين"
          value={stats.usersCount}
          subtitle={`${stats.parentsCount} ولي أمر`}
          icon={Users}
          color="indigo"
        />
        <StatCard
          title="الشُعب الدراسية"
          value={stats.classroomsCount}
          subtitle="شُعب فعّالة"
          icon={School}
          color="sky"
        />
        <StatCard
          title="الأطفال المسجلون"
          value={stats.childrenCount}
          subtitle="طفل في الروضة"
          icon={Baby}
          color="teal"
        />
        <StatCard
          title="سجلات الحضور"
          value={stats.attendanceCount}
          subtitle={`${stats.presentCount} حضور مسجل`}
          icon={CalendarCheck}
          color="emerald"
        />
        <StatCard
          title="سجلات العلامات"
          value={stats.gradesCount}
          subtitle="تقييم فصلي"
          icon={Award}
          color="amber"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Children */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">أحدث الأطفال المسجلين</h2>
            <Link
              to="/admin/children"
              className="inline-flex items-center gap-1 text-xs font-bold text-teal-600 hover:text-teal-700"
            >
              <span>عرض الكل</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentChildren.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              لا يوجد أطفال مسجلون بعد
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentChildren.map((child) => (
                <div
                  key={child._id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-800">{child.fullName}</p>
                    <p className="text-xs text-slate-500">
                      ولي الأمر: {child.usersId?.name || '—'} • الشعبة:{' '}
                      {child.classroomsId?.name || '—'}
                    </p>
                  </div>
                  <Badge variant="primary">
                    {calculateAgeLabel(child.dateOfBirth)}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Attendance */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">أحدث سجلات الحضور</h2>
            <Link
              to="/admin/attendance"
              className="inline-flex items-center gap-1 text-xs font-bold text-teal-600 hover:text-teal-700"
            >
              <span>إدارة الحضور</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentAttendance.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              لا توجد سجلات حضور بعد
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentAttendance.map((rec) => {
                const isPresent = rec.status === 'present';
                return (
                  <div
                    key={rec._id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-800">
                        {rec.childrenId?.fullName || 'طفل غير معروف'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {rec.classroomsId?.name || '—'} • {formatDate(rec.date)}
                      </p>
                    </div>
                    <Badge variant={isPresent ? 'success' : 'danger'}>
                      {isPresent ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      {isPresent ? 'حاضر' : 'غائب'}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Recent Grades */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">أحدث العلامات المرصودة</h2>
          <Link
            to="/admin/grades"
            className="inline-flex items-center gap-1 text-xs font-bold text-teal-600 hover:text-teal-700"
          >
            <span>إدارة العلامات</span>
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
        </div>
        {recentGrades.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            لا توجد علامات مرصودة بعد
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold text-slate-500">
                  <th className="pb-3">الطفل</th>
                  <th className="pb-3">الشعبة</th>
                  <th className="pb-3">الفصل</th>
                  <th className="pb-3">المعدل</th>
                  <th className="pb-3">التقدير</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentGrades.map((grade) => {
                  const summary = computeGradeSummary(grade.subjects);
                  return (
                    <tr key={grade._id}>
                      <td className="py-3 font-bold text-slate-800">
                        {grade.childrenId?.fullName || '—'}
                      </td>
                      <td className="py-3 text-slate-600">
                        {grade.classroomsId?.name || '—'}
                      </td>
                      <td className="py-3 text-slate-600">{translateTerm(grade.term)}</td>
                      <td className="py-3 font-semibold text-slate-800">
                        {summary.percentage}%
                      </td>
                      <td className="py-3">
                        <Badge variant={summary.rating.variant}>
                          {summary.rating.label}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
