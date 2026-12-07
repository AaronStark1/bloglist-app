import { startTransition, useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { registerPainter, registerStage } from './frame'
import { useNotify } from './notify'
import { useSession } from './session'

/**
 * Size a canvas to its box (× devicePixelRatio, capped) and paint it from the
 * shared frame loop. `draw(ctx, width, height, time)` works in CSS pixels.
 * `resolution` < 1 renders soft light at a fraction of the pixels.
 */
export function useCanvasPainter(ref, draw, { maxDpr = 2, resolution = 1 } = {}) {
  const drawRef = useRef(draw)
  useLayoutEffect(() => {
    drawRef.current = draw
  })

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    const size = { width: 0, height: 0, scale: 1 }

    const painter = registerPainter(canvas, (time) => {
      if (!size.width || !size.height) return
      ctx.setTransform(size.scale, 0, 0, size.scale, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, size.width, size.height)
      drawRef.current(ctx, size.width, size.height, time)
    })

    const resize = () => {
      size.width = canvas.clientWidth
      size.height = canvas.clientHeight
      size.scale = Math.min(window.devicePixelRatio || 1, maxDpr) * resolution
      canvas.width = Math.max(1, Math.round(size.width * size.scale))
      canvas.height = Math.max(1, Math.round(size.height * size.scale))
      painter.invalidate()
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    return () => {
      observer.disconnect()
      painter.dispose()
    }
  }, [ref, maxDpr, resolution])
}

/** Register a pinned stage with the scroll engine. */
export function useStage(stageRef, pinRef, { onProgress, derive } = {}) {
  const handlers = useRef({ onProgress, derive })
  useLayoutEffect(() => {
    handlers.current = { onProgress, derive }
  })

  useEffect(() => {
    if (!stageRef.current || !pinRef.current) return undefined
    return registerStage(stageRef.current, pinRef.current, {
      onProgress: (p) => handlers.current.onProgress?.(p),
      derive: (p) => handlers.current.derive?.(p) ?? {},
    })
  }, [stageRef, pinRef])
}

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · BlogList` : 'BlogList · an index of engineering writing'
  }, [title])
}

/**
 * One way to fail: an expired session signs out and returns to /login,
 * anything else becomes an error notification.
 */
export function useFailure() {
  const { signOut } = useSession()
  const notify = useNotify()
  const navigate = useNavigate()
  const location = useLocation()

  return useCallback(
    (error) => {
      if (error?.expired) {
        // Same transition as the navigation, so RequireAuth never sees the gap.
        startTransition(() => {
          signOut()
          navigate('/login', { replace: true, state: { from: location } })
        })
        notify(error.message, 'error')
        return
      }
      notify(error?.message || 'Something went wrong.', 'error')
    },
    [signOut, notify, navigate, location]
  )
}
