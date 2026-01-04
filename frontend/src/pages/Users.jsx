import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { User, Shield, UserPlus, Trash2, Plus, Lock, Edit2 } from 'lucide-react';

const Users = () => {
    const [users, setUsers] = useState([]);
    const [roles, setRoles] = useState([]);
    const [permissions, setPermissions] = useState([]);

    // Modals
    const [showUserModal, setShowUserModal] = useState(false);
    const [showRoleModal, setShowRoleModal] = useState(false);

    // Editing State
    const [editingUser, setEditingUser] = useState(null); // ID
    const [editingRole, setEditingRole] = useState(null); // ID

    // Form State
    const [userForm, setUserForm] = useState({ username: '', password: '', role_id: '' });
    const [roleForm, setRoleForm] = useState({ name: '', description: '', permission_ids: [] });

    const fetchData = async () => {
        try {
            const [uRes, rRes, pRes] = await Promise.all([
                api.get('/users/'),
                api.get('/rbac/roles'),
                api.get('/rbac/permissions')
            ]);
            setUsers(uRes.data);
            setRoles(rRes.data);
            setPermissions(pRes.data);

            // Set default role for new user
            if (rRes.data.length > 0 && !userForm.role_id) {
                setUserForm(prev => ({ ...prev, role_id: rRes.data[0].id }));
            }
        } catch (err) { console.error(err); }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // --- Users Handlers ---
    const openCreateUser = () => {
        setEditingUser(null);
        setUserForm({ username: '', password: '', role_id: roles[0]?.id || '' });
        setShowUserModal(true);
    };

    const openEditUser = (user) => {
        setEditingUser(user.id);
        setUserForm({ username: user.username, password: '', role_id: user.role_id });
        setShowUserModal(true);
    };

    const handleSaveUser = async (e) => {
        e.preventDefault();
        try {
            if (editingUser) {
                // Update
                const payload = { ...userForm };
                if (!payload.password) delete payload.password; // Don't send empty pass
                await api.put(`/users/${editingUser}`, payload);
            } else {
                // Create
                await api.post('/users/', userForm);
            }
            setShowUserModal(false);
            fetchData();
        } catch (err) {
            alert("Failed to save user. Ensure you are Admin.");
        }
    };

    const handleDeleteUser = async (userId) => {
        // if (!confirm("Remove user from team?")) return;
        try {
            await api.delete(`/users/${userId}`);
            setUsers(prev => prev.filter(u => u.id !== userId));
        } catch (err) {
            console.error("Delete user failed", err);
            alert("Delete failed: " + (err.response?.data?.detail || err.message));
        }
    };

    // --- Roles Handlers ---
    const openCreateRole = () => {
        setEditingRole(null);
        setRoleForm({ name: '', description: '', permission_ids: [] });
        setShowRoleModal(true);
    };

    const openEditRole = (role) => {
        setEditingRole(role.id);
        setRoleForm({
            name: role.name,
            description: role.description,
            permission_ids: role.permissions.map(p => p.id)
        });
        setShowRoleModal(true);
    };

    const handleSaveRole = async (e) => {
        e.preventDefault();
        try {
            if (editingRole) {
                await api.put(`/rbac/roles/${editingRole}`, roleForm);
            } else {
                await api.post('/rbac/roles', roleForm);
            }
            setShowRoleModal(false);
            fetchData();
        } catch (err) {
            console.error(err);
            alert("Failed to save role. Check console.");
        }
    };

    const handleDeleteRole = async (roleId) => {
        // if (!confirm("Delete this role? Users assigned to it may lose access.")) return;
        try {
            await api.delete(`/rbac/roles/${roleId}`);
            setRoles(prev => prev.filter(r => r.id !== roleId));
        } catch (err) {
            console.error("Delete role failed", err);
            alert("Delete Role Failed: " + (err.response?.data?.detail || err.message));
        }
    };

    const togglePermission = (permId) => {
        setRoleForm(prev => {
            const exists = prev.permission_ids.includes(permId);
            if (exists) {
                return { ...prev, permission_ids: prev.permission_ids.filter(id => id !== permId) };
            } else {
                return { ...prev, permission_ids: [...prev.permission_ids, permId] };
            }
        });
    };

    return (
        <div>
            {/* USERS SECTION */}
            <div className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-bold text-white">TEAM MANAGEMENT</h2>
                <button
                    onClick={openCreateUser}
                    className="bg-accent-primary hover:bg-sky-600 text-white px-4 py-2 rounded flex items-center gap-2 font-bold shadow-lg shadow-accent-primary/20 transition-all"
                >
                    <UserPlus size={18} />
                    ADD OPERATOR
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                {users.map((u) => (
                    <div key={u.id} className="bg-gray-900 border border-gray-800 rounded-xl p-6 flex flex-col items-center text-center shadow-lg relative group">
                        <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                                onClick={() => openEditUser(u)}
                                className="text-gray-500 hover:text-white transition-colors"
                                title="Edit User"
                            >
                                <Edit2 size={16} />
                            </button>
                            <button
                                onClick={() => handleDeleteUser(u.id)}
                                className="text-gray-500 hover:text-accent-danger transition-colors"
                                title="Delete User"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>

                        <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mb-4 text-gray-400 border border-gray-700">
                            <User size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-white mb-1">{u.username}</h3>
                        <div className="flex items-center gap-2 text-xs font-mono text-accent-secondary bg-accent-secondary/10 px-2 py-1 rounded">
                            <Shield size={12} />
                            {u.role?.name || 'No Role'}
                        </div>
                    </div>
                ))}
            </div>

            {/* ROLES SECTION */}
            <div className="flex justify-between items-center mb-8 border-t border-gray-800 pt-8">
                <h2 className="text-3xl font-bold text-white">SYSTEM ROLES & ACCESS</h2>
                <button
                    onClick={openCreateRole}
                    className="bg-accent-secondary hover:bg-emerald-600 text-white px-4 py-2 rounded flex items-center gap-2 font-bold shadow-lg shadow-accent-secondary/20 transition-all"
                >
                    <Plus size={18} />
                    CREATE ROLE
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {roles.map(role => (
                    <div key={role.id} className="bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-lg group relative">
                        <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                                onClick={() => openEditRole(role)}
                                className="text-gray-500 hover:text-white transition-colors"
                                title="Edit Role"
                            >
                                <Edit2 size={16} />
                            </button>
                            <button
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleDeleteRole(role.id);
                                }}
                                className="text-gray-500 hover:text-accent-danger transition-colors"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>

                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                <Shield className="text-accent-secondary" />
                                {role.name}
                            </h3>
                        </div>
                        <p className="text-gray-400 text-sm mb-4">{role.description}</p>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-gray-500 uppercase">Granted Permissions</label>
                            <div className="flex flex-wrap gap-2">
                                {role.permissions && role.permissions.length > 0 ? (
                                    role.permissions.map(p => (
                                        <span key={p.id} className="px-2 py-1 bg-gray-800 text-gray-300 rounded text-xs border border-gray-700 flex items-center gap-1">
                                            <div className="w-2 h-2 rounded-full bg-accent-primary"></div>
                                            {p.slug}
                                        </span>
                                    ))
                                ) : (
                                    <span className="text-xs text-gray-600 italic">No explicit permissions granted.</span>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* USER MODAL */}
            {showUserModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
                    <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 max-w-sm w-full relative">
                        <button onClick={() => setShowUserModal(false)} className="absolute top-4 right-4 text-gray-500 hover:text-white">✕</button>
                        <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                            <UserPlus size={20} className="text-accent-primary" />
                            {editingUser ? 'Update Operator' : 'New Operator'}
                        </h3>

                        <form onSubmit={handleSaveUser} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Username</label>
                                <input
                                    className="w-full bg-gray-950 border border-gray-700 rounded p-2 text-white outline-none focus:border-accent-primary"
                                    value={userForm.username}
                                    onChange={e => setUserForm({ ...userForm, username: e.target.value })}
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                    {editingUser ? 'New Password (Optional)' : 'Password'}
                                </label>
                                <input
                                    className="w-full bg-gray-950 border border-gray-700 rounded p-2 text-white outline-none focus:border-accent-primary"
                                    value={userForm.password}
                                    type="password"
                                    onChange={e => setUserForm({ ...userForm, password: e.target.value })}
                                    required={!editingUser}
                                    placeholder={editingUser ? "Leave blank to keep current" : ""}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Role</label>
                                <select
                                    className="w-full bg-gray-950 border border-gray-700 rounded p-2 text-white outline-none focus:border-accent-primary"
                                    value={userForm.role_id}
                                    onChange={e => setUserForm({ ...userForm, role_id: e.target.value })}
                                >
                                    {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                                </select>
                            </div>
                            <button type="submit" className="w-full bg-accent-primary text-white font-bold py-2 rounded mt-4 hover:bg-sky-600 transition-colors">
                                {editingUser ? 'UPDATE USER' : 'CREATE USER'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* ROLE MODAL */}
            {showRoleModal && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
                    <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 max-w-md w-full relative max-h-[90vh] overflow-y-auto custom-scrollbar">
                        <button onClick={() => setShowRoleModal(false)} className="absolute top-4 right-4 text-gray-500 hover:text-white">✕</button>
                        <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                            <Shield size={20} className="text-accent-secondary" />
                            {editingRole ? 'Edit Role' : 'New Role Definition'}
                        </h3>

                        <form onSubmit={handleSaveRole} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Role Name</label>
                                <input
                                    className="w-full bg-gray-950 border border-gray-700 rounded p-2 text-white outline-none focus:border-accent-secondary"
                                    value={roleForm.name}
                                    onChange={e => setRoleForm({ ...roleForm, name: e.target.value })}
                                    placeholder="e.g. Senior Analyst"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Description</label>
                                <input
                                    className="w-full bg-gray-950 border border-gray-700 rounded p-2 text-white outline-none focus:border-accent-secondary"
                                    value={roleForm.description}
                                    onChange={e => setRoleForm({ ...roleForm, description: e.target.value })}
                                    placeholder="Can only view logs..."
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Permissions</label>
                                <div className="space-y-2 bg-gray-950 p-4 rounded border border-gray-700 max-h-40 overflow-y-auto custom-scrollbar">
                                    {permissions.length > 0 ? permissions.map(perm => (
                                        <label key={perm.id} className="flex items-center gap-3 cursor-pointer group">
                                            <input
                                                type="checkbox"
                                                className="form-checkbox bg-gray-800 border-gray-600 rounded text-accent-secondary focus:ring-accent-secondary"
                                                checked={roleForm.permission_ids.includes(perm.id)}
                                                onChange={() => togglePermission(perm.id)}
                                            />
                                            <span className="text-sm text-gray-300 group-hover:text-white">{perm.name} <span className="text-gray-500 text-xs">({perm.slug})</span></span>
                                        </label>
                                    )) : (
                                        <div className="text-gray-500 text-xs text-center py-2">No permissions found in system.</div>
                                    )}
                                </div>
                            </div>

                            <button type="submit" className="w-full bg-accent-secondary text-white font-bold py-2 rounded mt-4 hover:bg-emerald-600 transition-colors">
                                {editingRole ? 'UPDATE ROLE' : 'CREATE ROLE'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Users;
