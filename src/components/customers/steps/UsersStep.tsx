import { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react'
import { Plus, Trash2, User, Pencil, Building2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const baseSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().length(10, 'Phone must be exactly 10 digits'),
  password: z.string().optional(),
  role: z.enum(['central_admin', 'branch_admin']),
})

const newUserSchema = baseSchema.extend({
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

type UserFormData = z.infer<typeof baseSchema>

interface UsersStepProps {
  data: any
  onUpdate: (data: any, key: string) => void
}

export interface UsersStepHandle {
  tryAutoSave: () => Promise<boolean>
}

const UsersStep = forwardRef<UsersStepHandle, UsersStepProps>(({ data, onUpdate }, ref) => {
  const isHQ = data.companyDetails?.customerType !== 'branch'
  const companyName = data.companyDetails?.companyName?.trim() || ''
  const [users, setUsers] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)
  const [editingIndex, setEditingIndex] = useState(-1)
  const initialized = useRef(false)

  useEffect(() => {
    if (!initialized.current && data.users?.length > 0) {
      initialized.current = true
      setUsers(data.users)
    }
  }, [])

  const [showChangePassword, setShowChangePassword] = useState(false)

  const editingIndexRef = useRef(-1)
  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<UserFormData>({
    resolver: (values, ctx, opts) => {
      const schema = editingIndexRef.current >= 0 ? baseSchema : newUserSchema
      return zodResolver(schema)(values, ctx, opts)
    },
    defaultValues: { role: isHQ ? 'central_admin' : 'branch_admin', phone: '' }
  })

  const rawLocationName = data.locations?.[0]?.name || ''
  const suffix = isHQ ? 'Headquarters' : 'Branch'
  // If stored name has no HQ/Branch suffix and we have a company name, build the full name
  const locationName = rawLocationName && companyName && !rawLocationName.toLowerCase().includes('headquarter') && !rawLocationName.toLowerCase().includes('branch')
    ? `${rawLocationName} ${suffix}`
    : rawLocationName

  const updateUsers = (newUsers: any[]) => {
    setUsers(newUsers)
    onUpdate(newUsers, 'users')
  }

  const handleAddUser = (formData: UserFormData) => {
    const existing = editingIndex >= 0 ? users[editingIndex] : null
    const newUser = {
      ...formData,
      password: (formData.password?.trim()) ? formData.password : existing?.password,
      locationAccess: locationName
        ? [{ locationName, permissions: formData.role === 'central_admin' ? ['view', 'order', 'approve'] : ['view', 'order'] }]
        : []
    }
    if (editingIndex >= 0) {
      const updated = [...users]
      updated[editingIndex] = newUser
      updateUsers(updated)
      setEditingIndex(-1)
      editingIndexRef.current = -1
      setShowChangePassword(false)
    } else {
      updateUsers([...users, newUser])
    }
    reset({ role: isHQ ? 'central_admin' : 'branch_admin', phone: '' })
    setShowForm(false)
  }

  useImperativeHandle(ref, () => ({
    tryAutoSave: () => new Promise<boolean>((resolve) => {
      if (!showForm) { resolve(true); return }
      handleSubmit(
        (formData) => { handleAddUser(formData); resolve(true) },
        () => resolve(false)
      )()
    })
  }))

  const handleEdit = (index: number) => {
    const u = users[index]
    editingIndexRef.current = index
    setShowChangePassword(false)
    reset({ firstName: u.firstName, lastName: u.lastName, email: u.email, phone: u.phone || '', password: '', role: u.role })
    setEditingIndex(index)
    setShowForm(true)
  }

  const handleDelete = (index: number) => updateUsers(users.filter((_, i) => i !== index))

  const contextLabel = isHQ
    ? 'Users created here will have access to the Headquarters location.'
    : 'Users created here will have access to this Branch location only.'

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">User Creation</h2>
        <p className="text-sm text-gray-500">{contextLabel}</p>
      </div>

      {locationName && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 border border-blue-200 rounded-lg">
          <Building2 className="h-4 w-4 text-blue-600 shrink-0" />
          <span className="text-sm text-blue-800">
            All users will be granted access to: <strong>{locationName}</strong>
          </span>
        </div>
      )}

      {users.length > 0 && (
        <div className="space-y-3">
          {users.map((user, index) => (
            <div key={index} className="flex items-center justify-between border border-gray-200 rounded-xl px-4 py-3 bg-white">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-100 rounded-full">
                  <User className="h-4 w-4 text-gray-600" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 text-sm">{user.firstName} {user.lastName}</span>
                    <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${
                      user.role === 'central_admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {user.role === 'central_admin' ? 'Central Admin' : 'Branch Admin'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{user.email}{user.phone ? ` · ${user.phone}` : ''}</p>
                  {locationName && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      Location access: {locationName}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex gap-1">
                <button onClick={() => handleEdit(index)} className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors">
                  <Pencil className="h-4 w-4" />
                </button>
                <button onClick={() => handleDelete(index)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm ? (
        <div className="border border-gray-200 rounded-xl p-6 bg-white shadow-sm">
          <h3 className="text-base font-semibold text-gray-900 mb-4">
            {editingIndex >= 0 ? 'Edit User' : 'Add New User'}
          </h3>
          <form onSubmit={handleSubmit(handleAddUser)} className="space-y-4" autoComplete="off">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
                <input {...register('firstName')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm" placeholder="John" />
                {errors.firstName && <p className="text-xs text-red-600 mt-1">{errors.firstName.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
                <input {...register('lastName')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm" placeholder="Doe" />
                {errors.lastName && <p className="text-xs text-red-600 mt-1">{errors.lastName.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                <input {...register('email')} type="email" autoComplete="off" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm" placeholder="john@company.com" />
                {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
                <input {...register('phone')} type="tel" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm" placeholder="10-digit number"
                  onChange={e => setValue('phone', e.target.value.replace(/\D/g, '').slice(0, 10), { shouldValidate: true })} />
                {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>}
              </div>
            </div>

            {/* Password — show toggle for existing users, plain field for new */}
            {editingIndex >= 0 && !showChangePassword ? (
              <div className="flex items-center justify-between px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-gray-700">Password</p>
                  <p className="text-xs text-gray-400">Already set</p>
                </div>
                <button type="button" onClick={() => setShowChangePassword(true)}
                  className="text-xs font-semibold text-primary-600 hover:text-primary-800 border border-primary-200 hover:border-primary-400 bg-white px-3 py-1.5 rounded-lg transition-colors">
                  Change Password
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium text-gray-700">
                    {editingIndex >= 0 ? 'New Password' : 'Password *'}
                  </label>
                  {editingIndex >= 0 && (
                    <button type="button" onClick={() => { setShowChangePassword(false); reset({ ...{}, password: '' }) }}
                      className="text-xs text-gray-400 hover:text-gray-600">
                      Cancel change
                    </button>
                  )}
                </div>
                <input {...register('password')} type="password" autoComplete="new-password"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                  placeholder="Min 8 characters" />
                {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Role *</label>
              <select {...register('role')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm">
                {isHQ && <option value="central_admin">Central Admin — Full access, can approve orders</option>}
                <option value="branch_admin">Branch Admin — View and place orders</option>
              </select>
            </div>

            {locationName && (
              <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg">
                <p className="text-xs text-gray-600">
                  <span className="font-medium">Location access (auto-assigned):</span> {locationName}
                </p>
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <button type="submit" className="btn-primary text-sm">
                {editingIndex >= 0 ? 'Update User' : 'Add User'}
              </button>
      <button type="button" onClick={() => { setShowForm(false); setEditingIndex(-1); editingIndexRef.current = -1; setShowChangePassword(false); reset() }} className="btn-secondary text-sm">
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 hover:border-primary-400 hover:text-primary-600 hover:bg-primary-50 transition-colors w-full justify-center text-sm font-medium"
        >
          <Plus className="h-4 w-4" />
          Add User
        </button>
      )}
    </div>
  )
})

UsersStep.displayName = 'UsersStep'
export default UsersStep
