import {
  ArrowLeft,
  Award,
  Baby,
  Calendar,
  CalendarCheck,
  Phone,
  School,
  UserCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage } from '../../api/axiosInstance';
import { attendanceApi, childrenApi, gradesApi } from '../../api/services';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import StatCard from '../../components/ui/StatCard';
import { useToast } from '../../context/ToastContext';
import {
  calculateAgeLabel,
  computeGradeSummary,
  formatDate,
} from '../../utils/formatters';

export default function ParentDashboard() {
  const { showError } = useToast();
  const [children, setChildren] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadParentOverview() {
      setLoading(true);
      try {
        const [childrenRes, attendanceRes, gradesRes] = await Promise.all([
          childrenApi.getMyChildren(),
          attendanceApi.getMyAttendance(),
          gradesApi.getMyGrades(),
        ]);
        if (cancelled) return;
        setChildren(childrenRes?.data || []);
        setAttendance(attendanceRes?.data || []);
        setGrades(gradesRes?.data || []);
      } catch (err) {
        if (!cancelled) {
          showError(extractErrorMessage(err, 'تعذر تحميل بيانات أبنائك'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadParentOverview();
    return () => {
      cancelled = true;
    };
  }, [showError]);

  const stats = useMemo(() => {
    const presentCount = attendance.filter((a) => a.status === 'present').length;
    const attendanceRate =
      attendance.length > 0
        ? Math.round((presentCount / attendance.length) * 100)
        : 0;

    let avgPercentage = 0;
    if (grades.length > 0) {
      const totalPct = grades.reduce(
        (acc, g) => acc + computeGradeSummary(g.subjects).percentage,
        0
      );
      avgPercentage = Math.round(totalPct / grades.length);
    }

    return {
      childrenCount: children.length,
      attendanceTotal: attendance.length,
      attendanceRate,
      gradesCount: grades.length,
      avgPercentage,
    };
  }, [children, attendance, grades]);

  if (loading) {
    return <LoadingSpinner text="جاري تحميل بيانات أبنائك..." />;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">أبنائي المسجلون</h1>
        <p className="mt-1 text-sm text-slate-500">
          متابعة بيانات أبنائك المسجلين في الروضة والشُعب الدراسية الخاصة بهم
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="الأبناء المسجلون"
          value={stats.childrenCount}
          subtitle="في الروضة"
          icon={Baby}
          color="teal"
        />
        <StatCard
          title="نسبة الحضور"
          value={`${stats.attendanceRate}%`}
          subtitle={`من إجمالي ${stats.attendanceTotal} سجل حضور`}
          icon={CalendarCheck}
          color="emerald"
        />
        <StatCard
          title="متوسط العلامات"
          value={stats.gradesCount > 0 ? `${stats.avgPercentage}%` : '—'}
          subtitle={`${stats.gradesCount} تقييمات مرصودة`}
          icon={Award}
          color="amber"
        />
      </div>

      {/* Children Cards */}
      {children.length === 0 ? (
        <EmptyState
          icon={Baby}
          title="لا يوجد أطفال مسجلون على حسابك بعد"
          description="تواصل مع إدارة الروضة لربط أبنائك بحسابك."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {children.map((child) => {
            const childAttendance = attendance.filter(
              (a) => (a.childrenId?._id || a.childrenId) === child._id
            );
            const childPresent = childAttendance.filter(
              (a) => a.status === 'present'
            ).length;

            const latestGrade = grades.find(
              (g) => (g.childrenId?._id || g.childrenId) === child._id
            );
            const latestGradeSummary = latestGrade
              ? computeGradeSummary(latestGrade.subjects)
              : null;

            return (
              <div
                key={child._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                        <Baby className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="text-lg font-extrabold text-slate-900">
                          {child.fullName}
                        </h3>
                        <Badge variant="primary" className="mt-1">
                          {calculateAgeLabel(child.dateOfBirth)}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-sm text-slate-600">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-slate-500">
                        <School className="h-4 w-4 text-sky-600" />
                        <span>الشعبة</span>
                      </span>
                      <span className="font-bold text-slate-800">
                        {child.classroomsId?.name || 'غير محددة'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-slate-500">
                        <UserCheck className="h-4 w-4 text-teal-600" />
                        <span>المعلمة</span>
                      </span>
                      <span className="font-semibold text-slate-800">
                        {child.classroomsId?.teacherName || 'غير محددة'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-slate-500">
                        <Calendar className="h-4 w-4 text-amber-600" />
                        <span>تاريخ الميلاد</span>
                      </span>
                      <span className="font-medium text-slate-700">
                        {formatDate(child.dateOfBirth)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-slate-500">
                        <Phone className="h-4 w-4 text-emerald-600" />
                        <span>الهاتف المسجل</span>
                      </span>
                      <span className="font-medium text-slate-700" dir="ltr">
                        {child.phone}
                      </span>
                    </div>
                  </div>

                  {/* Mini Performance Summary */}
                  <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
                    <div>
                      <p className="text-slate-500">أيام الحضور</p>
                      <p className="mt-0.5 font-extrabold text-emerald-700">
                        {childPresent} / {childAttendance.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">آخر تقييم</p>
                      <p className="mt-0.5 font-extrabold text-teal-700">
                        {latestGradeSummary
                          ? `${latestGradeSummary.percentage}% (${latestGradeSummary.rating.label})`
                          : 'لا يوجد'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs font-bold">
                  <Link
                    to="/parent/attendance"
                    className="inline-flex items-center gap-1 text-teal-600 hover:text-teal-700"
                  >
                    <span>سجل الحضور</span>
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    to="/parent/grades"
                    className="inline-flex items-center gap-1 text-amber-600 hover:text-amber-700"
                  >
                    <span>جدول العلامات</span>
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
