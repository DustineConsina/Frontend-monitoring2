import { NextRequest } from 'next/server'
import { getBackendApiUrl } from '@/lib/backend-api-url'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params
  if (!path.length || path.some((segment) => !segment || segment === '.' || segment === '..' || /[\\/]/.test(segment))) {
    return new Response('Invalid profile picture path', { status: 400 })
  }

  try {
    const backendUrl = new URL(getBackendApiUrl())
    const storagePrefix = `${backendUrl.pathname.replace(/\/+$/, '')}/storage/`
    const imagePath = path.map((segment) => encodeURIComponent(segment)).join('/')
    const imageUrl = new URL(`${storagePrefix}${imagePath}`, backendUrl.origin)
    if (imageUrl.origin !== backendUrl.origin || !imageUrl.pathname.startsWith(storagePrefix)) {
      return new Response('Invalid profile picture path', { status: 400 })
    }

    const response = await fetch(imageUrl, {
      cache: 'no-store',
    })

    if (!response.ok) {
      return new Response('Profile picture unavailable', { status: response.status })
    }

    return new Response(response.body, {
      status: 200,
      headers: {
        'Content-Type': response.headers.get('content-type') || 'application/octet-stream',
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    console.error('Failed to proxy tenant profile picture:', error)
    return new Response('Profile picture service unavailable', { status: 502 })
  }
}