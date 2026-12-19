/** One row from the project_invitations table. */
export interface InvitationRecord {
  readonly id: number;
  readonly projectId: number;
  readonly inviteeId: number;
  readonly role: string;
  readonly companyMemberId: number | null;
  readonly status: string;
  readonly createdAt: string;
  readonly acceptedAt: string | null;
}
