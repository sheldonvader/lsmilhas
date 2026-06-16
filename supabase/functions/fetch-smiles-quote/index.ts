import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Require authenticated caller
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }
    const authClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )
    const { data: { user }, error: authError } = await authClient.auth.getUser()
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const { origin, destination, depart_date, adults = 1 } = await req.json()

    if (!origin || !destination || !depart_date) {
      return new Response(
        JSON.stringify({ error: 'origin, destination e depart_date são obrigatórios' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`Buscando cotação Smiles: ${origin} → ${destination} em ${depart_date}, ${adults} adulto(s)`)

    // ============================================================
    // TODO: Substituir este bloco pela chamada real à API da Smiles
    // O usuário precisa capturar o endpoint via DevTools (F12 → Network → Fetch/XHR)
    // e fornecer: URL, Method, Headers, Payload
    // ============================================================
    
    // Placeholder: Endpoint da Smiles (a ser preenchido)
    const SMILES_API_URL = Deno.env.get('SMILES_API_URL') || ''
    const SMILES_API_KEY = Deno.env.get('SMILES_API_KEY') || ''

    if (!SMILES_API_URL) {
      return new Response(
        JSON.stringify({ 
          error: 'Endpoint da Smiles ainda não configurado. Capture o endpoint via DevTools e configure as secrets SMILES_API_URL e SMILES_API_KEY.',
          setup_required: true 
        }),
        { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Exemplo de chamada (ajustar conforme endpoint real capturado)
    const smilesResponse = await fetch(SMILES_API_URL, {
      method: 'GET', // ajustar para POST se necessário
      headers: {
        'Content-Type': 'application/json',
        ...(SMILES_API_KEY ? { 'Authorization': `Bearer ${SMILES_API_KEY}` } : {}),
        // Adicionar headers capturados do DevTools aqui
      },
      // Se for POST, descomentar e ajustar:
      // body: JSON.stringify({
      //   originAirportCode: origin,
      //   destinationAirportCode: destination,
      //   departureDate: depart_date,
      //   adults: adults,
      //   cabinType: 'economy',
      //   tripType: 'oneway',
      // }),
    })

    if (!smilesResponse.ok) {
      const errorText = await smilesResponse.text()
      console.error('Erro na API Smiles:', smilesResponse.status, errorText)
      return new Response(
        JSON.stringify({ error: `Erro na API Smiles: ${smilesResponse.status}`, details: errorText }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const smilesData = await smilesResponse.json()
    console.log('Response Smiles (preview):', JSON.stringify(smilesData).substring(0, 500))

    // TODO: Ajustar extração conforme estrutura real do response
    // Exemplo genérico - adaptar aos campos reais:
    const miles = smilesData?.miles ?? smilesData?.bestPricing?.miles ?? 0
    const cash_total = smilesData?.money?.amount ?? smilesData?.bestPricing?.money?.amount ?? 0
    const taxes = smilesData?.taxes?.amount ?? smilesData?.bestPricing?.taxes?.amount ?? 0

    const net_cash = cash_total - taxes
    const milheiros = miles / 1000
    const cpm = milheiros > 0 ? net_cash / milheiros : 0

    console.log(`Resultado: ${miles} milhas, R$${cash_total}, taxas R$${taxes}, CPM: ${cpm.toFixed(2)}`)

    // Salvar no banco
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const { data: quote, error: insertError } = await supabase
      .from('flight_quotes')
      .insert({
        program: 'smiles',
        origin: origin.toUpperCase(),
        destination: destination.toUpperCase(),
        depart_date,
        cabin: 'economy',
        trip_type: 'oneway',
        adults,
        miles,
        cash_total,
        taxes,
        net_cash,
        cpm: parseFloat(cpm.toFixed(4)),
      })
      .select()
      .single()

    if (insertError) {
      console.error('Erro ao salvar cotação:', insertError)
      return new Response(
        JSON.stringify({ error: 'Erro ao salvar cotação', details: insertError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify(quote),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (err) {
    console.error('Erro inesperado:', err)
    return new Response(
      JSON.stringify({ error: 'Erro inesperado', details: err.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
