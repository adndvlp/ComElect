import { Access } from "payload";

// Check if user is admin
export const isAdmin: Access = ({ req: { user } }) => {
  if (!user) return false;
  return user.role === "admin";
};

// Check if user is admin or editor
export const isAdminOrEditor: Access = ({ req: { user } }) => {
  if (!user) return false;
  return user.role === "admin" || user.role === "editor";
};

// Check if user is authenticated
export const isAuthenticated: Access = ({ req: { user } }) => {
  return !!user;
};

// Users can read/update their own data, admins can read/update all
export const isAdminOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false;
  if (user.role === "admin") return true;

  return {
    id: {
      equals: user.id,
    },
  };
};
