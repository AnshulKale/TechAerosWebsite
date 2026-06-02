import asyncHandler from 'express-async-handler';
import User from '../models/userModel.js';
import Role from '../models/roleModel.js';

// ─── Canonical roles seeded by migration ──────────────────────────────────────
// These names are system-reserved and cannot be deleted.
const SYSTEM_ROLES = ['admin', 'member', 'seller', 'moderator'];

// Full permission registry — used by the frontend to render checkboxes.
export const ALL_PERMISSIONS = [
  { key: 'PURCHASE_PRODUCTS',    label: 'Purchase Products',    group: 'Marketplace',  description: 'Buy items from the marketplace' },
  { key: 'LEAVE_REVIEWS',        label: 'Leave Reviews',        group: 'Marketplace',  description: 'Post reviews on products' },
  { key: 'MANAGE_DASHBOARD',     label: 'Access Dashboard',     group: 'Seller',       description: 'View the seller dashboard' },
  { key: 'MANAGE_OWN_PRODUCTS',  label: 'Manage Own Products',  group: 'Seller',       description: 'Create, edit and delete own products' },
  { key: 'MANAGE_OWN_STORE',     label: 'Manage Own Store',     group: 'Seller',       description: 'Create and configure own store' },
  { key: 'MANAGE_REPORTS',       label: 'Manage Reports',       group: 'Moderation',   description: 'View and action user reports' },
  { key: 'MANAGE_USERS',         label: 'Manage Users',         group: 'Admin',        description: 'View user list and edit roles' },
  { key: 'MANAGE_ROLES',         label: 'Manage Roles',         group: 'Admin',        description: 'Create and modify roles & permissions' },
  { key: 'MANAGE_CATEGORIES',    label: 'Manage Categories',    group: 'Admin',        description: 'Add and edit product categories' },
  { key: 'MANAGE_ATTRIBUTES',    label: 'Manage Attributes',    group: 'Admin',        description: 'Define product attribute fields' },
];

// ─── 1. Get Users ─────────────────────────────────────────────────────────────
// GET /api/admin/users?search=&roleId=&page=1&limit=20
export const getUsers = asyncHandler(async (req, res) => {
  const { search, roleId, page = 1, limit = 20 } = req.query;
  const query = {};

  if (search?.trim()) {
    query.$or = [
      { username: { $regex: search.trim(), $options: 'i' } },
      { email:    { $regex: search.trim(), $options: 'i' } },
    ];
  }

  if (roleId) {
    // Match users who have this role in their roles array OR legacy role field
    query.$or = [
      ...(query.$or ?? []),
      { roles: roleId },
      { role: roleId },
    ];
    // If search was set too, we need AND instead of double $or
    if (search?.trim()) {
      const searchOr = [
        { username: { $regex: search.trim(), $options: 'i' } },
        { email:    { $regex: search.trim(), $options: 'i' } },
      ];
      delete query.$or;
      query.$and = [
        { $or: searchOr },
        { $or: [{ roles: roleId }, { role: roleId }] },
      ];
    }
  }

  const total = await User.countDocuments(query);
  const users = await User.find(query)
    .populate('role')
    .populate('roles')
    .select('username email role roles createdAt strikes isSuspendedUntil')
    .sort({ createdAt: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit));

  res.json({
    users,
    total,
    page:  Number(page),
    pages: Math.ceil(total / Number(limit)),
  });
});

// ─── 2. Set User Roles ────────────────────────────────────────────────────────
// PATCH /api/admin/users/:id/roles   { roleIds: [id, id, ...] }
export const setUserRoles = asyncHandler(async (req, res) => {
  const { roleIds } = req.body;
  if (!Array.isArray(roleIds)) {
    return res.status(400).json({ message: 'roleIds must be an array.' });
  }

  // Verify all provided IDs actually exist
  const found = await Role.find({ _id: { $in: roleIds } }).select('_id');
  if (found.length !== roleIds.length) {
    return res.status(400).json({ message: 'One or more role IDs are invalid.' });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { roles: roleIds },
    { new: true }
  ).populate('roles');

  if (!user) return res.status(404).json({ message: 'User not found.' });

  res.json({ roles: user.roles });
});

// ─── 3. Get All Roles ─────────────────────────────────────────────────────────
// GET /api/admin/roles
export const getRoles = asyncHandler(async (req, res) => {
  const roles = await Role.find().sort({ name: 1 });
  res.json(roles);
});

// ─── 4. Get Permission Registry ───────────────────────────────────────────────
// GET /api/admin/permissions
export const getPermissions = asyncHandler(async (req, res) => {
  res.json(ALL_PERMISSIONS);
});

// ─── 5. Create Role ───────────────────────────────────────────────────────────
// POST /api/admin/roles   { name, permissions: [] }
export const createRole = asyncHandler(async (req, res) => {
  const { name, permissions = [] } = req.body;
  if (!name?.trim()) return res.status(400).json({ message: 'Role name is required.' });

  const exists = await Role.findOne({ name: name.trim().toLowerCase() });
  if (exists) return res.status(400).json({ message: 'A role with that name already exists.' });

  const role = await Role.create({ name: name.trim().toLowerCase(), permissions });
  res.status(201).json(role);
});

