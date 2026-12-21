import React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

export default function AdminSettingsPage() {
  const supabaseReady = isSupabaseServerConfigured();
  const visionReady = Boolean(process.env.OPENAI_API_KEY);

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Platform Settings
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Runtime integration status and security configuration for DARKFOX.IN.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Backend &amp; AI Integrations</CardTitle>
          <CardDescription>
            Environment status (secrets are never exposed to the browser)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between py-2 border-b border-zinc-100">
            <div>
              <p className="font-medium text-zinc-900">Database &amp; Auth Mode</p>
              <p className="text-xs text-zinc-500">
                Uses Supabase PostgreSQL + RLS when configured, or Local Demo Repository otherwise.
              </p>
            </div>
            <Badge variant={supabaseReady ? "success" : "warning"}>
              {supabaseReady ? "Supabase Connected" : "Local Demo Mode"}
            </Badge>
          </div>
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="font-medium text-zinc-900">Menu Card OCR / Vision API</p>
              <p className="text-xs text-zinc-500">
                Uses OpenAI Vision when OPENAI_API_KEY is set, or Demo Extraction Mode otherwise.
              </p>
            </div>
            <Badge variant={visionReady ? "success" : "warning"}>
              {visionReady ? "OpenAI Vision Active" : "Demo Extraction Mode"}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
