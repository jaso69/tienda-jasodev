import type { APIRoute } from 'astro'

export const prerender = false

const REGISTER_WEBHOOK = 'https://jmfortiz.jasodev.es/webhook-test/57e4292b-b529-422c-a6d9-bd24d0112344'

export const POST: APIRoute = async ({ request }) => {
	let body: {
		nombre?: string; apellido1?: string; apellido2?: string
		direccion?: string; ciudad?: string; provincia?: string; codigo_postal?: string
		email?: string; telefono?: string; password?: string
	}
	try {
		body = await request.json()
	} catch {
		return new Response(JSON.stringify({ error: 'Cuerpo inválido' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		})
	}

	const { nombre, apellido1, apellido2, direccion, ciudad, provincia, codigo_postal, email, telefono, password } = body

	if (!nombre || !apellido1 || !direccion || !ciudad || !provincia || !codigo_postal || !email || !password) {
		return new Response(JSON.stringify({ error: 'Nombre, apellidos, dirección, ciudad, provincia, código postal, email y contraseña son obligatorios' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		})
	}

	try {
		const upstream = await fetch(REGISTER_WEBHOOK, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ nombre, apellido1, apellido2, direccion, ciudad, provincia, codigo_postal, email, telefono, password }),
		})

		if (!upstream.ok) {
			const errorData = await upstream.json().catch(() => ({}))
			const message = (errorData as any).message || (errorData as any).error || 'Error al registrar el usuario'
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
		return new Response(JSON.stringify({ error: 'Error al conectar con el servicio de registro' }), {
			status: 502,
			headers: { 'Content-Type': 'application/json' },
		})
	}
}
