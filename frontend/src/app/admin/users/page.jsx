'use client';

import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { toast } from 'sonner';
import { Search, Plus, Trash2, Save, ChevronLeft, ChevronRight, RefreshCw, ShieldAlert } from 'lucide-react';

import { Button }       from '@/components/ui/button';
import { Input }        from '@/components/ui/input';
import { Badge }        from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

// ─── Permission groups (mirrors backend ALL_PERMISSIONS) ─────────────────────
const PERMISSION_GROUPS = {
  Marketplace: [
    { key: 'PURCHASE_PRODUCTS', label: 'Purchase Products', description: 'Buy items from the marketplace' },
    { key: 'LEAVE_REVIEWS',     label: 'Leave Reviews',     description: 'Post reviews on products' },
  ],
  Seller: [
    { key: 'MANAGE_DASHBOARD',    label: 'Access Dashboard',   description: 'View the seller dashboard' },
    { key: 'MANAGE_OWN_PRODUCTS', label: 'Manage Products',    description: 'Create, edit and delete own products' },
    { key: 'MANAGE_OWN_STORE',    label: 'Manage Store',       description: 'Create and configure own store' },
  ],
  Moderation: [
    { key: 'MANAGE_REPORTS', label: 'Manage Reports', description: 'View and action user reports' },
  ],
  Admin: [
    { key: 'MANAGE_USERS',      label: 'Manage Users',      description: 'View user list and edit roles' },
    { key: 'MANAGE_ROLES',      label: 'Manage Roles',      description: 'Create and modify roles & permissions' },
    { key: 'MANAGE_CATEGORIES', label: 'Manage Categories', description: 'Add and edit product categories' },
    { key: 'MANAGE_ATTRIBUTES', label: 'Manage Attributes', description: 'Define product attribute fields' },
  ],
};

const ROLE_COLORS = {
  admin:     'bg-red-500/10    text-red-400    border-red-500/20',
  moderator: 'bg-amber-500/10  text-amber-400  border-amber-500/20',
  seller:    'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  member:    'bg-blue-500/10   text-blue-400   border-blue-500/20',
};
const roleColor = (name) => ROLE_COLORS[name] ?? 'bg-gray-500/10 text-gray-400 border-gray-500/20';

const SYSTEM_ROLES = ['admin', 'member', 'seller', 'moderator'];

// ─── Skeletons ────────────────────────────────────────────────────────────────
function TableRowSkeleton() {
  return Array.from({ length: 6 }).map((_, i) => (
    <TableRow key={i}>
      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
      <TableCell><Skeleton className="h-5 w-36 rounded-full" /></TableCell>
      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
      <TableCell><Skeleton className="h-8 w-24 rounded-md" /></TableCell>
    </TableRow>
  ));
}

