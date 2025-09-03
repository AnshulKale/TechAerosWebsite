import mongoose from 'mongoose';

const roleSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    enum: ['user', 'creator', 'moderator', 'admin'], // The roles you want to have
  },
  permissions: {
    type: [String],
    required: true,
    // Define all possible actions in your application
    enum: [
      'access_creator_dashboard',
      'access_admin_dashboard',
      'view_all_users',
      'assign_user_roles',
      'view_reports',
      'delete_any_product',
      // Add more granular permissions as your app grows
    ],
  },
});

const Role = mongoose.model('Role', roleSchema);
export default Role;