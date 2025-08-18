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
  
  // API routes
  route("api/debuglog", "routes/api.debuglog.tsx"),
  route("api/health", "routes/api.health.tsx"),
  route("api/ai-chat", "routes/api.ai-chat.tsx"),
  route("api/webhooks/lemon-squeezy", "routes/api.webhooks.lemon-squeezy.tsx"),
  
  // DevTools and well-known routes (return 404 silently)
  route(".well-known/*", "routes/well-known-404.tsx"),
  route("clients/*", "routes/clients-404.tsx"),
] satisfies RouteConfig;
