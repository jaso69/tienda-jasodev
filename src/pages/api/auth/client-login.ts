import type { APIRoute } from 'astro'

export const prerender = false

const CLIENT_LOGIN_WEBHOOK = 'https://jmfortiz.jasodev.es/webhook-test/2f0e178b-0884-4848-8c2e-5787f84d3f50'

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
		const upstream = await fetch(CLIENT_LOGIN_WEBHOOK, {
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
		const raw = Array.isArray(data) ? data[0] : data
		const { password: _, passwordMatches: __, ...rest } = raw || {}
		const user = {
			name: rest.nombre ? `${rest.nombre} ${rest.apellido1 || ''}`.trim() : (rest.email || 'Usuario'),
			email: rest.email,
			id: rest.id,
			...rest,
		}
		const token = raw?.token || user.id || user.email || 'unknown'
		return new Response(JSON.stringify({ user, token }), {
			status: 200,
			headers: { 'Content-Type': 'application/json' },
		})
	} catch (err) {
		console.error('[API client-login] Error:', err)
		return new Response(JSON.stringify({ error: 'Error al conectar con el servicio de autenticación' }), {
			status: 502,
			headers: { 'Content-Type': 'application/json' },
		})
	}
}
