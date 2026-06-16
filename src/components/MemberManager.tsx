import React, { useState } from "react";
import { User, UserRole } from "../types";
import { Users, UserPlus, ShieldAlert, CheckCircle2, Lock, Hammer, Shield, Eye, Trash2 } from "lucide-react";

interface MemberManagerProps {
  currentUser: User;
  users: User[];
  onAddUser: (user: Omit<User, 'id'>) => void;
  onUpdateUserRole: (id: string, role: UserRole) => void;
}

export default function MemberManager({ 
  currentUser, 
  users, 
  onAddUser, 
  onUpdateUserRole 
}: MemberManagerProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("viewer");
  const [success, setSuccess] = useState("");

  const handleUserAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) return;

    onAddUser({ name, email, role, status: "active" });
    setName("");
    setEmail("");
    setRole("viewer");

    setSuccess("Company team member enrolled and authorized successfully!");
    setTimeout(() => setSuccess(""), 4000);
  };

  const getRoleIcon = (userRole: UserRole) => {
    switch (userRole) {
      case "admin": return Shield;
      case "estimator": return Hammer;
      case "viewer": return Eye;
    }
  };

  const getRoleColor = (userRole: UserRole) => {
    switch (userRole) {
      case "admin": return "text-amber-800 bg-amber-50 border-amber-200";
      case "estimator": return "text-blue-800 bg-blue-50 border-blue-200";
      case "viewer": return "text-emerald-800 bg-emerald-50 border-emerald-200";
    }
  };

  return (
    <div className="space-y-8 font-sans">
      
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Organization & Team Permissions</h2>
        <p className="text-sm text-slate-500 mt-1">Assign corporate roles like Admin, Estimator, and Viewer. Manage read/write credentials securely.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Enrol member form */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs h-fit space-y-6">
          <div>
            <h3 className="font-bold text-slate-850 text-base">Enroll Team Member</h3>
            <p className="text-xs text-slate-500 mt-0.5">Invite new surveyors or administrators to the estimate environment.</p>
          </div>

          {currentUser.role === 'admin' ? (
            <form onSubmit={handleUserAdd} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Jerin Babu"
                  className="w-full px-4 py-2 border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500/50 text-slate-800 rounded-xl text-xs font-medium placeholder-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Work Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full px-4 py-2 border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500/50 text-slate-800 rounded-xl text-xs font-medium placeholder-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Corporate Role Profile
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500/50 text-slate-800 rounded-xl text-xs font-semibold"
                >
                  <option value="viewer">Viewer (Read-only reports)</option>
                  <option value="estimator">Estimator (Upload & calculate prices)</option>
                  <option value="admin">Administrator (Modify everything, delete projects)</option>
                </select>
                <p className="text-[10px] text-slate-400 mt-1.5 leading-relaxed">
                  Roles dictate structural button access inside the estimating spreadsheet sheet cells.
                </p>
              </div>

              {success && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-[11px] text-emerald-800 font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  {success}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-colors"
              >
                <UserPlus className="w-4 h-4" /> Enrol Surveyor
              </button>
            </form>
          ) : (
            <div className="space-y-4 text-center py-6">
              <ShieldAlert className="w-10 h-10 text-slate-400 mx-auto" />
              <div className="space-y-1">
                <p className="font-bold text-slate-700 text-sm">Privileged settings blocked</p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Only signed in **Administrators** can enroll team members or re-assign authority structures.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Existing Users list */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden lg:col-span-2">
          <div className="p-6 border-b border-slate-100">
            <h3 className="font-bold text-slate-850 uppercase tracking-tight">Authorized Team Members</h3>
            <p className="text-xs text-slate-500">View and update corporate authorization levels. Active roles reflect on current workspace view.</p>
          </div>

          <div className="divide-y divide-slate-100">
            {users.map(u => {
              const RoleIconComponent = getRoleIcon(u.role);
              const isMe = u.email === currentUser.email;

              return (
                <div key={u.id} className="p-5 flex justify-between items-center hover:bg-slate-50/55 gap-4 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-slate-100 flex items-center justify-center font-black text-amber-655 select-none uppercase tracking-wider text-xs">
                      {u.name.substring(0, 2)}
                    </div>
                    
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-slate-800 text-sm">{u.name}</span>
                        {isMe && (
                          <span className="text-[9px] uppercase font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 border border-amber-500/10 leading-none">
                            You
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 font-medium font-mono">{u.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {currentUser.role === 'admin' && !isMe ? (
                      <select
                        value={u.role}
                        onChange={(e) => onUpdateUserRole(u.id, e.target.value as UserRole)}
                        className="px-3 py-1.5 border border-slate-200 focus:ring-1 focus:ring-amber-500 focus:ring-amber-500/50 rounded-xl text-xs font-bold bg-slate-50 text-slate-800 shadow-xs"
                      >
                        <option value="viewer">Viewer</option>
                        <option value="estimator">Estimator</option>
                        <option value="admin">Admin</option>
                      </select>
                    ) : (
                      <span className={`inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full border ${getRoleColor(u.role)}`}>
                        <RoleIconComponent className="w-3.5 h-3.5" />
                        {u.role}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

    </div>
  );
}
