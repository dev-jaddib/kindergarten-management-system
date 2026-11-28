import { Pencil, Plus, Search, ShieldCheck, Trash2, UserCheck, Users } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { extractErrorMessage } from '../../api/axiosInstance';
import { authApi } from '../../api/services';
import Badge from '../../components/ui/Badge';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';

const INITIAL_FORM = {
  name: '',
  email: '',
  password: '',
  role: 'parent',
};

export default function UsersManagement() {
  const { user: currentUser } = useAuth();
  const { showSuccess, showError } = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await authApi.getAllUsers();
      setUsers(res?.data || []);
    } catch (err) {
      showError(extractErrorMessage(err, 'تعذر جلب قائمة المستخدمين'));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await authApi.getAllUsers();
        if (!cancelled) setUsers(res?.data || []);
      } catch (err) {
        if (!cancelled) {
          showError(extractErrorMessage(err, 'تعذر جلب قائمة المستخدمين'));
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

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      const matchesQuery =
        !q ||
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [users, search, roleFilter]);

  const handleOpenCreate = () => {
    setEditingUser(null);
    setForm(INITIAL_FORM);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (targetUser) => {
    setEditingUser(targetUser);
    setForm({
      name: targetUser.name || '',
      email: targetUser.email || '',
      password: '',
      role: targetUser.role || 'parent',
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      showError('يرجى تعبئة الاسم والبريد الإلكتروني');
      return;
    }
    if (!editingUser && !form.password.trim()) {
      showError('يرجى تعبئة الاسم والبريد الإلكتروني وكلمة المرور');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
      };
      if (form.password.trim() !== '') {
        payload.password = form.password;
      }

      const res = editingUser
        ? await authApi.updateUser(editingUser._id, payload)
        : await authApi.signup(payload);

      if (res?.success) {
        showSuccess(
          editingUser ? 'تم تعديل بيانات المستخدم بنجاح' : 'تم إنشاء الحساب بنجاح'
        );
        handleCloseModal();
        fetchUsers();
      } else {
        showError(
          res?.message ||
            (editingUser ? 'تعذر تعديل بيانات المستخدم' : 'تعذر إنشاء الحساب')
        );
      }
    } catch (err) {
      showError(
        extractErrorMessage(
          err,
          editingUser ? 'تعذر تعديل بيانات المستخدم' : 'تعذر إنشاء الحساب'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await authApi.deleteUser(deleteTarget._id);
      if (res?.success) {
        showSuccess('تم حذف المستخدم بنجاح');
        setUsers((prev) => prev.filter((u) => u._id !== deleteTarget._id));
        setDeleteTarget(null);
      } else {
        showError(res?.message || 'تعذر حذف المستخدم');
      }
    } catch (err) {
      showError(extractErrorMessage(err, 'تعذر حذف المستخدم'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">إدارة المستخدمين</h1>
          <p className="mt-1 text-sm text-slate-500">
            عرض جميع حسابات المدراء وأولياء الأمور وإنشاء وتعديل الحسابات
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" />
          <span>إنشاء حساب جديد</span>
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
            placeholder="ابحث بالاسم أو البريد الإلكتروني..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pr-10 pl-4 text-sm focus:border-teal-500 focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2 text-sm font-medium text-slate-700 focus:border-teal-500 focus:bg-white focus:outline-none"
        >
          <option value="all">جميع الأدوار ({users.length})</option>
          <option value="parent">
            أولياء الأمور ({users.filter((u) => u.role === 'parent').length})
          </option>
          <option value="admin">
            المدراء ({users.filter((u) => u.role === 'admin').length})
          </option>
        </select>
      </div>

      {/* Content */}
      {loading ? (
        <LoadingSpinner text="جاري تحميل المستخدمين..." />
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="لا يوجد مستخدمون مطابقون"
          description="جرّب تغيير معايير البحث أو قم بإنشاء حساب جديد."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-bold text-slate-500">
                <tr>
                  <th className="px-6 py-4">الاسم</th>
                  <th className="px-6 py-4">البريد الإلكتروني</th>
                  <th className="px-6 py-4">الدور</th>
                  <th className="px-6 py-4">تاريخ الإنشاء</th>
                  <th className="px-6 py-4 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const isSelf = currentUser?._id === u._id;
                  const isAdminRole = u.role === 'admin';
                  return (
                    <tr key={u._id} className="transition hover:bg-slate-50/60">
                      <td className="px-6 py-4 font-bold text-slate-900">
                        <div className="flex items-center gap-2">
                          <span>{u.name}</span>
                          {isSelf && <Badge variant="neutral">حسابك</Badge>}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600" dir="ltr">
                        <span className="inline-block text-right">{u.email}</span>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={isAdminRole ? 'primary' : 'info'}>
                          {isAdminRole ? (
                            <ShieldCheck className="h-3.5 w-3.5" />
                          ) : (
                            <UserCheck className="h-3.5 w-3.5" />
                          )}
                          {isAdminRole ? 'مدير' : 'ولي أمر'}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(u)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-teal-700 transition hover:bg-teal-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>تعديل</span>
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => setDeleteTarget(u)}
                            title={isSelf ? 'لا يمكنك حذف حسابك الحالي' : 'حذف المستخدم'}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash2 className="h-4 w-4" />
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

      {/* Create / Edit User Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingUser ? 'تعديل بيانات المستخدم' : 'إنشاء حساب مستخدم جديد'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              الاسم الكامل
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="مثال: سارة العلي"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              البريد الإلكتروني
            </label>
            <input
              type="email"
              dir="ltr"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="user@example.com"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-left text-sm focus:border-teal-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              كلمة المرور{' '}
              {editingUser && (
                <span className="text-xs font-normal text-slate-400">
                  (اختياري - اتركه فارغاً للإبقاء على الحالية)
                </span>
              )}
            </label>
            <input
              type="password"
              dir="ltr"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={
                editingUser
                  ? 'اتركه فارغاً للإبقاء على كلمة المرور الحالية'
                  : '••••••••'
              }
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-left text-sm focus:border-teal-500 focus:outline-none"
              required={!editingUser}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              الدور / الصلاحية
            </label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
            >
              <option value="parent">ولي أمر (Parent)</option>
              <option value="admin">مدير (Admin)</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={handleCloseModal}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-bold text-white transition hover:bg-teal-700 disabled:opacity-60"
            >
              {submitting
                ? editingUser
                  ? 'جاري الحفظ...'
                  : 'جاري الإنشاء...'
                : editingUser
                  ? 'حفظ التعديلات'
                  : 'إنشاء الحساب'}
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
        title="حذف المستخدم"
        message={`هل أنت متأكد من حذف حساب "${deleteTarget?.name}"؟`}
      />
    </div>
  );
}
