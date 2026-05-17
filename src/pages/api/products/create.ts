import type { APIRoute } from 'astro'

export const prerender = false

const PRODUCTS_WEBHOOK = 'https://jmfortiz.jasodev.es/webhook-test/c1e4eea3-b827-4b3b-b6ff-32796a959c92'

export const POST: APIRoute = async ({ request }) => {
	const authHeader = request.headers.get('Authorization')
	console.log('[API create] Authorization recibido:', authHeader ? `${authHeader.substring(0, 50)}...` : 'NO RECIBIDO')

	let body: Record<string, unknown>
	try {
		body = await request.json()
	} catch {
		return new Response(JSON.stringify({ error: 'Cuerpo inválido' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		})
	}

	const { name, description, category, sku, price, stock, image } = body

	if (!name || !category || price == null || stock == null) {
		return new Response(JSON.stringify({ error: 'Nombre, categoría, precio y stock son obligatorios' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		})
	}

	const headers: Record<string, string> = {
		'Content-Type': 'application/json',
	}

	if (authHeader) {
		headers['Authorization'] = authHeader
		console.log('[API create] Reenviando token a webhook')
	} else {
		console.log('[API create] AVISO: No hay token, enviando sin autenticación')
	}

	try {
		const upstream = await fetch(PRODUCTS_WEBHOOK, {
			method: 'POST',
			headers,
			body: JSON.stringify({ name, description, category, sku, price, stock, image }),
		})

		if (!upstream.ok) {
			const errorData = await upstream.json().catch(() => ({}))
			const message = (errorData as any).message || (errorData as any).error || 'Error al crear el producto'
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
		console.error('[API create] Error:', err)
		return new Response(JSON.stringify({ error: 'Error al conectar con el servicio de productos' }), {
			status: 502,
			headers: { 'Content-Type': 'application/json' },
		})
	}
}
