import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function getDefaultPublishableKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}");
    return typeof keys?.default === "string" ? keys.default : "";
  } catch {
    return "";
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed." }), {
      headers: { ...corsHeaders, "Content-Type": "application/json", "Allow": "POST" },
      status: 405,
    });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized: missing Authorization header." }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 401,
      });
    }

    const token = authHeader.replace(/^Bearer /, "");
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabasePublishableKey = getDefaultPublishableKey();
    if (!supabaseUrl || !supabasePublishableKey) throw new Error("Supabase authentication is not configured.");

    const supabaseClient = createClient(supabaseUrl, supabasePublishableKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    const user = userData?.user;
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized: You must be signed in to use AI Roleplay." }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 401,
      });
    }

    const requestData = await req.json();
    const { scenario, level = "A1", nativeLanguage = "en", history = [], userMessage } = requestData;
    if (!userMessage || typeof userMessage !== "string" || userMessage.length > 500) {
      throw new Error("Invalid or overly long userMessage.");
    }

    const clientIP = req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for") || "unknown";
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000).toISOString();
    const { count: countMin, error: errorMin } = await supabaseClient
      .from("voc_ai_request_logs")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gt("created_at", oneMinuteAgo);
    if (errorMin) throw errorMin;
    if (countMin && countMin >= 20) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded: Max 20 AI requests per minute." }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 429,
      });
    }

    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count: countDay, error: errorDay } = await supabaseClient
      .from("voc_ai_request_logs")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gt("created_at", twentyFourHoursAgo);
    if (errorDay) throw errorDay;
    if (countDay && countDay >= 400) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded: Max 400 AI requests per day." }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 429,
      });
    }

    const { error: logError } = await supabaseClient
      .from("voc_ai_request_logs")
      .insert({ user_id: user.id, action: "roleplay", ip_address: clientIP });
    if (logError) throw logError;

    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) throw new Error("GEMINI_API_KEY is not configured in the server environment.");

    const langMap: Record<string, string> = { en: "English", he: "Hebrew", es: "Spanish", fr: "French" };
    const targetLang = langMap[nativeLanguage] || "English";
    const safeHistory = Array.isArray(history) ? history.slice(-6).map((h: any) => `${h.role}: ${String(h.text || "").slice(0, 200)}`).join("\n") : "";

    const prompt = `You are a helpful Russian conversation partner in a roleplay scenario ("${String(scenario || "cafe").slice(0, 64)}") calibrated to CEFR level ${String(level).slice(0, 8)}.
Recent turns:
${safeHistory}
Learner's message: "${userMessage}"

Respond naturally in Russian (1-2 short sentences matching level ${level}). Include brief constructive feedback in ${targetLang} on the learner's Russian (or a helpful tip if they wrote in another language) and 2-3 natural Russian reply options they can try next.
Return strictly JSON matching the schema.`;

    const responseSchema = {
      type: "OBJECT",
      properties: {
        replyRu: { type: "STRING" },
        replyTranslit: { type: "STRING" },
        replyTranslation: { type: "STRING" },
        feedback: { type: "STRING" },
        suggestedReplies: { type: "ARRAY", items: { type: "STRING" } },
      },
      required: ["replyRu", "replyTranslit", "replyTranslation", "feedback", "suggestedReplies"],
    };

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent?key=${apiKey}`;
    const geminiRes = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema,
          temperature: 0.7,
        },
      }),
    });

    if (!geminiRes.ok) {
      throw new Error(`Gemini API returned ${geminiRes.status}`);
    }

    const geminiData = await geminiRes.json();
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(rawText);

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error?.message || "Roleplay failed." }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
