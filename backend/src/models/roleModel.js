import mongoose from 'mongoose';

const roleSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true, // e.g., 'admin', 'moderator', 'creator'
    },
    permissions: [{
        type: String, // e.g., 'MANAGE_REPORTS', 'MANAGE_ROLES'
    }],
});

const Role = mongoose.model('Role', roleSchema);
export default Role;