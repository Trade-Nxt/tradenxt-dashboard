import { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react'
import { Plus, Trash2, Pencil, BarChart2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const baseSchema = z.object({
  email: z.string().email('Invalid email'),
  label: z.string().optional(),
  password: z.string().optional(),
})

const newEntrySchema = baseSchema.extend({
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

type CxoFormData = z.infer<typeof baseSchema>

interface CxoUsersStepProps {
  data: any
  onUpdate: (data: any, key: string) => void
}

export interface CxoUsersStepHandle {
  tryAutoSave: () => Promise<boolean>
}

const CxoUsersStep = forwardRef<CxoUsersStepHandle, CxoUsersStepProps>(({ data, onUpdate }, ref) => {
  const isMainAdmin = data.companyDetails?.customerType !== 'branch'
  const dashboardLabel = isMainAdmin ? 'CXO Client Dashboard' : 'CXO Customer Dashboard'

  const [logins, setLogins] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)
  const [editingIndex, setEditingIndex] = useState(-1)
  const [showChangePassword, setShowChangePassword] = useState(false)
  const editingIndexRef = useRef(-1)
  const initialized = useRef(false)

  useEffect(() => {
    if (!initialized.current && data.cxoLogins?.length > 0) {
      initialized.current = true
      setLogins(data.cxoLogins)
    }
  }, [])

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<CxoFormData>({
    resolver: (values, ctx, opts) => {
      const schema = editingIndexRef.current >= 0 ? baseSchema : newEntrySchema
      return zodResolver(schema)(values, ctx, opts)
    },
    defaultValues: { email: '', label: '', password: '' }
  })

  const updateLogins = (next: any[]) => {
    setLogins(next)
    onUpdate(next, 'cxoLogins')
  }

  const handleAdd = (formData: CxoFormData) => {
    const existing = editingIndex >= 0 ? logins[editingIndex] : null
    const entry = {
      ...(existing?._id ? { _id: existing._id } : {}),
      ...(existing?.passwordHash ? { passwordHash: existing.passwordHash } : {}),
      email: formData.email.trim().toLowerCase(),
      label: formData.label?.trim() || '',
      ...(formData.password?.trim() ? { password: formData.password } : {}),
    }
    if (editingIndex >= 0) {
      const updated = [...logins]
      updated[editingIndex] = entry
      updateLogins(updated)
      setEditingIndex(-1)
      editingIndexRef.current = -1
      setShowChangePassword(false)
    } else {
      updateLogins([...logins, entry])
    }
    reset({ email: '', label: '', password: '' })
    setShowForm(false)
  }

  useImperativeHandle(ref, () => ({
    tryAutoSave: () => new Promise<boolean>((resolve) => {
      if (!showForm) { resolve(true); return }
      handleSubmit(
        (formData) => { handleAdd(formData); resolve(true) },
        () => resolve(false)
      )()
    })
  }))

  const handleEdit = (index: number) => {
    const l = logins[index]
    editingIndexRef.current = index
    setShowChangePassword(false)
    reset({ email: l.email, label: l.label || '', password: '' })
    setEditingIndex(index)
    setShowForm(true)
  }

  const handleDelete = (index: number) => updateLogins(logins.filter((_, i) => i !== index))

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">CXO Users</h2>
        <p className="text-sm text-gray-500">
          Each login added here will have access to the <strong>{dashboardLabel}</strong>.
          Multiple logins can be created for the same {isMainAdmin ? 'HQ' : 'branch'}.
        </p>
      </div>

      <div className="flex items-start gap-2 px-4 py-2.5 bg-orange-50 border border-orange-200 rounded-lg">
        <BarChart2 className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
        <span className="text-sm text-orange-800">
          {isMainAdmin
            ? 'HQ logins open the CXO Client Dashboard — a read-only company-wide analytics view.'
            : 'Branch logins open the CXO Customer Dashboard — a read-only branch-level analytics view.'}
        </span>
      </div>

      {logins.length > 0 && (
        <div className="space-y-3">
          {logins.map((login, index) => (
            <div key={index} className="flex items-center justify-between border border-gray-200 rounded-xl px-4 py-3 bg-white">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-50 rounded-full">
                  <BarChart2 className="h-4 w-4 text-orange-600" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 text-sm">{login.email}</span>
                    {login.label && (
                      <span className="px-2 py-0.5 text-xs rounded-full font-medium bg-orange-100 text-orange-700">
                        {login.label}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {login.password ? 'Password set (new)' : login.passwordHash ? 'Password set' : 'No password set'}
                    {' · '}{dashboardLabel}
                  </p>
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
            {editingIndex >= 0 ? 'Edit CXO Login' : 'Add CXO Login'}
          </h3>
          <form onSubmit={handleSubmit(handleAdd)} className="space-y-4" autoComplete="off">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                <input {...register('email')} type="email" autoComplete="off"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                  placeholder="cxo@company.com" />
                {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Label <span className="text-gray-400 font-normal">(optional)</span></label>
                <input {...register('label')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                  placeholder="e.g. CFO, MD, Finance Head" />
              </div>
            </div>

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
                    <button type="button" onClick={() => { setShowChangePassword(false); setValue('password', '') }}
                      className="text-xs text-gray-400 hover:text-gray-600">Cancel change</button>
                  )}
                </div>
                <input {...register('password')} type="password" autoComplete="new-password"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                  placeholder="Min 8 characters" />
                {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <button type="submit" className="btn-primary text-sm">
                {editingIndex >= 0 ? 'Update Login' : 'Add Login'}
              </button>
              <button type="button" onClick={() => {
                setShowForm(false); setEditingIndex(-1); editingIndexRef.current = -1
                setShowChangePassword(false); reset()
              }} className="btn-secondary text-sm">
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : (
        <button
          onClick={() => { setShowForm(true); setEditingIndex(-1); editingIndexRef.current = -1; reset({ email: '', label: '', password: '' }) }}
          className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 hover:border-primary-400 hover:text-primary-600 hover:bg-primary-50 transition-colors w-full justify-center text-sm font-medium"
        >
          <Plus className="h-4 w-4" />
          Add CXO Login
        </button>
      )}
    </div>
  )
})

CxoUsersStep.displayName = 'CxoUsersStep'
export default CxoUsersStep
