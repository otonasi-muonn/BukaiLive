const requiredEnv = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "ADMIN_TOKEN_PEPPER"
] as const;

type RequiredEnv = (typeof requiredEnv)[number];

function readEnv(name: RequiredEnv): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  supabaseUrl: () => readEnv("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: () => readEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  supabaseServiceRoleKey: () => readEnv("SUPABASE_SERVICE_ROLE_KEY"),
  adminTokenPepper: () => readEnv("ADMIN_TOKEN_PEPPER"),
  // overlay key 署名用の鍵。未設定なら ADMIN_TOKEN_PEPPER にフォールバック（後方互換）。
  // 本番は独立した値を設定することを推奨。
  overlayKeySecret: () =>
    process.env.OVERLAY_KEY_SECRET ?? readEnv("ADMIN_TOKEN_PEPPER"),
  appUrl: () => process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
};

