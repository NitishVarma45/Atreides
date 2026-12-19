'use client';

/**
 * Watermelon UI · card-split-accordian
 * Source: npx shadcn@latest add https://registry.watermelon.sh/r/card-split-accordian.json
 *
 * Kept from the original: the spring transition, the split border / corner-radius logic
 * (the open card detaches, its neighbours round their corners), and the measured height animation.
 * Changed for FightSense: themed colours, ReactNode content, a per-item tone and tag,
 * optional controlled state (openId / onOpenChange) and full-width layout.
 */

import React, { useState, type FC } from 'react';
import { motion, MotionConfig, type Transition } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import useMeasure from 'react-use-measure';
import { cn } from '@/lib/utils';

export type Tone = 'brand' | 'fight' | 'calm' | 'gold' | 'cyan' | 'orchid';

export interface AccordionItemData {
  id: number;
  title: string;
  icon: React.ReactNode;
  content: React.ReactNode;
  tag?: string;
  tone?: Tone;
}

interface AccordionItemProps {
  item: AccordionItemData;
  setOpenId: (id: number | null) => void;
  index: number;
  total: number;
  openIndex: number;
}
interface AccordionProps {
  items: AccordionItemData[];
  openId?: number | null;
  defaultOpenId?: number | null;
  onOpenChange?: (id: number | null) => void;
  className?: string;
}

const springTransition: Transition = {
  type: 'spring',
  stiffness: 600,
  damping: 50,
  mass: 1,
};

const TONES: Record<Tone, { chip: string; glow: string }> = {
  brand: { chip: 'bg-brand/15 text-[#DCC590] ring-brand/30', glow: 'rgba(197,160,89,.18)' },
  fight: { chip: 'bg-fight/15 text-[#DCC590] ring-fight/30', glow: 'rgba(197,160,89,.16)' },
  calm: { chip: 'bg-calm/15 text-[#F4EFE6] ring-calm/30', glow: 'rgba(244,239,230,.14)' },
  gold: { chip: 'bg-gold/15 text-[#DCC590] ring-gold/30', glow: 'rgba(197,160,89,.15)' },
  cyan: { chip: 'bg-calm-2/15 text-[#F4EFE6] ring-calm-2/30', glow: 'rgba(228,216,194,.15)' },
  orchid: { chip: 'bg-brand-2/15 text-[#DCC590] ring-brand-2/30', glow: 'rgba(214,184,120,.15)' },
};

const RADIUS = 20;

