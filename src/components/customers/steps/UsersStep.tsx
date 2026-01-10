import { useState, useEffect } from 'react'
import { Plus, Trash2, User } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const userSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['central_admin', 'branch_admin']),
  locationAccess: z.array(z.string()).optional(),
})

type UserFormData = z.infer<typeof userSchema>

interface UsersStepProps {
  data: any
  onUpdate: (data: any, key: string) => void
}

export default function UsersStep({ data, onUpdate }: UsersStepProps) {
  const [users, setUsers] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingIndex, setEditingIndex] = useState(-1)

  useEffect(() => {
    if (data.users && data.users.length > 0) {
      // Map existing users to the expected format
      const mappedUsers = data.users.map(user => ({
        _id: user._id,
        firstName: user.firstName || user.name?.split(' ')[0] || '',
        lastName: user.lastName || user.name?.split(' ').slice(1).join(' ') || '',
        email: user.email,
        password: '', // Don't show existing password
        role: user.role,
        locationAccess: user.locationAccess || user.branchIds?.map(id => ({ locationName: id, permissions: [] })) || []
      }))
      setUsers(mappedUsers)
    }
  }, [data.users])

  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm<UserFormData>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      role: 'branch_admin',
      locationAccess: []
    }
  })

  const locations = data.locations || []

  useEffect(() => {
    onUpdate(users, 'users')
  }, [users, onUpdate])

  const handleAddUser = (formData: UserFormData) => {
    const newUser = {
      ...formData,
      locationAccess: formData.locationAccess.map(locationName => ({
        locationName,
        permissions: formData.role === 'central_admin' ? ['view', 'order', 'approve'] : ['view', 'order']
      }))
    }

    if (editingIndex >= 0) {
      const updated = [...users]
      updated[editingIndex] = newUser
      setUsers(updated)
      setEditingIndex(-1)
    } else {
      setUsers([...users, newUser])
    }

    reset()
    setShowForm(false)
  }

  const handleEdit = (index: number) => {
    const user = users[index]
    reset({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      password: user.password,
      role: user.role,
      locationAccess: user.locationAccess.map(la => la.locationName)
    })
    setEditingIndex(index)
    setShowForm(true)
  }

  const handleDelete = (index: number) => {
    setUsers(users.filter((_, i) => i !== index))
  }

  const handleLocationChange = (locationName: string, checked: boolean) => {
    const currentAccess = watch('locationAccess') || []
    if (checked) {
      setValue('locationAccess', [...currentAccess, locationName])
    } else {
      setValue('locationAccess', currentAccess.filter(name => name !== locationName))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">User Creation</h2>
        <p className="text-gray-600 mb-6">Create user accounts for different locations and roles</p>
      </div>

      {/* Existing Users */}
      {users.length > 0 && (
        <div className="space-y-4">
          {users.map((user, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-4">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <User className="h-4 w-4 text-gray-500" />
                    <h3 className="font-medium text-gray-900">{user.firstName} {user.lastName}</h3>
                    <span className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-full capitalize">
                      {user.role.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{user.email}</p>
                  <p className="text-sm text-gray-600 mt-1">
                    Access: {user.locationAccess.map(la => la.locationName).join(', ')}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(index)}
                    className="text-primary-600 hover:text-primary-800 text-sm"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(index)}
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add User Form */}
      {showForm ? (
        <div className="border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            {editingIndex >= 0 ? 'Edit User' : 'Add New User'}
          </h3>
          <form onSubmit={handleSubmit(handleAddUser)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
                <input
                  {...register('firstName')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="John"
                />
                {errors.firstName && <p className="text-sm text-red-600 mt-1">{errors.firstName.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
                <input
                  {...register('lastName')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Doe"
                />
                {errors.lastName && <p className="text-sm text-red-600 mt-1">{errors.lastName.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                <input
                  {...register('email')}
                  type="email"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="john@company.com"
                />
                {errors.email && <p className="text-sm text-red-600 mt-1">{errors.email.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
                <input
                  {...register('password')}
                  type="password"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Min 8 characters"
                />
                {errors.password && <p className="text-sm text-red-600 mt-1">{errors.password.message}</p>}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Role *</label>
              <select
                {...register('role')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="central_admin">Central Admin - Full access, approve orders, all permissions</option>
                <option value="branch_admin">Branch Admin - View and buy products, see invoices and status</option>
              </select>
              {errors.role && <p className="text-sm text-red-600 mt-1">{errors.role.message}</p>}
            </div>

            {locations.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Location Access</label>
                <div className="space-y-2">
                  {locations.map((location, index) => (
                    <label key={index} className="flex items-center">
                      <input
                        type="checkbox"
                        onChange={(e) => handleLocationChange(location.name, e.target.checked)}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">
                        {location.name} ({location.type})
                      </span>
                    </label>
                  ))}
                </div>
                {errors.locationAccess && <p className="text-sm text-red-600 mt-1">{errors.locationAccess.message}</p>}
              </div>
            )}

            <div className="flex gap-3">
              <button type="submit" className="btn-primary">
                {editingIndex >= 0 ? 'Update User' : 'Add User'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false)
                  setEditingIndex(-1)
                  reset()
                }}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-primary-300 hover:text-primary-600 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add User
        </button>
      )}
    </div>
  )
}