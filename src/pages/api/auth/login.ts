import type { APIRoute } from 'astro'

export const prerender = false

const AUTH_WEBHOOK = 'https://jmfortiz.jasodev.es/webhook-test/eed310bd-4bf2-4aba-b911-c9014db4fa99'

export const POST: APIRoute = async ({ request }) => {
	let body: { email?: string; password?: string }
	try {
		body = await request.json()
	} catch {
		return new Response(JSON.stringify({ error: 'Cuerpo inválido' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		})
	}

	const { email, password } = body

	if (!email || !password) {
		return new Response(JSON.stringify({ error: 'Email y contraseña son obligatorios' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		})
	}

	try {
		const upstream = await fetch(AUTH_WEBHOOK, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email, password }),
		})

		if (!upstream.ok) {
			const errorData = await upstream.json().catch(() => ({}))
			const message = (errorData as any).message || 'Credenciales incorrectas'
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
	} catch {
		return new Response(JSON.stringify({ error: 'Error al conectar con el servicio de autenticación' }), {
			status: 502,
			headers: { 'Content-Type': 'application/json' },
		})
	}
}
