'use client'

import React, { useState, useCallback, useRef, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import type { AIAgentResponse } from '@/lib/aiAgent'
import {
  FiArrowUpRight,
  FiArrowDownLeft,
  FiSearch,
  FiUser,
  FiChevronRight,
  FiHome,
  FiClock,
  FiCheck,
  FiSend,
  FiX,
  FiPlus,
  FiGrid,
  FiShield,
  FiHelpCircle,
  FiBell,
  FiLink,
  FiTrendingUp,
  FiDollarSign,
  FiBarChart2,
} from 'react-icons/fi'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardHeader,
  CardContent,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'

// ─── CONSTANTS ───────────────────────────────────────────────────────────────

const PAYMENT_AGENT_ID = '6999dca66be0a645ebe7f82e'
const INSIGHTS_AGENT_ID = '6999dca7d8b0b100ee81f5b1'

const mockTransactions = [
  { id: '1', name: 'Sarah Chen', amount: 50, type: 'sent', note: 'Coffee', date: 'Today, 2:30 PM' },
  { id: '2', name: 'Marcus Johnson', amount: 125, type: 'received', note: 'Freelance work', date: 'Today, 11:15 AM' },
  { id: '3', name: 'Alex Rivera', amount: 30, type: 'sent', note: 'Groceries', date: 'Yesterday, 6:45 PM' },
  { id: '4', name: 'Jordan Lee', amount: 75, type: 'received', note: 'Dinner split', date: 'Yesterday, 8:00 PM' },
  { id: '5', name: 'Taylor Kim', amount: 200, type: 'sent', note: 'Rent share', date: 'Feb 18, 3:00 PM' },
  { id: '6', name: 'Morgan Blake', amount: 15, type: 'received', note: 'Snacks', date: 'Feb 17, 1:20 PM' },
]

const contacts = [
  { name: 'Sarah Chen', initials: 'SC' },
  { name: 'Marcus Johnson', initials: 'MJ' },
  { name: 'Alex Rivera', initials: 'AR' },
  { name: 'Jordan Lee', initials: 'JL' },
  { name: 'Taylor Kim', initials: 'TK' },
  { name: 'Morgan Blake', initials: 'MB' },
]

const avatarColors = [
  'bg-emerald-800',
  'bg-teal-800',
  'bg-cyan-800',
  'bg-green-800',
  'bg-lime-900',
  'bg-emerald-900',
]

// ─── TYPES ───────────────────────────────────────────────────────────────────

type TabId = 'home' | 'activity' | 'profile'

interface ParsedPayment {
  action?: string
  recipient?: string
  amount?: number
  currency?: string
  note?: string
  status?: string
  message?: string
}

interface InsightsData {
  summary?: string
  total_spent?: string
  total_received?: string
  patterns?: string
  suggestions?: string
  period?: string
  topCategories: any[]
  topRecipients: any[]
}

// ─── ERROR BOUNDARY ──────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── MARKDOWN RENDERER ──────────────────────────────────────────────────────

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ─── HELPER: GET INITIALS ────────────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function getAvatarColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return avatarColors[Math.abs(hash) % avatarColors.length]
}

// ─── HOME SCREEN ─────────────────────────────────────────────────────────────

