'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Activity, ArrowLeftRight, ArrowUpRight, Bell, CalendarDays, Check, ChevronDown, ChevronRight, CircleHelp, FileSpreadsheet, LayoutDashboard, MoreHorizontal, Plus, Search, Target, Users, Wallet, X, Handshake, RefreshCw, Pencil, Trash2, AlertCircle, Database, Upload } from 'lucide-react'
import { getSupabaseClient } from '@/lib/supabase/client'

type Department = { id: string; name: string; created_at?: string }
type Member = { id: string; name: string; email: string; department_id: string; role: string; created_at?: string }
type Sale = { id: string; target_month: string; user_id: string; department_id: string; sales_amount: number; approach_count: number; meeting_count: number; deal_count: number; created_at?: string; updated_at?: string }
type Goal = { id: string; target_month: string; user_id: string | null; department_id: string | null; target_sales_amount: number; target_deal_count: number; created_at?: string }
type DataState = { departments: Department[]; users: Member[]; sales: Sale[]; targets: Goal[] }
type Entity = keyof DataState
const emptyData: DataState = { departments: [], users: [], sales: [], targets: [] }
const yen = (n: number) => `¥${Math.round(n || 0).toLocaleString('ja-JP')}`
const percent = (n: number) => `${n.toFixed(1)}%`
const sumBy = <T,>(rows: T[], pick: (row: T) => number | string) => rows.reduce((sum, row) => sum + Number(pick(row)), 0)
const columnLabels: Record<string, string> = { name: '名称', email: 'メールアドレス', role: '権限', target_month: '対象年月', department_id: '部署', user_id: '担当者', sales_amount: '売上金額', approach_count: 'アプローチ数', meeting_count: '商談数', deal_count: '成約数', target_sales_amount: '売上目標', target_deal_count: '成約目標' }
const entityMeta: Record<Entity, { label: string; table: string; columns: string[]; title: string }> = {
  departments: { label: '部署', table: 'departments', columns: ['id', 'name', 'created_at'], title: '部署管理' },
  users: { label: '担当者', table: 'users', columns: ['id', 'name', 'email', 'department_id', 'role', 'created_at'], title: '担当者管理' },
  sales: { label: '営業実績', table: 'sales_records', columns: ['id', 'target_month', 'user_id', 'department_id', 'sales_amount', 'approach_count', 'meeting_count', 'deal_count', 'created_at', 'updated_at'], title: '営業実績' },
  targets: { label: '営業目標', table: 'sales_targets', columns: ['id', 'target_month', 'user_id', 'department_id', 'target_sales_amount', 'target_deal_count', 'created_at'], title: '営業目標' },
}
const navItems = [
  { id: 'dashboard', label: 'ダッシュボード', icon: LayoutDashboard },
  { id: 'compare', label: '前年比較', icon: ArrowLeftRight },
  { id: 'sales', label: '営業データ管理', icon: FileSpreadsheet },
  { id: 'targets', label: '営業目標', icon: Target },
  { id: 'members', label: '担当者・部署管理', icon: Users },
]
const monthNow = new Date().toISOString().slice(0, 7)

function toYearMonth(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function Sidebar({ page, setPage, open, close }: { page: string; setPage: (page: string) => void; open: boolean; close: () => void }) {
  return <><button className={`mobile-scrim ${open ? 'scrim-visible' : ''}`} onClick={close} aria-label="メニューを閉じる"/><aside className={`sidebar ${open ? 'sidebar-open' : ''}`}><div className="brand"><div className="brand-mark"><Activity size={19}/></div><div><strong>Sales Compare</strong><span>SALES ANALYTICS</span></div><button className="mobile-close" onClick={close} aria-label="メニューを閉じる"><X size={18}/></button></div><div className="workspace-label">WORKSPACE</div><nav className="nav-list" aria-label="メインナビゲーション">{navItems.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => { setPage(id); close() }}><Icon size={18}/><span>{label}</span></button>)}</nav><div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={16}/></div><div><b>Supabase 接続</b><span>ログインなしでDBに接続</span></div><Database size={15}/></div><div className="profile"><div className="avatar">SC</div><div className="profile-info"><b>Sales Compare</b><span>ログイン認証なし</span></div><MoreHorizontal size={18}/></div></div></aside></>
}

