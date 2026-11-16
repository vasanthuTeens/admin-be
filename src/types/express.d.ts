declare global {
  namespace Express {
    interface Request {
      admin?: {
        id: string;
        fullName: string;
        email: string;
        isSuperAdmin: boolean;
        isEmailVerified: boolean;
      };
    }
  }
}

export {};
