import { useEffect, useMemo, useState } from 'react';
import { UserCheck, UserPlus } from 'lucide-react';
import { PageContainer } from '../components/layout/PageContainer';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { FormField, SelectInput, TextInput } from '../components/ui/FormField';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { WorkspaceStatusBanner } from '../components/ui/WorkspaceStatusBanner';
import { useAuth } from '../context/AuthContext';
import {
  type TeamMember,
  type TeamRole,
  inviteTeamMember,
  listTeamMembers,
  removeTeamMember,
  updateTeamMemberRole,
} from '../services/workspaceService';

const INITIAL_MEMBERS: TeamMember[] = [
  {
    id: 'tm-1',
    name: 'Yasmeen Noor',
    email: 'yasmeen@vireleo.com',
    role: 'Admin',
    status: 'active',
  },
  {
    id: 'tm-2',
    name: 'Elena Vance',
    email: 'elena@vireleo.com',
    role: 'Support Agent',
    status: 'active',
  },
  {
    id: 'tm-3',
    name: 'Noah Patel',
    email: 'noah@vireleo.com',
    role: 'Support Agent',
    status: 'pending',
  },
];

export function TeamPage() {
  const {
    user,
    workspace,
    workspaceRole,
    isDemoMode,
    isLiveWorkspace,
    refreshWorkspace,
  } = useAuth();
  const canManageTeam =
    isDemoMode || (isLiveWorkspace && workspaceRole === 'Admin');

  const [members, setMembers] = useState<TeamMember[]>(INITIAL_MEMBERS);
  const [roleFilter, setRoleFilter] = useState<'All' | TeamRole>('All');
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamRole>('Support Agent');
  const [isSaving, setIsSaving] = useState(false);

  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!canManageTeam) {
      setShowInviteForm(false);
    }
    if (!isLiveWorkspace || !workspace?.id) {
      setMembers(INITIAL_MEMBERS);
      setUpdatingMemberId(null);
      setFeedback(null);
      return;
    }

    let cancelled = false;
    listTeamMembers(workspace.id).then((res) => {
      if (cancelled) return;
      if (res.error) {
        setFeedback({ variant: 'error', message: res.error });
        return;
      }
      setMembers(res.members);
    });

    return () => {
      cancelled = true;
    };
  }, [canManageTeam, isLiveWorkspace, workspace?.id]);

  const reloadLiveMembers = async (workspaceId: string) => {
    const res = await listTeamMembers(workspaceId);
    if (!res.error) {
      setMembers(res.members);
    }
  };

  const isOwnerMember = (member: TeamMember): boolean => {
    if (!isLiveWorkspace || !workspace?.ownerId) return false;
    if (member.userId && member.userId === workspace.ownerId) return true;
    return (
      Boolean(user) &&
      workspace.ownerId === user?.id &&
      member.email.toLowerCase() === (user?.email ?? '').toLowerCase()
    );
  };

  const filteredMembers = useMemo(() => {
    return members.filter(
      (member) => roleFilter === 'All' || member.role === roleFilter
    );
  }, [members, roleFilter]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageTeam) return;
    if (!name.trim() || !email.trim() || !email.includes('@')) {
      setFeedback({
        variant: 'error',
        message: 'Enter a valid full name and work email to send an invitation.',
      });
      return;
    }

    let created: TeamMember = {
      id: `tm-${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      role,
      status: 'pending',
    };

    if (isLiveWorkspace && workspace?.id) {
      setIsSaving(true);
      try {
        const res = await inviteTeamMember(workspace.id, {
          name,
          email,
          role,
        });
        if (res.error) {
          setFeedback({ variant: 'error', message: res.error });
          return;
        }
        if (res.member) {
          created = res.member;
        }
        await reloadLiveMembers(workspace.id);
      } finally {
        setIsSaving(false);
      }
    } else {
      setMembers((prev) => [...prev, created]);
    }

    setName('');
    setEmail('');
    setShowInviteForm(false);
    setFeedback({
      variant: 'success',
      message: isLiveWorkspace
        ? `Invitation saved for ${created.name} as ${created.role}.`
        : `Invitation created for ${created.name} as ${created.role} (demo preview).`,
    });
  };

  const handleRoleChange = async (member: TeamMember, nextRole: TeamRole) => {
    if (!canManageTeam || isOwnerMember(member) || member.role === nextRole) {
      return;
    }

    if (isLiveWorkspace && workspace?.id) {
      setUpdatingMemberId(member.id);
      try {
        const res = await updateTeamMemberRole(
          workspace.id,
          member.id,
          nextRole
        );
        if (res.error) {
          setFeedback({ variant: 'error', message: res.error });
          return;
        }
        await reloadLiveMembers(workspace.id);
        if (
          user &&
          (member.userId === user.id ||
            member.email.toLowerCase() === user.email.toLowerCase())
        ) {
          await refreshWorkspace();
        }
      } finally {
        setUpdatingMemberId(null);
      }
    } else {
      setMembers((prev) =>
        prev.map((item) =>
          item.id === member.id ? { ...item, role: nextRole } : item
        )
      );
    }

    setFeedback({
      variant: 'success',
      message: isLiveWorkspace
        ? `Updated ${member.name}'s role to ${nextRole}.`
        : `Updated ${member.name}'s role to ${nextRole} (demo preview).`,
    });
  };

  const handleRemove = async (member: TeamMember) => {
    if (!canManageTeam || isOwnerMember(member)) return;
    if (isLiveWorkspace && workspace?.id) {
      const res = await removeTeamMember(workspace.id, member.id);
      if (res.error) {
        setFeedback({ variant: 'error', message: res.error });
        return;
      }
      await reloadLiveMembers(workspace.id);
    } else {
      setMembers((prev) => prev.filter((item) => item.id !== member.id));
    }

    setFeedback({
      variant: 'warning',
      message: isLiveWorkspace
        ? `${member.name} was removed from this workspace.`
        : `${member.name} was removed from this workspace preview.`,
    });
  };

  return (
    <PageContainer
      title="Team Management"
      description="Invite team members, assign support roles, and manage workspace access."
      action={
        canManageTeam ? (
          <Button
            variant="primary"
            size="md"
            leadingIcon={<UserPlus className="w-4 h-4" aria-hidden="true" />}
            onClick={() => setShowInviteForm((prev) => !prev)}
          >
            {showInviteForm ? 'Close Form' : 'Invite Member'}
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-5">
        <WorkspaceStatusBanner />

        {feedback ? (
          <AlertBanner
            variant={feedback.variant}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        ) : isLiveWorkspace && !canManageTeam ? (
          <AlertBanner
            variant="info"
            title="Read-only access"
            message={`Your ${workspaceRole ?? 'current'} role can view team members. Only workspace Admins can invite or remove members.`}
          />
        ) : null}

        {canManageTeam && showInviteForm ? (
          <Card>
            <form onSubmit={handleInvite} className="space-y-4">
              <h2 className="text-base font-semibold text-slate-900">
                Invite team member
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField id="team-name" label="Full name" required>
                  <TextInput
                    id="team-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                  />
                </FormField>

                <FormField id="team-email" label="Work email" required>
                  <TextInput
                    id="team-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@company.com"
                  />
                </FormField>

                <FormField id="team-role" label="Workspace role">
                  <SelectInput
                    id="team-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as TeamRole)}
                  >
                    <option value="Admin">Admin</option>
                    <option value="Support Agent">Support Agent</option>
                    <option value="Viewer">Viewer</option>
                  </SelectInput>
                </FormField>
              </div>

              <div className="flex items-center justify-end gap-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowInviteForm(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={isSaving}>
                  {isSaving ? 'Sending...' : 'Send Invite'}
                </Button>
              </div>
            </form>
          </Card>
        ) : null}

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(['All', 'Admin', 'Support Agent', 'Viewer'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                roleFilter === r
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        {filteredMembers.length === 0 ? (
          <EmptyState
            icon={<UserCheck className="w-5 h-5" aria-hidden="true" />}
            title="No team members in this role"
            description="Switch the role filter or invite a new teammate to collaborate on conversations and leads."
            actions={
              <Button variant="secondary" onClick={() => setRoleFilter('All')}>
                Show All Members
              </Button>
            }
          />
        ) : (
          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/90 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4 sm:px-5">Member</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Access status</th>
                    <th className="py-3 px-4 sm:px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredMembers.map((member) => (
                    <tr
                      key={member.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3.5 px-4 sm:px-5">
                        <p className="font-semibold text-slate-900">
                          {member.name}
                        </p>
                        <p className="text-xs text-slate-500">{member.email}</p>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {canManageTeam && !isOwnerMember(member) ? (
                          <SelectInput
                            aria-label={`Role for ${member.name}`}
                            value={member.role}
                            disabled={updatingMemberId === member.id}
                            onChange={(e) =>
                              handleRoleChange(
                                member,
                                e.target.value as TeamRole
                              )
                            }
                            className="min-h-[36px] py-1.5 text-xs w-40"
                          >
                            <option value="Admin">Admin</option>
                            <option value="Support Agent">Support Agent</option>
                            <option value="Viewer">Viewer</option>
                          </SelectInput>
                        ) : (
                          member.role
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusIndicator
                          variant={member.status === 'active' ? 'active' : 'pending'}
                          label={
                            member.status === 'active'
                              ? 'Active'
                              : 'Pending invite'
                          }
                        />
                      </td>
                      <td className="py-3.5 px-4 sm:px-5 text-right">
                        {canManageTeam ? (
                          isOwnerMember(member) ? (
                            <span className="text-xs text-slate-400">Owner</span>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemove(member)}
                            >
                              Remove
                            </Button>
                          )
                        ) : (
                          <span className="text-xs text-slate-400">
                            View only
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </PageContainer>
  );
}
