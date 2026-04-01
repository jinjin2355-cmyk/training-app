import Head from 'next/head'
import { useState, useEffect, useCallback } from 'react'

// ─── STORAGE HELPERS ───
const S = {
  get: <T,>(k: string, def: T): T => {
    if (typeof window === 'undefined') return def
    try {
      const v = localStorage.getItem(k)
      return v !== null ? JSON.parse(v) : def
    } catch { return def }
  },
  set: (k: string, v: unknown) => {
    if (typeof window === 'undefined') return
    try { localStorage.setItem(k, JSON.stringify(v)) } catch { }
  }
}

const TODAY_KEY = new Date().toISOString().slice(0, 10)

// ─── TYPES ───
type PageType = 'cal' | 'workout' | 'nutrition' | 'rules'
type WorkoutTab = 'push' | 'pull' | 'legs'
type NutritionTab = 'work' | 'train' | 'rest'

// ─── CALENDAR DATA ───
const calDays = [
  { date: '4-1', num: 1, type: 'rest', badge: '未', badgeClass: 'cb-rest', dayClass: 'rest-d', offset: 2 },
  { date: '4-2', num: 2, type: 'work' },
  { date: '4-3', num: 3, type: 'work' },
  { date: '4-4', num: 4, type: 'push', badge: 'Push', badgeClass: 'cb-push', dayClass: 'train-push' },
  { date: '4-5', num: 5, type: 'work' },
  { date: '4-6', num: 6, type: 'pull', badge: 'Pull', badgeClass: 'cb-pull', dayClass: 'train-pull' },
  { date: '4-7', num: 7, type: 'legs', badge: 'Legs', badgeClass: 'cb-legs', dayClass: 'train-legs' },
  { date: '4-8', num: 8, type: 'work' },
  { date: '4-9', num: 9, type: 'work' },
  { date: '4-10', num: 10, type: 'work' },
  { date: '4-11', num: 11, type: 'push', badge: 'Push', badgeClass: 'cb-push', dayClass: 'train-push' },
  { date: '4-12', num: 12, type: 'work' },
  { date: '4-13', num: 13, type: 'pull', badge: 'Pull', badgeClass: 'cb-pull', dayClass: 'train-pull' },
  { date: '4-14', num: 14, type: 'work' },
  { date: '4-15', num: 15, type: 'legs', badge: 'Legs', badgeClass: 'cb-legs', dayClass: 'train-legs' },
  { date: '4-16', num: 16, type: 'work' },
  { date: '4-17', num: 17, type: 'work' },
  { date: '4-18', num: 18, type: 'push', badge: 'Push', badgeClass: 'cb-push', dayClass: 'train-push' },
  { date: '4-19', num: 19, type: 'rest', badge: '回復', badgeClass: 'cb-rest', dayClass: 'rest-d' },
  { date: '4-20', num: 20, type: 'work' },
  { date: '4-21', num: 21, type: 'work' },
  { date: '4-22', num: 22, type: 'work' },
  { date: '4-23', num: 23, type: 'pull', badge: 'Pull', badgeClass: 'cb-pull', dayClass: 'train-pull' },
  { date: '4-24', num: 24, type: 'work' },
  { date: '4-25', num: 25, type: 'work' },
  { date: '4-26', num: 26, type: 'legs', badge: 'Legs', badgeClass: 'cb-legs', dayClass: 'train-legs' },
  { date: '4-27', num: 27, type: 'push', badge: 'Push', badgeClass: 'cb-push', dayClass: 'train-push' },
  { date: '4-28', num: 28, type: 'work' },
  { date: '4-29', num: 29, type: 'work' },
  { date: '4-30', num: 30, type: 'work' },
]

