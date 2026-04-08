import { useState, useEffect, useCallback } from 'react';
import Layout, { Spinner, Empty, Tag, Btn } from '../components/Layout';
import { supabase } from '../lib/supabase';

const DEPTS = [
  'All','DEVELOPMENT','QUALITY ASSURANCE','BUSINESS ANALYSIS',
  'PROJECT MANAGEMENT','INFRASTRUCTURE','CORPORATE','MANAGED SERVICES',
  'PRODUCT','SALES','FINANCE','HR','LEGAL'
];

async function fetchDepts() {
  const { data } = await supabase
    .from('job_descriptions')
    .select('department')
    .order('department');
  const unique = [...new Set((data||[]).map(r=>r.department).filter(Boolean))].sort();
  return unique;
}

async function fetchJDs({ dept='', title='', offset=0, limit=15 }) {
  let q = supabase
    .from('job_descriptions')
    .select('id,title,department,sub_dept,content', { count:'exact' })
    .order('title')
    .range(offset, offset + limit - 1);

  if (dept && dept !== 'All') q = q.ilike('department', `%${dept}%`);
  if (title.trim()) q = q.ilike('title', `%${title.trim()}%`);

  const { data, count, error } = await q;
  if (error) throw error;
  return { data: data||[], count: count||0 };
}

