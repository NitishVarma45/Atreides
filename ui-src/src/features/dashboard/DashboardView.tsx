import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Aperture, BarChart3, Binary, Blend, BookCheck, Crop, Fingerprint, Frame, Gauge, Grid2x2Check,
  Hash, ImageDown, Layers3, Lock, Moon, Scale, ScanSearch, Shuffle, Sigma, Sparkles, SplitSquareHorizontal, Sun, Target, Waves,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AccordionApp, type AccordionItemData } from '@/components/watermelon/card-split-accordian'
import { DASH } from '@/lib/dash'
import { cn } from '@/lib/utils'
import {
  AugmentViz, BootstrapViz, DedupViz, DomainViz, IntegrityViz, MatrixViz, NormalizeViz, PHashViz, ResizeViz, RocViz,
  SamplingViz, SplitViz, ThresholdViz, type MetricKey,
} from './visuals'

/* ------------------------------------------------------------------ content */
function Body({ what, why, chips }: { what: ReactNode; why: ReactNode; chips?: string[] }) {
  return (
    <div className="space-y-4">
      <p className="text-zinc-300">{what}</p>
      <div className="rounded-xl border border-white/[0.06] bg-black/20 px-4 py-3 text-[13.5px] leading-relaxed text-zinc-400">
        <span className="mr-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#DCC590]">Why</span>{why}
      </div>
      {chips && (
        <div className="flex flex-wrap gap-1.5">
          {chips.map((c) => <span key={c} className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-zinc-300">{c}</span>)}
        </div>
      )}
    </div>
  )
}

type Item = AccordionItemData & { viz: ReactNode; short: string }

const PRE: Item[] = [
  {
    id: 1, tag: 'P1', tone: 'fight', icon: <Fingerprint />, title: 'Exact-duplicate removal', short: 'Size → MD5 → drop copies', viz: <DedupViz />,
    content: <Body what={<>Clips are grouped by file size, then hashed with <b className="text-zinc-100">MD5</b> only inside same-size groups. Same size and same MD5 means byte-for-byte identical, so the copy is dropped.</>} why="A duplicate counts twice in training and can land in both train and test, which inflates the score." chips={['size → MD5', '1 MiB chunks']} />,
  },
  {
    id: 2, tag: 'P2', tone: 'gold', icon: <BookCheck />, title: 'Integrity check', short: 'Unreadable, blank or too-short clips are dropped', viz: <IntegrityViz />,
    content: <Body what={<>Every file is opened with OpenCV. Clips that cannot be opened, have fewer than <b className="text-zinc-100">8 decodable frames</b>, or are blank (mean pixel below 2) are removed. If the frame count in the metadata is wrong, the whole clip is decoded instead.</>} why="Corrupt or black clips teach nothing and can crash a long training run halfway." chips={['cannot_open', 'too_few_frames', 'blank_video']} />,
  },
  {
    id: 3, tag: 'P3', tone: 'brand', icon: <Layers3 />, title: 'Uniform temporal sampling', short: '32 evenly spaced frames per clip, cached', viz: <SamplingViz />,
    content: <Body what={<>Each clip becomes <b className="text-zinc-100">32 frames</b> taken at evenly spaced positions from the first to the last frame, saved as a uint8 <code className="font-mono text-[12.5px]">.npy</code> cache. Rare decode gaps are filled with the nearest frame.</>} why="Clips of any length or frame rate become the same fixed-size block, and each video is decoded only once." chips={['linspace(0, N−1, 32)', '.npy cache']} />,
  },
  {
    id: 4, tag: 'P4', tone: 'cyan', icon: <Crop />, title: 'Resize, centre crop & colour order', short: 'Short side → 224, centre 224×224, BGR→RGB', viz: <ResizeViz />,
    content: <Body what={<>The shorter side of every frame is scaled to <b className="text-zinc-100">224 px</b> (area interpolation), a centred <b className="text-zinc-100">224 × 224</b> square is cut out, and OpenCV's BGR channel order becomes RGB.</>} why="People keep their real proportions, every clip has the same size, and colours match what the pretrained weights expect." chips={['INTER_AREA', '224 × 224', 'BGR → RGB']} />,
  },
  {
    id: 5, tag: 'P5', tone: 'orchid', icon: <Hash />, title: 'Near-duplicate detection (pHash)', short: 'Perceptual hashes find re-cut clips', viz: <PHashViz />,
    content: <Body what={<>A 64-bit <b className="text-zinc-100">perceptual hash</b> is computed on frames at 25 %, 50 % and 75 % of each clip. Two clips are near-duplicates when at least 2 of 3 hashes are within <b className="text-zinc-100">Hamming distance 6</b>. Near-duplicates are joined into clusters with connected components; near-black fade frames are ignored.</>} why="The data is scraped from YouTube, so several clips can be cut from one source video. They look the same but are not byte-identical, so MD5 misses them." chips={['64-bit pHash', 'Hamming ≤ 6', '2 of 3 frames']} />,
  },
  {
    id: 6, tag: 'P6', tone: 'calm', icon: <SplitSquareHorizontal />, title: 'Grouped, stratified split', short: '80 / 10 / 10 with no cluster crossing splits', viz: <SplitViz />,
    content: <Body what={<><b className="text-zinc-100">StratifiedGroupKFold</b> builds an 80 / 10 / 10 train / validation / test split. Each pHash cluster goes entirely into one split and both classes stay balanced in each. A leakage audit asserts that no cluster spans two splits.</>} why="Without grouping, near-copies of a test clip sit in training, and the test score measures memory instead of understanding." chips={['80 / 10 / 10', 'leakage audit']} />,
  },
  {
    id: 7, tag: 'P7', tone: 'gold', icon: <Shuffle />, title: 'Training augmentation', short: 'Random window, flip and shared crop', viz: <AugmentViz />,
    content: <Body what={<>Training clips only: a <b className="text-zinc-100">random temporal window</b> of 50–100 % of the clip, a <b className="text-zinc-100">horizontal flip</b> with probability 0.5, and one <b className="text-zinc-100">random square crop</b> of 80–100 % of the area, shared by all frames and resized to 160 px. Validation and test use the full clip with no randomness.</>} why="The model sees a new variation of each fight every epoch, so it learns the motion instead of memorising the framing." chips={['window 50–100 %', 'flip p = 0.5', 'crop 80–100 %']} />,
  },
  {
    id: 8, tag: 'P8', tone: 'brand', icon: <Sigma />, title: 'Model input & normalisation', short: '13 × 160 × 160, (x − 0.45) / 0.225', viz: <NormalizeViz />,
    content: <Body what={<><b className="text-zinc-100">13 frames</b> are sampled evenly, resized to <b className="text-zinc-100">160 × 160</b> with antialiasing, scaled to 0–1, normalised as <code className="font-mono text-[12.5px]">(x − 0.45) / 0.225</code> and arranged as <code className="font-mono text-[12.5px]">(B, 3, 13, 160, 160)</code>.</>} why="This is the frame count, size and pixel statistics X3D-S was pretrained with on Kinetics-400, so its pretrained filters work as intended." chips={['13 frames', '160 px', 'mean 0.45 · std 0.225']} />,
  },
]

const EVAL_META: Record<number, MetricKey> = { 1: 'cm', 2: 'acc', 3: 'prec', 4: 'rec', 5: 'f1' }
const EVAL: Item[] = [
  {
    id: 1, tag: 'E1', tone: 'brand', icon: <Grid2x2Check />, title: 'Confusion matrix', short: 'Every prediction lands in one of four cells', viz: null,
    content: <Body what={<>Rows are the truth, columns are the model's call, with violence as the positive class: <b className="text-calm">TP</b> fights caught, <b className="text-gold">FN</b> fights missed, <b className="text-fight">FP</b> false alarms, <b className="text-calm-2">TN</b> calm clips left alone.</>} why="Every other threshold metric is built from these four counts." />,
  },
  {
    id: 2, tag: 'E2', tone: 'calm', icon: <Target />, title: 'Accuracy', short: '(TP + TN) / all clips', viz: null,
    content: <Body what="Out of all clips, the share the model got right." why="Simple and intuitive, and fair here because the classes are balanced. It hides which kind of mistake was made." />,
  },
  {
    id: 3, tag: 'E3', tone: 'fight', icon: <ScanSearch />, title: 'Precision', short: 'TP / (TP + FP)', viz: null,
    content: <Body what="When the model raises an alarm, how often it is a real fight." why="High precision means few false alarms, so security staff are not sent running to calm scenes." />,
  },
  {
    id: 4, tag: 'E4', tone: 'gold', icon: <Aperture />, title: 'Recall', short: 'TP / (TP + FN)', viz: null,
    content: <Body what="Out of all real fights, how many the model caught." why="High recall means few missed fights. For a safety system, a missed fight is usually the costlier mistake." />,
  },
  {
    id: 5, tag: 'E5', tone: 'orchid', icon: <Scale />, title: 'F1-score', short: 'Harmonic mean of precision and recall', viz: null,
    content: <Body what="A single score that balances precision and recall: 2 × P × R / (P + R)." why="It is dragged down by whichever of the two is worse. Validation F1 picks the best training epoch and the decision threshold." />,
  },
  {
    id: 6, tag: 'E6', tone: 'cyan', icon: <BarChart3 />, title: 'ROC curve & ROC-AUC', short: 'Ranking quality across all thresholds', viz: <RocViz />,
    content: <Body what="Sweep the threshold and plot the true-positive rate against the false-positive rate. ROC-AUC is the area under that curve: the chance that a random violent clip scores higher than a random calm one." why="It judges the scores themselves, independent of any single threshold. 0.5 is a coin flip, 1.0 is a perfect ranking." />,
  },
  {
    id: 7, tag: 'E7', tone: 'gold', icon: <Lock />, title: 'Threshold chosen on validation only', short: '91 candidates, best F1, then frozen', viz: <ThresholdViz />,
    content: <Body what={<>Thresholds from 0.05 to 0.95 (91 values) are tried on the <b className="text-zinc-100">validation</b> clips and the best F1 wins; ties go to the value closest to 0.5. It is saved and <b className="text-zinc-100">frozen</b> for the test set, the robustness tests and the external dataset.</>} why="Tuning on the test set would leak test information into the decision. Here the test clips are touched once." chips={['0.05 → 0.95', 'F1-optimal', 'frozen']} />,
  },
  {
    id: 8, tag: 'E8', tone: 'brand', icon: <Waves />, title: '95 % bootstrap confidence intervals', short: '1,000 resamples of the test predictions', viz: <BootstrapViz />,
    content: <Body what={<>Test predictions are resampled with replacement <b className="text-zinc-100">1,000 times</b>; accuracy, F1 and ROC-AUC are recomputed each time, and the 2.5th and 97.5th percentiles give the interval.</>} why="With about 200 clips per split, one number hides a lot of luck. The interval shows how far the score could move on another sample." chips={['1,000 resamples', '2.5 % – 97.5 %']} />,
  },
  {
    id: 9, tag: 'E9', tone: 'orchid', icon: <Blend />, title: 'In-domain vs out-of-domain testing', short: 'Same dataset vs a completely new one', viz: <DomainViz />,
    content: <Body what={<><b className="text-zinc-100">In-domain:</b> the held-out 10 % of Real Life Violence Situations. <b className="text-zinc-100">Out-of-domain:</b> the separate Bus Violence dataset, with new cameras, viewpoints and settings, scored with the same frozen threshold.</>} why="In-domain checks that the model learned the task; out-of-domain checks whether it transfers to footage it was never shaped for." />,
  },
]

/* ------------------------------------------------------------------ layout helpers */
function SectionHead({ n, eyebrow, title, desc }: { n: string; eyebrow: string; title: ReactNode; desc: ReactNode }) {
  return (
    <div className="mb-10 grid gap-6 md:grid-cols-[auto_1fr] md:gap-10">
      <div className="grid size-14 place-items-center rounded-2xl border border-white/10 bg-[#0D4C3C] font-mono text-[15px] text-[#C5A059] shadow-[inset_0_1px_0_rgba(255,255,255,.08)]">{n}</div>
      <div>
        <div className="eyebrow !text-[#1A1A1A]/55">{eyebrow}</div>
        <h2 className="mt-3 max-w-[820px] text-[34px] font-semibold leading-[1.05] tracking-[-0.04em] md:text-[46px]">{title}</h2>
        <p className="mt-4 max-w-[640px] text-[16px] leading-[1.7] text-[#1A1A1A]/70">{desc}</p>
      </div>
    </div>
  )
}

function Explorer({ items, vizFor }: { items: Item[]; vizFor?: (id: number) => ReactNode }) {
  const [open, setOpen] = useState<number | null>(1)
  const [active, setActive] = useState(1)
  const item = items.find((i) => i.id === active)!
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
      <AccordionApp items={items} openId={open} onOpenChange={(id) => { setOpen(id); if (id != null) setActive(id) }} />
      <Card className="noise overflow-hidden lg:sticky lg:top-24">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="font-mono text-[11px] text-zinc-500">{item.tag}</span>
            <span className="truncate text-[14.5px] font-medium">{item.title}</span>
          </div>
          <span className="hidden font-mono text-[11px] text-zinc-500 sm:block">{item.short}</span>
        </div>
        <div className="h-[360px] p-6 md:p-7">
          <AnimatePresence mode="wait">
            <motion.div key={active} className="h-full" initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }} transition={{ duration: 0.35 }}>
              {vizFor?.(active) ?? item.viz}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="flex gap-1.5 border-t border-white/[0.06] px-6 py-4">
          {items.map((i) => (
            <button key={i.id} onClick={() => { setOpen(i.id); setActive(i.id) }} className={cn('h-1.5 flex-1 cursor-pointer rounded-full transition-all duration-500', i.id === active ? 'bg-[linear-gradient(90deg,var(--brand),var(--brand-2))]' : 'bg-white/[0.08] hover:bg-white/20')} aria-label={i.title} />
          ))}
        </div>
      </Card>
    </div>
  )
}

/* ------------------------------------------------------------------ bar chart */
interface Bar { label: string; sub?: string; subTone?: string; value: number; display: string; from: string; to: string; range?: [number, number] }
function BarChart({ bars, height = 320, refLine, maxW = 120 }: { bars: Bar[]; height?: number; refLine?: number; maxW?: number }) {
  const W = 1000, m = { l: 56, r: 16, t: 40, b: 64 }
  const iw = W - m.l - m.r, ih = height - m.t - m.b, y = (v: number) => m.t + ih * (1 - v)
  const slot = iw / bars.length, bw = Math.min(maxW, slot * 0.46)
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="w-full">
      <defs>
        {bars.map((b, i) => (
          <linearGradient key={i} id={`bar${uid}${i}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={b.from} /><stop offset="1" stopColor={b.to} stopOpacity=".15" />
          </linearGradient>
        ))}
      </defs>
      {[0, 0.25, 0.5, 0.75, 1].map((v) => (
        <g key={v}>
          <line x1={m.l} x2={W - m.r} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,.06)" />
          <text x={m.l - 14} y={y(v) + 4} textAnchor="end" fontSize={13} fill="#A7B3AA" fontFamily="Geist Mono">{v.toFixed(2)}</text>
        </g>
      ))}
      {refLine != null && <line x1={m.l} x2={W - m.r} y1={y(refLine)} y2={y(refLine)} stroke="rgba(255,255,255,.45)" strokeDasharray="6 7" />}
      {bars.map((b, i) => {
        const cx = m.l + slot * (i + 0.5)
        return (
          <g key={b.label}>
            {b.range && <rect x={cx - bw / 2 - 12} y={y(b.range[1])} width={bw + 24} height={y(b.range[0]) - y(b.range[1])} rx={8} fill={b.from} fillOpacity={0.12} stroke={b.from} strokeOpacity={0.5} strokeDasharray="4 4" />}
            <motion.rect
              x={cx - bw / 2} width={bw} rx={14} fill={`url(#bar${uid}${i})`}
              initial={{ y: y(0), height: 0 }} whileInView={{ y: y(b.value), height: y(0) - y(b.value) }} viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 1.2, delay: 0.1 + i * 0.1, ease: [0.2, 0.7, 0.1, 1] }}
            />
            <motion.rect x={cx - bw / 2} width={bw} height={3} rx={1.5} fill={b.from} initial={{ y: y(0), opacity: 0 }} whileInView={{ y: y(b.value) - 1, opacity: 1 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 1.2, delay: 0.1 + i * 0.1, ease: [0.2, 0.7, 0.1, 1] }} />
            <motion.text x={cx} y={y(b.range ? b.range[1] : b.value) - 16} textAnchor="middle" fontSize={30} fontWeight={600} fill="#F4EFE6" letterSpacing={-1} stroke="#0A3622" strokeWidth={8} paintOrder="stroke" strokeLinejoin="round" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.9 + i * 0.1 }}>{b.display}</motion.text>
            <text x={cx} y={height - m.b + 28} textAnchor="middle" fontSize={15} fontWeight={500} fill="#F4EFE6">{b.label}</text>
            {b.sub && <text x={cx} y={height - m.b + 50} textAnchor="middle" fontSize={12.5} fill={b.subTone ?? '#B9C2B8'} fontFamily="Geist Mono">{b.sub}</text>}
          </g>
        )
      })}
      <line x1={m.l} x2={W - m.r} y1={y(0)} y2={y(0)} stroke="rgba(255,255,255,.14)" />
    </svg>
  )
}

