import { ImageResponse } from 'next/og'

export const runtime = 'nodejs'

function num(value: string | null, fallback = 0): number {
  if (value === null) return fallback
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : fallback
}

function money(value: number): string {
  return `$${Math.round(value).toLocaleString('en-US')}`
}

export async function GET(req: Request): Promise<ImageResponse> {
  const { searchParams } = new URL(req.url)
  const monthly = num(searchParams.get('monthly'))
  const annual = num(searchParams.get('annual'))
  const pct = num(searchParams.get('pct'))

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 64,
          background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 55%, #312e81 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: '#818cf8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 26,
              fontWeight: 700,
              color: '#0f172a',
            }}
          >
            M
          </div>
          <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: -0.5 }}>Meterline</div>
          <div style={{ fontSize: 24, color: '#c7d2fe', marginLeft: 8 }}>LLM Cost Optimizer</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 30, color: '#c7d2fe' }}>Potential monthly savings</div>
          <div style={{ fontSize: 132, fontWeight: 800, lineHeight: 1, letterSpacing: -4 }}>
            {money(monthly)}
          </div>
          <div style={{ display: 'flex', fontSize: 34, color: '#a5b4fc' }}>
            {`${money(annual)} per year · ${Math.round(pct)}% lower spend`}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 24, color: '#c7d2fe' }}>
          <div>Deterministic cost engine · 6 providers · 16 models</div>
          <div>meterline.app</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
