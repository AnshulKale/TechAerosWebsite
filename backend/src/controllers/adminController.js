import asyncHandler from 'express-async-handler';
import User from '../models/userModel.js';
import Role from '../models/roleModel.js'; // We need the Role model
import mongoose from 'mongoose';

/**
 * @desc    Get all users (Admin only)
 * @route   GET /api/admin/users
 * @access  Private/Admin
 */
export const getAllUsers = asyncHandler(async (req, res) => {
    // Populate the role details for each user
    const users = await User.find({}).populate('role').select('-password');
    res.json(users);
});

/**
 * @desc    Update a user's role (Admin only)
 * @route   PUT /api/admin/users/:id/role
 * @access  Private/Admin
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
 * @desc    Get all available roles (Admin only)
 * @route   GET /api/admin/roles
 * @access  Private/Admin
 */
export const getAllRoles = asyncHandler(async (req, res) => {
    const roles = await Role.find({});
    res.json(roles);
});