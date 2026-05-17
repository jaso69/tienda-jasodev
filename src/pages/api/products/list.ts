import type { APIRoute } from 'astro'

export const prerender = false

const PRODUCTS_LIST_WEBHOOK = 'https://jmfortiz.jasodev.es/webhook-test/e5b4ea5b-9609-4219-8fd2-9cf44389ece2'

export const GET: APIRoute = async ({ request }) => {
	const authHeader = request.headers.get('Authorization')

	const headers: Record<string, string> = {
		'Accept': 'application/json',
	}

	if (authHeader) {
		headers['Authorization'] = authHeader
	}

	try {
		const upstream = await fetch(PRODUCTS_LIST_WEBHOOK, {
			method: 'GET',
			headers,
		})

		if (!upstream.ok) {
			const errorData = await upstream.json().catch(() => ({}))
			const message = (errorData as any).message || (errorData as any).error || 'Error al obtener los productos'
			console.log('[API list] Upstream falló:', upstream.status, message)
			return new Response(JSON.stringify([]), {
				status: 200,
				headers: { 'Content-Type': 'application/json' },
			})
		}

		const data = await upstream.json()
		const products = Array.isArray(data) ? data : data.products || data.data || []
		return new Response(JSON.stringify(products), {
			status: 200,
			headers: { 'Content-Type': 'application/json' },
		})
	} catch {
		return new Response(JSON.stringify({ error: 'Error al conectar con el servicio de productos' }), {
			status: 502,
			headers: { 'Content-Type': 'application/json' },
		})
	}
}
