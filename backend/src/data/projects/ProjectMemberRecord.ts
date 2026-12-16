/** One row from the project_members table. */
export interface ProjectMemberRecord {
  readonly id: number;
  readonly projectId: number;
  readonly userId: number;
  readonly role: string;
  readonly status: string;
  readonly joinedAt: string;
}