export default function JDPage() {
  const [depts,    setDepts]    = useState([]);
  const [dept,     setDept]     = useState('All');
  const [title,    setTitle]    = useState('');
  const [jds,      setJDs]      = useState([]);
  const [total,    setTotal]    = useState(0);
  const [offset,   setOffset]   = useState(0);
  const [loading,  setLoading]  = useState(true);
  const [loadingMore,setLM]     = useState(false);
  const [expanded, setExpanded] = useState(null);

  const LIMIT = 15;

  useEffect(() => {
    fetchDepts().then(setDepts);
  }, []);

  const load = useCallback(async (d=dept, t=title, o=0) => {
    if (o === 0) setLoading(true); else setLM(true);
    try {
      const { data, count } = await fetchJDs({ dept:d==='All'?'':d, title:t, offset:o, limit:LIMIT });
      setJDs(prev => o===0 ? data : [...prev, ...data]);
      setTotal(count);
      setOffset(o);
    } catch(e) { console.error(e); }
    finally { setLoading(false); setLM(false); }
  }, []);

  useEffect(() => { load('All','',0); }, []);

  const onDeptClick = (d) => {
    setDept(d); setTitle(''); setExpanded(null); load(d,'',0);
  };
  const onSearch = (e) => { e.preventDefault(); load(dept, title, 0); };

  return (
    <Layout active="/jd">
      <div style={{ maxWidth:1100, margin:'0 auto', padding:'32px 24px 80px' }}>

        {/* Header */}
        <div style={{ marginBottom:24 }}>
          <h1 style={{ fontSize:22, fontWeight:700, color:'var(--text)', letterSpacing:'-0.02em', marginBottom:4 }}>
            JD Repository
          </h1>
          <p style={{ color:'var(--muted)', fontSize:13 }}>
            {total > 0 ? `${total} job descriptions` : 'Loading…'}
            {dept !== 'All' ? ` in ${dept}` : ''}
          </p>
        </div>

        {/* Department tabs */}
        <div style={{
          display:'flex', gap:6, flexWrap:'wrap', marginBottom:20,
          paddingBottom:16, borderBottom:'1px solid var(--border)',
        }}>
          {['All', ...depts].map(d => {
            const isActive = dept === d || (d==='All' && dept==='All');
            return (
              <button key={d} onClick={()=>onDeptClick(d)} style={{
                padding:'6px 14px', borderRadius:20, fontSize:12, fontWeight:600,
                background: isActive ? 'var(--blue)' : 'var(--card)',
                color: isActive ? '#fff' : 'var(--muted)',
                border: isActive ? '1px solid var(--blue)' : '1px solid var(--border2)',
                letterSpacing:'0.02em',
              }}>{d}</button>
            );
          })}
        </div>

        {/* Search bar */}
        <form onSubmit={onSearch} style={{ display:'flex', gap:8, marginBottom:20, maxWidth:500 }}>
          <div style={{ flex:1, position:'relative', display:'flex', alignItems:'center' }}>
            <svg style={{ position:'absolute',left:12,opacity:0.35,pointerEvents:'none' }}
              width="13" height="13" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input value={title} onChange={e=>setTitle(e.target.value)}
              placeholder="Search by job title…"
              style={{ width:'100%', padding:'9px 36px 9px 34px', fontSize:13 }}
            />
            {title && (
              <button type="button" onClick={()=>{setTitle('');load(dept,'',0);}} style={{
                position:'absolute', right:10, background:'none',
                color:'var(--subtle)', fontSize:14, padding:'2px 4px',
              }}>✕</button>
            )}
          </div>
          <Btn type="submit">Search</Btn>
        </form>

        {/* Results */}
        {loading && <div style={{ textAlign:'center', padding:'60px 0' }}><Spinner size={28} /></div>}
        {!loading && jds.length===0 && <Empty text="No JDs found. Try a different filter." icon="◉" />}

        {!loading && (
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {jds.map((jd, idx) => (
              <JDCard key={jd.id} jd={jd} idx={idx}
                expanded={expanded===jd.id}
                onToggle={()=>setExpanded(expanded===jd.id ? null : jd.id)}
              />
            ))}
          </div>
        )}

        {/* Load more */}
        {!loading && jds.length > 0 && jds.length < total && (
          <div style={{ textAlign:'center', marginTop:24 }}>
            <button onClick={()=>load(dept,title,offset+LIMIT)} disabled={loadingMore} style={{
              padding:'10px 32px', background:'var(--card)',
              border:'1px solid var(--border2)', color:'var(--text2)',
              borderRadius:'var(--radius)', fontSize:13, fontWeight:500,
              display:'inline-flex', alignItems:'center', gap:8,
            }}>
              {loadingMore ? <><Spinner size={14}/> Loading…</> : `Show more (${total-jds.length} remaining)`}
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}

function JDCard({ jd, idx, expanded, onToggle }) {
  const lines = (jd.content||'').split('\n').map(l=>l.trim()).filter(Boolean);
  // Detect section headers (short lines ending in : or ALL CAPS)
  const isHeader = (l) => l.endsWith(':') || (l === l.toUpperCase() && l.length < 60 && l.length > 3);

  return (
    <div className="fade-up" style={{
      background:'var(--card)', border:'1px solid var(--border)',
      borderRadius:'var(--radius-lg)', overflow:'hidden',
      animationDelay:`${Math.min(idx*0.03,0.3)}s`,
    }}>
      {/* Card header — always visible */}
      <div onClick={onToggle} style={{
        display:'flex', alignItems:'flex-start', gap:12,
        padding:'16px 20px', cursor:'pointer',
      }}
      onMouseEnter={e=>e.currentTarget.style.background='var(--card-hover)'}
      onMouseLeave={e=>e.currentTarget.style.background=''}
      >
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ fontSize:14, fontWeight:600, color:'var(--text)', marginBottom:6, lineHeight:1.3 }}>
            {jd.title}
          </div>
          <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
            {jd.department && <Tag color="blue">{jd.department}</Tag>}
            {jd.sub_dept && jd.sub_dept !== jd.department && <Tag color="gray">{jd.sub_dept}</Tag>}
          </div>
        </div>
        {/* Preview text — only when collapsed */}
        {!expanded && lines.length > 0 && (
          <p style={{
            fontSize:12, color:'var(--muted)', lineHeight:1.5,
            maxWidth:360, overflow:'hidden', display:'-webkit-box',
            WebkitLineClamp:2, WebkitBoxOrient:'vertical',
            textOverflow:'ellipsis', flexShrink:0,
          }}>
            {lines.find(l=>!isHeader(l))||''}
          </p>
        )}
        <div style={{
          width:28, height:28, borderRadius:7,
          background: expanded ? 'var(--blue-dim)' : 'var(--bg2)',
          border:`1px solid ${expanded ? 'var(--blue-glow)' : 'var(--border)'}`,
          display:'flex', alignItems:'center', justifyContent:'center',
          color: expanded ? 'var(--blue-light)' : 'var(--subtle)',
          fontSize:11, flexShrink:0, marginLeft:4,
          transition:'all 0.15s',
        }}>
          {expanded ? '▲' : '▼'}
        </div>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div className="slide-down" style={{
          borderTop:'1px solid var(--border)',
          padding:'20px 24px',
          maxHeight:520, overflowY:'auto',
        }}>
          {lines.map((line, i) => {
            if (isHeader(line)) return (
              <div key={i} style={{
                fontSize:11, fontWeight:700, color:'var(--blue-light)',
                letterSpacing:'0.07em', textTransform:'uppercase',
                marginTop: i>0 ? 16 : 0, marginBottom:6,
              }}>{line.replace(/:$/, '')}</div>
            );
            const isBullet = line.startsWith('•') || line.startsWith('-') || line.match(/^\d+\./);
            return (
              <p key={i} style={{
                fontSize:13, color:'var(--text2)', lineHeight:1.7,
                marginBottom:3,
                paddingLeft: isBullet ? 0 : 0,
              }}>
                {isBullet ? line : line}
              </p>
            );
          })}
        </div>
      )}
    </div>
  );
}