function Metric({ title, value, sub, icon: Icon }: { title: string; value: string; sub: string; icon: typeof Wallet }) {
  return <article className="metric-card"><div className="metric-top"><span>{title}</span><span className="metric-icon"><Icon size={17}/></span></div><strong className="metric-value">{value}</strong><div className="metric-foot"><span className="metric-sub">{sub}</span></div></article>
}

function SalesChart({ data }: { data: { month: string; current: number; prev: number }[] }) {
  return <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} barGap={5} barCategoryGap="27%"><CartesianGrid vertical={false} stroke="#edf0f2" strokeDasharray="4 4"/><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#98a0aa', fontSize: 11 }}/><YAxis axisLine={false} tickLine={false} tick={{ fill: '#98a0aa', fontSize: 11 }} tickFormatter={value => `${value}万`}/><Tooltip formatter={value => [yen(Number(value)), '売上']} contentStyle={{ border: '1px solid #edf0f2', borderRadius: 10 }}/><Bar dataKey="prev" name="前年" fill="#dfe3e7" radius={[4, 4, 0, 0]}/><Bar dataKey="current" name="今年" fill="#31363d" radius={[4, 4, 0, 0]}/></BarChart></ResponsiveContainer></div>
}

function Dashboard({ data, setPage }: { data: DataState; setPage: (page: string) => void }) {
  const [selectedMonth, setSelectedMonth] = useState(() => toYearMonth(new Date()))
  const year = Number(selectedMonth.slice(0, 4)), month = Number(selectedMonth.slice(5, 7))
  const currentYearSales = data.sales.filter(row => row.target_month.slice(0, 4) === String(year))
  const priorYearSales = data.sales.filter(row => row.target_month.slice(0, 4) === String(year - 1))
  const monthSales = currentYearSales.filter(row => row.target_month.slice(0, 7) === selectedMonth)
  const totalRevenue = monthSales.reduce((sum, row) => sum + Number(row.sales_amount), 0)
  const deals = monthSales.reduce((sum, row) => sum + Number(row.deal_count), 0)
  const meetings = monthSales.reduce((sum, row) => sum + Number(row.meeting_count), 0)
  const priorRevenue = priorYearSales.filter(row => row.target_month.slice(5, 7) === String(month).padStart(2, '0')).reduce((sum, row) => sum + Number(row.sales_amount), 0)
  const targetRevenue = data.targets.filter(target => target.target_month.slice(0, 7) === selectedMonth).reduce((sum, target) => sum + Number(target.target_sales_amount), 0)
  const chartData = Array.from({ length: 12 }, (_, index) => {
    const monthLabel = String(index + 1).padStart(2, '0')
    const current = currentYearSales.filter(row => row.target_month.slice(5, 7) === monthLabel).reduce((sum, row) => sum + Number(row.sales_amount), 0)
    const prev = priorYearSales.filter(row => row.target_month.slice(5, 7) === monthLabel).reduce((sum, row) => sum + Number(row.sales_amount), 0)
    return { month: `${index + 1}月`, current: current / 10000, prev: prev / 10000 }
  })
  const departmentStats = data.departments.map(department => {
    const rows = monthSales.filter(row => row.department_id === department.id)
    const current = sumBy(rows, row => row.sales_amount)
    const meetings = sumBy(rows, row => row.meeting_count)
    const deals = sumBy(rows, row => row.deal_count)
    const target = sumBy(data.targets.filter(row => row.department_id === department.id && row.target_month.slice(0, 7) === selectedMonth), row => row.target_sales_amount)
    return { ...department, current, meetings, deals, target, percent: target ? current / target * 100 : null }
  })
  const memberStats = data.users.map(member => {
    const rows = monthSales.filter(row => row.user_id === member.id)
    const current = sumBy(rows, row => row.sales_amount)
    const meetings = sumBy(rows, row => row.meeting_count)
    const deals = sumBy(rows, row => row.deal_count)
    const target = sumBy(data.targets.filter(row => row.user_id === member.id && row.target_month.slice(0, 7) === selectedMonth), row => row.target_sales_amount)
    const departmentName = data.departments.find(item => item.id === member.department_id)?.name ?? '—'
    return { ...member, departmentName, current, meetings, deals, target, percent: target ? current / target * 100 : null, closeRate: meetings ? deals / meetings * 100 : null }
  }).sort((a, b) => b.current - a.current)
  const previousDiff = priorRevenue ? (totalRevenue - priorRevenue) / priorRevenue * 100 : null
  return <><div className="page-heading"><div><div className="eyebrow">営業分析 <span>/</span> ダッシュボード</div><h1>ダッシュボード</h1><p>Supabaseに保存された営業実績を集計しています。</p></div><div className="heading-actions"><label className="button button-outline month-picker"><CalendarDays size={16}/><input type="month" aria-label="対象年月" className="month-input" value={selectedMonth} onChange={event => { if (event.target.value) setSelectedMonth(event.target.value) }}/></label><button className="button button-primary" onClick={() => setPage('sales')}><Plus size={16}/> データ管理</button></div></div><div className="section-kicker"><span>今月のサマリー</span><span className="period-label">{year}年{month}月 · DB集計</span></div><div className="metric-grid"><Metric title="売上金額" value={yen(totalRevenue)} sub={previousDiff === null ? '前年同月：比較不可' : `前年同月比 ${previousDiff >= 0 ? '+' : ''}${percent(previousDiff)}`} icon={Wallet}/><Metric title="商談数" value={`${meetings}件`} sub="対象月の商談合計" icon={Handshake}/><Metric title="成約数" value={`${deals} 件`} sub="対象月の成約合計" icon={Check}/><Metric title="成約率" value={meetings ? percent(deals / meetings * 100) : '－'} sub="成約数 ÷ 商談数" icon={ArrowUpRight}/><Metric title="目標達成率" value={targetRevenue ? percent(totalRevenue / targetRevenue * 100) : '－'} sub={targetRevenue ? `目標 ${yen(targetRevenue)}` : '目標データなし'} icon={Target}/></div><section className="panel chart-panel"><div className="panel-header"><div><h2>売上推移</h2><p>{year - 1}年と{year}年の月別比較（データベース集計）</p></div><div className="legend"><span><i className="legend-prev"/>前年</span><span><i className="legend-current"/>今年</span></div></div><SalesChart data={chartData}/></section><section className="panel department-panel"><div className="panel-header"><div><h2>部署別パフォーマンス</h2><p>{selectedMonth}の売上と目標</p></div><button className="text-action" onClick={() => setPage('members')}>部署・担当者 <ChevronRight size={15}/></button></div><div className="table-scroll"><table><thead><tr><th>部署</th><th>売上</th><th>目標</th><th>達成率</th><th>商談数</th><th>成約数</th></tr></thead><tbody>{departmentStats.map((department, i) => <tr key={department.id}><td><span className="department-name"><span className={`dept-avatar dept-${i % 3}`}>{department.name[0]}</span>{department.name}</span></td><td className="table-strong">{yen(department.current)}</td><td>{department.target ? yen(department.target) : '－'}</td><td>{department.percent === null ? '－' : <span className="positive small-trend"><ArrowUpRight size={14}/>{percent(department.percent)}</span>}</td><td>{department.meetings}件</td><td>{department.deals}件</td></tr>)}</tbody></table>{departmentStats.length === 0 && <div className="empty-state">部署データがありません。担当者・部署管理から追加してください。</div>}</div></section><section className="panel department-panel"><div className="panel-header"><div><h2>担当者別実績</h2><p>{selectedMonth}の担当者ごとの売上・商談・成約と目標達成率</p></div><button className="text-action" onClick={() => setPage('members')}>担当者管理 <ChevronRight size={15}/></button></div><div className="table-scroll"><table><thead><tr><th>担当者</th><th>所属部署</th><th>売上</th><th>商談数</th><th>成約数</th><th>成約率</th><th>目標達成率</th></tr></thead><tbody>{memberStats.map(member => <tr key={member.id}><td className="table-strong">{member.name}</td><td>{member.departmentName}</td><td className="table-strong">{yen(member.current)}</td><td>{member.meetings}件</td><td>{member.deals}件</td><td>{member.closeRate === null ? '－' : percent(member.closeRate)}</td><td>{member.percent === null ? '－' : <span className="positive small-trend"><ArrowUpRight size={14}/>{percent(member.percent)}</span>}</td></tr>)}</tbody></table>{memberStats.length === 0 && <div className="empty-state">担当者データがありません。担当者・部署管理から追加してください。</div>}</div></section></>
}

