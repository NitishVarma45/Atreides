import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  AlertTriangle, ArrowRight, CheckCircle2, Clock3, Cpu, FileVideo, Film, Gauge as GaugeIcon, Layers3,
  Loader2, RefreshCw, ScanLine, ShieldAlert, ShieldCheck, Sparkles, UploadCloud,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { predict, fmtTime, type Prediction } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { ServerState } from '@/App'

type Phase = 'idle' | 'ready' | 'analyzing' | 'done' | 'error'

export interface DetectState {
  file: File | null
  url: string | null
  result: Prediction | null
}

const STEPS = [
  { icon: <Film />, label: 'Decoding video', sub: 'OpenCV · short side → 224, centre crop' },
  { icon: <Layers3 />, label: 'Cutting 5-second segments', sub: 'matches the training clip length' },
  { icon: <ScanLine />, label: 'Sampling 13 frames each', sub: '160 × 160 · normalised' },
  { icon: <Cpu />, label: 'Scoring with X3D-S', sub: 'softmax probability of violence' },
]

export default function DetectView({
  server, state, setState,
}: { server: ServerState; state: DetectState; setState: (s: DetectState) => void }) {
  const [phase, setPhase] = useState<Phase>(state.result ? 'done' : state.file ? 'ready' : 'idle')
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState(0)
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const threshold = server.kind === 'ok' && server.health.threshold != null ? server.health.threshold : 0.3

  const choose = (f: File) => {
    if (state.url) URL.revokeObjectURL(state.url)
    setState({ file: f, url: URL.createObjectURL(f), result: null })
    setPhase('ready')
    setError(null)
  }

  useEffect(() => {
    if (phase !== 'analyzing') return
    setStep(0)
    const t = window.setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 900)
    return () => clearInterval(t)
  }, [phase])

  const analyze = async () => {
    if (!state.file) return
    setPhase('analyzing')
    setError(null)
    const t0 = performance.now()
    try {
      const res = await predict(state.file)
      const wait = Math.max(0, 2600 - (performance.now() - t0))
      await new Promise((r) => setTimeout(r, wait))
      setState({ ...state, result: res })
      setPhase('done')
    } catch (e) {
      const msg = e instanceof TypeError
        ? 'Could not reach the model server. Run python server.py and open http://localhost:8000.'
        : (e as Error).message
      setError(msg)
      setPhase('error')
    }
  }

  const seek = (t: number) => {
    if (video.current) {
      video.current.currentTime = t
      video.current.play().catch(() => {})
    }
  }

  const offline = server.kind === 'offline'
  const modelError = server.kind === 'ok' && server.health.error

  return (
    <div>
      {/* ------------------------------------------------------------ hero */}
      <section className="grid items-end gap-10 pb-12 pt-14 md:pt-20 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
        <div>
          <Badge variant="brand" className="mb-6"><Sparkles />Runs locally · nothing is uploaded online</Badge>
          <h1 className="text-[52px] font-semibold leading-[0.98] tracking-[-0.05em] md:text-[84px]">
            Is it a <span className="text-gradient-fight">fight</span>
            <span className="text-[#1A1A1A]/30">?</span>
          </h1>
          <p className="mt-6 max-w-[560px] text-[17px] leading-[1.65] text-[#1A1A1A]/70">
            Upload a clip. FightSense splits it into 5-second segments, reads 13 frames from each with a
            fine-tuned X3D-S, and flags the video if <span className="font-medium text-[#1A1A1A]">any</span> segment crosses the threshold.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[
            { k: '5 s', v: 'per segment' },
            { k: '13', v: 'frames read' },
            { k: threshold.toFixed(2), v: 'threshold' },
          ].map((s) => (
            <div key={s.v} className="rounded-2xl border border-white/[0.07] bg-[linear-gradient(180deg,#0D4C3C,#0A3622)] px-4 py-4 text-[#F4EFE6]">
              <div className="text-[26px] font-semibold tracking-[-0.04em] text-zinc-100">{s.k}</div>
              <div className="mt-0.5 text-[12.5px] text-muted-foreground">{s.v}</div>
            </div>
          ))}
        </div>
      </section>

      {(offline || modelError) && (
        <Card className="mb-6 flex items-start gap-4 border-amber-400/20 bg-amber-400/[0.05] p-5">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-300" />
          <div className="text-[14px] leading-relaxed text-zinc-300">
            {offline ? (
              <>The model server isn't running. In the notebook's Python environment, open the <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[12.5px]">fightsense_app</code> folder and run <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[12.5px]">python server.py</code>, then open <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[12.5px]">http://localhost:8000</code>.</>
            ) : (
              <>The server could not load the model: <code className="font-mono text-[12.5px] text-amber-200">{String(modelError)}</code></>
            )}
          </div>
        </Card>
      )}

      {/* ------------------------------------------------------------ studio */}
      <section className="grid gap-6 lg:grid-cols-[1.08fr_1fr]">
        {/* input */}
        <Card className="overflow-hidden p-2">
          <div className="flex items-center justify-between px-5 pb-3 pt-4">
            <div className="flex items-center gap-2.5 text-[14px] font-medium"><FileVideo className="size-4 text-zinc-400" />Input video</div>
            <span className="font-mono text-[11px] tracking-[0.06em] text-muted-foreground">
              {phase === 'idle' ? 'WAITING' : phase === 'analyzing' ? 'ANALYZING' : phase === 'done' ? 'ANALYZED' : phase === 'error' ? 'ERROR' : 'READY'}
            </span>
          </div>

          <input
            ref={input}
            type="file"
            hidden
            accept="video/*,.mp4,.avi,.mov,.mkv,.webm,.mpeg,.mpg,.wmv,.flv,.m4v"
            onChange={(e) => e.target.files?.[0] && choose(e.target.files[0])}
          />

          {!state.url ? (
            <button
              onClick={() => input.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setOver(true) }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) choose(f) }}
              className={cn(
                'group relative flex min-h-[400px] w-full cursor-pointer flex-col items-center justify-center gap-5 rounded-[18px] border border-dashed px-8 text-center transition-all duration-500',
                over ? 'border-brand/70 bg-brand/[0.07]' : 'border-white/[0.12] bg-white/[0.015] hover:border-white/25 hover:bg-white/[0.03]',
              )}
            >
              <div className="relative">
                <div className="absolute inset-0 rounded-3xl bg-brand/40 blur-2xl transition-opacity duration-500 group-hover:opacity-100 opacity-50" />
                <div className="relative grid size-16 place-items-center rounded-2xl bg-[linear-gradient(135deg,rgba(197,160,89,.9),rgba(214,184,120,.85))] shadow-[inset_0_1px_0_rgba(255,255,255,.35)]">
                  <UploadCloud className="size-7 text-white" />
                </div>
              </div>
              <div>
                <div className="text-[19px] font-semibold tracking-[-0.025em]">Drop a video here</div>
                <div className="mt-1.5 text-[14px] text-muted-foreground">or <span className="text-zinc-200 underline decoration-white/25 underline-offset-4">browse your files</span></div>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {['MP4', 'AVI', 'MOV', 'MKV', 'WEBM'].map((x) => <Badge key={x}>{x}</Badge>)}
              </div>
            </button>
          ) : (
            <div className="px-3 pb-3">
              <div className="relative overflow-hidden rounded-[16px] border border-white/[0.06] bg-black">
                <video ref={video} src={state.url} controls muted playsInline className="block aspect-video w-full object-contain" />
                <AnimatePresence>{phase === 'analyzing' && <ScanOverlay />}</AnimatePresence>
              </div>
              <div className="mt-4 flex items-center justify-between gap-4 px-1">
                <div className="min-w-0">
                  <div className="truncate text-[14.5px] font-medium">{state.file?.name}</div>
                  <div className="mt-0.5 font-mono text-[11.5px] text-muted-foreground">{((state.file?.size ?? 0) / 1048576).toFixed(1)} MB</div>
                </div>
              </div>
              <div className="mt-5 flex gap-2.5">
                <Button variant="brand" size="lg" className="flex-1" onClick={analyze} disabled={phase === 'analyzing'}>
                  {phase === 'analyzing' ? <><Loader2 className="animate-spin" />Analyzing…</> : <>Analyze video<ArrowRight /></>}
                </Button>
                <Button variant="outline" size="lg" onClick={() => input.current?.click()} disabled={phase === 'analyzing'}>
                  <RefreshCw />Replace
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* result */}
        <Card className="flex min-h-[520px] flex-col overflow-hidden p-2">
          <div className="flex items-center justify-between px-5 pb-3 pt-4">
            <div className="flex items-center gap-2.5 text-[14px] font-medium"><GaugeIcon className="size-4 text-zinc-400" />Result</div>
            {state.result?.mock && <Badge variant="gold">MOCK · fake scores</Badge>}
          </div>
          <div className="relative flex-1 rounded-[18px] border border-white/[0.05] bg-black/20">
            <AnimatePresence mode="wait">
              {phase === 'analyzing' ? (
                <motion.div key="a" {...fade} className="p-6 md:p-7"><Analyzing step={step} /></motion.div>
              ) : phase === 'done' && state.result ? (
                <motion.div key="d" {...fade}><Verdict res={state.result} /></motion.div>
              ) : phase === 'error' ? (
                <motion.div key="e" {...fade} className="flex h-full flex-col items-center justify-center gap-4 p-10 text-center">
                  <div className="grid size-14 place-items-center rounded-2xl bg-fight/10 ring-1 ring-fight/30"><AlertTriangle className="size-6 text-fight" /></div>
                  <div className="text-[17px] font-semibold tracking-[-0.02em]">Analysis failed</div>
                  <p className="max-w-sm text-[14px] leading-relaxed text-muted-foreground">{error}</p>
                </motion.div>
              ) : (
                <motion.div key="i" {...fade} className="h-full"><Empty ready={phase === 'ready'} /></motion.div>
              )}
            </AnimatePresence>
          </div>
        </Card>
      </section>

      <AnimatePresence>
        {phase === 'done' && state.result && (
          <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, delay: 0.25 }} className="mt-6">
            <Timeline res={state.result} onSeek={seek} />
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  )
}

