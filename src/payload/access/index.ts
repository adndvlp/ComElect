import type { Access, FieldAccess, PayloadRequest } from "payload";

// Verifica si el usuario es administrador
export const isAdmin: Access = ({ req: { user } }) => {
  if (!user) return false;
  return user.role === "admin";
};

export const isStaff = ({ req: { user } }: { req: PayloadRequest }) => user?.role === "admin" || user?.role === "editor";
export const staffAccess: FieldAccess = isStaff;
export const adminField: FieldAccess = ({ req: { user } }) => user?.role === "admin";
export const serverField: FieldAccess = () => false;

// Verifica si el usuario está autenticado
export const isAuthenticated: Access = ({ req: { user } }) => {
  return !!user;
};

// El usuario puede leer/modificar su propia información; el admin puede hacer todo
export const isAdminOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false;
  if (user.role === "admin") return true;
  return {
    id: {
      equals: user.id,
    },
  };
};