function CrudManager({ entity, setEntity, data, onSave, onDelete, busy }: { entity: Entity; setEntity: (entity: Entity) => void; data: DataState; onSave: (entity: Entity, values: Record<string, unknown>, id?: string) => Promise<void>; onDelete: (entity: Entity, id: string) => Promise<void>; busy: boolean }) {
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null)
  const [query, setQuery] = useState('')
  const meta = entityMeta[entity]
  const rows = data[entity] as unknown as Record<string, unknown>[]
  const fields: Record<Entity, { key: string; label: string; type?: string; required?: boolean }[]> = {
    departments: [{ key: 'name', label: '部署名', required: true }],
    users: [{ key: 'name', label: '担当者名', required: true }, { key: 'email', label: 'メールアドレス', type: 'email', required: true }, { key: 'department_id', label: '所属部署', type: 'department', required: true }, { key: 'role', label: '権限', required: true }],
    sales: [{ key: 'target_month', label: '対象年月', type: 'month', required: true }, { key: 'user_id', label: '担当者', type: 'user', required: true }, { key: 'department_id', label: '部署', type: 'department', required: true }, { key: 'sales_amount', label: '売上金額（円）', type: 'number', required: true }, { key: 'approach_count', label: 'アプローチ数', type: 'number', required: true }, { key: 'meeting_count', label: '商談数', type: 'number', required: true }, { key: 'deal_count', label: '成約数', type: 'number', required: true }],
    targets: [{ key: 'target_month', label: '対象年月', type: 'month', required: true }, { key: 'user_id', label: '担当者（部署目標の場合は未選択）', type: 'user' }, { key: 'department_id', label: '部署', type: 'department' }, { key: 'target_sales_amount', label: '売上目標（円）', type: 'number', required: true }, { key: 'target_deal_count', label: '成約目標', type: 'number', required: true }],
  }
  const visible = rows.filter(row => JSON.stringify(row).toLowerCase().includes(query.toLowerCase()))
  const beginEdit = (row?: Record<string, unknown>) => {
    const defaults: Record<string, unknown> = entity === 'departments' ? { name: '' } : entity === 'users' ? { name: '', email: '', department_id: '', role: '営業担当' } : entity === 'sales' ? { target_month: monthNow, user_id: '', department_id: '', sales_amount: 0, approach_count: 0, meeting_count: 0, deal_count: 0 } : { target_month: monthNow, user_id: '', department_id: '', target_sales_amount: 0, target_deal_count: 0 }
    const source = row ?? defaults
    setEditing({ ...defaults, ...source, ...(row ? { _id: row.id } : {}) })
  }
  const changeField = (key: string, value: string) => setEditing(current => current ? { ...current, [key]: value } : current)
  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!editing) return
    const { _id, ...values } = editing
    const payload: Record<string, unknown> = {}
    for (const field of fields[entity]) {
      const value = values[field.key]
      payload[field.key] = field.type === 'number' ? Number(value) : field.type === 'month' ? `${value}-01` : field.type === 'department' || field.type === 'user' ? value || null : value
    }
    await onSave(entity, payload, _id === undefined ? undefined : String(_id))
    setEditing(null)
  }
  const display = (row: Record<string, unknown>, key: string) => {
    const value = row[key]
    if (key === 'department_id') return data.departments.find(item => String(item.id) === String(value))?.name ?? '—'
    if (key === 'user_id') return data.users.find(item => String(item.id) === String(value))?.name ?? (value ? String(value).slice(0, 8) : '—')
    if (key.includes('amount')) return yen(Number(value))
    if (key === 'target_month') return String(value ?? '').slice(0, 7)
    return value === null || value === undefined || value === '' ? '—' : String(value)
  }
  return <><div className="page-heading"><div><div className="eyebrow">営業分析 <span>/</span> データ管理</div><h1>データ管理</h1><p>Supabaseのテーブルに対して、データの追加・編集・削除を行います。</p></div><button className="button button-outline" onClick={() => window.location.reload()}><RefreshCw size={15}/> 再読み込み</button></div><div className="entity-tabs">{(Object.keys(entityMeta) as Entity[]).map(key => <button key={key} className={`entity-tab ${entity === key ? 'active-entity' : ''}`} onClick={() => { setEntity(key); setEditing(null) }}>{entityMeta[key].label}<span>{data[key].length}</span></button>)}</div><section className="panel records-panel"><div className="toolbar"><div className="searchbox"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="表示データを検索" aria-label="表示データを検索"/></div><span className="result-count">{visible.length} 件</span><button className="button button-primary" onClick={() => beginEdit()}><Plus size={15}/> 新規追加</button></div><div className="table-scroll"><table><thead><tr>{meta.columns.filter(column => !['id', 'created_at', 'updated_at'].includes(column)).map(column => <th key={column}>{columnLabels[column] ?? column}</th>)}<th>操作</th></tr></thead><tbody>{visible.map(row => <tr key={String(row.id)}>{meta.columns.filter(column => !['id', 'created_at', 'updated_at'].includes(column)).map(column => <td key={column} className={column === 'name' ? 'table-strong' : ''}>{display(row, column)}</td>)}<td><div className="row-actions"><button className="icon-button" aria-label="編集" onClick={() => beginEdit(row)}><Pencil size={15}/></button><button className="icon-button delete-action" aria-label="削除" onClick={() => { if (window.confirm('このデータを削除しますか？')) void onDelete(entity, String(row.id)) }}><Trash2 size={15}/></button></div></td></tr>)}</tbody></table>{visible.length === 0 && <div className="empty-state">データがありません。新規追加から登録してください。</div>}</div></section>{editing && <div className="modal-scrim" role="presentation"><form className="crud-modal" onSubmit={save}><div className="modal-heading"><div><h2>{editing._id ? 'データを編集' : `${meta.label}を新規追加`}</h2><p>{meta.table} に保存します</p></div><button type="button" className="icon-button" aria-label="閉じる" onClick={() => setEditing(null)}><X size={18}/></button></div><div className="crud-fields">{fields[entity].map(field => <label className="form-field" key={field.key}><span>{field.label}{field.required && <b className="required">*</b>}</span>{field.type === 'department' ? <select required={field.required} value={String(editing[field.key] ?? '')} onChange={event => changeField(field.key, event.target.value)}><option value="">選択してください</option>{data.departments.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select> : field.type === 'user' ? <select required={field.required} value={String(editing[field.key] ?? '')} onChange={event => changeField(field.key, event.target.value)}><option value="">未選択</option>{data.users.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select> : <input required={field.required} type={field.type ?? 'text'} min={field.type === 'number' ? 0 : undefined} value={field.type === 'month' ? String(editing[field.key] ?? '').slice(0, 7) : String(editing[field.key] ?? '')} onChange={event => changeField(field.key, event.target.value)}/>}</label>)}</div><div className="form-actions"><button type="button" className="button button-outline" onClick={() => setEditing(null)}>キャンセル</button><button className="button button-primary" disabled={busy}><Check size={15}/> 保存</button></div></form></div>}</>
}

export default function SalesCompareApp() {
  const [page, setPage] = useState('dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [entity, setEntity] = useState<Entity>('sales')
  const [data, setData] = useState<DataState>(emptyData)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const supabase = useMemo(() => getSupabaseClient(), [])
  const loadData = useCallback(async () => {
    if (!supabase) { setError('SupabaseのURLまたはAnon Keyがブラウザーに設定されていません。Vercel Preview/Productionの環境変数を確認してください。'); setLoading(false); return }
    setLoading(true)
    const [departments, users, sales, targets] = await Promise.all([
      supabase.from('departments').select('id,name,created_at').order('name'),
      supabase.from('users').select('id,name,email,department_id,role,created_at').order('name'),
      supabase.from('sales_records').select('id,target_month,user_id,department_id,sales_amount,approach_count,meeting_count,deal_count,created_at,updated_at').order('target_month', { ascending: false }),
      supabase.from('sales_targets').select('id,target_month,user_id,department_id,target_sales_amount,target_deal_count,created_at').order('target_month', { ascending: false }),
    ])
    const firstError = departments.error ?? users.error ?? sales.error ?? targets.error
    if (firstError) setError(`${firstError.message}（匿名アクセス用のSupabase権限/RLSポリシーを確認してください）`)
    else { setError(''); setData({ departments: departments.data ?? [], users: users.data ?? [], sales: sales.data ?? [], targets: targets.data ?? [] }) }
    setLoading(false)
  }, [supabase])
  useEffect(() => { void loadData() }, [loadData])
  const saveRow = async (entityType: Entity, values: Record<string, unknown>, id?: string) => {
    if (!supabase) return
    setBusy(true); setError('')
    const table = entityMeta[entityType].table
    const payload = { ...values, ...(entityType === 'sales' ? { updated_at: new Date().toISOString() } : {}) }
    const result = id ? await supabase.from(table).update(payload).eq('id', id) : await supabase.from(table).insert(payload)
    if (result.error) setError(`${result.error.message}（${table} のINSERT/UPDATE権限とRLSポリシーを確認してください）`)
    else await loadData()
    setBusy(false)
  }
  const deleteRow = async (entityType: Entity, id: string) => {
    if (!supabase) return
    setBusy(true); setError('')
    const result = await supabase.from(entityMeta[entityType].table).delete().eq('id', id)
    if (result.error) setError(`${result.error.message}（${entityMeta[entityType].table} のDELETE権限とRLSポリシーを確認してください）`)
    else await loadData()
    setBusy(false)
  }
  const label = navItems.find(item => item.id === page)?.label ?? 'ダッシュボード'
  const showCrud = page === 'sales' || page === 'targets' || page === 'members'
  useEffect(() => { if (page === 'targets') setEntity('targets'); else if (page === 'members') setEntity('departments'); else if (page === 'sales') setEntity('sales') }, [page])
  return <div className="app-shell"><Sidebar page={page} setPage={setPage} open={mobileOpen} close={() => setMobileOpen(false)}/><main className="main-area"><header className="topbar"><button className="mobile-menu" onClick={() => setMobileOpen(true)} aria-label="メニュー"><Users size={19}/></button><div className="topbar-crumb">営業分析 <ChevronRight size={14}/><b>{label}</b></div><div className="topbar-right"><button className="icon-button notification" aria-label="通知"><Bell size={18}/></button><span className="topbar-divider"/><div className="topbar-user"><span className="avatar small-avatar">DB</span><span>匿名アクセス</span></div></div></header><div className="content-area">{error && <div className="db-alert" role="alert"><AlertCircle size={17}/><span>{error}</span><button aria-label="閉じる" onClick={() => setError('')}><X size={15}/></button></div>}{loading ? <section className="panel loading-panel"><RefreshCw size={18}/> Supabaseからデータを読み込んでいます…</section> : page === 'dashboard' ? <Dashboard data={data} setPage={setPage}/> : showCrud ? <CrudManager entity={entity} setEntity={setEntity} data={data} onSave={saveRow} onDelete={deleteRow} busy={busy}/> : <ComparePage data={data}/>}<footer className="page-footer"><span>© 2026 Sales Compare</span><span><span className="footer-status"/> Supabase · {supabase ? '接続済み' : '設定不足'}</span></footer></div></main></div>
}

function ComparePage({ data }: { data: DataState }) {
  const year = new Date().getFullYear()
  const chartData = Array.from({ length: 12 }, (_, index) => {
    const month = String(index + 1).padStart(2, '0')
    const sumFor = (wantedYear: number) => data.sales.filter(row => row.target_month.slice(0, 4) === String(wantedYear) && row.target_month.slice(5, 7) === month).reduce((sum, row) => sum + Number(row.sales_amount), 0) / 10000
    return { month: `${index + 1}月`, current: sumFor(year), prev: sumFor(year - 1) }
  })
  return <><div className="page-heading"><div><div className="eyebrow">営業分析 <span>/</span> 前年比較</div><h1>前年比較</h1><p>Supabaseに登録されたデータを月別に前年と比較します。</p></div></div><section className="panel chart-panel"><div className="panel-header"><div><h2>売上比較</h2><p>{year - 1}年と{year}年（単位：万円）</p></div><div className="legend"><span><i className="legend-prev"/>前年</span><span><i className="legend-current"/>今年</span></div></div><SalesChart data={chartData}/></section><section className="panel department-panel"><div className="panel-header"><div><h2>月別比較結果</h2><p>対象年の実績データ</p></div></div><div className="table-scroll"><table><thead><tr><th>対象月</th><th>前年実績</th><th>今年実績</th><th>増減額</th><th>前年比</th></tr></thead><tbody>{chartData.map(row => { const diff = row.current - row.prev; return <tr key={row.month}><td>{row.month}</td><td>{yen(row.prev * 10000)}</td><td className="table-strong">{yen(row.current * 10000)}</td><td className={diff >= 0 ? 'positive' : 'negative'}>{diff >= 0 ? '+' : ''}{yen(diff * 10000)}</td><td>{row.prev ? percent(row.current / row.prev * 100) : '比較不可'}</td></tr> })}</tbody></table></div></section></>
}
