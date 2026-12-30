'use client'
import { useState } from 'react'
import { useSm, fanAverage, formatRating, formatKickoff, countdownLabel } from '../lib/sm-store'

const QUIZ = [
  { q: 'Fenerbahçe hangi yıl kuruldu?', o: ['1905', '1907', '1903', '1910'], a: 1 },
  { q: 'İç saha maçları hangi statta oynanır?', o: ['Ülker Stadyumu', 'Atatürk Olimpiyat', 'RAMS Park'], a: 0 },
  { q: 'Alex de Souza forma numarası kaçtır?', o: ['7', '9', '10', '11'], a: 2 },
]

export default function HomePage() {
  const { data, update, refreshLiveStats } = useSm()
  const [tab, setTab] = useState<'mac' | 'puan' | 'kadro' | 'oyun'>('mac')
  const [loading, setLoading] = useState(false)
  const [sel, setSel] = useState<string | null>(null)
  const [pScore, setPScore] = useState(0)
  const [pMsg, setPMsg] = useState('Köşeyi seç!')
  const [qIdx, setQIdx] = useState(0)
  const [qScore, setQScore] = useState(0)
  const [qDone, setQDone] = useState(false)

  const refresh = async () => { setLoading(true); await refreshLiveStats(); setLoading(false) }
  const vote = (id: string) => update((d) => d.poll.userVote === id ? d : ({
    ...d, poll: { ...d.poll, userVote: id, options: d.poll.options.map((o) => o.id === id ? { ...o, votes: o.votes + 1 } : o.id === d.poll.userVote ? { ...o, votes: Math.max(0, o.votes - 1) } : o) }
  }))
  const shoot = (dir: 'Sol' | 'Orta' | 'Sağ') => {
    const k = (['Sol', 'Orta', 'Sağ'] as const)[Math.floor(Math.random() * 3)]
    if (dir !== k) { const n = pScore + 100; setPScore(n); setPMsg(`GOOOL! Kaleci ${k} uçtu!`); if (n > data.records.penalty) update((d) => ({ ...d, records: { ...d.records, penalty: n } })) }
    else { setPScore(0); setPMsg(`Kaleci ${k} kurtardı!`) }
  }
  const answer = (i: number) => {
    const n = i === QUIZ[qIdx].a ? qScore + 300 : qScore; setQScore(n)
    if (qIdx + 1 < QUIZ.length) setQIdx(qIdx + 1)
    else { setQDone(true); if (n > data.records.quiz) update((d) => ({ ...d, records: { ...d.records, quiz: n } })) }
  }
  const total = data.poll.options.reduce((s, o) => s + o.votes, 0) || 1
  const player = data.lineup.find((p) => p.id === sel)

  return (
    <main className="min-h-screen max-w-md mx-auto pb-24 px-4 pt-5">
      <header className="flex justify-between items-center mb-5">
        <div><span className="text-xs font-bold text-[#ffed00]">FENERBAHÇE</span><h1 className="text-2xl font-black">SM SCORE</h1></div>
        <button onClick={refresh} disabled={loading} className="bg-[#0f1b3d] border border-[#ffed00]/40 text-[#ffed00] px-3 py-1.5 rounded-full text-xs font-bold">{loading ? 'Yükleniyor...' : 'Canlı Yenile'}</button>
      </header>
      {tab === 'mac' && (
        <div className="space-y-4">
          <section className="bg-[#0d1c45] border border-[#ffed00]/30 rounded-2xl p-4 text-center">
            <div className="flex justify-between text-xs text-[#ffed00] mb-3"><span>{data.match.competition}</span><span>{data.match.stage}</span></div>
            <div className="flex justify-between items-center my-4">
              <div className="w-1/3"><div className="w-12 h-12 mx-auto rounded-full bg-[#002d72] border-2 border-[#ffed00] flex items-center justify-center font-black">{data.match.homeShort}</div><p className="mt-2 text-xs font-bold">{data.match.homeName}</p></div>
              <div className="w-1/3"><div className="text-2xl font-black text-[#ffed00]">{data.match.score && data.match.score !== '-' ? data.match.score : 'VS'}</div><span className="text-[11px] text-slate-400">{countdownLabel(data.match.kickoff)}</span></div>
              <div className="w-1/3"><div className="w-12 h-12 mx-auto rounded-full bg-slate-800 flex items-center justify-center font-black">{data.match.awayShort}</div><p className="mt-2 text-xs font-bold">{data.match.awayName}</p></div>
            </div>
            <p className="text-xs text-slate-300 border-t border-white/10 pt-2">{formatKickoff(data.match.kickoff)} · {data.match.venue}</p>
          </section>
          {data.fbMatches.length > 0 && <section className="bg-[#0b142e] border border-white/10 rounded-2xl p-4 space-y-2"><h2 className="text-sm font-bold text-[#ffed00]">Fenerbahçe Maçları</h2>{data.fbMatches.map((m, i) => <div key={i} className="flex justify-between bg-white/5 px-3 py-2 rounded-xl text-xs"><span className="truncate w-28">{m.homeName}</span><span className="font-black text-[#ffed00]">{m.score || '-'}</span><span className="truncate w-28 text-right">{m.awayName}</span></div>)}</section>}
          <section className="bg-[#0b142e] border border-white/10 rounded-2xl p-4 space-y-2">
            <h2 className="text-sm font-bold">{data.poll.title}</h2>
            {data.poll.options.map((o) => { const pct = Math.round((o.votes / total) * 100); return <button key={o.id} onClick={() => vote(o.id)} className={`w-full text-left p-2.5 rounded-xl border ${data.poll.userVote === o.id ? 'border-[#ffed00] bg-[#ffed00]/10' : 'border-white/10'}`}><div className="flex justify-between text-xs font-bold mb-1"><span>{o.name}</span><span className="text-[#ffed00]">%{pct}</span></div><div className="w-full h-1.5 bg-white/10 rounded-full"><div className="h-full bg-[#ffed00]" style={{ width: `${pct}%` }} /></div></button> })}
          </section>
        </div>
      )}
      {tab === 'puan' && <section className="bg-[#0b142e] border border-white/10 rounded-2xl p-4"><h2 className="text-sm font-bold text-[#ffed00] mb-3">Süper Lig Puan Durumu</h2>{data.standings.length === 0 ? <p className="text-xs text-slate-400 py-4 text-center">Canlı Yenile butonuna bas.</p> : <table className="w-full text-xs text-left"><thead><tr className="text-slate-400 border-b border-white/10"><th className="py-2">#</th><th>Takım</th><th className="text-center">O</th><th className="text-center">G</th><th className="text-center">B</th><th className="text-center">M</th><th className="text-right text-[#ffed00]">P</th></tr></thead><tbody>{data.standings.map((r) => <tr key={r.rank} className={`border-b border-white/5 ${r.team.toLowerCase().includes('fenerbahçe') ? 'bg-[#ffed00]/20 text-[#ffed00] font-bold' : ''}`}><td className="py-2">{r.rank}</td><td>{r.team}</td><td className="text-center">{r.play}</td><td className="text-center">{r.win}</td><td className="text-center">{r.draw}</td><td className="text-center">{r.lose}</td><td className="text-right font-bold">{r.point}</td></tr>)}</tbody></table>}</section>}
      {tab === 'kadro' && <div className="space-y-4"><div className="relative h-96 bg-emerald-950 border border-white/20 rounded-2xl">{data.lineup.map((p) => <button key={p.id} onClick={() => setSel(p.id)} style={{ left: `${p.x}%`, top: `${p.y}%` }} className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"><span className="w-8 h-8 rounded-full bg-[#002d72] border-2 border-[#ffed00] text-xs font-black flex items-center justify-center">{p.number}</span><span className="mt-1 px-1.5 py-0.5 rounded bg-black/80 text-[10px] whitespace-nowrap">{p.name} ({formatRating(fanAverage(p, data.ratings[p.id]))})</span></button>)}</div>{player && <div className="bg-[#0b142e] border border-[#ffed00]/30 rounded-2xl p-4"><div className="flex justify-between mb-2 text-sm font-bold"><span>#{player.number} {player.fullName}</span><span className="text-[#ffed00]">{formatRating(fanAverage(player, data.ratings[player.id]))}</span></div><div className="grid grid-cols-5 gap-1.5">{[6, 7, 8, 9, 10].map((v) => <button key={v} onClick={() => update((d) => ({ ...d, ratings: { ...d.ratings, [player.id]: v } }))} className={`py-1.5 rounded-lg text-xs font-bold ${data.ratings[player.id] === v ? 'bg-[#ffed00] text-black' : 'bg-white/10'}`}>{v}</button>)}</div></div>}</div>}
      {tab === 'oyun' && <div className="space-y-4"><section className="bg-[#0b142e] border border-white/10 rounded-2xl p-4"><div className="flex justify-between mb-2 text-sm font-bold text-[#ffed00]"><span>Penaltı Atışı</span><span>Rekor: {data.records.penalty}</span></div><p className="text-xs text-slate-300 mb-3">{pMsg} (Skor: {pScore})</p><div className="grid grid-cols-3 gap-2">{(['Sol', 'Orta', 'Sağ'] as const).map((d) => <button key={d} onClick={() => shoot(d)} className="py-2.5 rounded-xl bg-[#002d72] border border-[#ffed00]/40 text-xs font-bold">{d}</button>)}</div></section><section className="bg-[#0b142e] border border-white/10 rounded-2xl p-4"><div className="flex justify-between mb-2 text-sm font-bold text-[#ffed00]"><span>Fenerbahçe Quiz</span><span>Rekor: {data.records.quiz}</span></div>{qDone ? <div className="text-center py-3"><p className="text-sm font-bold mb-2">Puanın: {qScore}</p><button onClick={() => { setQIdx(0); setQScore(0); setQDone(false) }} className="px-4 py-2 rounded-xl bg-[#ffed00] text-black text-xs font-bold">Tekrar Oyna</button></div> : <div className="space-y-2"><p className="text-xs font-semibold">{qIdx + 1}/{QUIZ.length}: {QUIZ[qIdx].q}</p>{QUIZ[qIdx].o.map((opt, i) => <button key={i} onClick={() => answer(i)} className="w-full text-left px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs">{opt}</button>)}</div>}</section></div>}
      <nav className="fixed bottom-0 inset-x-0 max-w-md mx-auto bg-[#060b19]/95 border-t border-white/10 flex justify-around py-3 text-xs">
        <button onClick={() => setTab('mac')} className={tab === 'mac' ? 'text-[#ffed00] font-bold' : 'text-slate-400'}>Maçlar</button>
        <button onClick={() => setTab('puan')} className={tab === 'puan' ? 'text-[#ffed00] font-bold' : 'text-slate-400'}>Puan Durumu</button>
        <button onClick={() => setTab('kadro')} className={tab === 'kadro' ? 'text-[#ffed00] font-bold' : 'text-slate-400'}>İlk 11</button>
        <button onClick={() => setTab('oyun')} className={tab === 'oyun' ? 'text-[#ffed00] font-bold' : 'text-slate-400'}>Oyunlar</button>
      </nav>
    </main>
  )
}