// ─── Role Badge ───────────────────────────────────────────────────────────────
function RoleBadge({ name }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${roleColor(name)}`}>
      {name}
    </span>
  );
}

// ─── Edit Roles Dialog ────────────────────────────────────────────────────────
function EditRolesDialog({ user, roles, open, onClose, onSaved }) {
  const [selected, setSelected] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) setSelected((user.roles ?? []).map(r => r._id));
  }, [user]);

  const toggle = (id) =>
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.patch(`/admin/users/${user._id}/roles`, { roleIds: selected });
      onSaved(user._id, data.roles);
      toast.success('Roles updated.');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Failed to update roles.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Edit roles — {user?.username}</DialogTitle>
          <DialogDescription>Select all roles this user should have.</DialogDescription>
        </DialogHeader>

        <div className="space-y-2 py-2 max-h-72 overflow-y-auto">
          {roles.map(role => (
            <label
              key={role._id}
              className="flex items-center gap-3 rounded-md border px-3 py-2.5 cursor-pointer hover:bg-muted/50 transition-colors"
            >
              <Checkbox
                checked={selected.includes(role._id)}
                onCheckedChange={() => toggle(role._id)}
              />
              <div className="flex-1 min-w-0">
                <RoleBadge name={role.name} />
                <p className="text-xs text-muted-foreground mt-0.5">
                  {role.permissions?.length ?? 0} permission{role.permissions?.length !== 1 ? 's' : ''}
                </p>
              </div>
            </label>
          ))}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Users Tab ────────────────────────────────────────────────────────────────
function UsersTab({ roles }) {
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [page,    setPage]    = useState(1);
  const [total,   setTotal]   = useState(0);
  const [pages,   setPages]   = useState(1);

  const [editUser, setEditUser] = useState(null);

  const LIMIT = 20;

  const fetchUsers = useCallback(async (p = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: p, limit: LIMIT });
      if (search.trim())  params.set('search', search.trim());
      if (filterRole)     params.set('roleId', filterRole);
      const { data } = await api.get(`/admin/users?${params}`);
      setUsers(data.users);
      setTotal(data.total);
      setPages(data.pages);
      setPage(data.page);
    } catch {
      toast.error('Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [search, filterRole, page]);

  useEffect(() => { fetchUsers(1); setPage(1); }, [search, filterRole]);

  const handleRolesSaved = (userId, newRoles) => {
    setUsers(prev => prev.map(u => u._id === userId ? { ...u, roles: newRoles } : u));
  };

  return (
    <div className="space-y-4">
      {/* Search + filter */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search by username or email…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          <Button
            size="sm"
            variant={filterRole === '' ? 'secondary' : 'ghost'}
            onClick={() => setFilterRole('')}
          >
            All
          </Button>
          {roles.map(r => (
            <Button
              key={r._id}
              size="sm"
              variant={filterRole === r._id ? 'secondary' : 'ghost'}
              onClick={() => setFilterRole(prev => prev === r._id ? '' : r._id)}
            >
              {r.name}
            </Button>
          ))}
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Username</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="pr-6 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading
                ? <TableRowSkeleton />
                : users.length === 0
                  ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-16 text-center text-muted-foreground">
                        No users found.
                      </TableCell>
                    </TableRow>
                  )
                  : users.map(u => (
                    <TableRow key={u._id}>
                      <TableCell className="pl-6 font-medium">{u.username}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{u.email}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {(u.roles?.length ? u.roles : u.role ? [u.role] : []).map(r => (
                            <RoleBadge key={r._id} name={r.name} />
                          ))}
                          {!u.roles?.length && !u.role && (
                            <span className="text-xs text-muted-foreground italic">no role</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                        {new Date(u.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </TableCell>
                      <TableCell className="pr-6 text-right">
                        <Button size="sm" variant="outline" onClick={() => setEditUser(u)}>
                          Edit Roles
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
              }
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{total} user{total !== 1 ? 's' : ''} total</span>
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" disabled={page <= 1} onClick={() => fetchUsers(page - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-2">Page {page} of {pages}</span>
            <Button size="icon" variant="ghost" disabled={page >= pages} onClick={() => fetchUsers(page + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {editUser && (
        <EditRolesDialog
          user={editUser}
          roles={roles}
          open={!!editUser}
          onClose={() => setEditUser(null)}
          onSaved={handleRolesSaved}
        />
      )}
    </div>
  );
}

// ─── Roles Tab ────────────────────────────────────────────────────────────────
function RolesTab({ roles, setRoles }) {
  const [editingId,  setEditingId]  = useState(null);
  const [editPerms,  setEditPerms]  = useState([]);
  const [saving,     setSaving]     = useState(false);
  const [creating,   setCreating]   = useState(false);
  const [newName,    setNewName]    = useState('');
  const [deleting,   setDeleting]   = useState(null);

  const openEdit = (role) => {
    setEditingId(role._id);
    setEditPerms(role.permissions ?? []);
  };

  const togglePerm = (key) =>
    setEditPerms(prev => prev.includes(key) ? prev.filter(p => p !== key) : [...prev, key]);

  const savePerms = async (roleId) => {
    setSaving(true);
    try {
      const { data } = await api.patch(`/admin/roles/${roleId}`, { permissions: editPerms });
      setRoles(prev => prev.map(r => r._id === roleId ? data : r));
      toast.success('Permissions saved.');
      setEditingId(null);
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const createRole = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const { data } = await api.post('/admin/roles', { name: newName.trim(), permissions: [] });
      setRoles(prev => [...prev, data]);
      setNewName('');
      toast.success(`Role '${data.name}' created.`);
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Failed to create role.');
    } finally {
      setCreating(false);
    }
  };

  const deleteRole = async (role) => {
    setDeleting(role._id);
    try {
      await api.delete(`/admin/roles/${role._id}`);
      setRoles(prev => prev.filter(r => r._id !== role._id));
      toast.success(`Role '${role.name}' deleted.`);
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Failed to delete.');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Create new role */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Create Role</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              placeholder="Role name (e.g. beta-tester)"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && createRole()}
              className="max-w-xs"
            />
            <Button onClick={createRole} disabled={creating || !newName.trim()}>
              <Plus className="h-4 w-4 mr-1.5" />
              Create
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Role cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {roles.map(role => {
          const isEditing  = editingId === role._id;
          const isSystem   = SYSTEM_ROLES.includes(role.name);
          const permCount  = role.permissions?.length ?? 0;

          return (
            <Card key={role._id} className={isEditing ? 'border-primary/50' : ''}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <RoleBadge name={role.name} />
                    {isSystem && (
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wide border rounded px-1">system</span>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    {isEditing ? (
                      <>
                        <Button size="sm" variant="ghost" onClick={() => setEditingId(null)} disabled={saving}>
                          Cancel
                        </Button>
                        <Button size="sm" onClick={() => savePerms(role._id)} disabled={saving}>
                          <Save className="h-3.5 w-3.5 mr-1" />
                          {saving ? 'Saving…' : 'Save'}
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button size="sm" variant="outline" onClick={() => openEdit(role)}>
                          Edit Permissions
                        </Button>
                        {!isSystem && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            disabled={deleting === role._id}
                            onClick={() => deleteRole(role)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
                <CardDescription>
                  {permCount} permission{permCount !== 1 ? 's' : ''}
                </CardDescription>
              </CardHeader>

              <CardContent>
                {isEditing ? (
                  // Permission editor — checkboxes grouped by category
                  <div className="space-y-4">
                    {Object.entries(PERMISSION_GROUPS).map(([group, perms]) => (
                      <div key={group}>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                          {group}
                        </p>
                        <div className="space-y-2">
                          {perms.map(p => (
                            <label key={p.key} className="flex items-start gap-2.5 cursor-pointer group">
                              <Checkbox
                                className="mt-0.5"
                                checked={editPerms.includes(p.key)}
                                onCheckedChange={() => togglePerm(p.key)}
                              />
                              <div>
                                <p className="text-sm font-medium leading-none group-hover:text-foreground">
                                  {p.label}
                                </p>
                                <p className="text-xs text-muted-foreground mt-0.5">{p.description}</p>
                              </div>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  // Read-only view — permission badges
                  <div className="flex flex-wrap gap-1.5">
                    {permCount === 0 && (
                      <span className="text-xs text-muted-foreground italic">No permissions</span>
                    )}
                    {(role.permissions ?? []).map(p => (
                      <span key={p} className="text-[11px] font-mono bg-muted px-1.5 py-0.5 rounded">
                        {p}
                      </span>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AdminUsersPage() {
  const [roles,          setRoles]          = useState([]);
  const [migrating,      setMigrating]      = useState(false);
  const [migrationDone,  setMigrationDone]  = useState(false);
  const [rolesLoading,   setRolesLoading]   = useState(true);

  useEffect(() => {
    api.get('/admin/roles')
      .then(res => setRoles(res.data))
      .catch(() => toast.error('Failed to load roles.'))
      .finally(() => setRolesLoading(false));
  }, []);

  const runMigration = async () => {
    setMigrating(true);
    try {
      const { data } = await api.post('/admin/migrate-roles');
      toast.success(`Migration complete — ${data.usersConverted} users converted.`);
      // Refresh roles after migration
      const rolesRes = await api.get('/admin/roles');
      setRoles(rolesRes.data);
      setMigrationDone(true);
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Migration failed.');
    } finally {
      setMigrating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">User Management</h1>
        <p className="text-muted-foreground mt-1">
          Manage user roles and configure role permissions.
        </p>
      </div>

      {/* Migration banner — run once to seed canonical roles and convert legacy users */}
      {!migrationDone && (
        <Alert className="border-amber-500/30 bg-amber-500/5">
          <ShieldAlert className="h-4 w-4 text-amber-500" />
          <AlertTitle className="text-amber-500">Role migration available</AlertTitle>
          <AlertDescription className="flex flex-col sm:flex-row sm:items-center gap-3 mt-1">
            <span className="text-sm">
              Seeds canonical roles (member, seller, moderator, admin) with correct permissions
              and converts any legacy single-role users to the new multi-role system.
              Safe to run multiple times.
            </span>
            <Button
              size="sm"
              variant="outline"
              className="shrink-0 border-amber-500/40 text-amber-500 hover:bg-amber-500/10"
              onClick={runMigration}
              disabled={migrating}
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${migrating ? 'animate-spin' : ''}`} />
              {migrating ? 'Running…' : 'Run Migration'}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="roles">Roles &amp; Permissions</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-4">
          {rolesLoading
            ? <Skeleton className="h-64 w-full rounded-lg" />
            : <UsersTab roles={roles} />
          }
        </TabsContent>

        <TabsContent value="roles" className="mt-4">
          {rolesLoading
            ? <Skeleton className="h-64 w-full rounded-lg" />
            : <RolesTab roles={roles} setRoles={setRoles} />
          }
        </TabsContent>
      </Tabs>
    </div>
  );
}
