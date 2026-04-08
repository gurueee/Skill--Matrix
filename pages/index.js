import { useState, useRef } from 'react';
import { useRouter } from 'next/router';
import Layout, { Spinner, Tag } from '../components/Layout';
import { searchAll } from '../lib/api';

const CHIPS = ['Java','Kafka','OCS','CRM','Kubernetes','Python','Docker','Billing','AWS','Migration'];
const TILES = [
  { icon:'⬡', label:'Skill Matrix',  sub:'57 functions across 7 BUs', href:'/matrix',  color:'blue'   },
  { icon:'◉', label:'JD Repository', sub:'480 job descriptions',       href:'/jd',      color:'purple' },
  { icon:'◈', label:'Glossary',      sub:'97 BSS/OSS terms',           href:'/glossary',color:'green'  },
  { icon:'◑', label:'Leaders',       sub:'Team skill mapping',         href:'/leaders', color:'amber'  },
];

const COLOR_MAP = {
  blue:  ['var(--blue-dim)',  'var(--blue-light)',  'var(--blue-glow)'],
  purple:['var(--purple-dim)','var(--purple)',      'rgba(139,92,246,0.3)'],
  green: ['var(--green-dim)', 'var(--green)',       'rgba(16,185,129,0.3)'],
  amber: ['var(--amber-dim)', 'var(--amber)',       'rgba(245,158,11,0.3)'],
};

