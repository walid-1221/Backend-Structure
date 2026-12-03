export type UserRole = 'student' | 'developer' | 'reviewer';

export interface UserRecord {
  id: string;
  username: string;
  role: UserRole;
  assignment: string;
}

export interface TokenPayload {
  sub: string;
  username: string;
  role: UserRole;
  assignment: string;
}

const DEFAULT_DEMO_USER: UserRecord = {
  id: 'usr_mod15_01',
  username: 'module15_learner',
  role: 'student',
  assignment: 'Module 15 Express Backend Assignment',
};

export const UserModel = {
  getDefaultUser(): UserRecord {
    return { ...DEFAULT_DEMO_USER };
  },

  buildTokenPayload(customUsername?: string): TokenPayload {
    const cleanUsername =
      customUsername && /^[a-zA-Z0-9_-]{2,32}$/.test(customUsername)
        ? customUsername
        : DEFAULT_DEMO_USER.username;

    return {
      sub: DEFAULT_DEMO_USER.id,
      username: cleanUsername,
      role: DEFAULT_DEMO_USER.role,
      assignment: DEFAULT_DEMO_USER.assignment,
    };
  },
};
