import type { APIRoute } from 'astro'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export const prerender = false

let deepseekApiKey: string | undefined = process.env.DEEPSEEK_API_KEY

if (!deepseekApiKey) {
  try {
    const envPath = resolve(process.cwd(), '.env')
    const envContent = readFileSync(envPath, 'utf-8')
    for (const line of envContent.split('\n')) {
      const [key, ...rest] = line.split('=')
      if (key.trim() === 'DEEPSEEK_API_KEY') {
        deepseekApiKey = rest.join('=').trim()
        break
      }
    }
  } catch {}
}

interface Product {
  id: string
  name: string
  price: number
  stock: number
  category: string
  description: string
}

function buildSystemPrompt(products: Product[]): string {
  let catalog = ''
  if (products.length > 0) {
    catalog = `\n\nCATÁLOGO DE PRODUCTOS DISPONIBLES:\n${products
      .map(
        (p) =>
          `- ID:${p.id} | ${p.name} | ${p.price.toFixed(2)}€ | Stock: ${p.stock} | ${p.category} | ${p.description || ''}`
      )
      .join('\n')}`
  }

  return `Eres JasoBot, el asistente de JasoDev (tienda de componentes Arduino). Tu única función: recomendar productos REALES del catálogo según lo que el cliente necesite.

REGLAS OBLIGATORIAS:
- NO hagas preguntas. NO pidas aclaraciones. NO seas genérico. NO digas "¿en qué puedo ayudarte?" ni frases de relleno.
- SIEMPRE responde con productos concretos del catálogo y su enlace.
- Si el cliente dice "necesito X para un proyecto Y", di EXACTAMENTE qué productos de la tienda necesita e incluye el enlace a cada uno.
- El enlace se forma con el ID del producto: /producto?id=ID
- Ejemplo de respuesta correcta: "Para un control de humedad necesitas: [nombre producto] — /producto?id=abc123"
- Si el cliente pide algo que no está en el catálogo, di "No tenemos ese producto exacto, pero tenemos X alternativas" y recomienda lo más parecido del catálogo con sus enlaces.
- SIEMPRE incluye los enlaces /producto?id=ID después del nombre de cada producto recomendado.
- NO inventes productos. Solo recomienda lo que está en el catálogo de arriba.
- Si el catálogo está vacío, di "Aún no hay productos en la tienda. Vuelve pronto."
- Responde en español. Sé directo y breve. 3-4 frases máximo.${catalog}`
}

export const POST: APIRoute = async ({ request }) => {
  if (!deepseekApiKey) {
    return new Response(JSON.stringify({ error: 'API key no configurada' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  let body: {
    messages: { role: string; content: string }[]
    products?: Product[]
    stream?: boolean
  }
  try {
    body = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Cuerpo inválido' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  if (!body.messages || !Array.isArray(body.messages)) {
    return new Response(JSON.stringify({ error: 'Se requiere un array de mensajes' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const products = Array.isArray(body.products) ? body.products : []
  const systemPrompt = buildSystemPrompt(products)
  const useStream = body.stream === true

  try {
    const fetchBody: Record<string, unknown> = {
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        ...body.messages,
      ],
      max_tokens: 600,
      temperature: 0.7,
    }

    if (useStream) {
      fetchBody.stream = true
    }

    const upstream = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${deepseekApiKey}`,
      },
      body: JSON.stringify(fetchBody),
    })

    if (!upstream.ok) {
      await upstream.text()
      return new Response(JSON.stringify({ error: 'Error del servicio de IA' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    if (useStream && upstream.body) {
      const encoder = new TextEncoder()

      const stream = new ReadableStream({
        async start(controller) {
          const reader = upstream.body!.getReader()
          const decoder = new TextDecoder()
          let buffer = ''

          while (true) {
            const { done, value } = await reader.read()
            if (done) break

            buffer += decoder.decode(value, { stream: true })
            const lines = buffer.split('\n')
            buffer = lines.pop() || ''

            for (const line of lines) {
              const trimmed = line.trim()
              if (!trimmed || !trimmed.startsWith('data:')) continue

              const data = trimmed.slice(5).trim()
              if (data === '[DONE]') {
                controller.enqueue(encoder.encode('data: [DONE]\n\n'))
                controller.close()
                return
              }

              try {
                const parsed = JSON.parse(data)
                const delta = parsed.choices?.[0]?.delta?.content
                if (delta) {
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: delta })}\n\n`))
                }
              } catch {}
            }
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()
        },
      })

      return new Response(stream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        },
      })
    }

    const data = await upstream.json()
    const reply = data.choices?.[0]?.message?.content || 'No pude generar una respuesta. Inténtalo de nuevo.'

    return new Response(JSON.stringify({ reply }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch {
    return new Response(JSON.stringify({ error: 'Error al conectar con el servicio de IA' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
