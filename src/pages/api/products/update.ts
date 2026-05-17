import type { APIRoute } from 'astro'

export const prerender = false

const PRODUCTS_UPDATE_WEBHOOK = 'https://jmfortiz.jasodev.es/webhook-test/2d572259-1a29-43ab-a703-71276d88ca25'

export const PUT: APIRoute = async ({ request }) => {
	const authHeader = request.headers.get('Authorization')
	console.log('[API update] Authorization recibido:', authHeader ? `${authHeader.substring(0, 50)}...` : 'NO RECIBIDO')

	let body: Record<string, unknown>
	try {
		body = await request.json()
	} catch {
		return new Response(JSON.stringify({ error: 'Cuerpo inválido' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		})
	}

	const { id, name, description, category, sku, price, stock, image } = body

	if (!id) {
		return new Response(JSON.stringify({ error: 'ID del producto obligatorio' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		})
	}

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
		console.log('[API update] Reenviando token a webhook')
	} else {
		console.log('[API update] AVISO: No hay token, enviando sin autenticación')
	}

	try {
		const upstream = await fetch(PRODUCTS_UPDATE_WEBHOOK, {
			method: 'POST',
			headers,
			body: JSON.stringify({ id, name, description, category, sku, price, stock, image }),
		})

		if (!upstream.ok) {
			const errorData = await upstream.json().catch(() => ({}))
			const message = (errorData as any).message || (errorData as any).error || 'Error al actualizar el producto'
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
		console.error('[API update] Error:', err)
		return new Response(JSON.stringify({ error: 'Error al conectar con el servicio de productos' }), {
			status: 502,
			headers: { 'Content-Type': 'application/json' },
		})
	}
}