// ─── EXERCISE DATA ───
const pushExercises = [
  { id: 'bp', name: 'ベンチプレス', detail: '27.5〜30kg × 6〜8rep × 4セット', note: '2回連続達成で次回+2.5kg', sets: 4, placeholder: '27.5', step: '2.5' },
  { id: 'incline', name: 'インクライン DBプレス', detail: '各12〜14kg × 10rep × 3セット', note: '上部胸を補う', sets: 3, placeholder: '12', step: '2' },
  { id: 'fly', name: 'ケーブルフライ / PECデック', detail: '軽め × 12〜15rep × 3セット', note: '収縮を意識', sets: 3 },
  { id: 'spress', name: 'DBショルダープレス', detail: '各12〜14kg × 10rep × 3セット', note: '前・側頭部', sets: 3, placeholder: '12', step: '2' },
  { id: 'side', name: 'サイドレイズ', detail: '各6〜8kg × 12〜15rep × 4セット', note: '4kg→増量。肘を軽く曲げて', sets: 4, placeholder: '6', step: '1' },
  { id: 'tri-pd', name: 'ケーブル トライセップスPD', detail: '中重量 × 12rep × 3セット', note: '肘を固定', sets: 3 },
  { id: 'skull', name: 'スカルクラッシャー', detail: '12〜14kg × 10rep × 3セット', note: '10kg→増量', sets: 3, placeholder: '12', step: '2' },
]

const pullExercises = [
  { id: 'lat', name: 'ラットプルダウン', detail: '37〜42kg × 8〜10rep × 4セット', note: '30kg→段階的に増量', sets: 4, placeholder: '37', step: '5' },
  { id: 'row', name: 'シーテッドロウ', detail: '45〜55kg × 10rep × 3セット', note: '厚みを作る', sets: 3, placeholder: '45', step: '5' },
  { id: 'db-row', name: 'ワンハンド DBロウ', detail: '各20〜25kg × 10rep × 3セット', note: '片側ずつ丁寧に', sets: 3, placeholder: '20', step: '2.5' },
  { id: 'face', name: 'フェイスプル', detail: '軽め × 15rep × 3セット', note: '肩のインナーマッスル', sets: 3 },
  { id: 'curl', name: 'DBカール', detail: '各12〜14kg × 10rep × 3セット', note: 'ピーク収縮', sets: 3, placeholder: '12', step: '2' },
  { id: 'hammer', name: 'ハンマーカール', detail: '各12〜14kg × 12rep × 2セット', note: '上腕筋・腕橈骨筋', sets: 2 },
]

const legsExercises = [
  { id: 'squat', name: 'スクワット', detail: '40〜50kg × 8〜10rep × 4セット', note: '膝がつま先より出ない', sets: 4, placeholder: '40', step: '5' },
  { id: 'press', name: 'レッグプレス', detail: '80〜100kg × 10rep × 3セット', note: '大腿四頭筋メイン', sets: 3, placeholder: '80', step: '10' },
  { id: 'rdl', name: 'ルーマニアン DL', detail: '50〜60kg × 8〜10rep × 3セット', note: 'ハム・臀部。背中は丸めない', sets: 3, placeholder: '50', step: '5' },
  { id: 'legcurl', name: 'レッグカール（マシン）', detail: '中重量 × 12rep × 3セット', note: 'ハムのみ', sets: 3 },
  { id: 'legext', name: 'レッグエクステンション', detail: '中重量 × 15rep × 3セット', note: '大腿四頭筋', sets: 3 },
  { id: 'calf', name: 'カーフレイズ', detail: '自重+荷重 × 15〜20rep × 3セット', note: 'ふくらはぎ', sets: 3 },
  { id: 'plank', name: 'プランク', detail: '60秒 × 3セット', note: '体幹安定', sets: 3 },
]

// ─── RULE DATA ───
const rules = [
  { title: '🥤 朝プロテイン＋クレアチン', desc: '起床直後。前夜にシェイカー準備済みなら90秒で完了。' },
  { title: '🌛 就寝前プロテイン', desc: '寝る30分前。カゼイン推奨。1日2杯が最低ライン。' },
  { title: '🍱 昼は炊き込みご飯持参（仕事日）', desc: '外食に逃げると管理が崩れる。前日夜に冷蔵移動。' },
  { title: '🥚 ゆで卵は週頭に8個茹でる', desc: '準備がすべて。茹でてあれば迷わず食べられる。' },
  { title: '🌰 ナッツは1袋固定', desc: '2袋は食べない。脂質が跳ね上がる。' },
  { title: '⚡ トレ直後30分以内にプロテイン＋バナナ（トレ日）', desc: 'バナナはジムバッグに前入れ。この枠は絶対に外さない。' },
  { title: '📝 トレ記録を残す', desc: '重量・rep数を必ず記録。記録なき成長はない。' },
]

