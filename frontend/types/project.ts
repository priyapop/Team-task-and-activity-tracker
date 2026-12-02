export interface Project {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  myRole?: "ADMIN" | "MEMBER";
}

export interface ProjectMember {
  role: "ADMIN" | "MEMBER";
  joinedAt: string;
  user: {
    id: number;
    name: string;
    email: string;
  };
}

export interface ProjectDetails extends Project {
  members: ProjectMember[];
  myRole: "ADMIN" | "MEMBER";
}