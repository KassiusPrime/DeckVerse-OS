import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const GEMINI_KEY = Deno.env.get("GEMINI_API_KEY")!;

const supabase = createClient(SUPABASE_URL, SERVICE_KEY);

Deno.serve(async (req) => {
  try {
    const payload = await req.json();
    const table = payload?.table as string;
    const record = payload?.record;

    if (!record?.id || (record.synopsis && String(record.synopsis).trim().length > 25)) {
      return new Response(JSON.stringify({ skipped: true }), { status: 200 });
    }

    const isCollection = table === "collections";
    const prompt = isCollection
      ? `Escreva uma sinopse curta e direta (2 a 3 frases, PT-BR) para a coleção/obra "${record.name}" (${record.media_type || record.category || "Multiverso"}). Sem stats de RPG, sem inventar fatos. Retorne apenas JSON: {"synopsis":"...","tags":["..."]}`
      : `Escreva uma sinopse canônica em PT-BR usando bullets "• " separados por "\\n" para "${record.name}" (tipo: ${record.entity_type || "character"}, universo: ${record.continuity || record.collection_id}).
Regras: proibido stats de RPG (ATK/DEF/HP/%). Se não souber um dado, escreva "Desconhecido".
Campos:
- character: Nome completo, Época/Universo, Afiliações, Poderes principais, Principais feitos.
- boss: Escala de ameaça, Arco, Poderes de combate, Fraquezas, Feitos destrutivos.
- item: Tipo, Origem, Habilidades/Efeitos, Portadores, Papel na história.
Retorne apenas JSON: {"synopsis":"...","tags":["..."],"sub_group":"..."}`;

    const aiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${GEMINI_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
        }),
      }
    );

    const aiJson = await aiRes.json();
    if (!aiRes.ok) {
      return new Response(JSON.stringify({ ok: false, reason: "gemini_error", status: aiRes.status, detail: aiJson }), { status: 200 });
    }

    const rawText = (aiJson?.candidates?.[0]?.content?.parts?.[0]?.text || "{}")
      .replace(/```json\s*/gi, "")
      .replace(/```/g, "")
      .trim();
    const parsed = JSON.parse(rawText);

    if (!parsed?.synopsis) {
      return new Response(JSON.stringify({ ok: false, reason: "empty_ai", aiJson }), { status: 200 });
    }

    const updateData = isCollection
      ? { synopsis: parsed.synopsis, tags: Array.isArray(parsed.tags) ? parsed.tags : record.tags }
      : {
          synopsis: parsed.synopsis,
          tags: Array.isArray(parsed.tags) ? parsed.tags : record.tags,
          sub_group: parsed.sub_group || record.sub_group || "Geral",
        };

    const { error } = await supabase.from(table).update(updateData).eq("id", record.id);
    if (error) {
      return new Response(JSON.stringify({ ok: false, reason: "db_error", error }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: true, id: record.id }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
