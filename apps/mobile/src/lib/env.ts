export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "",
  appEnv: process.env.EXPO_PUBLIC_APP_ENV ?? "development",
};

export function isSupabaseConfigured(): boolean {
  return (
    env.supabaseUrl.startsWith("http") &&
    env.supabaseAnonKey.length > 10 &&
    !env.supabaseUrl.includes("your-project-ref")
  );
}
