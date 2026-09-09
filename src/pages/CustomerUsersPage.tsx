import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Users, ArrowLeft, Edit, Trash2, Shield, UserCheck, AlertTriangle, X, Save, Building2, BarChart2 } from 'lucide-react'
import { usersApi, customersApi } from '@/services/api'
import { toast } from 'sonner'

interface UserData {
  _id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  role: string
  userType: string
  isActive: boolean
  createdAt: string
}

interface Customer {
  _id: string
  companyName: string
}

interface EditForm {
  firstName: string
  lastName: string
  phone: string
  password: string
  changePassword: boolean
}

export default function CustomerUsersPage() {
  const { customerId } = useParams<{ customerId: string }>()
  const navigate = useNavigate()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [users, setUsers] = useState<UserData[]>([])
  const [loading, setLoading] = useState(true)
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null)
  const [editingUser, setEditingUser] = useState<UserData | null>(null)
  const [editForm, setEditForm] = useState<EditForm>({ firstName: '', lastName: '', phone: '', password: '', changePassword: false })
  const [saving, setSaving] = useState(false)
  const [cxoLogins, setCxoLogins] = useState<any[]>([])
  const [deleteCxoId, setDeleteCxoId] = useState<string | null>(null)
  const [editingCxo, setEditingCxo] = useState<any | null>(null)
  const [cxoPassword, setCxoPassword] = useState('')
  const [savingCxo, setSavingCxo] = useState(false)

  useEffect(() => { fetchData() }, [customerId])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [usersResponse, customerResponse] = await Promise.all([
        customersApi.getUsers(customerId!),
        customersApi.getById(customerId!)
      ])
      setUsers(usersResponse.data.users || usersResponse.data || [])
      const c = customerResponse.data as any
      setCustomer(c)
      setCxoLogins(c.cxoLogins || [])
    } catch {
      toast.error('Failed to load user data')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteUserId) return
    try {
      await usersApi.delete(deleteUserId)
      toast.success('User deleted successfully')
      setDeleteUserId(null)
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete user')
    }
  }

  const handleEditOpen = (user: UserData) => {
    setEditingUser(user)
    setEditForm({ firstName: user.firstName, lastName: user.lastName, phone: user.phone || '', password: '', changePassword: false })
  }

  const handleSaveUser = async () => {
    if (!editingUser) return
    setSaving(true)
    try {
      const payload: any = { firstName: editForm.firstName, lastName: editForm.lastName, contactNo: editForm.phone }
      if (editForm.changePassword && editForm.password.length >= 8) payload.password = editForm.password
      await usersApi.update(editingUser._id, payload)
      toast.success('User updated successfully')
      setEditingUser(null)
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update user')
    } finally { setSaving(false) }
  }

  const handleSaveCxo = async () => {
    if (!editingCxo) return
    setSavingCxo(true)
    try {
      const updated = cxoLogins.map((l: any) =>
        l._id === editingCxo._id
          ? { ...l, ...(cxoPassword ? { password: cxoPassword } : {}) }
          : l
      )
      await customersApi.update(customerId!, { cxoLogins: updated } as any)
      toast.success('CXO login updated')
      setEditingCxo(null)
      setCxoPassword('')
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update CXO login')
    } finally { setSavingCxo(false) }
  }

  const handleDeleteCxo = async () => {
    if (!deleteCxoId) return
    try {
      const updated = cxoLogins.filter((l: any) => l._id !== deleteCxoId)
      await customersApi.update(customerId!, { cxoLogins: updated } as any)
      toast.success('CXO login removed')
      setDeleteCxoId(null)
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete CXO login')
    }
  }

  const activeCount = users.filter(u => u.isActive).length

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 text-sm">Loading users...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/customers')} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
          <ArrowLeft className="h-5 w-5 text-slate-600" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-slate-900">{customer?.companyName || 'Customer'}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{users.length} users · {activeCount} active</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-4">
          <div className="w-9 h-9 bg-gradient-to-br from-sky-500 to-blue-600 rounded-xl flex items-center justify-center mb-2">
            <Users className="w-4 h-4 text-white" />
          </div>
          <p className="text-xl font-bold text-slate-900">{users.length}</p>
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Total Users</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-4">
          <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center mb-2">
            <UserCheck className="w-4 h-4 text-white" />
          </div>
          <p className="text-xl font-bold text-slate-900">{activeCount}</p>
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Active</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-4">
          <div className="w-9 h-9 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl flex items-center justify-center mb-2">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <p className="text-xl font-bold text-slate-900">{users.length - activeCount}</p>
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Inactive</p>
        </div>
      </div>

      {/* Table */}
      {users.length === 0 ? (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-12 text-center">
          <Users className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-500">No users found for this customer</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
          <div className="grid grid-cols-[2fr_2fr_1.2fr_1.2fr_0.8fr_0.8fr_auto] gap-4 px-4 py-2.5 bg-slate-50 border-b border-slate-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            <span>User</span>
            <span>Email</span>
            <span>Phone</span>
            <span>Role</span>
            <span>Status</span>
            <span>Created</span>
            <span className="w-16 text-right">Actions</span>
          </div>
          <div className="divide-y divide-slate-50">
            {users.map((user) => {
              const initials = `${user.firstName?.charAt(0) || ''}${user.lastName?.charAt(0) || ''}`
              return (
                <div key={user._id} className="grid grid-cols-[2fr_2fr_1.2fr_1.2fr_0.8fr_0.8fr_auto] gap-4 px-4 py-3 items-center hover:bg-slate-50/60 transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shrink-0 overflow-hidden">
                      {(user as any).profileImage ? (
                        <img src={(user as any).profileImage} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-[10px] font-bold text-white">{initials}</span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-slate-900 truncate">{user.firstName} {user.lastName}</p>
                  </div>
                  <p className="text-xs text-slate-500 truncate">{user.email}</p>
                  <p className="text-xs text-slate-500">{user.phone || '—'}</p>
                  <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md w-fit ${
                    user.role === 'central_admin' ? 'bg-indigo-50 text-indigo-700' : 'bg-violet-50 text-violet-700'
                  }`}>
                    <Shield className="w-2.5 h-2.5" />
                    {user.role === 'central_admin' ? 'Central Admin' : user.role === 'branch_admin' ? 'Branch Admin' : 'User'}
                  </span>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md w-fit ${
                    user.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
                  }`}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </span>
                  <p className="text-xs text-slate-400">{new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                  <div className="flex gap-1 w-16 justify-end">
                    <button onClick={() => handleEditOpen(user)} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors" title="Edit">
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteUserId(user._id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {users.length > 0 && (
        <p className="text-center text-xs text-slate-400">Showing {users.length} users</p>
      )}

      {/* CXO Logins Section */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <BarChart2 className="h-4 w-4 text-orange-500" />
          <h2 className="text-sm font-semibold text-slate-700">CXO Logins</h2>
          <span className="text-xs text-slate-400">({cxoLogins.length})</span>
        </div>
        {cxoLogins.length === 0 ? (
          <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-8 text-center">
            <BarChart2 className="w-8 h-8 text-slate-200 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-400">No CXO logins configured</p>
            <p className="text-xs text-slate-300 mt-1">Add CXO logins via the customer edit page → CXO Users step</p>
          </div>
        ) : (
          <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
            <div className="grid grid-cols-[2fr_2fr_1.5fr_auto] gap-4 px-4 py-2.5 bg-slate-50 border-b border-slate-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              <span>Email</span>
              <span>Label</span>
              <span>Dashboard</span>
              <span className="w-16 text-right">Actions</span>
            </div>
            <div className="divide-y divide-slate-50">
              {cxoLogins.map((login: any) => (
                <div key={login._id} className="grid grid-cols-[2fr_2fr_1.5fr_auto] gap-4 px-4 py-3 items-center hover:bg-slate-50/60 transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center shrink-0">
                      <BarChart2 className="w-4 h-4 text-white" />
                    </div>
                    <p className="text-sm font-semibold text-slate-900 truncate">{login.email}</p>
                  </div>
                  <div>
                    {login.label
                      ? <span className="inline-flex px-2 py-0.5 text-[10px] font-semibold rounded-md bg-orange-50 text-orange-700">{login.label}</span>
                      : <span className="text-xs text-slate-300">—</span>}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 w-fit">
                    <BarChart2 className="w-2.5 h-2.5" />
                    CXO
                  </span>
                  <div className="flex gap-1 w-16 justify-end">
                    <button onClick={() => { setEditingCxo(login); setCxoPassword('') }} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors" title="Edit">
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteCxoId(login._id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingUser && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-lg flex items-center justify-center overflow-hidden">
                  {(editingUser as any).profileImage ? (
                    <img src={(editingUser as any).profileImage} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-white text-xs font-bold">
                      {editingUser.firstName?.charAt(0)}{editingUser.lastName?.charAt(0)}
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">{editingUser.firstName} {editingUser.lastName}</p>
                  <p className="text-xs text-slate-400">{editingUser.email}</p>
                </div>
              </div>
              <button onClick={() => setEditingUser(null)} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              {/* Read-only info */}
              <div className="flex items-center gap-3 px-3 py-2.5 bg-slate-50 rounded-lg">
                <Shield className="w-4 h-4 text-slate-400 shrink-0" />
                <div>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wide">Role</p>
                  <p className="text-sm font-semibold text-slate-700 capitalize">
                    {editingUser.role?.replace('_', ' ')}
                  </p>
                </div>
                <div className="ml-auto">
                  <p className="text-[10px] text-slate-400 uppercase tracking-wide">Location</p>
                  <p className="text-sm font-semibold text-slate-700">
                    {(editingUser as any).branchId
                      ? ((editingUser as any).branchId.branchName || (editingUser as any).branchId.companyName)
                      : 'Headquarters'}
                  </p>
                </div>
              </div>

              {/* Editable fields */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">First Name</label>
                  <input value={editForm.firstName} onChange={e => setEditForm(f => ({ ...f, firstName: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Last Name</label>
                  <input value={editForm.lastName} onChange={e => setEditForm(f => ({ ...f, lastName: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Phone</label>
                <input type="tel" inputMode="numeric" maxLength={10} value={editForm.phone}
                  onChange={e => setEditForm(f => ({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
              </div>

              {/* Password */}
              {!editForm.changePassword ? (
                <div className="flex items-center justify-between px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-slate-700">Password</p>
                    <p className="text-xs text-slate-400">Already set</p>
                  </div>
                  <button type="button" onClick={() => setEditForm(f => ({ ...f, changePassword: true }))}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 border border-indigo-200 bg-white px-3 py-1.5 rounded-lg transition-colors">
                    Change Password
                  </button>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-slate-600">New Password</label>
                    <button type="button" onClick={() => setEditForm(f => ({ ...f, changePassword: false, password: '' }))}
                      className="text-xs text-slate-400 hover:text-slate-600">Cancel</button>
                  </div>
                  <input type="password" autoComplete="new-password" value={editForm.password}
                    onChange={e => setEditForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="Min 8 characters"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={() => setEditingUser(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-sm transition-colors">Cancel</button>
              <button onClick={handleSaveUser} disabled={saving}
                className="flex items-center gap-2 px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-lg text-sm transition-colors disabled:opacity-50">
                <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteUserId && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Delete User</h3>
                  <p className="text-xs text-slate-500">This action cannot be undone</p>
                </div>
              </div>
              <p className="text-sm text-slate-700 mb-6">Are you sure you want to delete this user? This will permanently remove them.</p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteUserId(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 rounded-xl text-sm transition-colors">Cancel</button>
                <button onClick={handleDelete}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-xl text-sm transition-colors">Delete User</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* CXO Edit Modal */}
      {editingCxo && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-gradient-to-br from-orange-400 to-amber-500 rounded-lg flex items-center justify-center">
                  <BarChart2 className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">{editingCxo.email}</p>
                  <p className="text-xs text-slate-400">{editingCxo.label || 'CXO Login'}</p>
                </div>
              </div>
              <button onClick={() => setEditingCxo(null)} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="px-3 py-2.5 bg-slate-50 rounded-lg">
                <p className="text-[10px] text-slate-400 uppercase tracking-wide mb-0.5">Email (read-only)</p>
                <p className="text-sm font-semibold text-slate-700">{editingCxo.email}</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">New Password <span className="text-slate-400 font-normal">(leave blank to keep existing)</span></label>
                <input type="password" autoComplete="new-password" value={cxoPassword}
                  onChange={e => setCxoPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={() => setEditingCxo(null)} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-sm transition-colors">Cancel</button>
              <button onClick={handleSaveCxo} disabled={savingCxo}
                className="flex items-center gap-2 px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-lg text-sm transition-colors disabled:opacity-50">
                <Save className="w-3.5 h-3.5" />{savingCxo ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CXO Delete Confirmation */}
      {deleteCxoId && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Remove CXO Login</h3>
                  <p className="text-xs text-slate-500">This action cannot be undone</p>
                </div>
              </div>
              <p className="text-sm text-slate-700 mb-6">This CXO login will no longer be able to access the dashboard.</p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteCxoId(null)} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 rounded-xl text-sm transition-colors">Cancel</button>
                <button onClick={handleDeleteCxo} className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-xl text-sm transition-colors">Remove</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
