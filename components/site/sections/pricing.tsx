'use client'

import { useState } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SmartLink } from './primitives'
import type { Item } from './types'

type Period = 'yearly' | 'monthly'

function PricingCard({ item, featured, period }: { item: Item; featured: boolean; period: Period }) {
  const monthly = period === 'monthly' && item.priceMonthly
  const price = monthly ? item.priceMonthly : item.price
  const text = period === 'monthly' && item.textMonthly ? item.textMonthly : item.text
  const hasToggle = Boolean(item.priceMonthly)
  return (
    <div
      className={cn(
        'relative flex h-full flex-col gap-6 rounded-2xl border p-6 md:p-8',
        featured ? 'border-primary bg-primary text-primary-foreground shadow-xl shadow-primary/20' : 'border-border bg-card',
      )}
    >
      {featured && (
        <span className="absolute -top-3 left-6 rounded-full bg-navy px-3 py-1 text-xs font-semibold text-navy-foreground md:left-8">
          Populairste keuze
        </span>
      )}
      <div className="flex flex-col gap-2">
        <h3 className={cn('font-heading text-xl font-bold', featured ? 'text-primary-foreground' : 'text-foreground')}>{item.title}</h3>
        {price && (
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className={cn('font-heading text-4xl font-extrabold', featured ? 'text-primary-foreground' : 'text-foreground')}>{price}</span>
            {hasToggle && (
              <span className={cn('text-sm', featured ? 'text-primary-foreground/85' : 'text-muted-foreground')}>
                {monthly ? 'per maand' : 'per maand, jaarlijks betaald'}
              </span>
            )}
          </p>
        )}
        {text && <p className={cn('leading-relaxed', featured ? 'text-primary-foreground/85' : 'text-muted-foreground')}>{text}</p>}
      </div>
      {item.list && (
        <ul className="flex flex-1 flex-col gap-3">
          {item.list.map((l, i) => (
            <li key={i} className={cn('flex gap-3 leading-relaxed', featured ? 'text-primary-foreground' : 'text-foreground')}>
              <Check aria-hidden strokeWidth={3} className={cn('mt-1 size-4 shrink-0', featured ? 'text-primary-foreground' : 'text-success')} />
              {l}
            </li>
          ))}
        </ul>
      )}
      <SmartLink
        href="/demo-aanvragen"
        className={cn(
          'inline-flex items-center justify-center rounded-lg px-5 py-3 font-semibold transition-opacity hover:opacity-90',
          featured ? 'bg-navy text-navy-foreground' : 'bg-primary text-primary-foreground',
        )}
      >
        Gratis demo
      </SmartLink>
    </div>
  )
}

export function PricingGrid({ items, gridClassName }: { items: Item[]; gridClassName: string }) {
  const [period, setPeriod] = useState<Period>('yearly')
  const featuredIndex = Math.floor(items.length / 2)
  const hasToggle = items.some((i) => i.priceMonthly)
  return (
    <div className="flex flex-col gap-8">
      {hasToggle && (
        <div role="radiogroup" aria-label="Betaalperiode" className="inline-flex self-center rounded-full border border-border bg-card p-1">
          {(['monthly', 'yearly'] as const).map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={period === p}
              onClick={() => setPeriod(p)}
              className={cn(
                'rounded-full px-5 py-2 text-sm font-semibold transition-colors',
                period === p ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {p === 'monthly' ? 'Maandelijks' : 'Jaarlijks'}
            </button>
          ))}
        </div>
      )}
      <ul className={cn('grid gap-5 md:gap-6', gridClassName)}>
        {items.map((item, i) => (
          <li key={i}>
            <PricingCard item={item} featured={i === featuredIndex} period={period} />
          </li>
        ))}
      </ul>
    </div>
  )
}
