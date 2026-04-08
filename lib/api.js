import { supabase } from './supabase';

// ── SEARCH ────────────────────────────────────────────────────────────────────
export async function searchAll(query) {
  const q = query.trim();
  if (!q) return { skills: [], glossary: [], jd: [] };

  const [s, g, j] = await Promise.all([
    supabase.from('skills').select('id,skill_name')
      .ilike('skill_name', `%${q}%`).limit(10),
    supabase.from('glossary').select('id,term,definition,domain,related_skills')
      .or(`term.ilike.%${q}%,definition.ilike.%${q}%`).limit(10),
    supabase.from('job_descriptions').select('id,title,department,sub_dept,content')
      .or(`title.ilike.%${q}%,department.ilike.%${q}%`).limit(10),
  ]);

  return {
    skills:  s.data || [],
    glossary: g.data || [],
    jd:      j.data || [],
  };
}

// ── SKILL MATRIX ──────────────────────────────────────────────────────────────
export async function getAllFunctions() {
  const { data, error } = await supabase
    .from('employees')
    .select('id,bu,function_name,leader,employee_skills(skills(skill_name))')
    .order('bu').order('function_name');
  if (error) throw error;
  return data || [];
}

export async function searchFunctions(query) {
  const q = query.trim();
  if (!q) return getAllFunctions();

  const [byFn, bySkill] = await Promise.all([
    supabase.from('employees')
      .select('id,bu,function_name,leader,employee_skills(skills(skill_name))')
      .or(`function_name.ilike.%${q}%,leader.ilike.%${q}%,bu.ilike.%${q}%`)
      .order('bu'),
    supabase.from('employee_skills')
      .select('emp_id,skills(skill_name),employees(id,bu,function_name,leader,employee_skills(skills(skill_name)))')
      .ilike('skills.skill_name', `%${q}%`),
  ]);

  const map = new Map();
  (byFn.data || []).forEach(e => map.set(e.id, e));
  (bySkill.data || []).forEach(r => {
    if (r.employees && !map.has(r.employees.id)) map.set(r.employees.id, r.employees);
  });
  return [...map.values()];
}

// ── GLOSSARY ──────────────────────────────────────────────────────────────────
export async function getGlossary({ search = '', domain = '' } = {}) {
  let q = supabase.from('glossary').select('*').order('term');
  if (search) q = q.or(`term.ilike.%${search}%,definition.ilike.%${search}%`);
  if (domain) q = q.ilike('domain', `%${domain}%`);
  const { data, error } = await q.limit(200);
  if (error) throw error;
  return data || [];
}

// ── JD ────────────────────────────────────────────────────────────────────────
export async function getJDs({ dept = '', title = '', offset = 0 } = {}) {
  let q = supabase.from('job_descriptions')
    .select('id,title,department,sub_dept,content')
    .order('department').order('title')
    .range(offset, offset + 19);
  if (dept)  q = q.ilike('department', `%${dept}%`);
  if (title) q = q.ilike('title', `%${title}%`);
  const { data, error } = await q;
  if (error) throw error;
  return data || [];
}

export async function countJDs({ dept = '', title = '' } = {}) {
  let q = supabase.from('job_descriptions').select('id', { count: 'exact', head: true });
  if (dept)  q = q.ilike('department', `%${dept}%`);
  if (title) q = q.ilike('title', `%${title}%`);
  const { count } = await q;
  return count || 0;
}
