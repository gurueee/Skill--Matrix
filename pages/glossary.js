import { useState, useEffect } from 'react';
import Layout, { Spinner, Empty, Tag } from '../components/Layout';
import { getGlossary } from '../lib/api';

const DOMAIN_COLOR = (d='') => {
  if (d.includes('CLOUD')) return 'blue';
  if (d.includes('TOMS'))  return 'purple';
  if (d.includes('RM'))    return 'green';
  if (d.includes('BSS'))   return 'amber';
  return 'gray';
};

export default function Glossary() {
  const [terms,   setTerms]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [q,       setQ]       = useState('');
  const [domain,  setDomain]  = useState('');

  const load = async (search='', dom='') => {
    setLoading(true);
    try { setTerms(await getGlossary({ search, domain: dom })); }
    catch(e) { console.error(e); }
    finally  { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const onSubmit = (e) => { e.preventDefault(); load(q, domain); };
  const domains  = [...new Set(terms.map(t=>t.domain).filter(Boolean))].sort();

  return (
    <Layout active="/glossary">
      <div style={{ maxWidth:1100, margin:'0 auto', padding:'40px 24px 80px' }}>
        <div style={{ marginBottom:28 }}>
          <h1 style={{ fontSize:24, fontWeight:600, letterSpacing:'-0.02em', color:'var(--text)', marginBottom:6 }}>
            Glossary
          </h1>
          <p style={{ color:'var(--muted)', fontSize:14 }}>
            {terms.length} BSS/OSS/telecom terms and definitions
          </p>
        </div>

        {/* Search */}
        <form onSubmit={onSubmit} style={{ display:'flex', gap:8, marginBottom:24, flexWrap:'wrap' }}>
          <div style={{ flex:2, minWidth:220, position:'relative', display:'flex', alignItems:'center' }}>
            <svg style={{ position:'absolute',left:12,opacity:0.35,pointerEvents:'none' }}
              width="13" height="13" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input value={q} onChange={e=>setQ(e.target.value)}
              placeholder="Search term or definition…"
              style={{
                width:'100%', padding:'9px 12px 9px 34px',
                background:'var(--card)', border:'1px solid var(--border2)',
                borderRadius:'var(--radius)', color:'var(--text)', fontSize:13, outline:'none',
              }}
              onFocus={e=>e.target.style.borderColor='var(--blue)'}
              onBlur={e=>e.target.style.borderColor='var(--border2)'}
            />
          </div>
          <select value={domain} onChange={e=>setDomain(e.target.value)} style={{
            padding:'9px 12px', background:'var(--card)', border:'1px solid var(--border2)',
            borderRadius:'var(--radius)', color: domain ? 'var(--text)' : 'var(--muted)',
            fontSize:13, outline:'none', minWidth:160,
          }}>
            <option value="">All domains</option>
            {domains.map(d=><option key={d} value={d}>{d}</option>)}
          </select>
          <button type="submit" style={{
            padding:'9px 20px', background:'var(--blue)', color:'#fff',
            border:'none', borderRadius:'var(--radius)', fontSize:13, fontWeight:600,
          }}>Search</button>
          {(q||domain) && <button type="button" onClick={()=>{setQ('');setDomain('');load();}} style={{
            padding:'9px 14px', background:'none', border:'1px solid var(--border)',
            color:'var(--muted)', borderRadius:'var(--radius)', fontSize:13,
          }}>Clear</button>}
        </form>

        {loading && <div style={{ textAlign:'center', padding:'60px 0' }}><Spinner /></div>}
        {!loading && terms.length===0 && <Empty text="No terms found." />}

        {!loading && (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))', gap:12 }}>
            {terms.map(t=>(
              <div key={t.id} className="fade-up" style={{
                background:'var(--card)', border:'1px solid var(--border)',
                borderRadius:'var(--radius-lg)', padding:'18px 20px',
                transition:'border-color 0.2s',
              }}
              onMouseEnter={e=>e.currentTarget.style.borderColor='var(--border2)'}
              onMouseLeave={e=>e.currentTarget.style.borderColor='var(--border)'}
              >
                <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:8, marginBottom:10 }}>
                  <span style={{ fontSize:16, fontWeight:700, color:'var(--text)', letterSpacing:'-0.01em' }}>
                    {t.term}
                  </span>
                  {t.domain && <Tag color={DOMAIN_COLOR(t.domain)}>{t.domain}</Tag>}
                </div>
                <p style={{ fontSize:13, color:'var(--muted)', lineHeight:1.7, margin:'0 0 10px' }}>
                  {t.definition?.slice(0,200)}{t.definition?.length>200?'…':''}
                </p>
                {t.related_skills && (
                  <div style={{ display:'flex', flexWrap:'wrap', gap:4 }}>
                    {String(t.related_skills).split(',').filter(s=>s.trim()).map(s=>(
                      <span key={s} style={{
                        fontSize:11, padding:'2px 7px', borderRadius:4,
                        background:'rgba(16,185,129,0.06)', color:'#34d399',
                        border:'1px solid rgba(16,185,129,0.15)',
                      }}>{s.trim()}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
