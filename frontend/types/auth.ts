
export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

export interface AuthResponse {
  status: "success";
  data: {
    user: User;
    accessToken?: string;
  };
}

export interface LoginResponse {
  status: "success";
  data: {
    user: User;
    accessToken: string;
  };
}