const AccordionItem: FC<AccordionItemProps> = ({ item, setOpenId, index, total, openIndex }) => {
  const [ref, bounds] = useMeasure();
  const isOpen = index === openIndex;

  const isFirst = index === 0;
  const isLast = index === total - 1;

  const isBeforeOpen = index === openIndex - 1;
  const isAfterOpen = index === openIndex + 1;

  const isAlone = (isAfterOpen && isLast) || (isBeforeOpen && isFirst);

  const BORDER_WIDTH = '1px';
  const BORDER_STYLE = 'solid';
  const borderTopWidth = isFirst || isAfterOpen || isOpen ? BORDER_WIDTH : '0px';
  const borderBottomWidth = isLast || isBeforeOpen || isOpen ? BORDER_WIDTH : '0px';
  const borderLeftWidth = BORDER_WIDTH;
  const borderRightWidth = BORDER_WIDTH;

  let borderTopLeftRadius = 0;
  let borderTopRightRadius = 0;
  let borderBottomLeftRadius = 0;
  let borderBottomRightRadius = 0;

  if (isOpen || isAlone) {
    borderTopLeftRadius = RADIUS;
    borderTopRightRadius = RADIUS;
    borderBottomLeftRadius = RADIUS;
    borderBottomRightRadius = RADIUS;
  } else if (isBeforeOpen) {
    borderBottomLeftRadius = RADIUS;
    borderBottomRightRadius = RADIUS;
  } else if (isAfterOpen) {
    borderTopLeftRadius = RADIUS;
    borderTopRightRadius = RADIUS;
  } else if (isFirst) {
    borderTopLeftRadius = RADIUS;
    borderTopRightRadius = RADIUS;
  } else if (isLast) {
    borderBottomLeftRadius = RADIUS;
    borderBottomRightRadius = RADIUS;
  }

  const tone = TONES[item.tone ?? 'brand'];

  return (
    <MotionConfig transition={springTransition}>
      <motion.li layout>
        <motion.div
          animate={{
            borderTopLeftRadius,
            borderTopRightRadius,
            borderBottomLeftRadius,
            borderBottomRightRadius,
            boxShadow: isOpen
              ? `0 24px 60px -30px ${tone.glow.replace(/[\d.]+\)$/, '.9)')}, inset 0 1px 0 rgba(255,255,255,.06)`
              : '0 0 0 rgba(0,0,0,0), inset 0 1px 0 rgba(255,255,255,0)',
          }}
          className={cn(
            'overflow-hidden border-solid border-white/[0.08] will-change-transform transition-colors duration-500',
            isOpen ? 'bg-[#0D4C3C]' : 'bg-[#0A3622] hover:bg-[#0B3F2E]',
          )}
          style={{
            borderTopWidth,
            borderBottomWidth,
            borderLeftWidth,
            borderRightWidth,
            borderStyle: BORDER_STYLE,
            marginBlock: isOpen ? '10px' : '0px',
            backgroundImage: isOpen ? `radial-gradient(120% 90% at 0% 0%, ${tone.glow}, transparent 60%)` : undefined,
          }}
        >
          <button
            onClick={() => setOpenId(isOpen ? null : item.id)}
            className="flex w-full cursor-pointer items-center justify-between gap-4 px-4 py-3.5 text-left md:px-5 md:py-4"
            aria-expanded={isOpen}
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl ring-1 ring-inset [&_svg]:size-[18px]', tone.chip)}>
                {item.icon}
              </span>
              <span className="truncate text-[15px] font-medium tracking-[-0.015em] text-zinc-100 md:text-base">
                {item.title}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              {item.tag && (
                <span className="hidden font-mono text-[11px] tracking-[0.08em] text-zinc-500 sm:inline">{item.tag}</span>
              )}
              <motion.div animate={{ rotate: isOpen ? 180 : 0 }}>
                <ChevronDown className="size-5 text-zinc-500" />
              </motion.div>
            </div>
          </button>

          <motion.div
            initial={false}
            animate={{
              height: isOpen ? bounds.height : 0,
              opacity: isOpen ? 1 : 0,
            }}
            className="overflow-hidden will-change-transform"
          >
            <div ref={ref}>
              <div className="px-4 pb-5 pl-[66px] text-[14px] leading-[1.7] text-zinc-400 md:px-5 md:pb-6 md:pl-[70px] md:text-[14.5px]">
                {item.content}
              </div>
            </div>
          </motion.div>
        </motion.div>
      </motion.li>
    </MotionConfig>
  );
};

export const AccordionApp: FC<AccordionProps> = ({ items, openId: controlled, defaultOpenId = null, onOpenChange, className }) => {
  const [uncontrolled, setUncontrolled] = useState<number | null>(defaultOpenId);
  const openId = controlled !== undefined ? controlled : uncontrolled;
  const setOpenId = (id: number | null) => {
    if (controlled === undefined) setUncontrolled(id);
    onOpenChange?.(id);
  };

  const openIndex = items.findIndex((item) => item.id === openId);

  return (
    <div className={cn('flex w-full flex-col', className)}>
      <ul className="w-full">
        {items.map((item, index) => (
          <AccordionItem
            key={item.id}
            item={item}
            setOpenId={setOpenId}
            index={index}
            total={items.length}
            openIndex={openIndex}
          />
        ))}
      </ul>
    </div>
  );
};
