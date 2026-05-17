import type { APIRoute } from 'astro'

export const prerender = false

const PRODUCTS_DELETE_WEBHOOK = 'https://jmfortiz.jasodev.es/webhook-test/460ad0a7-22ac-4c7c-973f-109948bef30f'

export const POST: APIRoute = async ({ request }) => {
	let body: Record<string, unknown>
	try {
		body = await request.json()
	} catch {
		return new Response(JSON.stringify({ error: 'Cuerpo inválido' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		})
	}

	const { id } = body

	if (!id) {
		return new Response(JSON.stringify({ error: 'ID del producto obligatorio' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		})
	}

	const authHeader = request.headers.get('Authorization')
	console.log('[API delete] Authorization recibido:', authHeader ? `${authHeader.substring(0, 50)}...` : 'NO RECIBIDO')

	const headers: Record<string, string> = {
		'Content-Type': 'application/json',
	}

	if (authHeader) {
		headers['Authorization'] = authHeader
		console.log('[API delete] Reenviando token a webhook')
	} else {
		console.log('[API delete] AVISO: No hay token, enviando sin autenticación')
	}

	try {
		const upstream = await fetch(PRODUCTS_DELETE_WEBHOOK, {
			method: 'POST',
			headers,
			body: JSON.stringify({ id }),
		})

		if (!upstream.ok) {
			const errorData = await upstream.json().catch(() => ({}))
			const message = (errorData as any).message || (errorData as any).error || 'Error al eliminar el producto'
			return new Response(JSON.stringify({ error: message }), {
				status: upstream.status,
				headers: { 'Content-Type': 'application/json' },
			})
		}

		const data = await upstream.json()
		return new Response(JSON.stringify(data), {
			status: 200,
			headers: { 'Content-Type': 'application/json' },
		})
	} catch (err) {
		console.error('[API delete] Error:', err)
		return new Response(JSON.stringify({ error: 'Error al conectar con el servicio de productos' }), {
			status: 502,
			headers: { 'Content-Type': 'application/json' },
		})
	}
}
