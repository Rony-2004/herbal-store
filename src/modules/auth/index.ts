export { completeAdminSetup, isSetupTokenValid, updateName, verifyAdminLogin } from "./service";
export type { CurrentUser, Role } from "./service";
export {
  getCurrentUser,
  isClerkConfigured,
  requireAdmin,
  requireCustomer,
  safeNextPath,
  signIn,
  signOut,
} from "./session";