const fade = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.35 } }

function ScanOverlay() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0 bg-[#0A3622]/45" />
      <motion.div
        className="absolute inset-x-0 h-24 bg-[linear-gradient(180deg,transparent,rgba(197,160,89,.35),transparent)]"
        initial={{ top: '-25%' }}
        animate={{ top: '100%' }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
      />
      {['left-4 top-4 border-l-2 border-t-2', 'right-4 top-4 border-r-2 border-t-2', 'bottom-4 left-4 border-b-2 border-l-2', 'bottom-4 right-4 border-b-2 border-r-2'].map((c) => (
        <span key={c} className={cn('absolute size-6 rounded-[3px] border-white/80', c)} />
      ))}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1.5 font-mono text-[11px] tracking-[0.08em] text-white backdrop-blur">
        X3D-S · SCANNING
      </div>
    </motion.div>
  )
}

function Empty({ ready }: { ready: boolean }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-7 p-10 text-center">
      <div className="relative h-24 w-44">
        <motion.div
          className="absolute left-4 top-2 size-20 rounded-full bg-[radial-gradient(circle_at_35%_30%,#DCC590,var(--fight)_45%,#6E5426)] opacity-90 shadow-[0_0_60px_-6px_var(--fight)]"
          animate={{ x: [0, 10, 0], y: [0, 4, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute right-4 top-2 size-20 rounded-full bg-[radial-gradient(circle_at_35%_30%,#FFFFFF,var(--calm)_45%,#A89F8C)] opacity-90 shadow-[0_0_60px_-6px_var(--calm)] mix-blend-screen"
          animate={{ x: [0, -10, 0], y: [0, -4, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
      <div>
        <div className="text-[19px] font-semibold tracking-[-0.025em]">{ready ? 'Ready when you are' : 'Awaiting a video'}</div>
        <p className="mx-auto mt-2 max-w-[320px] text-[14px] leading-relaxed text-muted-foreground">
          {ready ? 'Press Analyze video to score every 5-second segment.' : 'The verdict, the peak probability and a per-segment timeline appear here.'}
        </p>
      </div>
      <div className="flex gap-2">
        <Badge variant="fight"><span className="size-1.5 rounded-full bg-fight" />Fight</Badge>
        <Badge variant="calm"><span className="size-1.5 rounded-full bg-calm" />Not a fight</Badge>
      </div>
    </div>
  )
}

function Analyzing({ step }: { step: number }) {
  return (
    <div>
      <div className="text-[19px] font-semibold tracking-[-0.025em]">Analyzing your video</div>
      <p className="mt-1.5 text-[14px] text-muted-foreground">Long videos take longer on CPU.</p>
      <ol className="mt-7 space-y-2.5">
        {STEPS.map((s, i) => {
          const done = i < step, active = i === step
          return (
            <li
              key={s.label}
              className={cn(
                'flex items-center gap-4 rounded-2xl border px-4 py-3.5 transition-all duration-500',
                active ? 'border-brand/40 bg-brand/[0.08]' : done ? 'border-white/[0.06] bg-white/[0.02]' : 'border-transparent opacity-45',
              )}
            >
              <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl [&_svg]:size-[18px]', active ? 'bg-brand/20 text-[#DCC590]' : done ? 'bg-calm/15 text-calm' : 'bg-white/5 text-zinc-500')}>
                {done ? <CheckCircle2 /> : active ? <Loader2 className="animate-spin" /> : s.icon}
              </span>
              <div className="min-w-0">
                <div className="text-[14.5px] font-medium text-zinc-100">{s.label}</div>
                <div className="text-[12.5px] text-muted-foreground">{s.sub}</div>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function Verdict({ res }: { res: Prediction }) {
  const fight = res.violent
  const hot = res.segments.filter((s) => s.probability >= res.threshold)
  const top = [...res.segments].sort((a, b) => b.probability - a.probability)[0]
  return (
    <div className="p-6 md:p-7">
      <div
        className={cn('gradient-border noise relative overflow-hidden rounded-[20px] p-6', fight ? 'bg-fight/[0.07]' : 'bg-calm/[0.06]')}
        style={{ ['--gb' as string]: fight ? 'linear-gradient(135deg,rgba(197,160,89,.8),rgba(214,184,120,.15) 50%,rgba(197,160,89,.4))' : 'linear-gradient(135deg,rgba(244,239,230,.8),rgba(228,216,194,.15) 50%,rgba(244,239,230,.4))' }}
      >
        <div className={cn('absolute -right-16 -top-16 size-56 rounded-full blur-3xl', fight ? 'bg-fight/25' : 'bg-calm/20')} />
        <div className="relative flex items-start justify-between gap-6">
          <div>
            <div className={cn('mb-4 grid size-12 place-items-center rounded-2xl ring-1 ring-inset', fight ? 'bg-fight/15 text-fight ring-fight/40' : 'bg-calm/15 text-calm ring-calm/40')}>
              {fight ? <ShieldAlert className="size-6" /> : <ShieldCheck className="size-6" />}
            </div>
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-400">Verdict</div>
            <div className={cn('mt-1.5 text-[40px] font-semibold leading-none tracking-[-0.045em] md:text-[46px]', fight ? 'text-gradient-fight' : 'text-gradient-calm')}>
              {fight ? 'Fight detected' : 'No fight'}
            </div>
            <p className="mt-3 max-w-[340px] text-[14px] leading-relaxed text-zinc-300">
              {fight
                ? `${hot.length} of ${res.segments.length} segment${res.segments.length > 1 ? 's' : ''} crossed the threshold. Strongest at ${fmtTime(top.start_s)}–${fmtTime(top.end_s)}.`
                : `All ${res.segments.length} segment${res.segments.length > 1 ? 's' : ''} stayed below the threshold of ${res.threshold.toFixed(2)}.`}
            </p>
          </div>
          <Gauge value={res.max_probability} threshold={res.threshold} fight={fight} />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { icon: <Layers3 />, k: String(res.segments.length), v: 'segments' },
          { icon: <ShieldAlert />, k: `${hot.length}`, v: 'flagged' },
          { icon: <Clock3 />, k: `${(res.seconds ?? 0).toFixed(1)}s`, v: 'inference' },
          { icon: <Cpu />, k: (res.device ?? '—').toUpperCase(), v: 'device' },
        ].map((s) => (
          <div key={s.v} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3.5">
            <div className="flex items-center gap-1.5 text-muted-foreground [&_svg]:size-3.5"><>{s.icon}</><span className="text-[12px]">{s.v}</span></div>
            <div className="mt-1.5 truncate text-[20px] font-semibold tracking-[-0.03em]">{s.k}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Gauge({ value, threshold, fight }: { value: number; threshold: number; fight: boolean }) {
  const R = 54, C = Math.PI * R
  const a = (v: number) => Math.PI * (1 - v)
  const tx = 70 + R * Math.cos(a(threshold)), ty = 70 - R * Math.sin(a(threshold))
  const id = fight ? 'gf' : 'gc'
  return (
    <div className="relative shrink-0">
      <svg viewBox="0 0 140 84" className="w-[150px] md:w-[170px]">
        <defs>
          <linearGradient id="gf" x1="0" x2="1"><stop offset="0" stopColor="#D6B878" /><stop offset="1" stopColor="#C5A059" /></linearGradient>
          <linearGradient id="gc" x1="0" x2="1"><stop offset="0" stopColor="#E4D8C2" /><stop offset="1" stopColor="#F4EFE6" /></linearGradient>
        </defs>
        <path d="M16 70 A54 54 0 0 1 124 70" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="10" strokeLinecap="round" />
        <motion.path
          d="M16 70 A54 54 0 0 1 124 70" fill="none" stroke={`url(#${id})`} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - value) }}
          transition={{ duration: 1.4, ease: [0.2, 0.7, 0.1, 1], delay: 0.2 }}
        />
        <line x1={70 + 44 * Math.cos(a(threshold))} y1={70 - 44 * Math.sin(a(threshold))} x2={tx + 8 * Math.cos(a(threshold))} y2={ty - 8 * Math.sin(a(threshold))} stroke="#C5A059" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <div className="text-[30px] font-semibold leading-none tracking-[-0.04em]">{value.toFixed(2)}</div>
        <div className="mt-1 font-mono text-[10px] tracking-[0.1em] text-zinc-400">PEAK P · <span className="text-gold">THR {threshold.toFixed(2)}</span></div>
      </div>
    </div>
  )
}

function Timeline({ res, onSeek }: { res: Prediction; onSeek: (t: number) => void }) {
  const H = 150
  const max = 1
  const end = res.segments[res.segments.length - 1].end_s
  return (
    <Card className="p-6 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[18px] font-semibold tracking-[-0.025em]">Violence probability over time</div>
          <div className="mt-1 text-[14px] text-muted-foreground">One bar per 5-second segment. Click a bar to jump the video there.</div>
        </div>
        <div className="flex items-center gap-4 text-[12.5px] text-zinc-400">
          <span className="flex items-center gap-2"><span className="h-2.5 w-4 rounded-sm bg-[linear-gradient(180deg,var(--fight),var(--fight-2))]" />Above threshold</span>
          <span className="flex items-center gap-2"><span className="h-2.5 w-4 rounded-sm bg-[linear-gradient(180deg,var(--calm),var(--calm-2))]" />Below</span>
          <span className="flex items-center gap-2"><span className="w-4 border-t-2 border-dashed border-gold" />Threshold</span>
        </div>
      </div>

      <div className="relative mt-8 flex gap-6">
        <div className="flex flex-col justify-between py-0 text-right font-mono text-[11px] text-zinc-500" style={{ height: H }}>
          <span>1.0</span><span>0.5</span><span>0.0</span>
        </div>
        <div className="relative flex-1" style={{ height: H }}>
          {[0, 0.5, 1].map((g) => <div key={g} className="absolute inset-x-0 border-t border-white/[0.05]" style={{ top: H * (1 - g) }} />)}
          <div className="absolute inset-x-0 z-10 border-t-2 border-dashed border-gold/80" style={{ top: H * (1 - res.threshold / max) }}>
            <span className="absolute -top-6 right-0 rounded-md bg-gold/15 px-1.5 py-0.5 font-mono text-[10.5px] text-gold">{res.threshold.toFixed(2)}</span>
          </div>
          <div className="absolute inset-0 flex items-end gap-[6px]">
            {res.segments.map((s, i) => {
              const hot = s.probability >= res.threshold
              return (
                <button key={i} onClick={() => onSeek(s.start_s)} className="group relative flex h-full flex-1 cursor-pointer items-end">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: Math.max(4, (s.probability / max) * H) }}
                    transition={{ duration: 0.9, delay: 0.3 + i * 0.05, ease: [0.2, 0.7, 0.1, 1] }}
                    className={cn(
                      'w-full rounded-t-[8px] rounded-b-[3px] transition-[filter] group-hover:brightness-125',
                      hot ? 'bg-[linear-gradient(180deg,var(--fight),rgba(214,184,120,.35))] shadow-[0_0_30px_-6px_var(--fight)]' : 'bg-[linear-gradient(180deg,var(--calm),rgba(228,216,194,.12))]',
                    )}
                  />
                  <div className="pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-[#0D4C3C] px-2.5 py-1.5 font-mono text-[11px] opacity-0 shadow-xl transition-opacity group-hover:opacity-100" style={{ bottom: Math.max(4, s.probability * H) + 8 }}>
                    {fmtTime(s.start_s)}–{fmtTime(s.end_s)} · <span className={hot ? 'text-fight' : 'text-calm'}>{s.probability.toFixed(3)}</span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>
      <div className="ml-[52px] mt-3 flex justify-between font-mono text-[11px] text-zinc-500">
        <span>0:00</span><span>{fmtTime(end)}</span>
      </div>
    </Card>
  )
}
