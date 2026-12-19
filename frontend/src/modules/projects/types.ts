export type ProjectRole = "OWNER" | "COMPANY" | "ARCHITECT" | "WORKER";
export type MembershipStatus = "ACTIVE" | "REMOVED";
export type InvitationStatus = "INVITED" | "REVOKED";

export interface Project {
  id: number;
  name: string;
  address: string;
  municipality: string;
  startDate: string;
  plannedEndDate: string;
}

export interface ProjectMember {
  id: number;
  projectId: number;
  userId: number;
  name: string;
  role: ProjectRole;
  status: MembershipStatus;
  joinedAt: string;
  companyMemberId: number | null;
}

export interface Invitation {
  id: number;
  projectId: number;
  inviteeId: number;
  companyMemberId: number | null;
  role: ProjectRole;
  status: InvitationStatus;
  createdAt: string;
  acceptedAt: string | null;
  projectName?: string;
}
