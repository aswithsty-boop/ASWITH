import { Building2, Check, Loader2, Shield, UserCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { createWorkspaceApi, updateUserRoleApi } from '../services/api.ts';
import type { UserProfile, UserRole, WorkspaceRecord } from '../types/legal.ts';

interface SettingsViewProps {
  userProfile: UserProfile | null;
  workspaces: WorkspaceRecord[];
  activeWorkspaceId: number | null;
  isAuthenticated: boolean;
  onRequestSignIn: () => void;
  onSelectWorkspace: (wsId: number) => void;
  onWorkspaceCreated: (ws: WorkspaceRecord) => void;
  onRoleUpdated: (role: UserRole) => void;
}

const ROLE_OPTIONS: Array<{ role: UserRole; label: string; desc: string }> = [
  { role: 'admin', label: 'Workspace Admin', desc: 'Full permissions across corpus, architecture studio, RBAC, and exports' },
  { role: 'counsel', label: 'Legal Counsel', desc: 'Approve statutory interpretations, review mandatory-rights flags, manage statutes' },
  { role: 'architect', label: 'Solutions Architect', desc: 'Configure technical architecture controls and run amendment simulations' },
  { role: 'reviewer', label: 'Compliance Reviewer', desc: 'Inspect conflict matrices, verify citations, and export specification drafts' },
];

export function SettingsView({
  userProfile,
  workspaces,
  activeWorkspaceId,
  isAuthenticated,
  onRequestSignIn,
  onSelectWorkspace,
  onWorkspaceCreated,
  onRoleUpdated,
}: SettingsViewProps) {
  const [wsName, setWsName] = useState('');
  const [wsOrg, setWsOrg] = useState('');
  const [wsJurisdictions, setWsJurisdictions] = useState('European Union, United States, India');
  const [creatingWs, setCreatingWs] = useState(false);
  const [savingRole, setSavingRole] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleRoleChange = async (role: UserRole) => {
    if (!isAuthenticated) {
      onRequestSignIn();
      return;
    }
    setSavingRole(true);
    setStatusMsg(null);
    try {
      await updateUserRoleApi(role);
      onRoleUpdated(role);
      setStatusMsg(`Updated workspace role to ${role}.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to update role.');
    } finally {
      setSavingRole(false);
    }
  };

  const handleCreateWorkspace = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequestSignIn();
      return;
    }
    setCreatingWs(true);
    setStatusMsg(null);
    try {
      const res = await createWorkspaceApi({
        name: wsName.trim(),
        organization: wsOrg.trim(),
        defaultJurisdictions: wsJurisdictions
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      onWorkspaceCreated(res.workspace);
      setWsName('');
      setWsOrg('');
      setStatusMsg(`Created workspace "${res.workspace.name}".`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to create workspace.');
    } finally {
      setCreatingWs(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="border-b border-white/10 pb-5">
        <h1 className="text-2xl font-semibold text-[#F8F9FF]">Workspace & Access Settings</h1>
        <p className="text-sm text-[#DCD5FF]/70">
          Manage organizational workspaces, role-based access permissions, and zero-fabrication compliance defaults.
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-[#43C99A]/35 bg-[#43C99A]/10 px-4 py-3 text-xs text-[#43C99A]">
          {statusMsg}
        </div>
      )}

      {/* Role-Based Permissions */}
      <div className="rounded-xl border border-white/10 bg-[#171A2B] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <UserCheck className="h-5 w-5 text-[#8875FF]" />
            <div>
              <h2 className="text-base font-semibold text-[#F8F9FF]">Role-Based Access Profile</h2>
              <p className="text-xs text-[#DCD5FF]/65">
                {userProfile
                  ? `Signed in as ${userProfile.email}`
                  : 'Sign in with Google to configure your persistent workspace role.'}
              </p>
            </div>
          </div>
          {savingRole && <Loader2 className="h-4 w-4 animate-spin text-[#8875FF]" />}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ROLE_OPTIONS.map((opt) => {
            const active = userProfile?.role === opt.role;
            return (
              <button
                key={opt.role}
                type="button"
                onClick={() => handleRoleChange(opt.role)}
                className={`rounded-lg border p-4 text-left transition-colors flex items-start justify-between gap-3 ${
                  active
                    ? 'border-[#8875FF] bg-[#8875FF]/12'
                    : 'border-white/10 bg-[#101426] hover:border-white/25'
                }`}
              >
                <div className="space-y-1">
                  <div className="text-sm font-medium text-[#F8F9FF]">{opt.label}</div>
                  <div className="text-xs text-[#DCD5FF]/65">{opt.desc}</div>
                </div>
                {active && <Check className="h-4 w-4 text-[#43C99A] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Workspaces */}
      <div className="rounded-xl border border-white/10 bg-[#171A2B] p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <Building2 className="h-5 w-5 text-[#72D5FF]" />
          <div>
            <h2 className="text-base font-semibold text-[#F8F9FF]">Active Workspaces</h2>
            <p className="text-xs text-[#DCD5FF]/65">
              Switch between tenant workspaces or provision a new legal-engineering environment.
            </p>
          </div>
        </div>

        <div className="divide-y divide-white/8 rounded-lg border border-white/10 bg-[#101426]">
          {workspaces.map((ws) => (
            <div key={ws.id} className="px-4 py-3 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-[#F8F9FF]">{ws.name}</div>
                <div className="text-xs text-[#DCD5FF]/60">
                  {ws.organization} · {ws.defaultJurisdictions.join(', ')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectWorkspace(ws.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                  activeWorkspaceId === ws.id
                    ? 'bg-[#43C99A]/15 text-[#43C99A]'
                    : 'border border-white/12 text-[#DCD5FF] hover:text-[#F8F9FF]'
                }`}
              >
                {activeWorkspaceId === ws.id ? 'Selected' : 'Switch'}
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleCreateWorkspace} className="border-t border-white/10 pt-4 space-y-4">
          <div className="text-xs font-medium text-[#DCD5FF]">Create New Workspace</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              required
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              placeholder="Workspace Name"
              className="rounded-lg border border-white/12 bg-[#101426] px-3 py-2 text-xs text-[#F8F9FF]"
            />
            <input
              required
              value={wsOrg}
              onChange={(e) => setWsOrg(e.target.value)}
              placeholder="Organization Name"
              className="rounded-lg border border-white/12 bg-[#101426] px-3 py-2 text-xs text-[#F8F9FF]"
            />
            <input
              value={wsJurisdictions}
              onChange={(e) => setWsJurisdictions(e.target.value)}
              placeholder="Default Jurisdictions"
              className="rounded-lg border border-white/12 bg-[#101426] px-3 py-2 text-xs text-[#F8F9FF]"
            />
          </div>
          <button
            type="submit"
            disabled={creatingWs}
            className="rounded-lg bg-[#8875FF] px-4 py-2 text-xs font-medium text-[#F8F9FF] hover:bg-[#7661FF] disabled:opacity-50"
          >
            {creatingWs ? 'Creating...' : 'Create Workspace'}
          </button>
        </form>
      </div>

      {/* Zero-Fabrication & Security Posture */}
      <div className="rounded-xl border border-white/10 bg-[#171A2B] p-6 flex items-start gap-3">
        <Shield className="h-5 w-5 text-[#43C99A] shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs text-[#DCD5FF]/80">
          <div className="text-sm font-medium text-[#F8F9FF]">
            Enforced Platform Guardrails
          </div>
          <p>
            Zero-Fabrication Citation Verification (Agent 08) and Immutable Mandatory-Rights Protection are locked active across all workspaces. Server-side Gemini orchestration keys are managed securely on the backend without browser exposure.
          </p>
        </div>
      </div>
    </div>
  );
}