/* ------------------------------------------------------------------ degradation lab */
const DEGS = [
  { key: 'clean', name: 'Clean', icon: <Sun />, what: 'The untouched frame', real: 'Reference for every drop', p: '—' },
  { key: 'blur', name: 'Blur', icon: <Waves />, what: 'Gaussian blur on every frame', real: 'Out-of-focus or shaky CCTV', p: 'σ = 3' },
  { key: 'dark', name: 'Dark', icon: <Moon />, what: 'Every pixel × 0.35', real: 'Night, corridors, under-exposure', p: '× 0.35' },
  { key: 'low_res', name: 'Low-res', icon: <Frame />, what: 'Down to 56 × 56, then back up', real: 'Distant or cheap cameras', p: '56 px' },
  { key: 'jpeg', name: 'JPEG', icon: <ImageDown />, what: 'Re-encoded at quality 15', real: 'Low-bitrate streams, forwarded videos', p: 'q = 15' },
] as const
type DegKey = (typeof DEGS)[number]['key']

function drawScene(sx: CanvasRenderingContext2D, S: number) {
  const g = sx.createLinearGradient(0, 0, 0, S)
  g.addColorStop(0, '#1b2b44'); g.addColorStop(0.55, '#3a4d6b'); g.addColorStop(0.56, '#4a4548'); g.addColorStop(1, '#2a2628')
  sx.fillStyle = g; sx.fillRect(0, 0, S, S)
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  ;[[0, 40, 46, 84], [50, 20, 40, 104], [94, 52, 34, 72], [132, 10, 48, 114], [184, 36, 40, 88]].forEach(([x, y, w, h], i) => {
    sx.fillStyle = ['#121b2a', '#18233a', '#101828', '#1a2640', '#141e30'][i]; sx.fillRect(x, y, w, h)
    for (let wy = y + 6; wy < y + h - 8; wy += 11) for (let wx = x + 5; wx < x + w - 6; wx += 9) { sx.fillStyle = rnd() < 0.45 ? '#f5c56a' : '#223049'; sx.fillRect(wx, wy, 5, 6) }
  })
  const lg = sx.createRadialGradient(150, 96, 2, 150, 120, 90); lg.addColorStop(0, 'rgba(255,220,150,.7)'); lg.addColorStop(1, 'rgba(255,220,150,0)')
  sx.fillStyle = lg; sx.fillRect(0, 0, S, S)
  sx.fillStyle = '#0b0d10'; sx.fillRect(148, 80, 3, 90); sx.fillRect(140, 78, 18, 4)
  sx.strokeStyle = '#e9e2d6'; sx.setLineDash([10, 8]); sx.lineWidth = 2; sx.beginPath(); sx.moveTo(0, 190); sx.lineTo(S, 190); sx.stroke(); sx.setLineDash([])
  const fig = (x: number, c: string, arm: number) => {
    sx.fillStyle = c; sx.beginPath(); sx.arc(x, 118, 8, 0, 7); sx.fill(); sx.fillRect(x - 7, 127, 14, 30); sx.fillRect(x - 7, 157, 5, 24); sx.fillRect(x + 2, 157, 5, 24)
    sx.save(); sx.translate(x + (arm > 0 ? 6 : -6), 132); sx.rotate(arm); sx.fillRect(0, -2.5, 24, 5); sx.restore()
  }
  fig(98, '#e8445a', -0.35); fig(132, '#3b8ef0', Math.PI + 0.5)
  sx.fillStyle = '#fff'; sx.font = 'bold 9px monospace'; sx.fillText('CAM 04  23:41:07', 8, 14)
}

