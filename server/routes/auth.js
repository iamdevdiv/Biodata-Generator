import express from 'express'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import { requireAuth } from '../middleware/auth.js'
import { isLoginBlocked, recordLoginFailure, clearLoginFailures } from '../utils/loginLimit.js'

const router = express.Router()

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' })
    }

    const account = String(email).toLowerCase()
    if (isLoginBlocked(req, account)) {
      return res.status(429).json({ error: 'Too many failed attempts. Try again in 15 minutes.' })
    }

    const user = await User.findOne({ email: account })
    if (!user || !user.isActive) {
      recordLoginFailure(req, account)
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    const match = await user.comparePassword(password)
    if (!match) {
      recordLoginFailure(req, account)
      return res.status(401).json({ error: 'Invalid credentials' })
    }
    clearLoginFailures(req, account)

    user.lastLogin = new Date()
    await user.save()

    const expiresIn = rememberMe ? '30d' : '1d'
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn }
    )

    res.json({ token, user: user.toSafeObject(), rememberMe: Boolean(rememberMe) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user })
})

// POST /api/auth/logout (client just discards token, but we can log it)
router.post('/logout', requireAuth, (_req, res) => {
  res.json({ message: 'Logged out' })
})

// POST /api/auth/change-password — change own password (any authenticated admin)
router.post('/change-password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required.' })
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' })
    }

    const user = await User.findById(req.user._id)
    if (!user) return res.status(404).json({ error: 'User not found.' })

    const isMatch = await user.comparePassword(currentPassword)
    if (!isMatch) {
      return res.status(400).json({ error: 'Current password is incorrect.' })
    }

    user.password = newPassword
    await user.save()

    res.json({ message: 'Password changed successfully.' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/auth/users — create admin (superadmin only)
router.post('/users', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Super admin only' })
    }
    const { name, email, password, role } = req.body
    const exists = await User.findOne({ email: email.toLowerCase() })
    if (exists) return res.status(409).json({ error: 'Email already exists' })

    const user = await User.create({ name, email, password, role: role || 'admin' })
    res.status(201).json({ user: user.toSafeObject() })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/auth/users — list admins (superadmin only)
router.get('/users', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Super admin only' })
    }
    const users = await User.find({}).select('-password').sort({ createdAt: -1 })
    res.json({ users })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// PATCH /api/auth/users/:id — update user details, role, status, and password (superadmin only)
router.patch('/users/:id', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Super admin only' })
    }
    const { role, isActive, name, email, password } = req.body

    const targetUser = await User.findById(req.params.id)
    if (!targetUser) return res.status(404).json({ error: 'User not found' })

    // Check email uniqueness if changing email
    if (email && email.trim().toLowerCase() !== targetUser.email.toLowerCase()) {
      const emailConflict = await User.findOne({ email: email.trim().toLowerCase(), _id: { $ne: targetUser._id } })
      if (emailConflict) {
        return res.status(409).json({ error: 'Email address is already in use by another user.' })
      }
      targetUser.email = email.trim().toLowerCase()
    }

    if (name && name.trim()) {
      targetUser.name = name.trim()
    }

    // Safeguard: Prevent disabling own account or the last remaining superadmin
    if (isActive !== undefined) {
      if (isActive === false) {
        if (req.params.id === req.user._id.toString()) {
          return res.status(400).json({ error: 'You cannot disable your own administrator account.' })
        }
        if (targetUser.role === 'superadmin') {
          const activeSuperAdmins = await User.countDocuments({ role: 'superadmin', isActive: true })
          if (activeSuperAdmins <= 1) {
            return res.status(400).json({ error: 'Cannot disable the only remaining active super administrator.' })
          }
        }
      }
      targetUser.isActive = isActive
    }

    if (role && role !== targetUser.role) {
      if (targetUser.role === 'superadmin' && role !== 'superadmin') {
        const activeSuperAdmins = await User.countDocuments({ role: 'superadmin', isActive: true })
        if (activeSuperAdmins <= 1) {
          return res.status(400).json({ error: 'Cannot demote the only remaining active super administrator.' })
        }
      }
      targetUser.role = role
    }

    if (password && password.trim()) {
      if (password.trim().length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters long.' })
      }
      targetUser.password = password.trim()
    }

    await targetUser.save()
    res.json({ user: targetUser.toSafeObject() })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// DELETE /api/auth/users/:id — delete admin (superadmin only)
router.delete('/users/:id', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Super admin only' })
    }
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ error: 'You cannot delete your own administrator account.' })
    }
    const targetUser = await User.findById(req.params.id)
    if (!targetUser) return res.status(404).json({ error: 'User not found' })

    if (targetUser.role === 'superadmin') {
      const activeSuperAdmins = await User.countDocuments({ role: 'superadmin' })
      if (activeSuperAdmins <= 1) {
        return res.status(400).json({ error: 'Cannot delete the only remaining super administrator.' })
      }
    }

    await User.findByIdAndDelete(req.params.id)
    res.json({ message: 'Administrator deleted successfully' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/auth/users/:id/reset-password (superadmin only)
router.post('/users/:id/reset-password', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Super admin only' })
    }
    const { password } = req.body
    if (!password || password.trim().length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' })
    }
    const user = await User.findById(req.params.id)
    if (!user) return res.status(404).json({ error: 'User not found' })
    user.password = password.trim()
    await user.save()
    res.json({ message: 'Password updated' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
