'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export type Match = {
  competition: string
  stage: string
  homeShort: string
  homeName: string
  awayShort: string
  awayName: string
  kickoff: string
  venue: string
  score?: string
}

export type StandingRow = {
  rank: number
  team: string
  play: number
  win: number
  draw: number
  lose: number
  point: number
}

export type PollOption = { id: string; name: string; votes: number }

export type Poll = {
  title: string
  options: PollOption[]
  userVote: string | null
}

export type Player = {
  id: string
  number: number
  name: string
  fullName: string
  x: number
  y: number
  baseAvg: number
  baseVotes: number
  photo?: string
}

export type Post = { title: string; text: string }

export type SmData = {
  match: Match
  standings: StandingRow[]
  fbMatches: Match[]
  poll: Poll
  post: Post
  lineup: Player[]
  ratings: Record<string, number>
  records: { penalty: number; quiz: number }
}

export const DEFAULT_DATA: SmData = {
  match: {
    competition: 'Trendyol Süper Lig',
    stage: 'Sıradaki Maç',
    homeShort: 'FB',
    homeName: 'Fenerbahçe',
    awayShort: 'TS',
    awayName: 'Trabzonspor',
    kickoff: '2027-01-05T20:30',
    venue: 'Ülker Stadyumu',
    score: '-',
  },
  standings: [],
  fbMatches: [],
  poll: {
    title: 'Maçın Oyuncusu Kim?',
    options: [
      { id: 'p1', name: 'Greenwood', votes: 45 },
      { id: 'p2', name: 'Ederson', votes: 31 },
      { id: 'p3', name: 'Kanté', votes: 23 },
    ],
    userVote: 'p1',
  },
  post: { title: 'Tribünden', text: 'Süper Lig heyecanı devam ediyor! Hedef şampiyonluk.' },
  lineup: [
    { id: 'muriqi', number: 19, name: 'Muriqi', fullName: 'Vedat Muriqi', x: 50, y: 9, baseAvg: 7.9, baseVotes: 20 },
    { id: 'oguz', number: 70, name: 'Oğuz', fullName: 'Oğuz Aydın', x: 17, y: 29, baseAvg: 7.4, baseVotes: 20 },
    { id: 'irfan', number: 17, name: 'İrfan Can', fullName: 'İrfan Can Kahveci', x: 50, y: 29, baseAvg: 7.8, baseVotes: 20 },
    {
      id: 'greenwood',
      number: 11,
      name: 'Greenwood',
      fullName: 'Mason Greenwood',
      x: 83,
      y: 29,
      baseAvg: 8.42,
      baseVotes: 20,
      photo: '/images/greenwood.jpg',
    },
    { id: 'guendouzi', number: 6, name: 'Guendouzi', fullName: 'Matteo Guendouzi', x: 31, y: 49, baseAvg: 7.8, baseVotes: 20 },
    { id: 'kante', number: 91, name: 'Kanté', fullName: "N'Golo Kanté", x: 69, y: 49, baseAvg: 8.1, baseVotes: 20 },
    { id: 'brown', number: 3, name: 'Brown', fullName: 'Archie Brown', x: 14, y: 69, baseAvg: 7.5, baseVotes: 20 },
    { id: 'ake', number: 15, name: 'Aké', fullName: 'Nathan Aké', x: 38, y: 69, baseAvg: 7.7, baseVotes: 20 },
    { id: 'skriniar', number: 37, name: 'Skriniar', fullName: 'Milan Skriniar', x: 62, y: 69, baseAvg: 7.8, baseVotes: 20 },
    { id: 'muldur', number: 18, name: 'Müldür', fullName: 'Mert Müldür', x: 86, y: 69, baseAvg: 7.4, baseVotes: 20 },
    { id: 'ederson', number: 31, name: 'Ederson', fullName: 'Ederson', x: 50, y: 89, baseAvg: 7.9, baseVotes: 20 },
  ],
  ratings: { greenwood: 8 },
  records: { penalty: 1200, quiz: 900 },
}

const STORAGE_KEY = 'sm-score-v1'
const CACHE_TIME_KEY = 'sm-score-api-cache-time'
const COLLECT_API_KEY = 'apikey 5Mlqu2aXCADga7UG8nGHlP:7smzS6G2B061VZHwoU2Hyc'

type Ctx = {
  data: SmData
  update: (fn: (d: SmData) => SmData) => void
  reset: () => void
  refreshLiveStats: () => Promise<void>
}

const SmContext = createContext<Ctx | null>(null)

function getShortName(teamName: string): string {
  const lower = teamName.toLowerCase()
  if (lower.includes('fenerbahçe')) return 'FB'
  if (lower.includes('galatasaray')) return 'GS'
  if (lower.includes('beşiktaş')) return 'BJK'
  if (lower.includes('trabzonspor')) return 'TS'
  if (lower.includes('başakşehir')) return 'BFK'
  if (lower.includes('samsunspor')) return 'SAM'
  if (lower.includes('göztepe')) return 'GÖZ'
  if (lower.includes('eyüpspor')) return 'EYP'
  if (lower.includes('sivasspor')) return 'SVS'
  if (lower.includes('kasımpaşa')) return 'KAS'
  if (lower.includes('konyaspor')) return 'KON'
  if (lower.includes('antalyaspor')) return 'ANT'
  if (lower.includes('alanyaspor')) return 'ALY'
  if (lower.includes('rizespor')) return 'RİZ'
  if (lower.includes('gaziantep')) return 'GFK'
  if (lower.includes('kayserispor')) return 'KAY'
  if (lower.includes('hatayspor')) return 'HAT'
  if (lower.includes('adana')) return 'ADS'
  if (lower.includes('bodrum')) return 'BOD'
  return teamName.slice(0, 3).toUpperCase()
}

