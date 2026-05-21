import asyncHandler from 'express-async-handler';
import User from '../models/userModel.js';
import Role from '../models/roleModel.js'; // We need the Role model
import mongoose from 'mongoose';

/**
 * 1. GetAllUsers —
 * !Route: GET /api/admin/users
 * @desc Returns every user document with role populated. Password is excluded.
 * @access Private — Admin only
 */
export const getAllUsers = asyncHandler(async (req, res) => {
    // Populate the role details for each user
    const users = await User.find({}).populate('role').select('-password');
    res.json(users);
});

/**
 * 2. UpdateUserRole —
 * !Route: PUT /api/admin/users/:id/role
 * @desc Assigns a new role to a user. Validates both the user ID and role ID
 * are valid ObjectIds, verifies the role exists, then saves the updated user.
 * @access Private — Admin only
 */
export const updateUserRole = asyncHandler(async (req, res) => {
    const { roleId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id) || !mongoose.Types.ObjectId.isValid(roleId)) {
        res.status(400);
        throw new Error('Invalid user or role ID');
    }

    const role = await Role.findById(roleId);
    if (!role) {
        res.status(404);
        throw new Error('Role not found');
    }

    const user = await User.findById(req.params.id);
    if (user) {
        user.role = roleId;
        const updatedUser = await user.save();
        res.json({
            _id: updatedUser._id,
            username: updatedUser.username,
            email: updatedUser.email,
            role: role, // Send back the populated role
        });
    } else {
        res.status(404);
        throw new Error('User not found');
    }
});

/**
 * 3. GetAllRoles —
 * !Route: GET /api/admin/roles
 * @desc Returns every role document. Used in the admin panel to populate
 * the role selector when changing a user's role.
 * @access Private — Admin only
 */
export const getAllRoles = asyncHandler(async (req, res) => {
    const roles = await Role.find({});
    res.json(roles);
});