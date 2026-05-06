export type UserRole = 'admin' | 'agent';
export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'proposal' | 'closed' | 'lost';
export type LeadScoreLevel = 'high' | 'medium' | 'low';

export interface IUser {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface ILead {
  _id: string;
  name: string;
  email: string;
  propertyInterest: string;
  budget: number;
  status: LeadStatus;
  notes: string;
  assignedTo: IUser | string | null;
  score: number;
  scoreLevel: LeadScoreLevel;
  createdAt: string;
  updatedAt: string;
}

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role: string;
    };
  }
}
