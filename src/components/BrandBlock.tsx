'use client'

/** Company brand: logo + motto. `tone` matches surrounding UI surface. */
export function BrandBlock({
  tone = 'dark',
  compact = false,
  showAppName = true,
}: {
  /** dark = sidenav/topnav (dark bg); light = light panels */
  tone?: 'dark' | 'light'
  compact?: boolean
  showAppName?: boolean
}) {
  const logo =
    tone === 'light' ? '/yunatech-logo-light.jpg' : '/yunatech-logo-dark.jpg'
  return (
    <div className={`brand-block brand-block-${tone}${compact ? ' compact' : ''}`}>
      <img
        className="brand-logo"
        src={logo}
        alt="유나텍"
        width={compact ? 140 : 180}
        height={compact ? 94 : 120}
      />
      <div className="brand-copy">
        {showAppName && <span className="brand-app">일일업무보고</span>}
        <span className="brand-motto">고압 워텃젯 토탈 솔류선 기업</span>
      </div>
    </div>
  )
}
