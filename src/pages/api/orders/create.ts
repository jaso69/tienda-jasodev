import type { APIRoute } from 'astro'

export const prerender = false

export const POST: APIRoute = async ({ request }) => {
	const authHeader = request.headers.get('Authorization')

	let body: Record<string, unknown>
	try {
		body = await request.json()
	} catch {
		return new Response(JSON.stringify({ error: 'Cuerpo inválido' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		})
	}

	const { products, total } = body

	if (!products || !Array.isArray(products) || products.length === 0) {
		return new Response(JSON.stringify({ error: 'El pedido debe contener al menos un producto' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		})
	}

	console.log('[API orders] Pedido recibido:', JSON.stringify({ total, items: products.length, auth: !!authHeader }))

	return new Response(JSON.stringify({
		success: true,
		message: 'Pedido registrado correctamente',
		orderId: `ORD-${Date.now()}`,
	}), {
		status: 200,
		headers: { 'Content-Type': 'application/json' },
	})
}
