import { useState } from 'react';
import Layout, { Spinner, Empty, Tag } from '../components/Layout';
import { supabase } from '../lib/supabase';

async function fetchLeaders(query='') {
  let q = supabase.from('employees')
    .select('id,bu,function_name,leader,employee_skills(skills(skill_name))')
    .order('leader').order('bu');
  if (query.trim()) q = q.ilike('leader', `%${query.trim()}%`);
  const { data, error } = await q;
  if (error) throw error;

  const map = new Map();
  for (const e of (data||[])) {
    const leader = e.leader || 'Unassigned';
    if (!map.has(leader)) map.set(leader, []);
    const skills = (e.employee_skills||[]).map(es=>es.skills?.skill_name).filter(Boolean).sort();
    map.get(leader).push({ fn: e.function_name||'—', bu: e.bu||'—', skills });
  }
  return [...map.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([leader,fns])=>({
    leader, fns,
    totalFns: fns.length,
    uniqueSkills: [...new Set(fns.flatMap(f=>f.skills))].length,
    bus: [...new Set(fns.map(f=>f.bu))],
  }));
}

export default function Leaders() {
  const [q,       setQ]       = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const load = async (query='') => {
    setLoading(true); setError(''); setResults(null);
    try { setResults(await fetchLeaders(query)); }
    catch(e) { setError(e.message); }
    finally  { setLoading(false); }
  };

  const onSubmit = (e) => { e.preventDefault(); load(q); };

  return (
    <Layout active="/leaders">
      <div style={{ maxWidth:1000, margin:'0 auto', padding:'40px 24px 80px' }}>
        <div style={{ marginBottom:28 }}>
          <h1 style={{ fontSize:24, fontWeight:600, letterSpacing:'-0.02em', color:'var(--text)', marginBottom:6 }}>
            Leader Insights
          </h1>
          <p style={{ color:'var(--muted)', fontSize:14 }}>
            Skill coverage and function mapping per team leader
          </p>
        </div>

        <form onSubmit={onSubmit} style={{ display:'flex', gap:8, marginBottom:24 }}>
          <div style={{ flex:1, position:'relative', display:'flex', alignItems:'center' }}>
            <svg style={{ position:'absolute',left:12,opacity:0.35,pointerEvents:'none' }}
              width="13" height="13" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search by leader name…"
              style={{ width:'100%', padding:'9px 12px 9px 34px', background:'var(--card)',
                border:'1px solid var(--border2)', borderRadius:'var(--radius)',
                color:'var(--text)', fontSize:13, outline:'none' }}
              onFocus={e=>e.target.style.borderColor='var(--blue)'}
              onBlur={e=>e.target.style.borderColor='var(--border2)'}
            />
          </div>
          <button type="submit" style={{
            padding:'9px 20px', background:'var(--blue)', color:'#fff',
            border:'none', borderRadius:'var(--radius)', fontSize:13, fontWeight:600,
          }}>Search</button>
          <button type="button" onClick={()=>load('')} style={{
            padding:'9px 16px', background:'none', border:'1px solid var(--border)',
            color:'var(--muted)', borderRadius:'var(--radius)', fontSize:13,
          }}>Show All</button>
        </form>

        {error && <div style={{ padding:'12px 16px', background:'rgba(239,68,68,0.08)',
          border:'1px solid rgba(239,68,68,0.2)', borderRadius:'var(--radius)',
          color:'#f87171', marginBottom:16, fontSize:13 }}>⚠ {error}</div>}

        {loading && <div style={{ textAlign:'center', padding:'60px 0' }}><Spinner /></div>}

        {!loading && results?.length===0 && <Empty text="No leaders found." />}

        {!loading && results===null && !loading && !error && (
          <div style={{ textAlign:'center', padding:'72px 0' }}>
            <div style={{ fontSize:32, opacity:0.2, marginBottom:12 }}>◉</div>
            <p style={{ color:'var(--subtle)', fontSize:14 }}>
              Search a leader name or click "Show All"
            </p>
          </div>
        )}

        {!loading && results?.map(leader => (
          <LeaderCard key={leader.leader} data={leader} />
        ))}
      </div>
    </Layout>
  );
}

function LeaderCard({ data }) {
  const [collapsed, setCollapsed] = useState(false);
  const initial = data.leader.trim()[0]?.toUpperCase() || '?';

  return (
    <div style={{
      background:'var(--card)', border:'1px solid var(--border)',
      borderRadius:'var(--radius-lg)', marginBottom:12, overflow:'hidden',
    }}>
      <div style={{
        display:'flex', alignItems:'center', justifyContent:'space-between',
        padding:'16px 20px', cursor:'pointer',
        borderBottom: collapsed ? 'none' : '1px solid var(--border)',
      }} onClick={()=>setCollapsed(v=>!v)}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <div style={{
            width:36, height:36, borderRadius:'50%',
            background:'var(--blue-dim)', border:'1px solid var(--blue-glow)',
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:14, fontWeight:700, color:'var(--blue)', flexShrink:0,
          }}>{initial}</div>
          <div>
            <div style={{ fontSize:14, fontWeight:600, color:'var(--text)' }}>{data.leader}</div>
            <div style={{ fontSize:12, color:'var(--muted)', marginTop:2 }}>
              {data.bus.join(' · ')} · {data.totalFns} function{data.totalFns!==1?'s':''} · {data.uniqueSkills} skill{data.uniqueSkills!==1?'s':''}
            </div>
          </div>
        </div>
        <span style={{ color:'var(--subtle)', fontSize:12 }}>{collapsed?'▶':'▼'}</span>
      </div>

      {!collapsed && (
        <div style={{ padding:'16px 20px', display:'flex', flexDirection:'column', gap:12 }}>
          {data.fns.map((fn,i)=>(
            <div key={i} style={{
              paddingBottom: i<data.fns.length-1 ? 12 : 0,
              borderBottom: i<data.fns.length-1 ? '1px solid var(--border)' : 'none',
            }}>
              <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:7 }}>
                <span style={{ fontSize:13, fontWeight:600, color:'var(--text)' }}>{fn.fn}</span>
                <Tag color="gray">{fn.bu}</Tag>
              </div>
              <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
                {fn.skills.length===0
                  ? <span style={{ fontSize:12, color:'var(--subtle)' }}>No skills mapped</span>
                  : fn.skills.map(sk=>(
                      <span key={sk} style={{
                        fontSize:11, padding:'3px 9px', borderRadius:5,
                        background:'rgba(59,130,246,0.06)', color:'#93c5fd',
                        border:'1px solid rgba(59,130,246,0.15)',
                      }}>{sk}</span>
                    ))
                }
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
