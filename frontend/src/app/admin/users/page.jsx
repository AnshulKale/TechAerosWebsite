'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import DashboardSkeleton from '@/components/skeletons/DashboardSkeleton';

export default function AdminUsersPage() {
    const [users, setUsers] = useState([]);
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [usersRes, rolesRes] = await Promise.all([
                    api.get('/admin/users'),
                    api.get('/admin/roles')
                ]);
                setUsers(usersRes.data);
                setRoles(rolesRes.data);
            } catch (error) {
                toast.error("Failed to fetch data. You may not have permission.");
                console.error("Fetch admin data error:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const handleRoleChange = async (userId, newRoleId) => {
        try {
            const res = await api.put(`/admin/users/${userId}/role`, { roleId: newRoleId });
            // Update the user's role in the local state to reflect the change immediately
            setUsers(users.map(user => user._id === userId ? { ...user, role: res.data.role } : user));
            toast.success("User role updated successfully.");
        } catch (error) {
            toast.error("Failed to update role.");
            console.error("Update role error:", error);
        }
    };

    if (loading) return <DashboardSkeleton />;

    return (
        <Card>
            <CardHeader>
                <CardTitle>User Management</CardTitle>
                <CardDescription>Assign roles to users on the platform.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Username</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Current Role</TableHead>
                            <TableHead>Change Role</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {users.map((user) => (
                            <TableRow key={user._id}>
                                <TableCell className="font-medium">{user.username}</TableCell>
                                <TableCell>{user.email}</TableCell>
                                <TableCell>{user.role?.name}</TableCell>
                                <TableCell>
                                    <Select
                                        defaultValue={user.role?._id}
                                        onValueChange={(newRoleId) => handleRoleChange(user._id, newRoleId)}
                                    >
                                        <SelectTrigger className="w-[180px]">
                                            <SelectValue placeholder="Select a role" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {roles.map((role) => (
                                                <SelectItem key={role._id} value={role._id}>
                                                    {role.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}