// ─── EXERCISE ITEM COMPONENT ───
interface ExerciseDef {
  id: string
  name: string
  detail: string
  note: string
  sets: number
  placeholder?: string
  step?: string
}

function ExerciseItem({ ex }: { ex: ExerciseDef }) {
  const [doneSets, setDoneSets] = useState<boolean[]>(Array(ex.sets).fill(false))
  const [weightVal, setWeightVal] = useState('')
  const [placeholder, setPlaceholder] = useState(ex.placeholder || '')
  const [saveLabel, setSaveLabel] = useState('保存')
  const [saveLabelColor, setSaveLabelColor] = useState('')

  useEffect(() => {
    const weights = S.get<Record<string, { date: string; kg: number }[]>>('weights', {})
    if (weights[ex.id] && weights[ex.id].length > 0) {
      setPlaceholder(weights[ex.id][0].kg + ' (前回)')
    }
  }, [ex.id])

  const allDone = doneSets.every(Boolean)

  const toggleSet = (i: number) => {
    setDoneSets(prev => {
      const next = [...prev]
      next[i] = !next[i]
      return next
    })
  }

  const saveWeight = () => {
    if (!weightVal) return
    const weights = S.get<Record<string, { date: string; kg: number }[]>>('weights', {})
    if (!weights[ex.id]) weights[ex.id] = []
    weights[ex.id].unshift({ date: TODAY_KEY, kg: parseFloat(weightVal) })
    if (weights[ex.id].length > 30) weights[ex.id] = weights[ex.id].slice(0, 30)
    S.set('weights', weights)
    setSaveLabel('✓')
    setSaveLabelColor('var(--green)')
    if (weights[ex.id].length > 1) {
      setPlaceholder(weights[ex.id][1].kg + ' (前回)')
    }
    setTimeout(() => {
      setSaveLabel('保存')
      setSaveLabelColor('')
    }, 1500)
  }

  return (
    <div className="exercise-item">
      <div className="ex-header">
        <div className="ex-name">{ex.name}</div>
        <div className={`ex-complete-badge${allDone ? ' show' : ''}`}>完了</div>
      </div>
      <div className="ex-detail">{ex.detail}</div>
      <div className="ex-note">{ex.note}</div>
      <div className="set-tracker">
        {doneSets.map((done, i) => (
          <button
            key={i}
            className={`set-btn${done ? ' done' : ''}`}
            onClick={() => toggleSet(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      {ex.placeholder !== undefined && (
        <div className="weight-input-wrap">
          <label>記録重量</label>
          <input
            className="weight-input"
            type="number"
            value={weightVal}
            placeholder={placeholder}
            step={ex.step || '1'}
            onChange={e => setWeightVal(e.target.value)}
          />
          <span className="weight-unit">kg</span>
          <button
            className="weight-save-btn"
            onClick={saveWeight}
            style={{ color: saveLabelColor, borderColor: saveLabelColor || '' }}
          >
            {saveLabel}
          </button>
        </div>
      )}
    </div>
  )
}

// ─── MAIN COMPONENT ───
export default function Home() {
  const [page, setPage] = useState<PageType>('cal')
  const [workoutTab, setWorkoutTab] = useState<WorkoutTab>('push')
  const [nutritionTab, setNutritionTab] = useState<NutritionTab>('work')
  const [calDone, setCalDone] = useState<string[]>([])
  const [ruleChecked, setRuleChecked] = useState<boolean[]>(Array(7).fill(false))
  const [showInstall, setShowInstall] = useState(false)
  const [todayInfo, setTodayInfo] = useState<{ title: string; desc: string } | null>(null)
  const [streakData, setStreakData] = useState<{ count: number; isToday: boolean }[]>([])

  // ─── INIT ───
  useEffect(() => {
    // Calendar
    const saved = S.get<string[]>('calDone', [])
    setCalDone(saved)

    // Rules
    const savedRules = S.get<boolean[]>('rules-' + TODAY_KEY, Array(7).fill(false))
    setRuleChecked(savedRules)

    // Install banner
    const dismissed = S.get<boolean>('installDismissed', false)
    const isStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone ?? false
    setShowInstall(!dismissed && !isStandalone)

    // Today banner
    const today = new Date()
    const m = today.getMonth() + 1
    const d = today.getDate()
    const key = m + '-' + d
    const day = calDays.find(x => x.date === key)
    if (day && day.type && day.type !== 'work') {
      const labels: Record<string, string> = { push: 'Push Day 💥', pull: 'Pull Day 🔷', legs: 'Legs Day 🌿', rest: '回復日 🌿' }
      const descs: Record<string, string> = {
        push: '胸・肩・三頭。バナナをジムバッグにIN。',
        pull: '背中・二頭。ラットPD目標: 37〜42kg。',
        legs: '脚・体幹。スクワットから入ること。',
        rest: '今日はしっかり回復。クレアチンは忘れずに。',
      }
      setTodayInfo({ title: '今日は' + (labels[day.type] || '—'), desc: descs[day.type] || '' })
    }

    // Streak
    buildStreak()
  }, [])

  const buildStreak = useCallback(() => {
    const data = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = d.toISOString().slice(0, 10)
      const r = S.get<boolean[]>('rules-' + key, Array(7).fill(false))
      data.push({ count: r.filter(Boolean).length, isToday: i === 0 })
    }
    setStreakData(data)
  }, [])

  const toggleCalDay = (date: string) => {
    setCalDone(prev => {
      const next = prev.includes(date) ? prev.filter(d => d !== date) : [...prev, date]
      S.set('calDone', next)
      return next
    })
  }

  const toggleRule = (idx: number) => {
    setRuleChecked(prev => {
      const next = [...prev]
      next[idx] = !next[idx]
      S.set('rules-' + TODAY_KEY, next)
      buildStreak()
      return next
    })
  }

  // ─── STATS ───
  const trainDays = calDays.filter(d => d.type === 'push' || d.type === 'pull' || d.type === 'legs')
  const doneCount = calDone.filter(d => {
    const day = calDays.find(x => x.date === d)
    return day && day.type !== 'rest' && day.type !== 'work'
  }).length
  const rate = trainDays.length > 0 ? Math.round(doneCount / trainDays.length * 100) : 0

  // ─── KPI ───
  const ruleCount = ruleChecked.filter(Boolean).length
  const kpiPct = Math.round(ruleCount / 7 * 100)
  const circumference = 175.9
  const kpiOffset = circumference - (kpiPct / 100) * circumference
  const kpiColor = kpiPct >= 90 ? 'var(--green)' : kpiPct >= 60 ? 'var(--pull)' : 'var(--push)'

  // ─── TODAY highlight ───
  const today = new Date()
  const todayDate = `${today.getMonth() + 1}-${today.getDate()}`

  // ─── CALENDAR GRID ───
  const firstOffset = calDays[0]?.offset ?? 2

  return (
    <>
      <Head>
        <title>トレーニング手帳</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
      </Head>

      {/* ===== PAGE: カレンダー ===== */}
      <div className={`page${page === 'cal' ? ' active' : ''}`}>
        <div className="page-header">
          <div className="page-title display">4月</div>
          <div className="page-sub">青=トレ日 / グレー=仕事日</div>
        </div>

        {showInstall && (
          <div className="install-banner">
            <div className="install-icon">📲</div>
            <div>
              <strong>ホーム画面に追加できます</strong>
              Safari → 共有ボタン →「ホーム画面に追加」
            </div>
            <button className="install-close" onClick={() => {
              setShowInstall(false)
              S.set('installDismissed', true)
            }}>✕</button>
          </div>
        )}

        {todayInfo && (
          <div className="today-banner">
            <strong>{todayInfo.title}</strong>
            <span>{todayInfo.desc}</span>
          </div>
        )}

        <div className="stats-row">
          <div className="stat-cell">
            <div className="stat-val">{trainDays.length}</div>
            <div className="stat-label">トレ予定</div>
          </div>
          <div className="stat-cell">
            <div className="stat-val" id="stat-done">{doneCount}</div>
            <div className="stat-label">完了済み</div>
          </div>
          <div className="stat-cell">
            <div className="stat-val" id="stat-rate">{rate}%</div>
            <div className="stat-label">達成率</div>
          </div>
        </div>

        <div className="card">
          <div className="cal-grid">
            {['月','火','水','木','金','土','日'].map(h => (
              <div key={h} className="cal-head">{h}</div>
            ))}
            {/* Offset empty cells */}
            {Array(firstOffset).fill(null).map((_, i) => <div key={'off-' + i} />)}
            {calDays.map(day => {
              const isWork = day.type === 'work'
              const isToday = day.date === todayDate
              const isDone = calDone.includes(day.date)
              let cls = 'cal-day'
              if (isWork) cls += ' work'
              else if (day.dayClass) cls += ' ' + day.dayClass
              if (isToday && !isWork) cls += ' today'
              if (isDone) cls += ' completed'

              return (
                <div
                  key={day.date}
                  className={cls}
                  onClick={() => !isWork && day.badge && toggleCalDay(day.date)}
                >
                  <div className="cal-num">{day.num}</div>
                  {day.badge ? (
                    <div className={`cal-badge ${day.badgeClass}`}>{day.badge}</div>
                  ) : isWork ? (
                    <span style={{ fontSize: '8px', color: 'var(--text3)' }}>仕事</span>
                  ) : null}
                </div>
              )
            })}
            {/* Trailing empty cells to complete grid */}
            {Array(3).fill(null).map((_, i) => <div key={'trail-' + i} />)}
          </div>
        </div>
      </div>

      {/* ===== PAGE: メニュー ===== */}
      <div className={`page${page === 'workout' ? ' active' : ''}`}>
        <div className="page-header">
          <div className="page-title display">メニュー</div>
          <div className="page-sub">セットをタップして完了記録</div>
        </div>

        <div className="chip-row">
          {(['push', 'pull', 'legs'] as WorkoutTab[]).map(tab => (
            <div
              key={tab}
              className={`chip${workoutTab === tab ? ' active-' + tab : ''}`}
              onClick={() => setWorkoutTab(tab)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </div>
          ))}
        </div>

        {workoutTab === 'push' && (
          <div>
            <div className="type-tag tt-push">💥 Push — 胸・肩・三頭</div>
            <div className="card"><div className="card-inner">
              {pushExercises.map(ex => <ExerciseItem key={ex.id} ex={ex} />)}
            </div></div>
          </div>
        )}
        {workoutTab === 'pull' && (
          <div>
            <div className="type-tag tt-pull">🔷 Pull — 背中・二頭</div>
            <div className="card"><div className="card-inner">
              {pullExercises.map(ex => <ExerciseItem key={ex.id} ex={ex} />)}
            </div></div>
          </div>
        )}
        {workoutTab === 'legs' && (
          <div>
            <div className="type-tag tt-legs">🌿 Legs — 脚・体幹</div>
            <div className="card"><div className="card-inner">
              {legsExercises.map(ex => <ExerciseItem key={ex.id} ex={ex} />)}
            </div></div>
          </div>
        )}
      </div>

      {/* ===== PAGE: 食事 ===== */}
      <div className={`page${page === 'nutrition' ? ' active' : ''}`}>
        <div className="page-header">
          <div className="page-title display">食事</div>
          <div className="page-sub">日のタイプを選択</div>
        </div>
        <div className="chip-row">
          <div className={`chip${nutritionTab === 'work' ? ' active-type' : ''}`} onClick={() => setNutritionTab('work')}>仕事日</div>
          <div className={`chip${nutritionTab === 'train' ? ' active-type' : ''}`} onClick={() => setNutritionTab('train')}>トレ日</div>
          <div className={`chip${nutritionTab === 'rest' ? ' active-type' : ''}`} onClick={() => setNutritionTab('rest')}>回復日</div>
        </div>

        {/* 仕事日 */}
        {nutritionTab === 'work' && (
          <div>
            <div className="macro-row">
              <div className="macro-cell"><div className="macro-val" style={{ color: 'var(--push)' }}>150g</div><div className="macro-label">P目標</div></div>
              <div className="macro-cell"><div className="macro-val" style={{ color: 'var(--pull)' }}>220g</div><div className="macro-label">C目標</div></div>
              <div className="macro-cell"><div className="macro-val" style={{ color: 'var(--legs)' }}>38g</div><div className="macro-label">F目標</div></div>
              <div className="macro-cell"><div className="macro-val">1,974</div><div className="macro-label">kcal</div></div>
            </div>
            <div className="card"><div className="card-inner">
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">🌅 起床直後</span><span className="meal-name">プロテイン＋クレアチン</span><span className="meal-kcal">140kcal</span></div>
                <div className="meal-items"><span className="supp-pill sp-p">🥤 ホエイ1杯 P:22g</span> <span className="supp-pill sp-c">🟢 クレアチン5g</span><br /><span className="alert-line">⚡ 前夜にシェイカー準備。これだけは必ず。</span></div>
              </div>
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">🍱 朝食（任意）</span><span className="meal-name">炊き込みご飯×1＋ゆで卵×2</span><span className="meal-kcal">500kcal</span></div>
                <div className="meal-items">玄米1合+ささみ+キノコ+干しエビ → P:27g / C:55g<br />ゆで卵×2 → P:12g<br /><span style={{ color: 'var(--text3)', fontSize: '11px' }}>時間なければスキップOK</span></div>
              </div>
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">🥗 昼（職場）</span><span className="meal-name">炊き込みご飯×1（持参）</span><span className="meal-kcal">350kcal</span></div>
                <div className="meal-items">P:27g / C:55g<br /><span style={{ color: 'var(--text3)', fontSize: '11px' }}>前日夜に冷蔵移動→保冷バッグ持参</span></div>
              </div>
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">🌰 間食</span><span className="meal-name">ミックスナッツ×1袋（固定）</span><span className="meal-kcal">144kcal</span></div>
                <div className="meal-items">P:5.2g / F:10.5g / C:7.1g — 2袋は食べない</div>
              </div>
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">🌙 夕食</span><span className="meal-name">炊き込みご飯×1＋野菜</span><span className="meal-kcal">400kcal</span></div>
                <div className="meal-items">P:27g / C:55g ＋ 冷凍ブロッコリー100g</div>
              </div>
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">🌛 就寝30分前</span><span className="meal-name">プロテイン1杯</span><span className="meal-kcal">140kcal</span></div>
                <div className="meal-items"><span className="supp-pill sp-p">🥤 カゼイン推奨 P:22g</span><br /><span className="alert-line">⚡ 睡眠中の筋分解を防ぐ。必ず飲む。</span></div>
              </div>
            </div></div>
          </div>
        )}

        {/* トレ日 */}
        {nutritionTab === 'train' && (
          <div>
            <div className="macro-row">
              <div className="macro-cell"><div className="macro-val" style={{ color: 'var(--push)' }}>175g</div><div className="macro-label">P目標</div></div>
              <div className="macro-cell"><div className="macro-val" style={{ color: 'var(--pull)' }}>260g</div><div className="macro-label">C目標</div></div>
              <div className="macro-cell"><div className="macro-val" style={{ color: 'var(--legs)' }}>49g</div><div className="macro-label">F目標</div></div>
              <div className="macro-cell"><div className="macro-val">2,184</div><div className="macro-label">kcal</div></div>
            </div>
            <div className="card"><div className="card-inner">
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">🌅 起床後</span><span className="meal-name">プロテイン＋クレアチン＋ゆで卵×2</span><span className="meal-kcal">290kcal</span></div>
                <div className="meal-items"><span className="supp-pill sp-p">🥤 ホエイ1杯 P:22g</span> <span className="supp-pill sp-c">🟢 クレアチン5g</span><br />ゆで卵×2 → P:12g / 150kcal</div>
              </div>
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">🍱 トレ前1.5〜2h</span><span className="meal-name">炊き込みご飯×1.5＋ゆで卵×1</span><span className="meal-kcal">600kcal</span></div>
                <div className="meal-items">P:47g / C:83g<br /><span style={{ color: 'var(--text3)', fontSize: '11px' }}>1時間前より近いと胃が重くなる</span></div>
              </div>
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">⚡ トレ直後30分</span><span className="meal-name">プロテイン＋バナナ1本</span><span className="meal-kcal">230kcal</span></div>
                <div className="meal-items"><span className="supp-pill sp-p">🥤 ホエイ1杯 P:22g</span><br />バナナ → C:25g / 90kcal<br /><span className="alert-line">⚡ 30分以内厳守。バナナはジムバッグに事前IN。</span></div>
              </div>
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">🌰 間食</span><span className="meal-name">ミックスナッツ×1袋</span><span className="meal-kcal">144kcal</span></div>
                <div className="meal-items">P:5.2g / F:10.5g / C:7.1g</div>
              </div>
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">🌙 夕食</span><span className="meal-name">炊き込みご飯×1＋ゆで卵×2＋野菜</span><span className="meal-kcal">580kcal</span></div>
                <div className="meal-items">P:43g / C:60g ＋ 冷凍ブロッコリー100g</div>
              </div>
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">🌛 就寝30分前</span><span className="meal-name">プロテイン1杯</span><span className="meal-kcal">140kcal</span></div>
                <div className="meal-items"><span className="supp-pill sp-p">🥤 カゼイン推奨 P:22g</span></div>
              </div>
            </div></div>
          </div>
        )}

        {/* 回復日 */}
        {nutritionTab === 'rest' && (
          <div>
            <div className="macro-row">
              <div className="macro-cell"><div className="macro-val" style={{ color: 'var(--push)' }}>140g</div><div className="macro-label">P目標</div></div>
              <div className="macro-cell"><div className="macro-val" style={{ color: 'var(--pull)' }}>180g</div><div className="macro-label">C目標</div></div>
              <div className="macro-cell"><div className="macro-val" style={{ color: 'var(--legs)' }}>36g</div><div className="macro-label">F目標</div></div>
              <div className="macro-cell"><div className="macro-val">1,850</div><div className="macro-label">kcal</div></div>
            </div>
            <div className="card"><div className="card-inner">
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">🌅 起床後</span><span className="meal-name">プロテイン＋クレアチン＋ゆで卵×2</span><span className="meal-kcal">290kcal</span></div>
                <div className="meal-items"><span className="supp-pill sp-p">🥤 ホエイ1杯 P:22g</span> <span className="supp-pill sp-c">🟢 クレアチン5g（非トレ日も毎日）</span></div>
              </div>
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">🍱 昼食</span><span className="meal-name">炊き込みご飯×1</span><span className="meal-kcal">350kcal</span></div>
                <div className="meal-items">P:27g / C:55g</div>
              </div>
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">🌰 間食</span><span className="meal-name">ミックスナッツ×1袋</span><span className="meal-kcal">144kcal</span></div>
                <div className="meal-items">P:5.2g / F:10.5g / C:7.1g</div>
              </div>
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">🌙 夕食</span><span className="meal-name">炊き込みご飯×1＋ゆで卵×2＋野菜</span><span className="meal-kcal">580kcal</span></div>
                <div className="meal-items">P:43g / C:60g<br /><span style={{ color: 'var(--text3)', fontSize: '11px' }}>回復日こそゆで卵を必ず追加</span></div>
              </div>
              <div className="meal-block">
                <div className="meal-header"><span className="meal-time">🌛 就寝30分前</span><span className="meal-name">プロテイン1杯</span><span className="meal-kcal">140kcal</span></div>
                <div className="meal-items"><span className="supp-pill sp-p">🥤 カゼイン推奨 P:22g</span></div>
              </div>
            </div></div>
          </div>
        )}
      </div>

      {/* ===== PAGE: ルール ===== */}
      <div className={`page${page === 'rules' ? ' active' : ''}`}>
        <div className="page-header">
          <div className="page-title display">死守ルール</div>
          <div className="page-sub">毎朝チェック。全部守れれば今日は合格。</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-ring-wrap">
            <svg width="64" height="64" viewBox="0 0 64 64">
              <circle className="kpi-ring-bg" cx="32" cy="32" r="28" />
              <circle
                className="kpi-ring-fg"
                cx="32" cy="32" r="28"
                stroke={kpiColor}
                strokeDasharray="175.9"
                strokeDashoffset={kpiOffset}
              />
            </svg>
            <div className="kpi-val">{kpiPct}%</div>
          </div>
          <div className="kpi-info">
            <div className="kpi-title">今日の遵守率</div>
            <div className="kpi-sub">{ruleCount} / 7 達成</div>
            <div className="kpi-detail">目標：90%以上（7項目中7個）</div>
          </div>
        </div>

        <div className="streak-section">
          <div className="streak-label">直近7日間</div>
          <div className="streak-bar">
            {streakData.map((d, i) => (
              <div
                key={i}
                className={`streak-dot${d.count >= 6 ? ' done' : ''}${d.isToday ? ' today-dot' : ''}`}
              >
                {d.count >= 6 ? '✓' : d.count || ''}
              </div>
            ))}
          </div>
        </div>

        <div className="card"><div className="card-inner">
          {rules.map((rule, idx) => (
            <div key={idx} className={`rule-item${ruleChecked[idx] ? ' checked-item' : ''}`}>
              <div
                className={`rule-check${ruleChecked[idx] ? ' checked' : ''}`}
                onClick={() => toggleRule(idx)}
              >
                {ruleChecked[idx] ? '✓' : ''}
              </div>
              <div className="rule-text">
                <div className="rule-title">{rule.title}</div>
                <div className="rule-desc">{rule.desc}</div>
              </div>
            </div>
          ))}
        </div></div>

        <div className="card"><div className="card-inner">
          <div className="card-title">3ヶ月マイルストーン</div>
          <table className="milestone-table">
            <thead><tr><th>種目</th><th>現在</th><th>3ヶ月後目標</th></tr></thead>
            <tbody>
              <tr><td>ベンチプレス</td><td className="cur-val">20kg</td><td className="goal-val">55〜60kg</td></tr>
              <tr><td>ラットPD</td><td className="cur-val">30kg</td><td className="goal-val">50〜55kg</td></tr>
              <tr><td>サイドレイズ</td><td className="cur-val">4kg</td><td className="goal-val">8〜10kg</td></tr>
              <tr><td>体重</td><td className="cur-val">58kg</td><td className="goal-val">61〜63kg</td></tr>
            </tbody>
          </table>
        </div></div>
      </div>

      {/* ===== BOTTOM NAV ===== */}
      <nav className="bottom-nav">
        {([
          { id: 'cal', icon: '📅', label: 'カレンダー' },
          { id: 'workout', icon: '💪', label: 'メニュー' },
          { id: 'nutrition', icon: '🍱', label: '食事' },
          { id: 'rules', icon: '✅', label: 'ルール' },
        ] as { id: PageType; icon: string; label: string }[]).map(nav => (
          <button
            key={nav.id}
            className={`nav-btn${page === nav.id ? ' active' : ''}`}
            onClick={() => { setPage(nav.id); window.scrollTo(0, 0) }}
          >
            <span className="nav-icon">{nav.icon}</span>
            {nav.label}
          </button>
        ))}
      </nav>
    </>
  )
}
