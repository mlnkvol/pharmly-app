import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

type Body = {
  entityType: 'pharmacy' | 'medicine';
  entityId: number;
  targetLang: 'EN';
  fields: {
    name?: string;
    address?: string;
    inn?: string;
  };
};

serve(async (req) => {
  try {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const body = (await req.json()) as Body;

    const deeplKey = Deno.env.get('DEEPL_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!deeplKey || !supabaseUrl || !supabaseServiceRoleKey) {
      return new Response(JSON.stringify({ error: 'Missing env vars' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

    const translateOne = async (text: string) => {
      if (!text?.trim()) return '';

      const response = await fetch('https://api-free.deepl.com/v2/translate', {
        method: 'POST',
        headers: {
          'Authorization': `DeepL-Auth-Key ${deeplKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: [text],
          source_lang: 'UK',
          target_lang: body.targetLang,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`DeepL error ${response.status}: ${errText}`);
      }

      const data = await response.json();
      return data?.translations?.[0]?.text ?? text;
    };

    const translated: Record<string, string> = {};

    if (body.fields.name) {
      translated.name_en = await translateOne(body.fields.name);
    }

    if (body.fields.address) {
      translated.address_en = await translateOne(body.fields.address);
    }

    if (body.fields.inn) {
      translated.inn_en = await translateOne(body.fields.inn);
    }

    if (body.entityType === 'pharmacy') {
      const { error } = await supabase
        .from('pharmacies')
        .update(translated)
        .eq('id', body.entityId);

      if (error) throw error;
    }

    if (body.entityType === 'medicine') {
      const { error } = await supabase
        .from('medicines')
        .update(translated)
        .eq('id', body.entityId);

      if (error) throw error;
    }

    return new Response(JSON.stringify({ success: true, translated }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
});