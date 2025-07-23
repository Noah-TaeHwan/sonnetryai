import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/_index.tsx"),
  route("login", "routes/login.tsx"),
  route("signup", "routes/signup.tsx"),
  route("reset-password", "routes/reset-password.tsx"),
  route("reset-password/confirm", "routes/reset-password.confirm.tsx"),
  route("dashboard", "routes/dashboard.tsx"),
  route("import", "routes/import.tsx"),
  route("help", "routes/help.tsx"),
  route("settings", "routes/settings.tsx"),
  route("profile", "routes/profile.tsx"),
  route("editor/:projectId", "routes/editor.$projectId.tsx"),
  route("terms", "routes/terms.tsx"),
  route("privacy", "routes/privacy.tsx"),
] satisfies RouteConfig;