function DegradationLab({ videoUrl }: { videoUrl: string | null }) {
  const S = 224
  const cv = useRef<HTMLCanvasElement>(null)
  const src = useRef<HTMLCanvasElement | null>(null)
  const [mode, setMode] = useState<DegKey>('clean')
  const [auto, setAuto] = useState(true)
  const [usingVideo, setUsingVideo] = useState(false)

  const apply = (m: DegKey) => {
    const c = cv.current, s = src.current
    if (!c || !s) return
    const ctx = c.getContext('2d', { willReadFrequently: true })!
    ctx.filter = 'none'; ctx.imageSmoothingEnabled = true; ctx.clearRect(0, 0, S, S)
    if (m === 'clean') ctx.drawImage(s, 0, 0)
    else if (m === 'blur') {
      const ctxAny = ctx as CanvasRenderingContext2D & { filter?: string }
      if (typeof ctxAny.filter === 'string') { ctx.filter = 'blur(3px)'; ctx.drawImage(s, 0, 0); ctx.filter = 'none' }
      else { const t = document.createElement('canvas'); t.width = t.height = 32; t.getContext('2d')!.drawImage(s, 0, 0, 32, 32); ctx.drawImage(t, 0, 0, S, S) }
    } else if (m === 'dark') {
      ctx.drawImage(s, 0, 0); const im = ctx.getImageData(0, 0, S, S), d = im.data
      for (let i = 0; i < d.length; i += 4) { d[i] *= 0.35; d[i + 1] *= 0.35; d[i + 2] *= 0.35 }
      ctx.putImageData(im, 0, 0)
    } else if (m === 'low_res') {
      const t = document.createElement('canvas'); t.width = t.height = 56
      const tc = t.getContext('2d')!; tc.imageSmoothingQuality = 'high'; tc.drawImage(s, 0, 0, 56, 56)
      ctx.imageSmoothingQuality = 'low'; ctx.drawImage(t, 0, 0, S, S)
    } else if (m === 'jpeg') {
      const im = new Image(); im.onload = () => ctx.drawImage(im, 0, 0); im.src = s.toDataURL('image/jpeg', 0.15)
    }
  }

  useEffect(() => {
    const s = document.createElement('canvas'); s.width = s.height = S
    drawScene(s.getContext('2d')!, S); src.current = s; apply('clean')
  }, [])
  useEffect(() => { apply(mode) }, [mode])
  useEffect(() => {
    if (!auto) return
    const id = window.setInterval(() => setMode((m) => DEGS[(DEGS.findIndex((d) => d.key === m) + 1) % DEGS.length].key), 2600)
    return () => clearInterval(id)
  }, [auto])

  const useFrame = () => {
    if (!videoUrl) return
    const v = document.createElement('video'); v.muted = true; v.src = videoUrl; v.crossOrigin = 'anonymous'
    v.addEventListener('loadeddata', () => { v.currentTime = Math.min(1.5, (v.duration || 2) / 2) })
    v.addEventListener('seeked', () => {
      const s = src.current!.getContext('2d')!
      const sc = S / Math.min(v.videoWidth, v.videoHeight), nw = v.videoWidth * sc, nh = v.videoHeight * sc
      s.clearRect(0, 0, S, S); s.drawImage(v, (S - nw) / 2, (S - nh) / 2, nw, nh)
      setUsingVideo(true); apply(mode)
    }, { once: true })
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr] lg:gap-10">
      <div>
        <div className="relative overflow-hidden rounded-[20px] border border-white/10 bg-black shadow-[0_40px_80px_-40px_rgba(197,160,89,.35)]">
          <canvas ref={cv} width={S} height={S} className="block aspect-square w-full" />
          <div className="absolute left-3 top-3 rounded-full bg-black/65 px-3 py-1.5 font-mono text-[11px] tracking-[0.06em] text-white backdrop-blur">
            {DEGS.find((d) => d.key === mode)!.name} · {DEGS.find((d) => d.key === mode)!.p}
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 text-[12.5px]">
          <span className="font-mono text-zinc-500">224 × 224 · as cached{usingVideo ? ' · your video' : ' · sample scene'}</span>
          <button onClick={useFrame} disabled={!videoUrl} className="cursor-pointer text-[#DCC590] underline decoration-gold/40 underline-offset-4 disabled:cursor-not-allowed disabled:text-zinc-600 disabled:no-underline">
            {videoUrl ? 'Use a frame from my video' : 'Load a video in Detect to use your own frame'}
          </button>
        </div>
      </div>
      <div className="grid content-start gap-2.5">
        {DEGS.map((d) => (
          <button
            key={d.key}
            onClick={() => { setMode(d.key); setAuto(false) }}
            className={cn(
              'group grid cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-4 rounded-2xl border px-4 py-3.5 text-left transition-all duration-300',
              mode === d.key ? 'border-gold/50 bg-gold/[0.08] shadow-[0_10px_40px_-20px_rgba(197,160,89,.7)]' : 'border-white/[0.07] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]',
            )}
          >
            <span className={cn('grid size-10 place-items-center rounded-xl [&_svg]:size-[18px]', mode === d.key ? 'bg-gold/20 text-gold' : 'bg-white/[0.05] text-zinc-400')}>{d.icon}</span>
            <span>
              <span className="block text-[15px] font-medium tracking-[-0.015em]">{d.name}<span className="ml-2 text-[13.5px] font-normal text-zinc-400">{d.what}</span></span>
              <span className="mt-0.5 block text-[12.5px] text-zinc-500">{d.real}</span>
            </span>
            <span className={cn('font-mono text-[12px]', mode === d.key ? 'text-gold' : 'text-zinc-500')}>{d.p}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ page */
export default function DashboardView({ videoUrl }: { videoUrl: string | null }) {
  const clean = DASH.robustness[0].acc
  const worst = DASH.robustness.slice(1).reduce((a, b) => (b.acc < a.acc ? b : a))
  const robColors: Record<string, [string, string]> = {
    clean: ['#E4D8C2', '#E4D8C2'], blur: ['#D6B878', '#D6B878'], dark: ['#C5A059', '#C5A059'], low_res: ['#C5A059', '#C5A059'], jpeg: ['#F4EFE6', '#F4EFE6'],
  }
  const [lo, hi] = DASH.outDomainRange

  return (
    <div>
      {/* hero */}
      <section className="pb-14 pt-14 md:pt-20">
        <Badge variant="brand" className="mb-6"><Sparkles />Method & metrics</Badge>
        <h1 className="max-w-[980px] text-[46px] font-semibold leading-[1.02] tracking-[-0.05em] md:text-[76px]">
          How the clips are <span className="text-gradient-brand">prepared</span>, and how the model is <span className="text-gradient-emerald">judged</span>.
        </h1>
        <p className="mt-6 max-w-[620px] text-[17px] leading-[1.65] text-[#1A1A1A]/70">
          Every preprocessing and evaluation technique used in the notebook, explained with a live illustration. Open a card to see it in motion.
        </p>
      </section>

      {/* KPIs */}
      <section className="grid gap-4 md:grid-cols-3">
        <Card className="p-6">
          <div className="flex items-center justify-between"><div className="eyebrow">In-domain accuracy</div><Gauge className="size-4 text-calm-2" /></div>
          <div className="mt-4 text-[46px] font-semibold leading-none tracking-[-0.05em]"><span className="text-zinc-500">~</span>{DASH.inDomain.toFixed(2)}</div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/[0.06]"><motion.div className="h-full rounded-full bg-[linear-gradient(90deg,var(--calm-2),var(--calm))]" initial={{ width: 0 }} whileInView={{ width: `${DASH.inDomain * 100}%` }} viewport={{ once: true }} transition={{ duration: 1.2 }} /></div>
          <div className="mt-3 text-[13px] text-zinc-500">Held-out Real Life Violence Situations</div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between"><div className="eyebrow">Out-of-domain accuracy</div><Binary className="size-4 text-brand-2" /></div>
          <div className="mt-4 text-[46px] font-semibold leading-none tracking-[-0.05em]"><span className="text-zinc-500">~</span>{lo.toFixed(2)}<span className="text-zinc-500">–</span>{hi.toFixed(2)}</div>
          <div className="relative mt-5 h-2 rounded-full bg-white/[0.06]">
            <motion.div className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,var(--brand),var(--brand-2))]" initial={{ width: 0 }} whileInView={{ width: `${lo * 100}%` }} viewport={{ once: true }} transition={{ duration: 1.2 }} />
            <div className="absolute inset-y-[-3px] rounded-full border border-dashed border-brand-2/70" style={{ left: `${lo * 100}%`, width: `${(hi - lo) * 100}%` }} />
          </div>
          <div className="mt-3 text-[13px] text-zinc-500">Bus Violence · never seen in training</div>
        </Card>
        <Card className="gradient-border p-6" style={{ ['--gb' as string]: 'linear-gradient(135deg,rgba(197,160,89,.8),rgba(255,255,255,.05) 50%,rgba(214,184,120,.5))' }}>
          <div className="flex items-center justify-between"><div className="eyebrow text-[#DCC590]">Standout · Robustness</div><Sparkles className="size-4 text-gold" /></div>
          <div className="mt-4 text-[46px] font-semibold leading-none tracking-[-0.05em] text-gradient-gold">4 tests</div>
          <div className="mt-5 flex gap-1.5">{DASH.robustness.slice(1).map((r) => <div key={r.key} className="h-2 flex-1 rounded-full" style={{ background: robColors[r.key][0], opacity: 0.25 + (r.acc - 0.8) * 3.5 }} />)}</div>
          <div className="mt-3 text-[13px] text-zinc-500">Largest drop: {worst.label} · −{((clean - worst.acc) * 100).toFixed(1)} pts</div>
        </Card>
      </section>

      {/* preprocessing */}
      <section className="pt-28">
        <SectionHead
          n="01" eyebrow="Chapter one · Preprocessing"
          title={<>From raw YouTube clips to <span className="text-gradient-brand">clean, leak-free tensors</span>.</>}
          desc="Eight steps run before the model sees a pixel. The first five clean the data and prevent leakage; the last three shape every clip into exactly what X3D-S expects."
        />
        <Explorer items={PRE} />
      </section>

      {/* evaluation */}
      <section className="pt-28">
        <SectionHead
          n="02" eyebrow="Chapter two · Evaluation"
          title={<>How the model is <span className="text-gradient-emerald">measured</span>, and why each measure is there.</>}
          desc="Violence is the positive class. The first five measures come straight from the confusion matrix; the rest test the scores, the threshold, the uncertainty and the transfer to new footage."
        />
        <Explorer items={EVAL} vizFor={(id) => (EVAL_META[id] ? <MatrixViz metric={EVAL_META[id]} /> : undefined)} />

        <Card className="mt-6 p-6 md:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="eyebrow">Accuracy by test domain</div>
              <div className="mt-2 text-[24px] font-semibold tracking-[-0.03em]">In-domain vs out-of-domain</div>
            </div>
            <Badge>Same model · same frozen threshold</Badge>
          </div>
          <div className="mt-6">
            <BarChart
              height={340} maxW={190}
              bars={[
                { label: 'In-domain test', sub: 'Real Life Violence Situations', value: DASH.inDomain, display: `~${DASH.inDomain.toFixed(2)}`, from: '#E4D8C2', to: '#F4EFE6' },
                { label: 'Out-of-domain test', sub: 'Bus Violence', value: DASH.outDomain, display: `~${lo.toFixed(2)}–${hi.toFixed(2)}`, from: '#D6B878', to: '#C5A059', range: DASH.outDomainRange },
              ]}
            />
          </div>
        </Card>
      </section>

      {/* standout */}
      <section className="pt-28">
        <div
          className="gradient-border noise relative overflow-hidden rounded-[28px] bg-[radial-gradient(70%_60%_at_0%_0%,rgba(197,160,89,.13),transparent_60%),radial-gradient(60%_60%_at_100%_100%,rgba(197,160,89,.09),transparent_60%),linear-gradient(180deg,#0A3622,#0D4C3C)] p-6 text-[#F4EFE6] md:p-12"
          style={{ ['--gb' as string]: 'linear-gradient(135deg,rgba(197,160,89,.75),rgba(255,255,255,.06) 40%,rgba(197,160,89,.45))' }}
        >
          <Badge variant="gold"><Sparkles />Standout CV metric</Badge>
          <h2 className="mt-6 max-w-[900px] text-[40px] font-semibold leading-[1.02] tracking-[-0.05em] md:text-[64px]">
            Robustness under <span className="text-gradient-gold">image degradation</span>.
          </h2>
          <p className="mt-6 max-w-[720px] text-[17px] leading-[1.7] text-zinc-400">
            Real cameras are rarely clean: CCTV is blurry, streets are dark, distant cameras are low-resolution and streams are heavily compressed.
            This test answers one question: <span className="text-zinc-100">when the footage gets worse, does the model still recognise a fight?</span>
          </p>

          <div className="mt-10 grid gap-3 md:grid-cols-4">
            {[
              { n: '01', t: 'Same test clips', d: 'The in-domain test clips used for the clean score.' },
              { n: '02', t: 'Degrade every frame', d: 'One degradation at a time. No retraining, no fine-tuning.' },
              { n: '03', t: 'Same frozen threshold', d: 'The threshold chosen on validation, unchanged.' },
              { n: '04', t: 'Measure the drop', d: 'Accuracy and F1, compared with the clean result.' },
            ].map((s) => (
              <div key={s.n} className="rounded-2xl border border-white/[0.07] bg-black/20 p-5">
                <div className="font-mono text-[12px] text-gold">{s.n}</div>
                <div className="mt-3 text-[16px] font-medium tracking-[-0.02em]">{s.t}</div>
                <div className="mt-1.5 text-[13.5px] leading-relaxed text-zinc-400">{s.d}</div>
              </div>
            ))}
          </div>

          <div className="hairline my-12" />
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <div className="eyebrow text-[#DCC590]">Live preview</div>
              <div className="mt-2 text-[24px] font-semibold tracking-[-0.03em]">See each degradation</div>
            </div>
          </div>
          <DegradationLab videoUrl={videoUrl} />

          <div className="hairline my-12" />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="eyebrow text-[#DCC590]">Results table · robustness_table.csv</div>
              <div className="mt-2 text-[24px] font-semibold tracking-[-0.03em]">Accuracy under each degradation</div>
            </div>
            <div className="flex items-center gap-2 text-[12.5px] text-zinc-400"><span className="w-5 border-t border-dashed border-white/60" />Clean accuracy</div>
          </div>
          <div className="mt-6">
            <BarChart
              height={380} refLine={clean} maxW={120}
              bars={DASH.robustness.map((r) => ({
                label: r.label, value: r.acc, display: r.acc.toFixed(3), from: robColors[r.key][0], to: robColors[r.key][1],
                sub: r.key === 'clean' ? 'reference' : `−${((clean - r.acc) * 100).toFixed(1)} pts`,
                subTone: r.key === 'clean' ? '#B9C2B8' : '#C5A059',
              }))}
            />
          </div>
        </div>
      </section>
    </div>
  )
}