export default function Home() {
  const router = useRouter();
  const inputRef = useRef(null);
  const [q,       setQ]       = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [tab,     setTab]     = useState('all');
  const [focused, setFocused] = useState(false);

  const run = async (query) => {
    if (!query.trim()) return;
    setLoading(true); setResults(null); setTab('all');
    try { setResults(await searchAll(query)); }
    catch(e) { console.error(e); setResults({ skills:[],glossary:[],jd:[] }); }
    finally  { setLoading(false); }
  };

  const onSubmit = (e) => { e.preventDefault(); run(q); };
  const onChip   = (c) => { setQ(c); run(c); inputRef.current?.focus(); };
  const onClear  = () => { setQ(''); setResults(null); inputRef.current?.focus(); };

  const total = results
    ? (results.skills?.length||0)+(results.glossary?.length||0)+(results.jd?.length||0) : 0;

  const rows = !results ? [] :
    tab==='skills'  ? (results.skills||[]).map(r=>({...r,_t:'skill'})) :
    tab==='glossary'? (results.glossary||[]).map(r=>({...r,_t:'glossary'})) :
    tab==='jd'      ? (results.jd||[]).map(r=>({...r,_t:'jd'})) :
    [...(results.skills||[]).map(r=>({...r,_t:'skill'})),
     ...(results.glossary||[]).map(r=>({...r,_t:'glossary'})),
     ...(results.jd||[]).map(r=>({...r,_t:'jd'}))];

  return (
    <Layout active="/">
      {/* Hero */}
      <div style={{ maxWidth:680, margin:'0 auto', padding:'64px 24px 32px', textAlign:'center' }}>
        <div style={{
          display:'inline-flex', alignItems:'center', gap:6,
          fontSize:11, fontWeight:700, letterSpacing:'0.1em', textTransform:'uppercase',
          color:'var(--blue-light)', background:'var(--blue-dim)',
          padding:'5px 14px', borderRadius:20, marginBottom:22,
          border:'1px solid var(--blue-glow)',
        }}>
          <span style={{ opacity:0.7 }}>◎</span> Netcracker Internal
        </div>

        <h1 style={{
          fontSize:'clamp(26px,5vw,44px)', fontWeight:700,
          letterSpacing:'-0.03em', lineHeight:1.1,
          color:'var(--text)', marginBottom:12,
        }}>
          Skill Visibility Engine
        </h1>
        <p style={{
          color:'var(--muted)', fontSize:15, marginBottom:36,
          lineHeight:1.6, maxWidth:460, margin:'0 auto 36px',
        }}>
          Search skills, glossary terms, and job descriptions across all BUs
        </p>

        {/* Search */}
        <form onSubmit={onSubmit} style={{ position:'relative', marginBottom:16 }}>
          <div style={{
            display:'flex', gap:0,
            background:'var(--card)',
            border:`1px solid ${focused ? 'var(--blue)' : 'var(--border2)'}`,
            borderRadius:'var(--radius-xl)',
            boxShadow: focused ? '0 0 0 3px var(--blue-dim)' : 'var(--shadow-sm)',
            overflow:'hidden', transition:'all 0.18s',
          }}>
            <svg style={{ marginLeft:18, flexShrink:0, alignSelf:'center', opacity:0.35 }}
              width="16" height="16" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              ref={inputRef} value={q}
              onChange={e=>setQ(e.target.value)}
              onFocus={()=>setFocused(true)}
              onBlur={()=>setFocused(false)}
              autoFocus
              placeholder="Search skills, glossary, job roles…"
              style={{
                flex:1, padding:'14px 16px', background:'none',
                border:'none', color:'var(--text)', fontSize:15,
                outline:'none',
              }}
            />
            {q && (
              <button type="button" onClick={onClear} style={{
                background:'none', color:'var(--subtle)',
                padding:'0 12px', fontSize:16, flexShrink:0,
              }}>✕</button>
            )}
            <button type="submit" disabled={loading||!q.trim()} style={{
              padding:'14px 24px', background:'var(--blue)', color:'#fff',
              fontSize:14, fontWeight:600,
              opacity:(!q.trim()||loading)?0.5:1,
              flexShrink:0,
            }}>
              {loading ? '…' : 'Search'}
            </button>
          </div>
        </form>

        {/* Chips */}
        <div style={{ display:'flex', flexWrap:'wrap', gap:7, justifyContent:'center' }}>
          {CHIPS.map(c=>(
            <button key={c} onClick={()=>onChip(c)} style={{
              background:'var(--card)', border:'1px solid var(--border)',
              color:'var(--muted)', padding:'5px 14px', borderRadius:20,
              fontSize:12, fontWeight:500,
            }}
            onMouseEnter={e=>{e.target.style.borderColor='var(--border2)';e.target.style.color='var(--text)';}}
            onMouseLeave={e=>{e.target.style.borderColor='var(--border)';e.target.style.color='var(--muted)';}}
            >{c}</button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth:760, margin:'0 auto', padding:'0 24px 80px' }}>

        {loading && <div style={{ textAlign:'center', padding:'56px 0' }}><Spinner size={28}/></div>}

        {/* Results */}
        {results && !loading && (
          <>
            <div style={{
              display:'flex', gap:2, borderBottom:'1px solid var(--border)',
              marginBottom:20, overflowX:'auto',
            }}>
              {[
                ['all',     `All (${total})`],
                ['skills',  `Skills (${results.skills?.length||0})`],
                ['glossary',`Glossary (${results.glossary?.length||0})`],
                ['jd',      `JDs (${results.jd?.length||0})`],
              ].map(([v,l])=>(
                <button key={v} onClick={()=>setTab(v)} style={{
                  background:'none', border:'none',
                  borderBottom: tab===v ? '2px solid var(--blue)' : '2px solid transparent',
                  marginBottom:'-1px', color: tab===v ? 'var(--blue-light)' : 'var(--muted)',
                  padding:'8px 16px', fontSize:12, fontWeight:tab===v?700:400,
                  whiteSpace:'nowrap',
                }}>{l}</button>
              ))}
            </div>

            {rows.length===0
              ? <p style={{ textAlign:'center', color:'var(--subtle)', padding:'40px 0', fontSize:14 }}>
                  No results for "{q}"
                </p>
              : <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                  {rows.map((r,i)=>(
                    r._t==='skill'    ? <SkillCard   key={i} r={r} i={i} onSearch={run}/> :
                    r._t==='glossary' ? <GlossCard   key={i} r={r} i={i}/> :
                                        <JDCard      key={i} r={r} i={i}/>
                  ))}
                </div>
            }
          </>
        )}

        {/* Landing tiles */}
        {!results && !loading && (
          <div style={{
            display:'grid',
            gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))',
            gap:12,
          }}>
            {TILES.map(x=>{
              const [bg,text,border] = COLOR_MAP[x.color];
              return (
                <div key={x.label} onClick={()=>router.push(x.href)} style={{
                  background:'var(--card)', border:'1px solid var(--border)',
                  borderRadius:'var(--radius-lg)', padding:'22px 18px',
                  cursor:'pointer', transition:'all 0.18s',
                }}
                onMouseEnter={e=>{
                  e.currentTarget.style.borderColor=border;
                  e.currentTarget.style.background=bg;
                  e.currentTarget.style.transform='translateY(-2px)';
                  e.currentTarget.style.boxShadow=`0 8px 24px ${border}`;
                }}
                onMouseLeave={e=>{
                  e.currentTarget.style.borderColor='var(--border)';
                  e.currentTarget.style.background='var(--card)';
                  e.currentTarget.style.transform='none';
                  e.currentTarget.style.boxShadow='none';
                }}
                >
                  <div style={{ fontSize:24, marginBottom:12, color:text }}>{x.icon}</div>
                  <div style={{ fontSize:13, fontWeight:700, color:'var(--text)', marginBottom:4 }}>{x.label}</div>
                  <div style={{ fontSize:11, color:'var(--muted)', lineHeight:1.4 }}>{x.sub}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}

function SkillCard({ r, i, onSearch }) {
  return (
    <div className="fade-up" style={{
      background:'var(--card)', border:'1px solid var(--border)',
      borderRadius:'var(--radius-lg)', padding:'14px 18px',
      display:'flex', alignItems:'center', gap:12,
      animationDelay:`${i*0.04}s`,
    }}
    onMouseEnter={e=>{e.currentTarget.style.borderColor='var(--border2)';e.currentTarget.style.background='var(--card-hover)';}}
    onMouseLeave={e=>{e.currentTarget.style.borderColor='var(--border)';e.currentTarget.style.background='var(--card)';}}
    >
      <Tag color="blue">Skill</Tag>
      <span style={{ fontSize:14, fontWeight:600, color:'var(--text)', flex:1 }}>{r.skill_name}</span>
      <button onClick={()=>onSearch(r.skill_name)} style={{
        background:'var(--blue-dim)', border:'1px solid var(--blue-glow)',
        color:'var(--blue-light)', padding:'5px 14px', borderRadius:20,
        fontSize:11, fontWeight:600,
      }}>Explore →</button>
    </div>
  );
}

function GlossCard({ r, i }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="fade-up" style={{
      background:'var(--card)', border:'1px solid var(--border)',
      borderRadius:'var(--radius-lg)', padding:'16px 18px',
      cursor:'pointer', animationDelay:`${i*0.04}s`,
    }}
    onClick={()=>setOpen(v=>!v)}
    onMouseEnter={e=>{e.currentTarget.style.borderColor='var(--border2)';}}
    onMouseLeave={e=>{e.currentTarget.style.borderColor='var(--border)';}}
    >
      <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom: open&&r.definition?10:0, flexWrap:'wrap' }}>
        <Tag color="green">Glossary</Tag>
        <span style={{ fontSize:14, fontWeight:700, color:'var(--text)', flex:1 }}>{r.term}</span>
        {r.domain && <Tag color="gray">{r.domain}</Tag>}
        <span style={{ color:'var(--subtle)', fontSize:11 }}>{open?'▲':'▼'}</span>
      </div>
      {open && r.definition && (
        <p className="fade-in" style={{ fontSize:13, color:'var(--text2)', lineHeight:1.7, margin:0 }}>
          {r.definition.slice(0,400)}{r.definition.length>400?'…':''}
        </p>
      )}
    </div>
  );
}

function JDCard({ r, i }) {
  const [open, setOpen] = useState(false);
  const lines = (r.content||'').split('\n').map(l=>l.trim()).filter(Boolean);
  return (
    <div className="fade-up" style={{
      background:'var(--card)', border:'1px solid var(--border)',
      borderRadius:'var(--radius-lg)', padding:'16px 18px',
      animationDelay:`${i*0.04}s`,
    }}>
      <div style={{ display:'flex', alignItems:'flex-start', gap:10, flexWrap:'wrap', cursor:'pointer' }}
        onClick={()=>setOpen(v=>!v)}>
        <Tag color="purple">JD</Tag>
        <span style={{ fontSize:14, fontWeight:600, color:'var(--text)', flex:1 }}>{r.title}</span>
        <div style={{ display:'flex', gap:5, flexWrap:'wrap', alignItems:'center' }}>
          {r.department && <Tag color="blue">{r.department}</Tag>}
          {r.sub_dept   && <Tag color="gray">{r.sub_dept}</Tag>}
          <span style={{ color:'var(--subtle)', fontSize:11 }}>{open?'▲':'▼'}</span>
        </div>
      </div>
      {!open && lines.length>0 && (
        <p style={{ fontSize:12, color:'var(--muted)', lineHeight:1.5, marginTop:8 }}>
          {lines.find(l=>!l.endsWith(':'))||''}</p>
      )}
      {open && (
        <div className="fade-in" style={{ marginTop:12, borderTop:'1px solid var(--border)', paddingTop:12 }}>
          {lines.slice(0,30).map((l,j)=>(
            <p key={j} style={{
              fontSize:12, color: l.endsWith(':') ? 'var(--blue-light)' : 'var(--text2)',
              fontWeight: l.endsWith(':') ? 700 : 400,
              lineHeight:1.7, margin:'1px 0',
              letterSpacing: l.endsWith(':') ? '0.05em' : 0,
              textTransform: l.endsWith(':') ? 'uppercase' : 'none',
              fontSize: l.endsWith(':') ? 11 : 12,
            }}>{l}</p>
          ))}
        </div>
      )}
    </div>
  );
}
