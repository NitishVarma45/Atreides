/* Animated illustrations for each preprocessing and evaluation technique. */
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, FileVideo, Lock, X } from 'lucide-react'
import { cn } from '@/lib/utils'

const C = { fight: '#C5A059', ember: '#D6B878', calm: '#F4EFE6', cyan: '#E4D8C2', brand: '#C5A059', orchid: '#D6B878', gold: '#C5A059', dim: 'rgba(255,255,255,.08)', text: '#C9CFC4' }

function useTick(ms: number, max = Infinity) {
  const [t, setT] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setT((v) => (v + 1) % max), ms)
    return () => clearInterval(id)
  }, [ms, max])
  return t
}

export function Caption({ children }: { children: React.ReactNode }) {
  return <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">{children}</div>
}

/* ------------------------------------------------------------------ P1 dedup */
export function DedupViz() {
  const t = useTick(2200, 2)
  const File = ({ name, dup }: { name: string; dup?: boolean }) => (
    <motion.div
      animate={dup && t === 1 ? { opacity: 0.25, y: 14, rotate: 5, filter: 'grayscale(1)' } : { opacity: 1, y: 0, rotate: 0, filter: 'grayscale(0)' }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      className="w-[150px] rounded-2xl border border-white/10 bg-[#0D4C3C] p-3.5 shadow-xl"
    >
      <div className="mb-3 grid h-16 place-items-center rounded-xl bg-[linear-gradient(135deg,rgba(197,160,89,.35),rgba(228,216,194,.15))]"><FileVideo className="size-6 text-white/80" /></div>
      <div className="truncate font-mono text-[11.5px] text-zinc-200">{name}</div>
      <div className="mt-1 font-mono text-[10.5px] text-zinc-500">md5 <span className="text-[#DCC590]">9f2c…a71e</span></div>
      <div className="font-mono text-[10.5px] text-zinc-500">size 4.18 MB</div>
    </motion.div>
  )
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6">
      <div className="flex items-center gap-6">
        <File name="clip_0412.mp4" />
        <div className="text-3xl font-light text-zinc-600">=</div>
        <File name="clip_0977.mp4" dup />
      </div>
      <motion.div animate={{ opacity: t === 1 ? 1 : 0.35 }} className="rounded-full border border-fight/30 bg-fight/10 px-3 py-1 font-mono text-[11px] tracking-[0.1em] text-[#DCC590]">
        BYTE-IDENTICAL → DUPLICATE REMOVED
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ P2 integrity */
export function IntegrityViz() {
  const rows: [boolean, string, string][] = [
    [true, 'clip_0001.mp4', '150 frames'], [false, 'clip_0213.avi', 'cannot_open'], [true, 'clip_0214.mp4', '92 frames'],
    [false, 'clip_0388.mp4', 'blank_video'], [true, 'clip_0390.mp4', '180 frames'], [false, 'clip_0745.mp4', 'too_few_frames'],
  ]
  const t = useTick(450, rows.length + 6)
  return (
    <div className="flex h-full flex-col justify-center gap-2 px-2">
      {rows.map(([ok, n, info], i) => (
        <motion.div
          key={n}
          animate={{ opacity: i < t ? 1 : 0.15, x: i < t ? 0 : -8 }}
          className={cn('flex items-center gap-3 rounded-xl border px-3.5 py-2.5', ok ? 'border-white/[0.06] bg-white/[0.02]' : 'border-fight/20 bg-fight/[0.05]')}
        >
          <span className={cn('grid size-6 place-items-center rounded-lg', ok ? 'bg-calm/15 text-calm' : 'bg-fight/15 text-fight')}>{ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}</span>
          <span className={cn('font-mono text-[12px]', ok ? 'text-zinc-200' : 'text-zinc-500 line-through')}>{n}</span>
          <span className={cn('ml-auto font-mono text-[11px]', ok ? 'text-zinc-500' : 'text-[#DCC590]')}>{info}</span>
        </motion.div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ P3 sampling */
export function SamplingViz() {
  const N = 72, K = 32
  const t = useTick(70, K + 22)
  const picks = useMemo(() => Array.from({ length: K }, (_, k) => Math.round((k * (N - 1)) / (K - 1))), [])
  const W = 560, x = (i: number) => 20 + ((W - 40) * i) / (N - 1), xk = (k: number) => 20 + ((W - 40) * k) / (K - 1)
  return (
    <div className="flex h-full flex-col justify-center gap-3">
      <Caption>Source video · N frames</Caption>
      <svg viewBox={`0 0 ${W} 190`} className="w-full">
        {Array.from({ length: N }, (_, i) => <rect key={i} x={x(i) - 2.5} y={8} width={5} height={34} rx={1.5} fill="#145A47" />)}
        {picks.map((p, k) => (
          <g key={k} opacity={k < t ? 1 : 0} style={{ transition: 'opacity .25s' }}>
            <rect x={x(p) - 2.5} y={8} width={5} height={34} rx={1.5} fill={C.brand} />
            <path d={`M${x(p)} 44 C ${x(p)} 95, ${xk(k)} 95, ${xk(k)} 140`} stroke={C.brand} strokeOpacity={0.22} fill="none" />
            <rect x={xk(k) - 6} y={140} width={12} height={34} rx={3} fill={`url(#sg)`} />
          </g>
        ))}
        <defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.orchid} /><stop offset="1" stopColor={C.brand} stopOpacity=".4" /></linearGradient></defs>
      </svg>
      <Caption>Cached · 32 frames · linspace(0, N−1, 32)</Caption>
    </div>
  )
}

/* ------------------------------------------------------------------ P4 resize */
export function ResizeViz() {
  const t = useTick(1600, 3)
  return (
    <div className="flex h-full items-center justify-center gap-8">
      <div className="relative">
        <Caption>1 · Original 16:9</Caption>
        <motion.div
          animate={{ width: t === 0 ? 220 : 176, height: t === 0 ? 124 : 99 }}
          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
          className="relative mt-3 overflow-hidden rounded-xl bg-[linear-gradient(120deg,#0A3622,#5b2147_55%,#1C6A54)]"
        >
          <motion.div animate={{ opacity: t === 2 ? 1 : 0 }} className="absolute inset-y-0 left-1/2 aspect-square -translate-x-1/2 rounded-lg border-2 border-dashed border-calm-2 shadow-[0_0_0_999px_rgba(0,0,0,.55)]" />
        </motion.div>
        <div className="mt-2 font-mono text-[11px] text-zinc-500">{t === 0 ? '1280 × 720' : 'short side → 224'}</div>
      </div>
      <div className="text-zinc-600">→</div>
      <div>
        <Caption>2 · Centre crop</Caption>
        <div className="mt-3 size-[124px] rounded-xl bg-[linear-gradient(120deg,#0D4C3C,#5b2147_50%,#1C6A54)] ring-2 ring-calm-2/70" />
        <div className="mt-2 font-mono text-[11px] text-zinc-500">224 × 224</div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Caption>3 · RGB</Caption>
        {(t === 2 ? ['R', 'G', 'B'] : ['B', 'G', 'R']).map((ch) => (
          <motion.div layout key={ch} transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            className={cn('grid h-8 w-12 place-items-center rounded-lg font-mono text-[12px] font-semibold text-white', ch === 'R' ? 'bg-[#e8445a]' : ch === 'G' ? 'bg-[#22b07a]' : 'bg-[#3b6cf0]')}>{ch}</motion.div>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ P5 pHash */
export function PHashViz() {
  const t = useTick(2300)
  const { a, flip, d } = useMemo(() => {
    const a = Array.from({ length: 64 }, () => Math.random() < 0.5)
    const d = [2, 3, 4, 5, 6, 9, 12, 15][t % 8]
    const flip = new Set<number>()
    while (flip.size < d) flip.add(Math.floor(Math.random() * 64))
    return { a, flip, d }
  }, [t])
  const same = d <= 6
  const Grid = ({ b }: { b: boolean }) => (
    <div className="grid grid-cols-8 gap-[3px]">
      {a.map((v, i) => {
        const diff = b && flip.has(i), on = diff ? !v : v
        return <div key={i} className={cn('size-[15px] rounded-[3px] transition-colors duration-300', diff ? 'bg-gold shadow-[0_0_10px_rgba(197,160,89,.8)]' : on ? 'bg-[#C5A059]' : 'bg-white/[0.06]')} />
      })}
    </div>
  )
  return (
    <div className="flex h-full items-center justify-center gap-8">
      <div><Caption>Clip A · pHash</Caption><div className="mt-3"><Grid b={false} /></div></div>
      <div className="w-[150px] text-center">
        <Caption>Hamming</Caption>
        <div className="mt-1 text-[54px] font-semibold leading-none tracking-[-0.05em]">{d}</div>
        <div className={cn('mt-3 rounded-full px-2.5 py-1 font-mono text-[10.5px] tracking-[0.06em]', same ? 'bg-calm/15 text-calm' : 'bg-white/5 text-zinc-500')}>
          {same ? '≤ 6 · SAME GROUP' : '> 6 · DIFFERENT'}
        </div>
      </div>
      <div><Caption>Clip B · pHash</Caption><div className="mt-3"><Grid b /></div></div>
    </div>
  )
}

/* ------------------------------------------------------------------ P6 split */
export function SplitViz() {
  const t = useTick(60, 150)
  const clusters = useMemo(() => {
    const target = [0, 0, 0, 0, 0, 0, 0, 0, 1, 2]
    return target.map((s, i) => ({ s, n: 1 + ((i * 7) % 3), v: i % 2 === 0, sx: 30 + i * 52, tx: s === 0 ? 40 + (i % 8) * 46 : s === 1 ? 418 : 498, ty: 120 + ((i * 13) % 22) }))
  }, [])
  const cols = [C.brand, C.gold, C.calm]
  const u = Math.min(1, Math.max(0, (t - 15) / 60))
  return (
    <div className="flex h-full flex-col justify-center">
      <Caption>pHash clusters → each lands in exactly one split</Caption>
      <svg viewBox="0 0 560 190" className="mt-3 w-full">
        {[['Train · 80%', 20, 400], ['Val · 10%', 408, 478], ['Test · 10%', 486, 556]].map(([l, a, b], i) => (
          <g key={l as string}>
            <rect x={a as number} y={100} width={(b as number) - (a as number)} height={62} rx={12} fill={cols[i]} fillOpacity={0.08} stroke={cols[i]} strokeOpacity={0.45} />
            <text x={(a as number) + 10} y={182} fontSize={11} fill={cols[i]} fontFamily="Geist Mono">{l}</text>
          </g>
        ))}
        {clusters.map((c, i) => {
          const v = Math.min(1, Math.max(0, u * 1.5 - i * 0.05)), e = v < 0.5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2
          const x = c.sx + (c.tx - c.sx) * e, y = 34 + (c.ty - 34) * e
          return (
            <g key={i} transform={`translate(${x},${y})`}>
              {Array.from({ length: c.n }, (_, j) => <circle key={j} cx={j * 10} cy={0} r={4} fill={c.v ? cols[c.s] : 'none'} stroke={cols[c.s]} strokeWidth={1.5} />)}
            </g>
          )
        })}
      </svg>
      <div className="mt-1 flex gap-4 text-[12px] text-zinc-500"><span>● violent</span><span>○ non-violent</span></div>
    </div>
  )
}

/* ------------------------------------------------------------------ P7 augmentation */
export function AugmentViz() {
  const t = useTick(40)
  const w = 0.5 + 0.5 * Math.abs(Math.sin(t * 0.03)), x = (1 - w) * (0.5 + 0.5 * Math.sin(t * 0.05))
  const flipped = Math.floor(t / 50) % 2 === 1
  const side = Math.sqrt(0.8 + 0.2 * (0.5 + 0.5 * Math.sin(t * 0.07))), ox = (1 - side) * (0.5 + 0.5 * Math.sin(t * 0.04)), oy = (1 - side) * (0.5 + 0.5 * Math.cos(t * 0.035))
  return (
    <div className="grid h-full grid-cols-3 items-center gap-6">
      <div>
        <Caption>Temporal window</Caption>
        <div className="relative mt-4 h-9 rounded-lg bg-white/[0.05]">
          <div className="absolute inset-y-0 rounded-lg border border-calm-2/70 bg-calm-2/20" style={{ left: `${x * 100}%`, width: `${w * 100}%` }} />
        </div>
        <div className="mt-2 font-mono text-[11px] text-zinc-500">{Math.round(w * 100)}% of clip</div>
      </div>
      <div className="text-center">
        <Caption>Horizontal flip</Caption>
        <svg viewBox="-40 -50 80 100" className="mx-auto mt-2 h-28" style={{ transform: `scaleX(${flipped ? -1 : 1})`, transition: 'transform .5s' }}>
          <circle cx={-6} cy={-34} r={8} fill="none" stroke="#F4EFE6" strokeWidth={2} />
          <path d="M-6 -26 L-2 6 M-4 -16 L20 -24 M-4 -16 L-22 -4 M-2 6 L-14 34 M-2 6 L12 34" stroke="#F4EFE6" strokeWidth={2.4} fill="none" strokeLinecap="round" />
          <path d="M20 -24 l12 -5" stroke={C.fight} strokeWidth={3.5} strokeLinecap="round" />
        </svg>
        <div className="font-mono text-[11px] text-zinc-500">p = 0.5</div>
      </div>
      <div>
        <Caption>Shared crop</Caption>
        <div className="relative mt-4 h-24">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="absolute size-20 rounded-lg border border-white/10 bg-[#0A3622]" style={{ left: i * 10, top: i * 5 }}>
              <div className="absolute rounded-md border-2 border-gold" style={{ left: `${ox * 100}%`, top: `${oy * 100}%`, width: `${side * 100}%`, height: `${side * 100}%` }} />
            </div>
          ))}
        </div>
        <div className="font-mono text-[11px] text-zinc-500">{Math.round(side * side * 100)}% area → 160 px</div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ P8 normalisation */
export function NormalizeViz() {
  const t = useTick(60)
  const bins = 26, g = (i: number, m: number, s: number) => Math.exp(-((i - m) ** 2) / (2 * s * s))
  const m = 11.5 + Math.sin(t * 0.04) * 2.4
  return (
    <div className="flex h-full flex-col justify-center gap-5">
      <div className="grid grid-cols-2 gap-8">
        {[
          { label: 'x / 255  ∈ [0, 1]', m, col: C.cyan, ticks: ['0', '0.5', '1'] },
          { label: '(x − 0.45) / 0.225', m: 13, col: C.orchid, ticks: ['−2', '0', '+2'] },
        ].map((h, k) => (
          <div key={k}>
            <Caption>{h.label}</Caption>
            <div className="relative mt-3 flex h-32 items-end gap-[3px] border-b border-white/10">
              {Array.from({ length: bins }, (_, i) => (
                <div key={i} className="flex-1 rounded-t-[3px]" style={{ height: `${100 * g(i, h.m, 3.8)}%`, background: `linear-gradient(180deg, ${h.col}, ${h.col}33)` }} />
              ))}
              {k === 1 && <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-white/40" />}
            </div>
            <div className="mt-1.5 flex justify-between font-mono text-[10.5px] text-zinc-500">{h.ticks.map((x) => <span key={x}>{x}</span>)}</div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {['13 frames', '3 channels', '160 × 160', 'mean 0.45', 'std 0.225'].map((x) => (
          <span key={x} className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-zinc-300">{x}</span>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ Metric lens */
export type MetricKey = 'cm' | 'acc' | 'prec' | 'rec' | 'f1'
const LENS: Record<MetricKey, { num: string[]; den: string[]; formula: React.ReactNode }> = {
  cm: { num: [], den: [], formula: <span className="text-zinc-300">TP · FN · FP · TN</span> },
  acc: { num: ['TP', 'TN'], den: ['FP', 'FN'], formula: <Frac n="TP + TN" d="TP + TN + FP + FN" /> },
  prec: { num: ['TP'], den: ['FP'], formula: <Frac n="TP" d="TP + FP" /> },
  rec: { num: ['TP'], den: ['FN'], formula: <Frac n="TP" d="TP + FN" /> },
  f1: { num: ['TP'], den: ['FP', 'FN'], formula: <span className="flex items-center gap-2">2 × <Frac n="Precision × Recall" d="Precision + Recall" /></span> },
}
function Frac({ n, d }: { n: string; d: string }) {
  return (
    <span className="inline-flex flex-col items-center font-mono text-[15px]">
      <span className="border-b border-zinc-500 px-2 pb-1 text-calm">{n}</span>
      <span className="pt-1 text-calm-2">{d}</span>
    </span>
  )
}
export function MatrixViz({ metric }: { metric: MetricKey }) {
  const L = LENS[metric]
  const cells = [
    { id: 'TP', d: 'fight · flagged', c: 'text-calm' }, { id: 'FN', d: 'fight · missed', c: 'text-gold' },
    { id: 'FP', d: 'calm · false alarm', c: 'text-fight' }, { id: 'TN', d: 'calm · left alone', c: 'text-calm-2' },
  ]
  return (
    <div className="flex h-full flex-col justify-center gap-6">
      <div className="grid grid-cols-[auto_1fr_1fr] gap-2.5">
        <span />
        <Caption>Predicted fight</Caption>
        <Caption>Predicted calm</Caption>
        {cells.map((c, i) => (
          <Fragment key={c.id}>
            {i % 2 === 0 && <div className="flex items-center pr-2 [writing-mode:vertical-rl] rotate-180"><Caption>{i === 0 ? 'True fight' : 'True calm'}</Caption></div>}
            <motion.div
              animate={{
                opacity: metric === 'cm' || L.num.includes(c.id) || L.den.includes(c.id) ? 1 : 0.22,
                scale: L.num.includes(c.id) ? 1.02 : 1,
              }}
              className={cn(
                'flex h-[104px] flex-col items-center justify-center rounded-2xl border transition-colors duration-500',
                L.num.includes(c.id) ? 'border-calm/60 bg-calm/[0.12] shadow-[0_0_40px_-10px_rgba(244,239,230,.6)]' : L.den.includes(c.id) ? 'border-calm-2/50 bg-calm-2/[0.07]' : 'border-white/[0.08] bg-white/[0.02]',
              )}
            >
              <span className={cn('text-[34px] font-semibold leading-none tracking-[-0.04em]', c.c)}>{c.id}</span>
              <span className="mt-1.5 text-[12px] text-zinc-400">{c.d}</span>
            </motion.div>
          </Fragment>
        ))}
      </div>
      <div className="flex min-h-[64px] items-center justify-center rounded-2xl border border-white/[0.06] bg-black/20 px-4 py-3">
        <AnimatePresence mode="wait">
          <motion.div key={metric} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>{L.formula}</motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ ROC */
export function RocViz() {
  const ref = useRef<SVGPathElement>(null)
  const t = useTick(40, 200)
  const [len, setLen] = useState(0)
  useEffect(() => { if (ref.current) setLen(ref.current.getTotalLength()) }, [])
  const pts = Array.from({ length: 41 }, (_, i) => { const f = i / 40; return [40 + f * 200, 220 - (1 - Math.pow(1 - f, 5)) * 200] })
  const d = 'M' + pts.map((p) => p.join(' ')).join(' L')
  const f = (Math.sin((t / 200) * Math.PI * 2) + 1) / 2
  const pt = ref.current && len ? ref.current.getPointAtLength(f * len) : { x: 40, y: 220 }
  return (
    <div className="flex h-full items-center gap-6">
      <svg viewBox="0 0 260 250" className="h-full max-h-[260px]">
        <defs><linearGradient id="roc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.brand} stopOpacity=".45" /><stop offset="1" stopColor={C.brand} stopOpacity="0" /></linearGradient></defs>
        <rect x={40} y={20} width={200} height={200} rx={6} fill="none" stroke={C.dim} />
        <path d={`${d} L240 220 Z`} fill="url(#roc)" />
        <line x1={40} y1={220} x2={240} y2={20} stroke="#8FA095" strokeDasharray="5 5" />
        <motion.path ref={ref} d={d} fill="none" stroke="url(#rocs)" strokeWidth={3} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6 }} />
        <defs><linearGradient id="rocs" x1="0" x2="1"><stop offset="0" stopColor={C.cyan} /><stop offset="1" stopColor={C.orchid} /></linearGradient></defs>
        <circle cx={pt.x} cy={pt.y} r={6} fill={C.gold} stroke="#0A3622" strokeWidth={2} />
        <text x={140} y={244} textAnchor="middle" fontSize={10.5} fill={C.text} fontFamily="Geist Mono">FALSE POSITIVE RATE</text>
        <text x={14} y={120} textAnchor="middle" fontSize={10.5} fill={C.text} fontFamily="Geist Mono" transform="rotate(-90 14 120)">TRUE POSITIVE RATE</text>
      </svg>
      <div className="space-y-3 text-[13px]">
        {[['bg-brand/60', 'Shaded area = AUC'], ['border border-dashed border-zinc-500', 'Diagonal = coin flip (0.5)'], ['bg-gold', 'Dot = one threshold'], ['bg-white', 'Top-left = perfect (1.0)']].map(([c, l]) => (
          <div key={l} className="flex items-center gap-2.5 text-zinc-300"><span className={cn('size-3 rounded-full', c)} />{l}</div>
        ))}
        <div className="pt-2 font-mono text-[10.5px] tracking-[0.12em] text-zinc-600">ILLUSTRATION</div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ threshold */
export function ThresholdViz() {
  const t = useTick(40, 170)
  const f = (x: number) => 0.25 + 0.66 * Math.exp(-((x - 0.3) ** 2) / (2 * 0.16 * 0.16)) - 0.04 * x
  const X = 20, W = 330, Y = 20, H = 170
  const pts = Array.from({ length: 91 }, (_, i) => { const x = 0.05 + (0.9 * i) / 90; return [X + x * W, Y + H - f(x) * H] })
  const x = t < 100 ? 0.05 + 0.9 * (t / 100) : 0.3
  const frozen = t >= 100
  return (
    <div className="flex h-full items-center gap-6">
      <svg viewBox="0 0 370 220" className="w-[62%]">
        <defs><linearGradient id="thr" x1="0" x2="1"><stop offset="0" stopColor={C.cyan} /><stop offset="1" stopColor={C.brand} /></linearGradient></defs>
        <line x1={X} y1={Y + H} x2={X + W} y2={Y + H} stroke={C.dim} />
        <path d={'M' + pts.map((p) => p.join(' ')).join(' L')} fill="none" stroke="url(#thr)" strokeWidth={2.5} />
        <line x1={X + x * W} x2={X + x * W} y1={Y} y2={Y + H} stroke={C.gold} strokeWidth={1.5} />
        <circle cx={X + x * W} cy={Y + H - f(x) * H} r={6} fill={C.gold} stroke="#0A3622" strokeWidth={2} />
        {[['0.05', 0.05], ['0.50', 0.5], ['0.95', 0.95]].map(([l, v]) => <text key={l} x={X + (v as number) * W} y={Y + H + 18} textAnchor="middle" fontSize={10.5} fill={C.text} fontFamily="Geist Mono">{l}</text>)}
        <text x={X} y={12} fontSize={10.5} fill={C.text} fontFamily="Geist Mono">VALIDATION F1 vs THRESHOLD</text>
      </svg>
      <motion.div animate={{ opacity: frozen ? 1 : 0.25 }} className="flex-1 rounded-2xl border border-gold/30 bg-gold/[0.06] p-4">
        <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.12em] text-gold"><Lock className="size-3.5" />FROZEN</div>
        <div className="mt-3 space-y-1.5 text-[13px] text-zinc-300">
          <div>→ In-domain test</div><div>→ Robustness tests</div><div>→ Bus Violence</div>
        </div>
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ bootstrap */
export function BootstrapViz() {
  const N = 36
  const vals = useMemo(() => Array.from({ length: N }, (_, i) => (i % 9 === 4 ? 0 : 1)), [])
  const [state, setState] = useState({ picks: [] as number[], hist: new Array(14).fill(0), rounds: 0 })
  useEffect(() => {
    const id = window.setInterval(() => setState((s) => {
      const picks = Array.from({ length: N }, () => Math.floor(Math.random() * N))
      const m = picks.reduce((a, i) => a + vals[i], 0) / N
      const b = Math.min(13, Math.max(0, Math.round(m * N) - (N - 14)))
      const hist = s.rounds > 240 ? new Array(14).fill(0) : [...s.hist]
      hist[b]++
      return { picks, hist, rounds: s.rounds > 240 ? 0 : s.rounds + 1 }
    }), 80)
    return () => clearInterval(id)
  }, [vals])
  const cnt = new Array(N).fill(0); state.picks.forEach((i) => cnt[i]++)
  const max = Math.max(4, ...state.hist), tot = state.hist.reduce((a, b) => a + b, 0)
  let lo = 0, hi = 13, c = 0
  state.hist.forEach((h, i) => { c += h; if (c < tot * 0.025) lo = i + 1; if (c < tot * 0.975) hi = i + 1 })
  return (
    <div className="flex h-full flex-col justify-center gap-5">
      <div>
        <Caption>Test predictions · resample with replacement</Caption>
        <div className="mt-3 flex justify-between">
          {vals.map((v, i) => (
            <div key={i} className="flex flex-col items-center gap-[3px]">
              <span className={cn('size-2.5 rounded-full', v ? 'bg-calm-2' : 'border border-fight')} />
              {Array.from({ length: cnt[i] }, (_, k) => <span key={k} className="h-[3px] w-2 rounded-full bg-gold" />)}
            </div>
          ))}
        </div>
      </div>
      <div>
        <div className="flex items-end justify-between"><Caption>Score of each resample</Caption><span className="font-mono text-[11px] text-zinc-500">{state.rounds} / 1000</span></div>
        <div className="relative mt-3 flex h-24 items-end gap-[3px] border-b border-white/10">
          {state.hist.map((h, i) => <div key={i} className="flex-1 rounded-t-[3px] bg-[linear-gradient(180deg,var(--brand),rgba(197,160,89,.2))] transition-[height] duration-150" style={{ height: `${(h / max) * 100}%` }} />)}
          {tot > 20 && [lo, hi].map((b, j) => (
            <div key={j} className="absolute inset-y-0 border-l-2 border-dashed border-gold" style={{ left: `${((b + 0.5) / 14) * 100}%` }}>
              <span className="absolute -top-5 -translate-x-1/2 font-mono text-[10px] text-gold">{j ? '97.5%' : '2.5%'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ domains */
export function DomainViz() {
  return (
    <div className="grid h-full grid-cols-[1fr_auto_1fr] items-center gap-4">
      {[
        { t: 'In-domain', c: 'border-calm-2/40 bg-calm-2/[0.06] text-calm-2', l: ['Real Life Violence Situations', 'Held-out 10 % test split', 'Same source, unseen clips'] },
        null,
        { t: 'Out-of-domain', c: 'border-brand-2/40 bg-brand-2/[0.06] text-[#DCC590]', l: ['Bus Violence dataset', 'New cameras and viewpoints', 'Never used in training'] },
      ].map((b, i) =>
        b ? (
          <div key={i} className={cn('rounded-2xl border p-5', b.c)}>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em]">{b.t}</div>
            <div className="mt-3 space-y-1.5 text-[13.5px] text-zinc-300">{b.l.map((x) => <div key={x}>{x}</div>)}</div>
          </div>
        ) : (
          <div key={i} className="flex flex-col items-center gap-2 text-center">
            <motion.div className="size-2.5 rounded-full bg-gold" animate={{ x: [-24, 24, -24] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }} />
            <span className="max-w-[80px] font-mono text-[10px] leading-tight text-zinc-500">same frozen threshold</span>
          </div>
        ),
      )}
    </div>
  )
}