export function SmProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<SmData>(DEFAULT_DATA)

  const refreshLiveStats = useCallback(async () => {
    try {
      const headers = {
        'content-type': 'application/json',
        authorization: COLLECT_API_KEY,
      }

      const [resultsRes, leagueRes] = await Promise.all([
        fetch('https://collectapi.com', { headers }),
        fetch('https://collectapi.com', { headers }),
      ])

      const resultsJson = await resultsRes.json()
      const leagueJson = await leagueRes.json()

      let updatedMatch: Match | null = null
      let fbMatchList: Match[] = []
      let standingsList: StandingRow[] = []

      if (leagueJson?.success && Array.isArray(leagueJson.result)) {
        standingsList = leagueJson.result.map((row: any) => ({
          rank: Number(row.rank),
          team: row.team,
          play: Number(row.play),
          win: Number(row.win),
          draw: Number(row.draw),
          lose: Number(row.lose),
          point: Number(row.point),
        }))
      }

      if (resultsJson?.success && Array.isArray(resultsJson.result)) {
        const fbRaw = resultsJson.result.filter(
          (m: any) =>
            m.home?.toLowerCase().includes('fenerbahçe') ||
            m.away?.toLowerCase().includes('fenerbahçe')
        )

        fbMatchList = fbRaw.map((m: any) => ({
          competition: 'Trendyol Süper Lig',
          stage: m.skor && m.skor !== 'undefined' && m.skor.includes('-') ? `Skor: ${m.skor}` : 'Süper Lig',
          homeShort: getShortName(m.home || ''),
          homeName: m.home || '',
          awayShort: getShortName(m.away || ''),
          awayName: m.away || '',
          kickoff: m.date || new Date().toISOString(),
          venue: m.home?.toLowerCase().includes('fenerbahçe') ? 'Ülker Stadyumu' : 'Deplasman',
          score: m.skor || '-',
        }))

        if (fbMatchList.length > 0) {
          const nextOrLast =
            fbMatchList.find((m) => m.score === '-' || m.score === 'undefined') ||
            fbMatchList[fbMatchList.length - 1]
          updatedMatch = nextOrLast
        }
      }

      setData((prev) => {
        const next: SmData = {
          ...prev,
          match: updatedMatch ?? prev.match,
          standings: standingsList.length > 0 ? standingsList : prev.standings,
          fbMatches: fbMatchList.length > 0 ? fbMatchList : prev.fbMatches,
        }
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
          window.localStorage.setItem(CACHE_TIME_KEY, String(Date.now()))
        } catch {
          // ignore
        }
        return next
      })
    } catch {
      // Ağ hatası olursa mevcut önbellek verisi korunur
    }
  }, [])

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SmData>
        setData({ ...DEFAULT_DATA, ...parsed, records: { ...DEFAULT_DATA.records, ...parsed.records } })
      }
    } catch {
      // ignore corrupted storage
    }

    const lastFetch = Number(window.localStorage.getItem(CACHE_TIME_KEY) || 0)
    if (Date.now() - lastFetch > 15 * 60 * 1000) {
      refreshLiveStats()
    }
  }, [refreshLiveStats])

  const update = useCallback((fn: (d: SmData) => SmData) => {
    setData((prev) => {
      const next = fn(prev)
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // storage may be unavailable
      }
      return next
    })
  }, [])

  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
      window.localStorage.removeItem(CACHE_TIME_KEY)
    } catch {
      // ignore
    }
    setData(DEFAULT_DATA)
    refreshLiveStats()
  }, [refreshLiveStats])

  const value = useMemo(
    () => ({ data, update, reset, refreshLiveStats }),
    [data, update, reset, refreshLiveStats]
  )
  return <SmContext.Provider value={value}>{children}</SmContext.Provider>
}

export function useSm() {
  const ctx = useContext(SmContext)
  if (!ctx) throw new Error('useSm must be used inside SmProvider')
  return ctx
}

export function fanAverage(player: Player, userRating?: number) {
  const total = player.baseAvg * player.baseVotes + (userRating ?? 0)
  const count = player.baseVotes + (userRating ? 1 : 0)
  return total / count
}

export function formatRating(n: number) {
  return n.toFixed(1).replace('.', ',')
}

export function formatKickoff(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const day = d.getDate()
  const month = d.toLocaleDateString('tr-TR', { month: 'long' })
  const weekday = d.toLocaleDateString('tr-TR', { weekday: 'long' })
  const time = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
  return `${day} ${month} ${weekday} · ${time}`
}

export function countdownLabel(iso: string, now = new Date()) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const a = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const b = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  const days = Math.round((b - a) / 86400000)
  if (days > 0) return `${days} gün kaldı`
  if (days === 0) return 'Bugün'