// ─── 6. Update Role Permissions ───────────────────────────────────────────────
// PATCH /api/admin/roles/:id   { permissions: [] }   (name change also supported)
export const updateRole = asyncHandler(async (req, res) => {
  const role = await Role.findById(req.params.id);
  if (!role) return res.status(404).json({ message: 'Role not found.' });

  if (req.body.name !== undefined) {
    // Only non-system roles can be renamed
    if (SYSTEM_ROLES.includes(role.name)) {
      return res.status(400).json({ message: `Cannot rename the system role '${role.name}'.` });
    }
    role.name = req.body.name.trim().toLowerCase();
  }
  if (req.body.permissions !== undefined) {
    role.permissions = req.body.permissions;
  }

  await role.save();
  res.json(role);
});

// ─── 7. Delete Role ───────────────────────────────────────────────────────────
// DELETE /api/admin/roles/:id
export const deleteRole = asyncHandler(async (req, res) => {
  const role = await Role.findById(req.params.id);
  if (!role) return res.status(404).json({ message: 'Role not found.' });

  if (SYSTEM_ROLES.includes(role.name)) {
    return res.status(400).json({ message: `Cannot delete the system role '${role.name}'.` });
  }

  // Remove this role from every user who holds it
  await User.updateMany(
    { $or: [{ roles: role._id }, { role: role._id }] },
    { $pull: { roles: role._id }, $unset: { role: '' } }
  );

  await Role.deleteOne({ _id: role._id });
  res.json({ message: `Role '${role.name}' deleted.` });
});

// ─── 8. Migrate Roles (one-time) ─────────────────────────────────────────────
// POST /api/admin/migrate-roles
// Seeds canonical roles with correct permissions, renames old 'user' → 'member',
// and converts every user's single `role` field into a `roles` array.
export const migrateRoles = asyncHandler(async (req, res) => {
  const canonical = [
    {
      name: 'member',
      permissions: ['PURCHASE_PRODUCTS', 'LEAVE_REVIEWS'],
    },
    {
      name: 'seller',
      permissions: [
        'PURCHASE_PRODUCTS', 'LEAVE_REVIEWS',
        'MANAGE_OWN_PRODUCTS', 'MANAGE_OWN_STORE', 'MANAGE_DASHBOARD',
      ],
    },
    {
      name: 'moderator',
      permissions: ['MANAGE_REPORTS'],
    },
    {
      name: 'admin',
      permissions: [
        'MANAGE_REPORTS', 'MANAGE_USERS', 'MANAGE_ROLES',
        'MANAGE_CATEGORIES', 'MANAGE_ATTRIBUTES',
      ],
    },
  ];

  // Upsert each canonical role
  const roleMap = {};
  for (const r of canonical) {
    const role = await Role.findOneAndUpdate(
      { name: r.name },
      { $set: r },
      { upsert: true, new: true }
    );
    roleMap[r.name] = role._id;
  }

  const oldUserRole = await Role.findOne({ name: 'user' });
  const oldUserRoleId = oldUserRole ? String(oldUserRole._id) : null;

  // Process every user individually — avoids MongoDB conflicts from combining
  // $set + $pull on the same array field in one updateMany call.
  const allUsers = await User.find({}).select('role roles').lean();
  let migratedCount = 0;

  for (const u of allUsers) {
    // Build the authoritative roles list for this user:
    // Start from the existing roles[] array (if any), then fall back to the
    // legacy single `role` field so no user is left without a role.
    let existingIds = (u.roles ?? []).map(id => String(id));

    // Replace any occurrence of the old 'user' role id with 'member'
    if (oldUserRoleId) {
      existingIds = existingIds.map(id =>
        id === oldUserRoleId ? String(roleMap['member']) : id
      );
    }

    // If the array is still empty, promote the legacy `role` field
    if (existingIds.length === 0 && u.role) {
      const legacyId = String(u.role);
      existingIds = [legacyId === oldUserRoleId ? String(roleMap['member']) : legacyId];
    }

    // Last resort — assign member so no account ends up role-less
    if (existingIds.length === 0) {
      existingIds = [String(roleMap['member'])];
    }

    // Deduplicate
    const newIds = [...new Set(existingIds)];

    // Only write if something actually changed
    const before = (u.roles ?? []).map(id => String(id)).sort().join(',');
    const after  = [...newIds].sort().join(',');
    if (before !== after) {
      await User.findByIdAndUpdate(u._id, { roles: newIds });
      migratedCount++;
    }
  }

  // Remove the obsolete 'user' role document now that all users are migrated
  if (oldUserRole) {
    await Role.deleteOne({ _id: oldUserRole._id });
  }

  res.json({
    message: 'Migration complete.',
    rolesSeeded: Object.keys(roleMap),
    usersConverted: migratedCount,
  });
});
