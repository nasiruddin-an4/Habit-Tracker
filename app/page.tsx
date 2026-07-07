'use client';

import { useState, useEffect, useMemo } from 'react';

const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const defaultHabits = [
  { id: 'h1', name: "Wake up at 06:00", emoji: "⏰" },
  { id: 'h2', name: "Meditation", emoji: "🧘" },
  { id: 'h3', name: "GYM", emoji: "🏋️" },
  { id: 'h4', name: "Cold shower", emoji: "🚿" },
  { id: 'h5', name: "Work", emoji: "💼" },
  { id: 'h6', name: "Read 10 pages", emoji: "📖" },
  { id: 'h7', name: "No sugar", emoji: "🍬" },
  { id: 'h8', name: "No alcohol", emoji: "🚫" },
  { id: 'h9', name: "Planning", emoji: "🗒️" },
  { id: 'h10', name: "Sleep before 23:00", emoji: "😴" }
];

function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function uid() {
  return 'h' + Math.random().toString(36).slice(2, 9);
}

export default function Home() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth());
  const [habits, setHabits] = useState(defaultHabits);
  const [checks, setChecks] = useState<Record<string, boolean[]>>({});
  const [mood, setMood] = useState<(number | null)[]>([]);
  const [motivation, setMotivation] = useState<(number | null)[]>([]);

  const [newHabitName, setNewHabitName] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const dim = daysInMonth(year, month);
  const monthKey = `${year}-${month}`;

  // Fetch Data
  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/habits`);
        const result = await res.json();
        if (result.success && result.data && result.data.length > 0) {
          setHabits(result.data);
        }
      } catch (e) { console.error('Failed to load habits', e); }

      try {
        const checksRes = await fetch(`/api/checks/${monthKey}`);
        const checksData = await checksRes.json();
        if (checksData.success && checksData.data) {
          setChecks(checksData.data);
        } else {
          setChecks({});
        }

        const moodRes = await fetch(`/api/data/mood:${monthKey}`);
        const moodData = await moodRes.json();
        if (moodData.success && moodData.value) {
          const parsed = JSON.parse(moodData.value);
          setMood(parsed.mood || []);
          setMotivation(parsed.motivation || []);
        } else {
          setMood([]);
          setMotivation([]);
        }
      } catch (e) { console.error('Failed to load month data', e); }

      setIsLoading(false);
    }
    loadData();
  }, [monthKey]);

  // Ensure checks/mood length matches dim
  useEffect(() => {
    if (isLoading) return;

    setChecks(prev => {
      let changed = false;
      const next = { ...prev };
      habits.forEach(h => {
        if (!next[h.id]) {
          next[h.id] = new Array(dim).fill(false);
          changed = true;
        } else if (next[h.id].length < dim) {
          next[h.id] = next[h.id].concat(new Array(dim - next[h.id].length).fill(false));
          changed = true;
        }
      });
      return changed ? next : prev;
    });

    setMood(prev => {
      if (prev.length < dim) return prev.concat(new Array(dim - prev.length).fill(null));
      return prev;
    });

    setMotivation(prev => {
      if (prev.length < dim) return prev.concat(new Array(dim - prev.length).fill(null));
      return prev;
    });
  }, [dim, habits, isLoading]);

  // Save helpers
  const saveHabits = async (newHabits: any[]) => {
    setHabits(newHabits);
    // Sync each new habit individually or bulk (here we just create the newly added one)
    // Actually, the new API has POST /api/habits to create a single habit, but we might have deleted some.
    // For simplicity of keeping the same structure, let's keep using the old API if we want bulk save, 
    // OR we change addHabit / removeHabit to make the specific REST calls.
  };
  const saveChecks = async (newChecks: any) => {
    setChecks(newChecks);
    await fetch(`/api/checks/${monthKey}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ checks: newChecks }) });
  };
  const saveMoods = async (newMood: any[], newMot: any[]) => {
    setMood(newMood);
    setMotivation(newMot);
    await fetch(`/api/data/mood:${monthKey}`, { method: 'POST', body: JSON.stringify({ value: JSON.stringify({ mood: newMood, motivation: newMot }) }) });
  };

  const addHabit = async () => {
    const val = newHabitName.trim();
    if (!val) return;
    const h = { id: uid(), name: val, emoji: '' };
    const nextHabits = [...habits, h];
    const nextChecks = { ...checks, [h.id]: new Array(dim).fill(false) };
    setHabits(nextHabits);
    saveChecks(nextChecks);
    setNewHabitName('');
    
    // REST API call to add habit
    await fetch('/api/habits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(h)
    });
  };

  const removeHabit = async (id: string) => {
    const nextHabits = habits.filter(h => h.id !== id);
    const nextChecks = { ...checks };
    delete nextChecks[id];
    setHabits(nextHabits);
    saveChecks(nextChecks);

    // REST API call to delete habit
    await fetch(`/api/habits/${id}`, { method: 'DELETE' });
  };

  const toggleCheck = (hId: string, dayIdx: number) => {
    const nextChecks = { ...checks };
    nextChecks[hId] = [...(nextChecks[hId] || [])];
    nextChecks[hId][dayIdx] = !nextChecks[hId][dayIdx];
    saveChecks(nextChecks);
  };

  // Stats Calculations
  const dailyStats = useMemo(() => {
    const total = habits.length || 1;
    return Array.from({ length: dim }).map((_, d) => {
      let count = 0;
      habits.forEach(h => { if (checks[h.id]?.[d]) count++; });
      return Math.round((count / total) * 100);
    });
  }, [dim, habits, checks]);

  const weeklyStats = useMemo(() => {
    const numWeeks = Math.ceil(dim / 7);
    const total = habits.length || 1;
    return Array.from({ length: numWeeks }).map((_, w) => {
      const start = w * 7;
      const end = Math.min(start + 7, dim);
      let sum = 0, cnt = 0;
      for (let d = start; d < end; d++) {
        let count = 0;
        habits.forEach(h => { if (checks[h.id]?.[d]) count++; });
        sum += (count / total) * 100;
        cnt++;
      }
      return cnt ? Math.round(sum / cnt) : 0;
    });
  }, [dim, habits, checks]);

  const overallStats = useMemo(() => {
    const goal = habits.length * dim;
    let done = 0;
    habits.forEach(h => { checks[h.id]?.forEach(v => { if (v) done++; }); });
    const left = goal - done;
    const pct = goal ? Math.round((done / goal) * 100) : 0;
    return { goal, done, left, pct };
  }, [habits, dim, checks]);

  const analysisStats = useMemo(() => {
    return habits.map(h => {
      const actual = checks[h.id]?.filter(Boolean).length || 0;
      const goal = dim;
      const left = goal - actual;
      const pct = goal ? Math.round((actual / goal) * 100) : 0;
      return { ...h, actual, goal, left, pct };
    });
  }, [habits, dim, checks]);

  const topHabits = [...analysisStats].sort((a, b) => b.actual - a.actual).slice(0, 10);

  const autoMentalValue = (day: number) => {
    const pct = dailyStats[day] || 0;
    return Math.max(0, Math.min(10, Math.round(pct / 10)));
  };

  const getEffMood = (d: number) => mood[d] == null ? autoMentalValue(d) : mood[d]!;
  const getEffMot = (d: number) => motivation[d] == null ? autoMentalValue(d) : motivation[d]!;

  // SVG Chart Calculation
  const moodChart = useMemo(() => {
    const w = 620, h = 140, padding = 10;
    const stepX = (w - 2 * padding) / (dim - 1 || 1);
    const scaleY = (v: number) => h - padding - (v / 10) * (h - 2 * padding);

    const generatePath = (effFn: (d: number) => number) => {
      let dStr = '';
      let started = false;
      const points = [];
      for (let i = 0; i < dim; i++) {
        const v = effFn(i);
        const x = padding + i * stepX;
        const y = scaleY(v);
        points.push({ x, y });
        dStr += (started ? 'L' : 'M') + x + ' ' + y + ' ';
        started = true;
      }
      let area = '';
      if (points.length) {
        area = `M${points[0].x} ${h - padding} `;
        points.forEach(p => { area += `L${p.x} ${p.y} `; });
        area += `L${points[points.length - 1].x} ${h - padding} Z`;
      }
      return { dStr, area, points };
    };

    const moodP = generatePath(getEffMood);
    const motP = generatePath(getEffMot);
    return { moodP, motP, w, h, padding };
  }, [dim, mood, motivation, dailyStats]);

  const SVG_CIRC = 2 * Math.PI * 50;

  if (isLoading) return <div className="text-center mt-20">Loading...</div>;

  return (
    <>
      <div className="text-center max-w-[820px] mx-auto mb-6">
        <h1 className="font-extrabold text-[26px] tracking-tight mb-1.5">Your Complete Habit Tracker Dashboard</h1>
        <p className="text-[14px] text-brand-taupe m-0">Everything you need to track, analyze, and improve your habits in one place.</p>
      </div>

      <div className="max-w-[1800px] w-[96%] mx-auto bg-[#2A2723] rounded-[14px] p-3.5 shadow-2xl overflow-x-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)_230px] gap-3">

          {/* LEFT COLUMN */}
          <div className="flex flex-col gap-2.5">
            <div className="bg-brand-dark text-white rounded-md py-2.5 px-3 font-bold text-[13px] text-center tracking-wider">
              HABIT TRACKER<small className="block font-normal text-[10px] text-brand-taupe-soft mt-0.5">— {monthNames[month]} {year} —</small>
            </div>

            <div className="bg-brand-card rounded-lg p-3 shadow-sm">
              <div className="bg-brand-taupe text-white text-[11px] font-bold uppercase tracking-wider py-1.5 px-2.5 rounded mb-1.5 mt-2.5">Calendar settings</div>
              <div className="flex justify-between items-center gap-2 text-xs mb-1.5">
                <span>Year</span>
                <select className="border border-brand-line rounded bg-white text-brand-ink px-1.5 py-1" value={year} onChange={e => setYear(Number(e.target.value))}>
                  {Array.from({ length: 7 }).map((_, i) => {
                    const y = new Date().getFullYear() - 3 + i;
                    return <option key={y} value={y}>{y}</option>;
                  })}
                </select>
              </div>
              <div className="flex justify-between items-center gap-2 text-xs mb-1.5">
                <span>Month</span>
                <select className="border border-brand-line rounded bg-white text-brand-ink px-1.5 py-1" value={month} onChange={e => setMonth(Number(e.target.value))}>
                  {monthNames.map((m, i) => <option key={i} value={i}>{m}</option>)}
                </select>
              </div>
            </div>

            <div className="bg-brand-card rounded-lg p-3 shadow-sm flex-1">
              <div className="bg-brand-taupe text-white text-[11px] font-bold uppercase tracking-wider py-1.5 px-2.5 rounded mb-1.5 mt-2.5">My habits</div>
              <div>
                {habits.map(h => (
                  <div key={h.id} className="flex items-center justify-between text-xs py-1 px-0.5 border-b border-brand-line">
                    <div className="flex items-center gap-1.5 flex-1 overflow-hidden whitespace-nowrap text-ellipsis">
                      {h.emoji} {h.name}
                    </div>
                    <span className="cursor-pointer text-brand-taupe px-1 hover:text-[#B0453B]" onClick={() => removeHabit(h.id)}>✕</span>
                  </div>
                ))}
              </div>
              <div className="flex gap-1.5 mt-2">
                <input
                  type="text"
                  className="flex-1 border border-brand-line rounded bg-white text-brand-ink px-1.5 py-1 text-xs"
                  placeholder="New habit + emoji"
                  value={newHabitName}
                  onChange={e => setNewHabitName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addHabit()}
                />
                <button className="bg-brand-dark text-white border-none rounded px-2.5 py-1 text-xs font-semibold cursor-pointer hover:bg-[#26231e]" onClick={addHabit}>Add</button>
              </div>
            </div>
          </div>

          {/* CENTER COLUMN */}
          <div className="flex flex-col gap-2.5 min-w-0">
            <div className="flex gap-2.5">
              <div className="bg-brand-card rounded-lg p-3 shadow-sm flex-1">
                <div className="text-xs font-bold mb-1.5 flex items-center gap-1.5">📈 Daily progress</div>
                <div className="flex items-end gap-0.5 h-[110px] border-b border-brand-line relative">
                  {dailyStats.map((pct, i) => (
                    <div key={i} title={`Day ${i + 1}: ${pct}%`} className={`flex-1 rounded-t-sm min-w-[3px] relative ${pct === 100 ? 'bg-brand-dark' : 'bg-brand-taupe-soft'}`} style={{ height: `${Math.max(pct, 2)}%` }}></div>
                  ))}
                </div>
                <div className="flex gap-0.5 text-[8px] text-brand-taupe mt-0.5">
                  {dailyStats.map((_, i) => <span key={i} className="flex-1 text-center whitespace-nowrap overflow-hidden">{i + 1}</span>)}
                </div>
              </div>
              <div className="bg-brand-card rounded-lg p-3 shadow-sm flex-1">
                <div className="text-xs font-bold mb-1.5 flex items-center gap-1.5">📈 Weekly progress</div>
                <div className="flex items-end gap-2.5 h-[110px] border-b border-brand-line">
                  {weeklyStats.map((pct, i) => (
                    <div key={i} className="flex-1 bg-brand-taupe rounded-t-[3px] relative" style={{ height: `${Math.max(pct, 2)}%` }}>
                      <span className="absolute -top-4 left-0 right-0 text-center text-[10px] font-bold text-brand-dark">{pct}%</span>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2.5 text-[10px] text-brand-taupe mt-1">
                  {weeklyStats.map((_, i) => <span key={i} className="flex-1 text-center">W{i + 1}</span>)}
                </div>
              </div>
            </div>

            <div className="bg-brand-card rounded-lg p-3 shadow-sm overflow-hidden">
              <div className="bg-brand-taupe text-white text-[11px] font-bold uppercase tracking-wider py-1.5 px-2.5 rounded mb-1.5 mt-2.5">Tracker</div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[10.5px]">
                  <thead>
                    <tr>
                      <th rowSpan={2} className="text-left min-w-[120px] p-[3px] bg-transparent text-brand-ink">Habit</th>
                      {weeklyStats.map((_, i) => {
                        const daysInWeek = Math.min(7, dim - i * 7);
                        return <th key={i} colSpan={daysInWeek} className="bg-brand-taupe text-white p-[3px] text-center text-[10px]">Week {i + 1}</th>;
                      })}
                    </tr>
                    <tr className="text-brand-taupe border-b border-brand-line font-semibold">
                      {Array.from({ length: dim }).map((_, i) => <th key={i} className="text-center p-0.5">{i + 1}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {habits.map(h => (
                      <tr key={h.id}>
                        <td className="text-left whitespace-nowrap font-semibold pr-2 max-w-[120px] overflow-hidden text-ellipsis py-0.5">
                          {h.emoji} {h.name}
                        </td>
                        {Array.from({ length: dim }).map((_, d) => {
                          const isChecked = !!checks[h.id]?.[d];
                          return (
                            <td key={d} className="text-center p-0.5 min-w-[20px]">
                              <input
                                type="checkbox"
                                className="appearance-none w-4 h-4 border-[1.5px] border-brand-taupe-soft rounded-[3px] bg-white cursor-pointer align-middle flex-shrink-0 checked:bg-brand-dark checked:border-brand-dark relative after:content-[''] after:absolute after:hidden checked:after:block after:left-1 after:top-[2px] after:w-[5px] after:h-[9px] after:border-solid after:border-white after:border-r-2 after:border-b-2 after:rotate-45"
                                checked={isChecked}
                                onChange={() => toggleCheck(h.id, d)}
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-brand-card rounded-lg p-3 shadow-sm">
              <div className="bg-brand-taupe text-white text-[11px] font-bold uppercase tracking-wider py-1.5 px-2.5 rounded mb-1.5 mt-2.5">Mental state</div>
              <div className="p-1">
                <div className="overflow-x-auto mb-2">
                  <table className="w-full border-collapse text-[10.5px]">
                    <tbody>
                      <tr>
                        <td className="invisible bg-brand-taupe text-white text-left whitespace-nowrap font-bold px-2 py-0.5 rounded-l-[3px]">Motivation</td>
                        {Array.from({ length: dim }).map((_, i) => <td key={i} className="text-center text-brand-taupe font-semibold min-w-[20px]">{i + 1}</td>)}
                      </tr>
                      {(['Mood', 'Motivation'] as const).map(type => {
                        const isMood = type === 'Mood';
                        const arr = isMood ? mood : motivation;
                        const cls = isMood ? 'text-[#3B372F]' : 'text-[#C97B4E]';
                        return (
                          <tr key={type}>
                            <td className="bg-brand-taupe text-white text-left whitespace-nowrap font-bold px-2 py-0.5 rounded-l-[3px]">{type}</td>
                            {Array.from({ length: dim }).map((_, d) => {
                              const isAuto = arr[d] == null;
                              const val = isMood ? getEffMood(d) : getEffMot(d);
                              return (
                                <td key={d} className="text-center p-0">
                                  <input
                                    type="number" min="0" max="10"
                                    className={`w-[22px] text-center border-none bg-transparent text-[10.5px] font-bold ${cls} ${isAuto ? 'font-normal italic opacity-65' : ''} cursor-pointer rounded-[3px] py-0.5 hover:bg-brand-line [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
                                    value={val}
                                    title={isAuto ? 'Auto (from tracker) — type a number to override' : 'Manually set — clear to go back to auto'}
                                    onChange={e => {
                                      let v = parseInt(e.target.value);
                                      const next = [...arr];
                                      if (isNaN(v)) { next[d] = null; }
                                      else { next[d] = Math.min(10, Math.max(0, v)); }
                                      if (isMood) saveMoods(next, motivation);
                                      else saveMoods(mood, next);
                                    }}
                                  />
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="flex gap-4 text-[11px] mb-1">
                  <span><span className="inline-block w-2 h-2 rounded-full bg-[#3B372F] mr-1"></span>Mood</span>
                  <span><span className="inline-block w-2 h-2 rounded-full bg-[#C97B4E] mr-1"></span>Motivation</span>
                  <span className="text-brand-taupe">(italic = auto from tracker · type a number to override, clear it to go back to auto)</span>
                </div>
                <svg className="w-full h-[140px] block" viewBox="0 0 620 140" preserveAspectRatio="none">
                  <line x1={moodChart.padding} y1={moodChart.h - moodChart.padding} x2={moodChart.w - moodChart.padding} y2={moodChart.h - moodChart.padding} stroke="#DBD5C8" />
                  <path d={moodChart.motP.area} fill="#C97B4E" opacity="0.12" stroke="none" />
                  <path d={moodChart.moodP.area} fill="#3B372F" opacity="0.10" stroke="none" />
                  <path d={moodChart.motP.dStr} fill="none" stroke="#C97B4E" strokeWidth="2" />
                  <path d={moodChart.moodP.dStr} fill="none" stroke="#3B372F" strokeWidth="2" />
                  {moodChart.moodP.points.map((p, i) => <circle key={`md${i}`} cx={p.x} cy={p.y} r="3" fill="#3B372F" />)}
                  {moodChart.motP.points.map((p, i) => <circle key={`mt${i}`} cx={p.x} cy={p.y} r="3" fill="#C97B4E" />)}
                </svg>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="flex flex-col gap-2.5">
            <div className="flex gap-2 text-center">
              {[
                { label: 'Goal', val: overallStats.goal },
                { label: 'Completed', val: overallStats.done },
                { label: 'Left', val: overallStats.left }
              ].map(st => (
                <div key={st.label} className="bg-brand-card rounded-lg p-2.5 shadow-sm flex-1">
                  <div className="text-[22px] font-extrabold text-brand-dark">{st.val}</div>
                  <div className="text-[11px] text-brand-taupe uppercase tracking-wider">{st.label}</div>
                </div>
              ))}
            </div>

            <div className="bg-brand-card rounded-lg p-3 shadow-sm">
              <div className="bg-brand-taupe text-white text-[11px] font-bold uppercase tracking-wider py-1.5 px-2.5 rounded mb-1.5 mt-2.5">Overall Stats</div>
              <div className="flex flex-col items-center gap-1.5">
                <svg className="w-[120px] h-[120px]">
                  <circle cx="60" cy="60" r="50" fill="none" stroke="#DBD5C8" strokeWidth="14" />
                  <circle cx="60" cy="60" r="50" fill="none" stroke="#3B372F" strokeWidth="14" strokeDasharray={`${SVG_CIRC * (overallStats.pct / 100)} ${SVG_CIRC - (SVG_CIRC * (overallStats.pct / 100))}`} strokeDashoffset={SVG_CIRC * 0.25} strokeLinecap="round" />
                  <text x="60" y="66" textAnchor="middle" fontSize="18" fontWeight="800" fill="#332F2A">{overallStats.pct}%</text>
                </svg>
                <div className="text-[10px] text-brand-taupe">overall progress</div>
              </div>
            </div>

            <div className="bg-brand-card rounded-lg p-3 shadow-sm">
              <div className="bg-brand-taupe text-white text-[11px] font-bold uppercase tracking-wider py-1.5 px-2.5 rounded mb-1.5 mt-2.5">Analysis</div>
              <table className="w-full border-collapse text-[11px]">
                <thead>
                  <tr>
                    <th className="text-left text-brand-taupe font-bold p-1 border-b border-brand-line">Goal</th>
                    <th className="text-left text-brand-taupe font-bold p-1 border-b border-brand-line">Actual</th>
                    <th className="text-left text-brand-taupe font-bold p-1 border-b border-brand-line">Left</th>
                    <th className="text-left text-brand-taupe font-bold p-1 border-b border-brand-line">Progress</th>
                    <th className="text-left text-brand-taupe font-bold p-1 border-b border-brand-line">%</th>
                  </tr>
                </thead>
                <tbody>
                  {analysisStats.map(h => (
                    <tr key={h.id}>
                      <td className="p-1 border-b border-brand-line align-middle">{h.goal}</td>
                      <td className="p-1 border-b border-brand-line align-middle">{h.actual}</td>
                      <td className="p-1 border-b border-brand-line align-middle">{h.left}</td>
                      <td className="p-1 border-b border-brand-line align-middle">
                        <div className="bg-brand-line rounded h-2 w-full overflow-hidden">
                          <div className="bg-brand-taupe h-full" style={{ width: `${h.pct}%` }}></div>
                        </div>
                      </td>
                      <td className="p-1 border-b border-brand-line align-middle">{h.pct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-brand-card rounded-lg p-3 shadow-sm">
              <div className="bg-brand-taupe text-white text-[11px] font-bold uppercase tracking-wider py-1.5 px-2.5 rounded mb-1.5 mt-2.5">Top Habits</div>
              <ul className="list-none m-0 p-0 text-xs">
                {topHabits.map((h, i) => (
                  <li key={h.id} className="flex items-center gap-2 py-1 px-0.5 border-b border-brand-line">
                    <span className="w-4 font-extrabold text-brand-taupe">{i + 1}</span>
                    <span>{h.emoji} {h.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

        </div>
      </div>
      <div className="text-center text-sm text-slate-900 mt-3.5">Nasir Uddin all rights reserved © 2026</div>
    </>
  );
}