function HomeScreen({
  balance,
  onSend,
  onRequest,
  showSample,
}: {
  balance: number
  onSend: () => void
  onRequest: () => void
  showSample: boolean
}) {
  const displayTransactions = showSample ? mockTransactions : []

  return (
    <div className="px-4 pt-6 pb-4 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground">Welcome back</p>
          <h1 className="text-lg font-semibold text-foreground">Jamie Wilson</h1>
        </div>
        <Avatar className="h-10 w-10 border border-border">
          <AvatarFallback className="bg-accent/20 text-accent text-sm font-semibold">JW</AvatarFallback>
        </Avatar>
      </div>

      {/* Balance Card */}
      <Card className="bg-gradient-to-br from-accent/20 via-card to-card backdrop-blur-xl border border-accent/20 shadow-xl shadow-accent/5 overflow-hidden relative">
        <div className="absolute top-0 right-0 w-32 h-32 bg-accent/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-accent/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <CardContent className="pt-6 pb-6 relative z-10">
          <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Available Balance</p>
          <h2 className="text-4xl font-bold text-foreground mb-1 tracking-tight">
            ${showSample ? balance.toLocaleString('en-US', { minimumFractionDigits: 2 }) : '0.00'}
          </h2>
          <button className="text-xs text-accent hover:text-accent/80 transition-colors flex items-center gap-1 mt-2">
            <FiPlus className="w-3 h-3" />
            Add Money
          </button>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="flex items-center justify-center gap-8">
        <button
          onClick={onSend}
          className="flex flex-col items-center gap-2 group"
        >
          <div className="w-14 h-14 rounded-full bg-accent/15 border border-accent/30 flex items-center justify-center transition-all duration-200 group-hover:bg-accent/25 group-hover:scale-105 group-active:scale-95">
            <FiArrowUpRight className="w-6 h-6 text-accent" />
          </div>
          <span className="text-xs text-muted-foreground font-medium">Send</span>
        </button>
        <button
          onClick={onRequest}
          className="flex flex-col items-center gap-2 group"
        >
          <div className="w-14 h-14 rounded-full bg-accent/15 border border-accent/30 flex items-center justify-center transition-all duration-200 group-hover:bg-accent/25 group-hover:scale-105 group-active:scale-95">
            <FiArrowDownLeft className="w-6 h-6 text-accent" />
          </div>
          <span className="text-xs text-muted-foreground font-medium">Request</span>
        </button>
      </div>

      {/* Recent Transactions */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-foreground">Recent Transactions</h3>
          <span className="text-xs text-muted-foreground">{displayTransactions.length > 0 ? `${displayTransactions.length} items` : ''}</span>
        </div>
        {displayTransactions.length === 0 ? (
          <Card className="bg-card border-border">
            <CardContent className="flex flex-col items-center justify-center py-10">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                <FiSend className="w-5 h-5 text-muted-foreground" />
              </div>
              <p className="text-sm text-foreground font-medium mb-1">No transactions yet</p>
              <p className="text-xs text-muted-foreground text-center max-w-[200px]">
                Send your first payment to get started!
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-1">
            {displayTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-card/80 transition-colors"
              >
                <Avatar className="h-10 w-10 flex-shrink-0">
                  <AvatarFallback className={`${getAvatarColor(tx.name)} text-foreground text-xs font-semibold`}>
                    {getInitials(tx.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{tx.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{tx.note}</p>
                </div>
                <div className="flex flex-col items-end flex-shrink-0">
                  <p className={`text-sm font-semibold ${tx.type === 'received' ? 'text-emerald-400' : 'text-foreground'}`}>
                    {tx.type === 'sent' ? '-' : '+'}${tx.amount.toFixed(2)}
                  </p>
                  <p className="text-xs text-muted-foreground">{tx.date}</p>
                </div>
                <div className="flex-shrink-0">
                  {tx.type === 'sent' ? (
                    <FiArrowUpRight className="w-4 h-4 text-muted-foreground" />
                  ) : (
                    <FiArrowDownLeft className="w-4 h-4 text-emerald-400" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── ACTIVITY SCREEN ─────────────────────────────────────────────────────────

function ActivityScreen({
  showSample,
  activeAgentId,
  setActiveAgentId,
}: {
  showSample: boolean
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [filter, setFilter] = useState<'all' | 'sent' | 'received'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [insightsLoading, setInsightsLoading] = useState(false)
  const [insightsError, setInsightsError] = useState<string | null>(null)
  const [insightsData, setInsightsData] = useState<InsightsData | null>(null)
  const [showInsights, setShowInsights] = useState(false)

  const displayTransactions = showSample ? mockTransactions : []

  const filteredTransactions = displayTransactions.filter((tx) => {
    const matchesFilter =
      filter === 'all' || tx.type === filter
    const matchesSearch =
      !searchQuery ||
      tx.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.note.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesFilter && matchesSearch
  })

  // Group transactions by date category
  const groupedTransactions: Record<string, typeof mockTransactions> = {}
  filteredTransactions.forEach((tx) => {
    const dateKey = tx.date.startsWith('Today')
      ? 'Today'
      : tx.date.startsWith('Yesterday')
        ? 'Yesterday'
        : 'Earlier'
    if (!groupedTransactions[dateKey]) {
      groupedTransactions[dateKey] = []
    }
    groupedTransactions[dateKey].push(tx)
  })

  const handleGetInsights = useCallback(async () => {
    setInsightsLoading(true)
    setInsightsError(null)
    setActiveAgentId(INSIGHTS_AGENT_ID)
    try {
      const transactionSummary = mockTransactions
        .map(
          (t) =>
            `${t.type === 'sent' ? 'Sent' : 'Received'} $${t.amount} ${t.type === 'sent' ? 'to' : 'from'} ${t.name} for ${t.note} on ${t.date}`
        )
        .join('. ')
      const result = await callAIAgent(
        `Analyze these transactions and provide financial insights: ${transactionSummary}`,
        INSIGHTS_AGENT_ID
      )
      if (result.success && result?.response?.status === 'success') {
        const data = result?.response?.result
        let topCategories: any[] = []
        let topRecipients: any[] = []
        try {
          topCategories = JSON.parse(data?.top_categories || '[]')
        } catch {}
        try {
          topRecipients = JSON.parse(data?.top_recipients || '[]')
        } catch {}
        if (!Array.isArray(topCategories)) topCategories = []
        if (!Array.isArray(topRecipients)) topRecipients = []
        setInsightsData({ ...data, topCategories, topRecipients })
        setShowInsights(true)
      } else {
        setInsightsError(
          result?.response?.message || result?.error || 'Failed to get insights'
        )
      }
    } catch {
      setInsightsError('Network error. Please try again.')
    }
    setInsightsLoading(false)
    setActiveAgentId(null)
  }, [setActiveAgentId])

  const filterOptions: { label: string; value: 'all' | 'sent' | 'received' }[] = [
    { label: 'All', value: 'all' },
    { label: 'Sent', value: 'sent' },
    { label: 'Received', value: 'received' },
  ]

  return (
    <div className="px-4 pt-6 pb-4 space-y-4">
      {/* Header */}
      <h1 className="text-lg font-semibold text-foreground">Activity</h1>

      {/* Filters */}
      <div className="flex items-center gap-2">
        {filterOptions.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setFilter(opt.value)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${filter === opt.value ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search by name or note..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 bg-card border-border text-sm h-10"
        />
      </div>

      {/* Get Insights Button */}
      <Button
        onClick={handleGetInsights}
        disabled={insightsLoading || !showSample}
        className="w-full bg-accent/15 text-accent hover:bg-accent/25 border border-accent/30 h-11"
        variant="ghost"
      >
        {insightsLoading ? (
          <span className="flex items-center gap-2">
            <span className="w-4 h-4 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
            Analyzing transactions...
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <FiBarChart2 className="w-4 h-4" />
            Get Financial Insights
          </span>
        )}
      </Button>

      {/* Insights Error */}
      {insightsError && (
        <Card className="bg-destructive/10 border-destructive/30">
          <CardContent className="py-3 px-4">
            <p className="text-xs text-destructive">{insightsError}</p>
            <button
              onClick={handleGetInsights}
              className="text-xs text-accent mt-1 underline"
            >
              Retry
            </button>
          </CardContent>
        </Card>
      )}

      {/* Insights Panel */}
      {showInsights && insightsData && (
        <Card className="bg-card border-border overflow-hidden">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <FiTrendingUp className="w-4 h-4 text-accent" />
                Financial Insights
              </CardTitle>
              <button
                onClick={() => setShowInsights(false)}
                className="p-1 rounded-md hover:bg-muted transition-colors"
              >
                <FiX className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
            {insightsData?.period && (
              <CardDescription className="text-xs">Period: {insightsData.period}</CardDescription>
            )}
          </CardHeader>
          <CardContent className="pt-0 space-y-4">
            {/* Summary */}
            {insightsData?.summary && (
              <div className="p-3 rounded-lg bg-muted/50">
                {renderMarkdown(insightsData.summary)}
              </div>
            )}

            {/* Totals Row */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
                <p className="text-xs text-muted-foreground mb-1">Total Spent</p>
                <p className="text-base font-bold text-foreground">{insightsData?.total_spent ?? '--'}</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
                <p className="text-xs text-muted-foreground mb-1">Total Received</p>
                <p className="text-base font-bold text-emerald-400">{insightsData?.total_received ?? '--'}</p>
              </div>
            </div>

            {/* Top Categories */}
            {insightsData.topCategories.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Top Categories</p>
                <div className="flex flex-wrap gap-2">
                  {insightsData.topCategories.map((cat: any, i: number) => {
                    const label = typeof cat === 'string' ? cat : cat?.name ?? cat?.category ?? JSON.stringify(cat)
                    const amount = typeof cat === 'object' ? cat?.amount ?? cat?.total : null
                    return (
                      <Badge key={i} variant="secondary" className="text-xs px-3 py-1 bg-muted/60">
                        {label}{amount != null ? ` -- $${amount}` : ''}
                      </Badge>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Top Recipients */}
            {insightsData.topRecipients.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Top Recipients</p>
                <div className="space-y-2">
                  {insightsData.topRecipients.map((rec: any, i: number) => {
                    const name = typeof rec === 'string' ? rec : rec?.name ?? rec?.recipient ?? JSON.stringify(rec)
                    const amount = typeof rec === 'object' ? rec?.amount ?? rec?.total : null
                    return (
                      <div key={i} className="flex items-center justify-between text-sm">
                        <span className="text-foreground">{name}</span>
                        {amount != null && (
                          <span className="text-muted-foreground">${amount}</span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Patterns */}
            {insightsData?.patterns && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Patterns</p>
                <div className="p-3 rounded-lg bg-muted/30">
                  {renderMarkdown(insightsData.patterns)}
                </div>
              </div>
            )}

            {/* Suggestions */}
            {insightsData?.suggestions && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Suggestions</p>
                <div className="p-3 rounded-lg bg-accent/5 border border-accent/20">
                  {renderMarkdown(insightsData.suggestions)}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Transaction List */}
      {filteredTransactions.length === 0 ? (
        <Card className="bg-card border-border">
          <CardContent className="flex flex-col items-center justify-center py-10">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
              <FiClock className="w-5 h-5 text-muted-foreground" />
            </div>
            <p className="text-sm text-foreground font-medium mb-1">
              {showSample ? 'No matching transactions' : 'No transactions yet'}
            </p>
            <p className="text-xs text-muted-foreground text-center">
              {showSample
                ? 'Try adjusting your filters or search query.'
                : 'Send your first payment to get started!'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedTransactions).map(([dateKey, txs]) => (
            <div key={dateKey}>
              <p className="text-xs text-muted-foreground font-medium mb-2 uppercase tracking-wider">{dateKey}</p>
              <div className="space-y-1">
                {Array.isArray(txs) &&
                  txs.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center gap-3 p-3 rounded-xl hover:bg-card/80 transition-colors"
                    >
                      <Avatar className="h-10 w-10 flex-shrink-0">
                        <AvatarFallback className={`${getAvatarColor(tx.name)} text-foreground text-xs font-semibold`}>
                          {getInitials(tx.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{tx.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{tx.note}</p>
                      </div>
                      <div className="flex flex-col items-end flex-shrink-0">
                        <p className={`text-sm font-semibold ${tx.type === 'received' ? 'text-emerald-400' : 'text-foreground'}`}>
                          {tx.type === 'sent' ? '-' : '+'}${tx.amount.toFixed(2)}
                        </p>
                        <p className="text-xs text-muted-foreground">{tx.date.split(', ')[1] ?? tx.date}</p>
                      </div>
                      <div className="flex-shrink-0">
                        {tx.type === 'sent' ? (
                          <FiArrowUpRight className="w-4 h-4 text-muted-foreground" />
                        ) : (
                          <FiArrowDownLeft className="w-4 h-4 text-emerald-400" />
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── PROFILE SCREEN ──────────────────────────────────────────────────────────

function ProfileScreen({
  activeAgentId,
}: {
  activeAgentId: string | null
}) {
  const settingsItems = [
    { icon: FiLink, label: 'Linked Accounts', desc: 'Manage bank accounts & cards' },
    { icon: FiBell, label: 'Notification Preferences', desc: 'Control alerts & updates' },
    { icon: FiShield, label: 'Security & Privacy', desc: 'Passwords & two-factor auth' },
    { icon: FiHelpCircle, label: 'Help & Support', desc: 'FAQs and contact support' },
  ]

  return (
    <div className="px-4 pt-6 pb-4 space-y-6">
      {/* Profile Header */}
      <div className="flex flex-col items-center text-center">
        <Avatar className="h-20 w-20 border-2 border-accent/30 mb-3">
          <AvatarFallback className="bg-accent/20 text-accent text-xl font-bold">JW</AvatarFallback>
        </Avatar>
        <h2 className="text-lg font-bold text-foreground">Jamie Wilson</h2>
        <p className="text-sm text-accent">@jamiewilson</p>
        <p className="text-xs text-muted-foreground mt-1">Member since January 2024</p>
      </div>

      {/* QR Code Card */}
      <Card className="bg-gradient-to-br from-accent/10 via-card to-card border-accent/20">
        <CardContent className="flex flex-col items-center py-6">
          <div className="w-28 h-28 bg-muted/40 rounded-xl border-2 border-dashed border-accent/30 flex items-center justify-center mb-3">
            <div className="grid grid-cols-5 gap-0.5">
              {Array.from({ length: 25 }).map((_, i) => (
                <div
                  key={i}
                  className={`w-4 h-4 rounded-sm ${[0, 1, 2, 3, 4, 5, 9, 10, 14, 15, 19, 20, 21, 22, 23, 24].includes(i) ? 'bg-accent/60' : 'bg-accent/15'}`}
                />
              ))}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Scan to pay @jamiewilson</p>
        </CardContent>
      </Card>

      {/* Settings List */}
      <Card className="bg-card border-border">
        <CardContent className="p-0">
          {settingsItems.map((item, i) => (
            <React.Fragment key={item.label}>
              <button className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-muted/30 transition-colors text-left">
                <div className="w-9 h-9 rounded-lg bg-muted/50 flex items-center justify-center flex-shrink-0">
                  <item.icon className="w-4 h-4 text-accent" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <FiChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              </button>
              {i < settingsItems.length - 1 && <Separator className="bg-border/50" />}
            </React.Fragment>
          ))}
        </CardContent>
      </Card>

      {/* Agent Status */}
      <Card className="bg-card/60 border-border/50">
        <CardContent className="py-3 px-4">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-2">Powered by AI Agents</p>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${activeAgentId === PAYMENT_AGENT_ID ? 'bg-accent animate-pulse' : 'bg-muted-foreground/40'}`} />
              <p className="text-xs text-foreground">Payment Assistant</p>
              <p className="text-xs text-muted-foreground ml-auto">Parse & process payments</p>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${activeAgentId === INSIGHTS_AGENT_ID ? 'bg-accent animate-pulse' : 'bg-muted-foreground/40'}`} />
              <p className="text-xs text-foreground">Financial Insights</p>
              <p className="text-xs text-muted-foreground ml-auto">Spending analytics</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ─── PAYMENT SHEET ───────────────────────────────────────────────────────────

function PaymentSheetContent({
  initialMode,
  onClose,
  onSuccess,
  activeAgentId,
  setActiveAgentId,
}: {
  initialMode: 'send' | 'request'
  onClose: () => void
  onSuccess: (amount: number, recipient: string, action: string) => void
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [mode, setMode] = useState<'send' | 'request'>(initialMode)
  const [input, setInput] = useState('')
  const [paymentLoading, setPaymentLoading] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [parsedPayment, setParsedPayment] = useState<ParsedPayment | null>(null)
  const [paymentSuccess, setPaymentSuccess] = useState(false)
  const [successDetails, setSuccessDetails] = useState<{ amount: string; recipient: string } | null>(null)

  const handleParsePayment = useCallback(async () => {
    if (!input.trim()) return
    setPaymentLoading(true)
    setPaymentError(null)
    setParsedPayment(null)
    setActiveAgentId(PAYMENT_AGENT_ID)
    try {
      const result = await callAIAgent(input, PAYMENT_AGENT_ID)
      if (result.success && result?.response?.status === 'success') {
        const parsed = result?.response?.result
        setParsedPayment({
          action: parsed?.action ?? mode,
          recipient: parsed?.recipient ?? '',
          amount: parsed?.amount ?? 0,
          currency: parsed?.currency ?? 'USD',
          note: parsed?.note ?? '',
          status: parsed?.status ?? 'parsed',
          message: parsed?.message ?? '',
        })
        if (parsed?.action) {
          setMode(parsed.action === 'request' ? 'request' : 'send')
        }
      } else {
        setPaymentError(
          result?.response?.message || result?.error || 'Failed to parse payment'
        )
      }
    } catch {
      setPaymentError('Network error. Please try again.')
    }
    setPaymentLoading(false)
    setActiveAgentId(null)
  }, [input, mode, setActiveAgentId])

  const handleConfirm = useCallback(() => {
    if (!parsedPayment) return
    const amount = parsedPayment?.amount ?? 0
    const recipient = parsedPayment?.recipient ?? 'Unknown'
    const action = parsedPayment?.action ?? mode
    setSuccessDetails({
      amount: `$${amount.toFixed(2)}`,
      recipient,
    })
    setPaymentSuccess(true)
    onSuccess(amount, recipient, action)
    setTimeout(() => {
      onClose()
    }, 2000)
  }, [parsedPayment, mode, onSuccess, onClose])

  const handleContactClick = useCallback((name: string) => {
    setInput((prev) => {
      const currentText = prev.trim()
      if (currentText) {
        return `${currentText} to ${name}`
      }
      return `Send $0 to ${name} for `
    })
  }, [])

  // Success state
  if (paymentSuccess && successDetails) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center animate-bounce">
          <FiCheck className="w-8 h-8 text-accent" />
        </div>
        <p className="text-lg font-semibold text-foreground">
          {mode === 'send' ? 'Payment Sent!' : 'Request Sent!'}
        </p>
        <p className="text-sm text-muted-foreground">
          {successDetails.amount} {mode === 'send' ? 'sent to' : 'requested from'} {successDetails.recipient}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-5 pt-2">
      {/* Mode Toggle */}
      <div className="flex items-center bg-muted rounded-xl p-1">
        <button
          onClick={() => setMode('send')}
          className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${mode === 'send' ? 'bg-accent text-accent-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
        >
          Send
        </button>
        <button
          onClick={() => setMode('request')}
          className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${mode === 'request' ? 'bg-accent text-accent-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
        >
          Request
        </button>
      </div>

      {/* Natural Language Input */}
      <div className="space-y-2">
        <label className="text-xs text-muted-foreground font-medium">Describe your payment</label>
        <div className="flex gap-2">
          <Input
            placeholder={mode === 'send' ? 'e.g., Send $50 to Marcus for dinner' : 'e.g., Request $30 from Alex for groceries'}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && input.trim()) {
                handleParsePayment()
              }
            }}
            className="flex-1 bg-card border-border text-sm h-11"
          />
          <Button
            onClick={handleParsePayment}
            disabled={paymentLoading || !input.trim()}
            className="bg-accent text-accent-foreground hover:bg-accent/90 h-11 px-4"
          >
            {paymentLoading ? (
              <span className="w-4 h-4 border-2 border-accent-foreground/30 border-t-accent-foreground rounded-full animate-spin" />
            ) : (
              <FiSend className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Quick Contact Suggestions */}
      <div>
        <p className="text-xs text-muted-foreground font-medium mb-2">Recent contacts</p>
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
          {contacts.map((contact) => (
            <button
              key={contact.name}
              onClick={() => handleContactClick(contact.name)}
              className="flex flex-col items-center gap-1.5 flex-shrink-0 group"
            >
              <Avatar className="h-11 w-11 transition-transform duration-200 group-hover:scale-105">
                <AvatarFallback className={`${getAvatarColor(contact.name)} text-foreground text-xs font-semibold`}>
                  {contact.initials}
                </AvatarFallback>
              </Avatar>
              <span className="text-xs text-muted-foreground truncate max-w-[56px]">
                {contact.name.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <Separator className="bg-border/50" />

      {/* Loading State */}
      {paymentLoading && (
        <div className="space-y-3 p-4 rounded-xl bg-card border border-border">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      )}

      {/* Payment Error */}
      {paymentError && (
        <Card className="bg-destructive/10 border-destructive/30">
          <CardContent className="py-3 px-4">
            <p className="text-xs text-destructive">{paymentError}</p>
            <button
              onClick={handleParsePayment}
              className="text-xs text-accent mt-2 underline"
            >
              Try again
            </button>
          </CardContent>
        </Card>
      )}

      {/* Parsed Payment Confirmation */}
      {parsedPayment && !paymentLoading && (
        <div className="space-y-4">
          {parsedPayment.status === 'clarification_needed' ? (
            <Card className="bg-card border-accent/30">
              <CardContent className="py-4 px-4">
                <p className="text-sm text-foreground">{parsedPayment?.message ?? 'Could you provide more details?'}</p>
              </CardContent>
            </Card>
          ) : parsedPayment.status === 'error' ? (
            <Card className="bg-destructive/10 border-destructive/30">
              <CardContent className="py-3 px-4">
                <p className="text-xs text-destructive">{parsedPayment?.message ?? 'An error occurred'}</p>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card className="bg-card border-accent/20 shadow-md">
                <CardContent className="py-4 px-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground uppercase tracking-wider">
                      {parsedPayment?.action === 'request' ? 'Requesting' : 'Sending'}
                    </span>
                    <Badge variant="secondary" className="text-xs bg-accent/10 text-accent border-accent/30">
                      {parsedPayment?.currency ?? 'USD'}
                    </Badge>
                  </div>
                  <p className="text-3xl font-bold text-foreground">
                    ${(parsedPayment?.amount ?? 0).toFixed(2)}
                  </p>
                  <Separator className="bg-border/50" />
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">To</span>
                      <span className="text-sm font-medium text-foreground">{parsedPayment?.recipient ?? 'Unknown'}</span>
                    </div>
                    {parsedPayment?.note && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">Note</span>
                        <span className="text-sm text-foreground">{parsedPayment.note}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setParsedPayment(null)
                    setInput('')
                  }}
                  className="flex-1 h-11 text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirm}
                  className="flex-1 h-11 bg-accent text-accent-foreground hover:bg-accent/90 font-medium"
                >
                  {parsedPayment?.action === 'request' ? 'Confirm Request' : 'Confirm & Send'}
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

// ─── BOTTOM TAB NAV ──────────────────────────────────────────────────────────

function BottomNav({
  activeTab,
  onTabChange,
}: {
  activeTab: TabId
  onTabChange: (tab: TabId) => void
}) {
  const tabs: { id: TabId; label: string; icon: typeof FiHome }[] = [
    { id: 'home', label: 'Home', icon: FiHome },
    { id: 'activity', label: 'Activity', icon: FiClock },
    { id: 'profile', label: 'Profile', icon: FiUser },
  ]

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40">
      <div className="max-w-md mx-auto bg-card/95 backdrop-blur-lg border-t border-border">
        <div className="flex items-center justify-around py-2 px-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center gap-0.5 py-1.5 px-4 rounded-lg transition-all duration-200 min-w-[64px] ${activeTab === tab.id ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <tab.icon className={`w-5 h-5 ${activeTab === tab.id ? 'text-accent' : ''}`} />
              <span className={`text-xs font-medium ${activeTab === tab.id ? 'text-accent' : ''}`}>
                {tab.label}
              </span>
            </button>
          ))}
        </div>
        {/* Safe area spacer for mobile */}
        <div className="h-[env(safe-area-inset-bottom,0px)]" />
      </div>
    </nav>
  )
}

// ─── MAIN PAGE ───────────────────────────────────────────────────────────────

export default function Page() {
  const [activeTab, setActiveTab] = useState<TabId>('home')
  const [showSample, setShowSample] = useState(false)
  const [paymentSheetOpen, setPaymentSheetOpen] = useState(false)
  const [paymentMode, setPaymentMode] = useState<'send' | 'request'>('send')
  const [balance, setBalance] = useState(2847.5)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const handleSend = useCallback(() => {
    setPaymentMode('send')
    setPaymentSheetOpen(true)
  }, [])

  const handleRequest = useCallback(() => {
    setPaymentMode('request')
    setPaymentSheetOpen(true)
  }, [])

  const handlePaymentSuccess = useCallback((amount: number, recipient: string, action: string) => {
    if (action === 'send') {
      setBalance((prev) => prev - amount)
    } else {
      // Request doesn't change balance immediately
    }
  }, [])

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex flex-col max-w-md mx-auto relative">
        {/* Sample Data Toggle */}
        <div className="absolute top-3 right-4 z-50 flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Sample Data</span>
          <button
            onClick={() => setShowSample((prev) => !prev)}
            className={`relative w-10 h-5 rounded-full transition-all duration-300 ${showSample ? 'bg-accent' : 'bg-muted'}`}
          >
            <div
              className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-foreground transition-transform duration-300 ${showSample ? 'translate-x-5' : 'translate-x-0'}`}
            />
          </button>
        </div>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto pb-20">
          {activeTab === 'home' && (
            <HomeScreen
              balance={balance}
              onSend={handleSend}
              onRequest={handleRequest}
              showSample={showSample}
            />
          )}
          {activeTab === 'activity' && (
            <ActivityScreen
              showSample={showSample}
              activeAgentId={activeAgentId}
              setActiveAgentId={setActiveAgentId}
            />
          )}
          {activeTab === 'profile' && (
            <ProfileScreen activeAgentId={activeAgentId} />
          )}
        </main>

        {/* Bottom Navigation */}
        <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />

        {/* Payment Sheet Modal */}
        <Sheet open={paymentSheetOpen} onOpenChange={setPaymentSheetOpen}>
          <SheetContent side="bottom" className="h-[85vh] rounded-t-2xl bg-background border-border overflow-y-auto">
            <SheetHeader className="text-left mb-2">
              <SheetTitle className="text-foreground">
                {paymentMode === 'send' ? 'Send Payment' : 'Request Payment'}
              </SheetTitle>
              <SheetDescription className="text-muted-foreground">
                Use natural language to describe your payment.
              </SheetDescription>
            </SheetHeader>
            <PaymentSheetContent
              initialMode={paymentMode}
              onClose={() => setPaymentSheetOpen(false)}
              onSuccess={handlePaymentSuccess}
              activeAgentId={activeAgentId}
              setActiveAgentId={setActiveAgentId}
            />
          </SheetContent>
        </Sheet>
      </div>
    </ErrorBoundary>
  )
}
