import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { LayoutDashboard, ScanEye } from 'lucide-react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { getHealth, type Health } from '@/lib/api'
import { cn } from '@/lib/utils'
import DetectView, { type DetectState } from '@/features/detect/DetectView'
import DashboardView from '@/features/dashboard/DashboardView'

export type ServerState = { kind: 'connecting' } | { kind: 'offline' } | { kind: 'ok'; health: Health }

function useServer(): ServerState {
  const [state, setState] = useState<ServerState>({ kind: 'connecting' })
  useEffect(() => {
    let alive = true
    let timer: number
    const poll = async () => {
      try {
        const h = await getHealth()
        if (!alive) return
        setState({ kind: 'ok', health: h })
        if (!h.ready && !h.error) timer = window.setTimeout(poll, 1500)
      } catch {
        if (!alive) return
        setState({ kind: 'offline' })
        timer = window.setTimeout(poll, 4000)
      }
    }
    poll()
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [])
  return state
}

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="relative grid size-9 place-items-center rounded-[11px] bg-[linear-gradient(135deg,#0D4C3C,#0A3622)] shadow-[0_8px_24px_-8px_rgba(10,54,34,.6),inset_0_1px_0_rgba(255,255,255,.15)]">
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="#C5A059" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 13h3.5l2.2-5.5 3.6 10 2.2-4.5H21" />
        </svg>
      </div>
      <div className="leading-tight">
        <div className="text-[15px] font-semibold tracking-[-0.02em]">FightSense</div>
        <div className="font-mono text-[10.5px] tracking-[0.06em] text-[#1A1A1A]/55">X3D-S · violence detection</div>
      </div>
    </div>
  )
}

function StatusPill({ server }: { server: ServerState }) {
  let tone = 'bg-[#C5A059]', label = 'Connecting', pulse = true
  if (server.kind === 'offline') { tone = 'bg-fight'; label = 'Server offline'; pulse = false }
  if (server.kind === 'ok') {
    const h = server.health
    if (h.error) { tone = 'bg-fight'; label = 'Model error'; pulse = false }
    else if (!h.ready) { tone = 'bg-[#C5A059]'; label = 'Loading model' }
    else { tone = 'bg-[#0D4C3C]'; label = h.mock ? 'Mock mode' : `Model ready · ${h.device?.toUpperCase()}`; pulse = false }
  }
  return (
    <div className="hidden items-center gap-2.5 rounded-full border border-[#1A1A1A]/10 bg-[#1A1A1A]/[0.03] px-3.5 py-2 font-mono text-[11px] tracking-[0.04em] text-[#1A1A1A]/75 md:flex">
      <span className="relative flex size-2">
        {pulse && <span className={cn('absolute inline-flex size-full animate-ping rounded-full opacity-60', tone)} />}
        <span className={cn('relative inline-flex size-2 rounded-full', tone)} />
      </span>
      {label}
    </div>
  )
}

function Ambient() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[#F4EFE6]" />
      <div className="absolute -left-[20%] -top-[30%] h-[80vh] w-[70vw] rounded-full bg-[radial-gradient(closest-side,rgba(197,160,89,.16),transparent)] blur-2xl" />
      <div className="absolute -right-[15%] top-[10%] h-[70vh] w-[55vw] rounded-full bg-[radial-gradient(closest-side,rgba(13,76,60,.08),transparent)] blur-2xl" />
      <div className="absolute bottom-[-30%] left-[20%] h-[70vh] w-[60vw] rounded-full bg-[radial-gradient(closest-side,rgba(197,160,89,.1),transparent)] blur-2xl" />
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(26,26,26,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(26,26,26,.045) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, #000 30%, transparent 75%)',
        }}
      />
    </div>
  )
}

export default function App() {
  const server = useServer()
  const [tab, setTab] = useState('detect')
  const [detect, setDetect] = useState<DetectState>({ file: null, url: null, result: null })
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  return (
    <Tabs value={tab} onValueChange={(v) => { setTab(v); window.scrollTo({ top: 0 }) }} className="min-h-screen">
      <Ambient />
      <header
        className={cn(
          'sticky top-0 z-50 transition-all duration-500',
          scrolled ? 'border-b border-[#1A1A1A]/[0.08] bg-[#F4EFE6]/80 backdrop-blur-2xl' : 'border-b border-transparent',
        )}
      >
        <div className="mx-auto flex h-[72px] max-w-[1240px] items-center justify-between gap-6 px-6 md:px-10">
          <Logo />
          <TabsList>
            {[
              { v: 'detect', label: 'Detect', icon: <ScanEye /> },
              { v: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard /> },
            ].map((t) => (
              <TabsTrigger key={t.v} value={t.v}>
                {tab === t.v && (
                  <motion.span
                    layoutId="tab-pill"
                    className="absolute inset-0 rounded-full bg-[#0D4C3C] shadow-[inset_0_1px_0_rgba(255,255,255,.12)]"
                    transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">{t.icon}{t.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>
          <StatusPill server={server} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1240px] px-6 pb-28 md:px-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45, ease: [0.2, 0.7, 0.1, 1] }}
          >
            {tab === 'detect' ? (
              <TabsContent value="detect" forceMount>
                <DetectView server={server} state={detect} setState={setDetect} />
              </TabsContent>
            ) : (
              <TabsContent value="dashboard" forceMount>
                <DashboardView videoUrl={detect.url} />
              </TabsContent>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-[#1A1A1A]/[0.08]">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-6 py-8 text-[13px] text-[#1A1A1A]/60 md:px-10">
          <span>FightSense · X3D-S fine-tuned on Real Life Violence Situations</span>
          <span className="flex items-center gap-4">
            <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#C5A059]" />Violence</span>
            <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#0D4C3C]" />Non-violence</span>
          </span>
        </div>
      </footer>
    </Tabs>
  )
}
